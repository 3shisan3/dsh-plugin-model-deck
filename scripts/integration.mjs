import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir = process.env.DSH_ROOT
assert.ok(dir,'Set DSH_ROOT to a built DSH checkout')
const req=createRequire(import.meta.url)
const modules = new Map(['@deepseek-ai/cordis','@deepseek-ai/dsh-llm'].map(id=>[id,pathToFileURL(req.resolve(id,{paths:[join(dir,'apps/cli')]})).href]))
registerHooks({resolve(id,ctx,next){
  if (modules.has(id)) return {shortCircuit:true,url:modules.get(id)}
  return next(id,ctx)
}})
const {Context}=await import('@deepseek-ai/cordis')
const {LlmRuntime}=await import('@deepseek-ai/dsh-llm')
if(!process.env.DECK_TEST_CODEX){process.env.PATH='';delete process.env.APPDATA}
const plugin=await import('../host/index.js')
const ctx=new Context()
let record, route
ctx.reflect.provide('credentials',{readRecord:async()=>structuredClone(record),modifyRecord:async(_,fn)=>{record=await fn(structuredClone(record))}})
ctx.reflect.provide('connection',{fetch:{register(r){route=r;return ()=>{route=null}}}})
await ctx.plugin(LlmRuntime)
let fiber=await ctx.plugin(plugin)
async function send(payload,code=200){
  const res=await route.fetch(new Request('https://example.invalid'+route.path,{method:'POST',headers:{'content-type':'application/json','x-model-deck':'1'},body:JSON.stringify(payload)}))
  const data=await res.json();assert.equal(res.status,code,data.error);assert.ok(!JSON.stringify(data).includes('test-only'));return data
}
if(process.env.DECK_TEST_CODEX==='1') {
  const {codex}=await send({action:'codex-status'})
  assert.equal(codex.state,'ready')
  const models=await ctx.llm.listModels('deck-codex')
  assert.ok(models.length>0);assert.equal(models.length,codex.models.length)
  for(const model of models){
    const info=await ctx.llm.resolveModelInfo('deck-codex',model.id,AbortSignal.timeout(5000))
    assert.ok(info.context?.contextWindow>0); assert.equal(info.context.contextWindow,codex.models.find(row=>row.id===model.id).contextWindow)
    if(model.id==='gpt-6.3-astra') console.log('gpt-6.3-astra context',info.context.contextWindow)
  }
  assert.deepEqual(ctx.llm.listProviders().map(p=>p.id),['deck-codex'])
  await send({action:'codex-visibility',hidden:models.map(m=>m.id)})
  assert.equal(ctx.llm.listProviders().length,0)
  await send({action:'codex-visibility',hidden:[]})
  assert.deepEqual(await ctx.llm.listModels('deck-codex'),models)
  await fiber.dispose();assert.equal(ctx.llm.listProviders().length,0)
  console.log('PASS only Model Deck, official Codex, hide/restore, dispose:',models.length)
} else {
assert.equal(ctx.llm.listProviders().length,0)
const save=(provider,revision,key)=>send({provider,revision,key,action:'save'})
const input={name:'Example',baseUrl:'https://example.invalid/v1',models:[{id:'org/custom',contextWindow:128000},{id:'beta',hidden:true}]}
const {providers:[p]}=await save(input,0,'test-only')
const ids=async()=> (await ctx.llm.listModels(p.id)).map(m=>m.id)
assert.deepEqual(await ids(),['org/custom'])
assert.equal((await ctx.llm.resolveModelInfo(p.id,'org/custom')).context.contextWindow,128000)
await send({action:'delete',id:p.id,revision:0},400)
await save({...p,hidden:true},1)
assert.deepEqual(ctx.llm.listProviders(),[])
await save({...p,models:[{id:'beta'}]},2)
assert.deepEqual(await ids(),['beta'])
await fiber.dispose();assert.deepEqual(ctx.llm.listProviders(),[]);assert.ok(!route)
fiber=await ctx.plugin(plugin);assert.deepEqual(await ids(),['beta'])
await send({action:'delete',id:p.id,revision:3})
assert.deepEqual(ctx.llm.listProviders(),[]);assert.equal(record.payload.providers.length,0)
await fiber.dispose()
console.log('PASS real LlmRuntime: add, custom ID, hide, restore, remove model, reload, stale revision, delete, dispose')
}
