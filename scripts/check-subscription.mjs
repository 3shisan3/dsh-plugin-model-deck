import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
const dir = process.env.DSH_ROOT
assert.ok(dir,'Set DSH_ROOT to a built DSH checkout')
const req=createRequire(import.meta.url)
const searchPaths=[join(dir,'apps/cli'),join(dir,'apps/web'),join(dir,'packages/llm/llm'),join(dir,'packages/web/tool-web')]
const packages=['@deepseek-ai/cordis','@deepseek-ai/dsh-llm','@deepseek-ai/dsh-home-paths','@deepseek-ai/schemastery','@deepseek-ai/dsh-attachment','@deepseek-ai/dsh-tools','@deepseek-ai/dsh-web']
const modules = new Map(packages.map(id=>[id,pathToFileURL(req.resolve(id,{paths:searchPaths})).href]))
registerHooks({resolve(id,ctx,next){
  if (modules.has(id)) return {shortCircuit:true,url:modules.get(id)}
  return next(id,ctx)
}})
const {Context}=await import('@deepseek-ai/cordis')
const {LlmRuntime}=await import('@deepseek-ai/dsh-llm')

import {Socket} from 'node:net'
Socket.prototype.connect = globalThis.fetch = () => { throw Error('Network forbidden') }
// Replace transport before importing the original adapter; never load proxy settings.
registerHooks({resolve(id,ctx,next){
  if(id.endsWith('/http.js') && ctx.parentURL?.includes('/subscriptions/lib/'))
    return {shortCircuit:true,url:'data:text/javascript,export const proxiedFetch=(...args)=>globalThis.mockProvider(...args)'}
  return next(id,ctx)
}})
const {CodexAdapter}=await import('../vendor/subscriptions/lib/providers/codex.js')
const {installSubscriptions}=await import('../host/subscriptions.js')
const alias='deck-codex', model='gpt-6.3-astra'
const item={type:'function_call',id:'fc_test',call_id:'call_test',name:'lookup',arguments:'{}'}
const text=value=>({type:'text',text:value})
function reply(tool){
  const events=tool ? [
    {type:'response.output_item.added',item:{...item,arguments:''}},
    {type:'response.function_call_arguments.delta',item_id:item.id,delta:item.arguments},
    {type:'response.output_item.done',item}
  ] : ['O','K'].map(delta=>({type:'response.output_text.delta',item_id:'msg_test',content_index:0,delta}))
  events.push({type:'response.completed',response:{status:'completed',output:tool?[item]:[]}})
  return new Response(new ReadableStream({start(controller){
    for(const event of events) controller.enqueue(Buffer.from('data: '+JSON.stringify({output_index:0,...event})+'\n\n'))
    controller.close()
  }}),{headers:{'content-type':'text/event-stream'}})
}

// 1. Standalone embedded mode: codex visible in selector, deck-codex hidden from selector yet routable.
{
  const ctx=new Context()
  const records=new Map()
  ctx.reflect.provide('credentials',{
    readRecord:async key=>structuredClone(records.get(key)),
    modifyRecord:async(key,fn)=>records.set(key,await fn(structuredClone(records.get(key))))
  })
  await ctx.plugin(LlmRuntime)
  const session={accessToken:'offline-test',accountId:'offline'}
  const tokens={session:async()=>session,peek:async()=>session,hasSession:async()=>true,
    defaultAccount:async()=>session.accountId,list:async()=>[{key:session.accountId}]}
  const adapter=new CodexAdapter({tokens,models:[{id:model}],discovery:false})
  const apply=scope=>{scope.llm.registerAdapter(['codex'],adapter)}
  const manage=await installSubscriptions(ctx,apply)
  assert.deepEqual(await manage({action:'subscriptions-mode'}),{mode:'embedded'})
  assert.ok((await ctx.llm.listModels('codex')).some(m=>m.id===model))
  assert.deepEqual(await ctx.llm.listModels(alias),[],'deck-codex must not appear in selector')
  assert.equal((await ctx.llm.resolveModelInfo(alias,model)).id,model)

  const initialProviders=await manage({action:'subscription-provider-list'})
  assert.equal(initialProviders.providers.length,5)
  assert.ok(initialProviders.providers.every(p=>p.hidden===false))
  assert.deepEqual(await manage({action:'subscription-provider-visibility',provider:alias,hidden:true}),{provider:'codex',hidden:true})
  assert.deepEqual(await ctx.llm.listModels('codex'),[])
  assert.deepEqual(await ctx.llm.listModels(alias),[])
  assert.deepEqual(records.get('model-deck/provider-visibility'),{kind:'grant',payload:{hidden:['codex']}})
  assert.equal((await manage({action:'subscription-provider-list'})).providers.find(p=>p.provider==='codex')?.hidden,true)
  await assert.rejects(manage({action:'subscription-provider-visibility',provider:'invalid-provider',hidden:true}),/未知订阅服务商/)
  assert.deepEqual(await manage({action:'subscription-provider-visibility',provider:'codex',hidden:false}),{provider:'codex',hidden:false})
  assert.ok((await ctx.llm.listModels('codex')).some(m=>m.id===model))
  assert.deepEqual(await ctx.llm.listModels(alias),[])

  for(const provider of ['codex',alias]){
    const requests=[]
    globalThis.mockProvider=async(url,init)=>{
      assert.equal(url,'https://chatgpt.com/backend-api/codex/responses')
      assert.equal(init.method,'POST')
      assert.ok(init.headers.authorization==='Bearer '+session.accessToken)
      const body=JSON.parse(init.body)
      assert.equal(body.model,model)
      assert.equal(body.stream,true)
      requests.push(body)
      return reply(requests.length===1)
    }
    const messages=[{role:'user',content:[text('lookup please')]}]
    async function turn(reason){
      const chunks=[]
      for await(const chunk of ctx.llm.stream({provider,model,messages,system:'test',sessionId:'offline',
        tools:[{name:item.name,description:'lookup',parameters:{type:'object',properties:{}}}],
        signal:AbortSignal.timeout(5000)})) chunks.push(chunk)
      assert.equal(chunks.at(-1)?.reason?.kind,reason,JSON.stringify(chunks))
      return chunks
    }
    const calls=(await turn('tool-calls')).filter(c=>c.type==='tool-call-delta')
    assert.equal(requests[0].tools[0].name,item.name)
    assert.ok(requests[0].input.some(m=>m.role==='user' && m.content[0].text==='lookup please'))
    const {id,name}=calls[0]
    const args=calls.map(c=>c.argumentsDelta).join('')
    assert.deepEqual([id,name,args],[item.call_id,item.name,item.arguments])
    messages.push({role:'assistant',source:{provider,model},content:[{type:'tool-call',id,name,arguments:args}]},
      {role:'tool',toolCallId:id,content:[text('found')]})
    const chunks=await turn('stop')
    assert.equal(requests.length,2)
    const [call,result]=requests[1].input.slice(-2)
    assert.deepEqual([call.type,call.call_id,call.name,call.arguments],['function_call',id,name,args])
    assert.deepEqual([result.type,result.call_id,result.output],['function_call_output',id,'found'])
    assert.deepEqual(chunks.filter(c=>c.type==='text-delta').map(c=>c.text),['O','K'])
    console.log('PASS embedded',provider+'/'+model,'CodexAdapter: user -> tool -> result -> OK')
  }
  await ctx.fiber.dispose()
}

// 2. Conflict check: occupied codex route yields clear Chinese message without crashing or registering deck-codex.
{
  const ctx=new Context()
  const records=new Map()
  ctx.reflect.provide('credentials',{
    readRecord:async key=>structuredClone(records.get(key)),
    modifyRecord:async(key,fn)=>records.set(key,await fn(structuredClone(records.get(key))))
  })
  await ctx.plugin(LlmRuntime)
  const session={accessToken:'offline-test',accountId:'offline'}
  const tokens={session:async()=>session,peek:async()=>session,hasSession:async()=>true,
    defaultAccount:async()=>session.accountId,list:async()=>[{key:session.accountId}]}
  const external=new CodexAdapter({tokens,models:[{id:model}],discovery:false})
  const passive=await installSubscriptions(ctx,assert.fail,'external')
  const routes=async()=> (await passive({action:'subscriptions-mode'})).providers
  assert.deepEqual(await routes(),[])
  ctx.llm.registerAdapter(['codex'],external)
  assert.deepEqual(await routes(),['codex'])
  const forced=await installSubscriptions(ctx,assert.fail,'embedded')
  assert.equal((await forced({action:'subscriptions-mode'})).status,'external-conflict')
  let applyCalled=false
  const manage=await installSubscriptions(ctx,()=>{applyCalled=true})
  const modeRes=await manage({action:'subscriptions-mode'})
  assert.equal(applyCalled,false)
  assert.equal(modeRes.mode,'conflict')
  assert.equal(modeRes.conflict,true)
  assert.match(modeRes.error,/检测到其他插件占用订阅路由（codex），请使用现有独立入口/)
  await assert.rejects(manage({action:'subscription-provider-list'}),/检测到其他插件占用订阅路由（codex）/)
  assert.deepEqual(ctx.llm.listProviders().map(p=>p.id),['codex'])
  await ctx.fiber.dispose()
  console.log('PASS conflict check: occupied codex -> clear Chinese warning, no crash, no deck-codex registration')
}
