import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

import cp from 'node:child_process'
import {Socket} from 'node:net'
import {syncBuiltinESMExports} from 'node:module'
import {createHash} from 'node:crypto'
import {vendor, models} from './integration.mjs'

// Guard before dynamic imports; count even probes swallowed by discovery.
const attempts = []
const deny = name => () => { attempts.push(name); throw Error(name + ' forbidden') }
for (const api of ['spawn','spawnSync','exec','execSync','execFile','execFileSync','fork']) cp[api] = deny(api)
Socket.prototype.connect = globalThis.fetch = deny('network')
syncBuiltinESMExports()
const root=process.env.DSH_ROOT
process.env = {}

const modules = new Map([[vendor, new URL('./integration.mjs', import.meta.url).href]])
if (root) {
  const req = createRequire(import.meta.url)
  for (const id of ['@deepseek-ai/cordis','@deepseek-ai/dsh-llm']) {
    modules.set(id, pathToFileURL(req.resolve(id,{paths:[join(root,'apps/cli')]})).href)
  }
}
registerHooks({resolve(id,ctx,next){return modules.has(id)?{shortCircuit:true,url:modules.get(id)}:next(id,ctx)}})
const {Context}=await import('@deepseek-ai/cordis')
const {LlmRuntime}=await import('@deepseek-ai/dsh-llm')
const plugin=await import('../host/index.js')
const ctx=new Context(),records=new Map(); let route
ctx.reflect.provide('credentials',{readRecord:async k=>structuredClone(records.get(k)),modifyRecord:async(k,f)=>records.set(k,await f(structuredClone(records.get(k))))})
const session = {id:'smoke'}
ctx.reflect.provide('sessions', new Map([[session.id,session]]))
ctx.reflect.provide('workingDirectory', {get:()=>process.cwd()})
let rpc
ctx.reflect.provide('connection', {
  rpc:{handle(path,fn){ assert.equal(path,'/model-deck'); rpc=fn }},
  fetch:{register(r){ route=r; return ()=>{ route=null } }}
})
await ctx.plugin(LlmRuntime)
async function check() {
  const peer = {principal:{kind:'owner'}}
  for (const method of ['agy','native']) {
    const payload = {action:'status',sessionId:session.id}
    if (method==='native') payload.provider='codex'
    const result = await rpc(method,payload,AbortSignal.timeout(3000),peer)
    assert.ok(result.ok,result.error?.message)
    assert.equal(result.value.running,false)
    if (method==='agy') assert.equal(result.value.available,false)
    else { assert.equal(result.value.enabled,false); assert.equal(result.value.bound,true) }
  }
  assert.deepEqual((await ctx.llm.listModels('codex')).map(m=>m.id),models.map(m=>m.id))
  const {subscription} = await send({action:'subscription-status',provider:'codex'})
  assert.equal(subscription.editable,true)
  assert.deepEqual(attempts,[])
}
const hash = x => createHash('sha256').update(x).digest('hex')
records.set('model-deck/native',{kind:'grant',payload:{
  [hash(session.id)]:{threadId:'fixture',directory:hash(process.cwd())}
}})
let fiber=await ctx.plugin(plugin)
async function send(body){assert.ok(route);const res=await route.fetch(new Request('https://example.invalid'+route.path,{method:'POST',headers:{'content-type':'application/json','x-model-deck':'1'},body:JSON.stringify(body)}));const data=await res.json();assert.equal(res.status,200,data.error);return data}
assert.deepEqual((await send({action:'subscriptions-mode'})),{mode:'embedded'})
const first=await send({action:'list'}); assert.ok(Array.isArray(first.providers))
await check()
const saved=await send({action:'save',provider:{name:'Smoke',baseUrl:'https://example.invalid/v1',models:[{id:'custom',contextWindow:65536}]},revision:0,key:'smoke'}); assert.ok(saved.providers?.length)
const before = structuredClone(records)
await fiber.dispose(); assert.equal(route,null)
rpc = undefined
fiber=await ctx.plugin(plugin)
await check()
assert.deepEqual(records,before)
assert.ok((await send({action:'list'})).providers.some(p=>p.name==='Smoke'))
await fiber.dispose(); await ctx.fiber.dispose()
assert.deepEqual(attempts,[])
console.log('PASS no-cli-smoke: initial load, subscription/directory state, reload preserved credentials, no CLI/network')
