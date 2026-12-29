import assert from 'node:assert/strict'
import {createRequire,registerHooks} from 'node:module'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
export const upstream = ['codex','claude','grok','copilot','google-ai-ultra']
export const models = [{id:'first',contextWindow:98304},{id:'second',contextWindow:262144}]
export const vendor = '../vendor/subscriptions/lib/index.js'
// Replace only upstream startup; never load account stores or a turn transport.
export async function apply(ctx) {
  const {LlmAdapter} = await import('@deepseek-ai/dsh-llm')
  class Fixture extends LlmAdapter {
    providerInfo(id) { return {id,name:id} }
    async listModels(provider) { return models.map(m=>({...m,name:m.id,provider})) }
    async resolveModel(provider,id) {
      const model = (await this.listModels(provider)).find(m=>m.id===id)
      return {...model,context:{contextWindow:model.contextWindow}}
    }
    async prepareCall() { throw Error('Inference forbidden') }
  }
  for (const id of upstream) ctx.llm.registerAdapter([id],new Fixture())
}

if (import.meta.main) await main()
async function main() {
  globalThis.fetch = () => assert.fail('Network forbidden')
  const dir = process.env.DSH_ROOT
  assert.ok(dir,'Set DSH_ROOT to a built DSH checkout')
  const req=createRequire(import.meta.url)
  const modules = new Map(['@deepseek-ai/cordis','@deepseek-ai/dsh-llm'].map(id=>[id,pathToFileURL(req.resolve(id,{paths:[join(dir,'apps/cli')]})).href]))
  modules.set(vendor,import.meta.url+'?fixture')
  registerHooks({resolve(id,ctx,next){
    if (modules.has(id)) return {shortCircuit:true,url:modules.get(id)}
    return next(id,ctx)
  }})
  const {Context}=await import('@deepseek-ai/cordis')
  const {LlmRuntime}=await import('@deepseek-ai/dsh-llm')
  const plugin=await import('../host/index.js')
  const ctx=new Context()
  let route
  const records=new Map()
  ctx.reflect.provide('credentials',{
    readRecord:async key=>structuredClone(records.get(key)),
    modifyRecord:async(key,fn)=>records.set(key,await fn(structuredClone(records.get(key))))
  })
  ctx.reflect.provide('connection',{fetch:{register(r){route=r;return ()=>{route=null}}}})
  await ctx.plugin(LlmRuntime)
  let fiber=await ctx.plugin(plugin)
  async function send(payload,code=200){
    const res=await route.fetch(new Request('https://example.invalid'+route.path,{method:'POST',headers:{'content-type':'application/json','x-model-deck':'1'},body:JSON.stringify(payload)}))
    const data=await res.json();assert.equal(res.status,code,data.error);assert.ok(!JSON.stringify(data).includes('test-only'));return data
  }
  const providers=()=>ctx.llm.listProviders().map(p=>p.id).sort()
  const catalogGroups=async targetCtx=>(await Promise.all(targetCtx.llm.listProviders().map(async p=>({...p,models:await targetCtx.llm.listModels(p.id)})))).filter(g=>g.models.length>0)
  const expected=[...upstream,'deck-codex'].sort()
  const embeddedVisible=[...upstream].sort()
  const status=async provider=>(await send({action:'subscription-status',provider})).subscription
  async function visibility(provider,{catalogHidden=false}={}) {
    const visibleRoute = catalogHidden ? 'codex' : provider
    const original=await ctx.llm.listModels(visibleRoute)
    const ids=models.map(m=>m.id)
    if (catalogHidden) assert.deepEqual(await ctx.llm.listModels(provider),[])
    else assert.deepEqual(original.map(m=>m.id),ids)
    const state=await status(provider)
    assert.equal(state.editable,true)
    assert.deepEqual(state.models.map(m=>m.id),ids)
    for (const {id,contextWindow} of models) {
      const info=await ctx.llm.resolveModelInfo(provider,id,AbortSignal.timeout(5000))
      assert.equal(info.context.contextWindow,contextWindow)
      assert.equal(state.models.find(m=>m.id===id).contextWindow,contextWindow)
    }
    for (const hidden of [[ids[0]],ids,[]]) {
      await send({action:'subscription-visibility',provider,hidden})
      assert.deepEqual((await status(provider)).hidden,hidden)
      if (catalogHidden) {
        assert.deepEqual(await ctx.llm.listModels(provider),[])
        assert.deepEqual((await ctx.llm.listModels('codex')).map(m=>m.id),ids.filter(id=>!hidden.includes(id)))
        for (const id of hidden) await assert.rejects(ctx.llm.resolveModelInfo(provider,id,AbortSignal.timeout(5000)),{code:'MODEL_NOT_FOUND'})
      } else {
        assert.deepEqual(await ctx.llm.listModels(provider),original.filter(m=>!hidden.includes(m.id)))
      }
    }
  }
  assert.deepEqual(await send({action:'subscriptions-mode'}),{mode:'embedded'})
  assert.deepEqual(providers(),expected)
  const embeddedCatalog=await catalogGroups(ctx)
  assert.deepEqual(embeddedCatalog.map(g=>g.id).sort(),embeddedVisible)
  assert.deepEqual(embeddedCatalog.filter(g=>g.id==='codex'||g.id==='deck-codex').map(g=>({id:g.id,name:g.name})),[{id:'codex',name:'codex'}])
  assert.deepEqual(await ctx.llm.listModels('deck-codex'),[])
  for (const id of expected) await visibility(id,{catalogHidden:id==='deck-codex'})
  assert.deepEqual(await send({action:'subscription-provider-list'}),{providers:upstream.map(provider=>({provider,hidden:false}))})
  assert.deepEqual(await send({action:'subscription-provider-visibility',provider:'claude',hidden:true}),{provider:'claude',hidden:true})
  assert.deepEqual(await ctx.llm.listModels('claude'),[])
  assert.equal((await ctx.llm.resolveModelInfo('claude','first',AbortSignal.timeout(5000))).context.contextWindow,98304)
  assert.deepEqual((await status('claude')).models.map(m=>m.id),models.map(m=>m.id))
  assert.deepEqual(await send({action:'subscription-provider-visibility',provider:'deck-codex',hidden:true}),{provider:'codex',hidden:true})
  assert.deepEqual(await ctx.llm.listModels('codex'),[])
  assert.deepEqual(await ctx.llm.listModels('deck-codex'),[])
  assert.equal((await ctx.llm.resolveModelInfo('deck-codex','first',AbortSignal.timeout(5000))).context.contextWindow,98304)
  assert.deepEqual((await catalogGroups(ctx)).map(g=>g.id).sort(),['copilot','google-ai-ultra','grok'])
  assert.deepEqual(records.get('model-deck/provider-visibility'),{kind:'grant',payload:{hidden:['codex','claude']}})
  assert.deepEqual(records.get('model-deck/claude-visibility'),{kind:'grant',payload:{hidden:[]}})
  const badProviderRes=await send({action:'subscription-provider-visibility',provider:'invalid-provider',hidden:true},400)
  assert.ok(typeof badProviderRes.error==='string' && badProviderRes.error.length>0)
  await send({action:'subscription-provider-visibility',provider:'claude',hidden:'yes'},400)
  assert.deepEqual(await send({action:'subscription-provider-visibility',provider:'claude',hidden:false}),{provider:'claude',hidden:false})
  assert.deepEqual(await send({action:'subscription-provider-visibility',provider:'codex',hidden:false}),{provider:'codex',hidden:false})
  assert.deepEqual((await catalogGroups(ctx)).map(g=>g.id).sort(),embeddedVisible)
  assert.deepEqual(await ctx.llm.listModels('deck-codex'),[])
  assert.deepEqual(await send({action:'subscription-provider-list'}),{providers:upstream.map(provider=>({provider,hidden:false}))})
  console.log('PASS standalone subscriptions: codex visible in selector, deck-codex hidden yet routable, visibility, provider toggle and capacity')
  const save=(provider,revision,key)=>send({provider,revision,key,action:'save'})
  const input={name:'Example',baseUrl:'https://example.invalid/v1',models:[{id:'org/custom',contextWindow:128000},{id:'beta',hidden:true}]}
  const {providers:[p]}=await save(input,0,'test-only')
  const ids=async()=> (await ctx.llm.listModels(p.id)).map(m=>m.id)
  assert.deepEqual(await ids(),['org/custom'])
  assert.equal((await ctx.llm.resolveModelInfo(p.id,'org/custom')).context.contextWindow,128000)
  await send({action:'delete',id:p.id,revision:0},400)
  await save({...p,hidden:true},1)
  assert.deepEqual(providers(),expected)
  await save({...p,models:[{id:'beta'}]},2)
  assert.deepEqual(await ids(),['beta'])
  await fiber.dispose();assert.deepEqual(providers(),[]);assert.ok(!route)
  fiber=await ctx.plugin(plugin);assert.deepEqual(await ids(),['beta'])
  await send({action:'delete',id:p.id,revision:3})
  assert.deepEqual(providers(),expected);assert.equal(records.get('model-deck/providers').payload.providers.length,0)
  await fiber.dispose()
  console.log('PASS real LlmRuntime: add, custom ID, hide, restore, remove model, reload, stale revision, delete, dispose')

  // Verify conflict detection: occupied subscription routes never crash, never duplicate-register,
  // never register deck-codex, never auto-switch at runtime, and recover cleanly after reload.
  const conflictCtx=new Context()
  let conflictRoute
  const conflictRecords=new Map()
  conflictCtx.reflect.provide('credentials',{
    readRecord:async key=>structuredClone(conflictRecords.get(key)),
    modifyRecord:async(key,fn)=>conflictRecords.set(key,await fn(structuredClone(conflictRecords.get(key))))
  })
  conflictCtx.reflect.provide('connection',{fetch:{register(r){conflictRoute=r;return ()=>{conflictRoute=null}}}})
  await conflictCtx.plugin(LlmRuntime)
  async function conflictSend(payload,code=200){
    const res=await conflictRoute.fetch(new Request('https://example.invalid'+conflictRoute.path,{method:'POST',headers:{'content-type':'application/json','x-model-deck':'1'},body:JSON.stringify(payload)}))
    const data=await res.json();assert.equal(res.status,code,data.error);return data
  }
  const upstreamPlugin={name:'fixture-subscriptions',inject:['llm'],apply}
  const upstreamFiber=await conflictCtx.plugin(upstreamPlugin)
  const externalAdapters=upstream.map(id=>conflictCtx.llm.registration(id).adapter)
  let deckFiber=await conflictCtx.plugin(plugin)
  const conflictMode=await conflictSend({action:'subscriptions-mode'})
  assert.equal(conflictMode.mode,'conflict')
  assert.equal(conflictMode.conflict,true)
  assert.match(conflictMode.error,/检测到其他插件占用订阅路由（codex、claude、grok、copilot、google-ai-ultra），请使用现有独立入口。仅当确认由独立订阅插件占用且希望改用内置订阅时，请停用 dsh-plugin-subscriptions 后重载 Model Deck/)
  assert.deepEqual(conflictCtx.llm.listProviders().map(p=>p.id).sort(),[...upstream].sort())
  for (const [i,id] of upstream.entries()) {
    assert.equal(conflictCtx.llm.registration(id).adapter,externalAdapters[i])
    assert.deepEqual((await conflictCtx.llm.listModels(id)).map(m=>m.id),['first','second'])
  }
  const conflictStatus=(await conflictSend({action:'subscription-status',provider:'codex'})).subscription
  assert.equal(conflictStatus.editable,false)
  assert.deepEqual(conflictStatus.models,[])
  assert.match(conflictStatus.error,/请停用 dsh-plugin-subscriptions 后重载 Model Deck/)
  const conflictVis=await conflictSend({action:'subscription-visibility',provider:'codex',hidden:['first']},400)
  assert.match(conflictVis.error,/检测到其他插件占用订阅路由/)
  const conflictProviderList=await conflictSend({action:'subscription-provider-list'},400)
  assert.match(conflictProviderList.error,/检测到其他插件占用订阅路由/)
  const conflictProviderVis=await conflictSend({action:'subscription-provider-visibility',provider:'codex',hidden:true},400)
  assert.match(conflictProviderVis.error,/检测到其他插件占用订阅路由/)
  // Custom API management keeps working while subscription routes are conflicted.
  assert.deepEqual((await conflictSend({action:'list'})).providers,[])
  // Disposing external plugin without reloading Model Deck does not trigger dual-mode switching.
  await upstreamFiber.dispose()
  assert.equal((await conflictSend({action:'subscriptions-mode'})).mode,'conflict')
  assert.deepEqual(conflictCtx.llm.listProviders(),[])
  // Reloading Model Deck cleanly takes ownership in standalone embedded mode.
  await deckFiber.dispose()
  deckFiber=await conflictCtx.plugin(plugin)
  assert.deepEqual(await conflictSend({action:'subscriptions-mode'}),{mode:'embedded'})
  assert.deepEqual(conflictCtx.llm.listProviders().map(p=>p.id).sort(),expected)
  const reloadedCatalog=await catalogGroups(conflictCtx)
  assert.deepEqual(reloadedCatalog.map(g=>g.id).sort(),embeddedVisible)
  assert.deepEqual(await conflictCtx.llm.listModels('deck-codex'),[])
  assert.equal((await conflictCtx.llm.resolveModelInfo('deck-codex','first',AbortSignal.timeout(5000))).context.contextWindow,98304)
  await assert.rejects(()=>apply(conflictCtx),{code:'DUPLICATE_ADAPTER'})
  await deckFiber.dispose()
  assert.deepEqual(conflictCtx.llm.listProviders(),[])
  await conflictCtx.fiber.dispose()
  await ctx.fiber.dispose()
  console.log('PASS conflict detection: clear Chinese error, no crash/duplicate, no runtime switch, clean reload takeover')

  // Verify real Cordis child-fiber rollback on auth route collision -> clean reload -> 200.
  const routeCtx=new Context()
  const fetchRoutes=new Map()
  const routeRecords=new Map()
  routeCtx.reflect.provide('credentials',{
    readRecord:async key=>structuredClone(routeRecords.get(key)),
    modifyRecord:async(key,fn)=>routeRecords.set(key,await fn(structuredClone(routeRecords.get(key))))
  })
  routeCtx.reflect.provide('connection',{
    fetch:{
      register(r){
        if (fetchRoutes.has(r.path)) throw new Error(`connection: exact Fetch route ${JSON.stringify(r.path)} is already registered`)
        fetchRoutes.set(r.path,r)
        return ()=>{ if (fetchRoutes.get(r.path)===r) fetchRoutes.delete(r.path) }
      }
    }
  })
  await routeCtx.plugin(LlmRuntime)
  const {installSubscriptions}=await import('../host/subscriptions.js')
  const blockerDispose=routeCtx.connection.fetch.register({
    path:'/api/subscriptions-auth.status',
    methods:['POST'],
    fetch:async()=>Response.json({owner:'external'})
  })
  let timerCount=0, effectCount=0
  const routeFixtureApply=async (scoped)=>{
    effectCount+=1
    scoped.effect(()=>()=>{effectCount-=1})
    const t=setInterval(()=>{},60_000); t.unref(); timerCount+=1
    scoped.effect(()=>()=>{clearInterval(t); timerCount-=1})
    await apply(scoped)
    scoped.inject(['connection'],connCtx=>{
      const conn=connCtx.get('connection')
      connCtx.effect(()=>conn.fetch.register({
        path:'/api/subscriptions-auth.providerSettings',
        methods:['POST'],
        fetch:async()=>Response.json({owner:'embedded',endpoint:'providerSettings'})
      }))
      connCtx.effect(()=>conn.fetch.register({
        path:'/api/subscriptions-auth.status',
        methods:['POST'],
        fetch:async()=>Response.json({owner:'embedded',endpoint:'status'})
      }))
    })
  }
  const routeManage=await installSubscriptions(routeCtx,routeFixtureApply)
  const blockedMode=await routeManage({action:'subscriptions-mode'})
  assert.equal(blockedMode.mode,'conflict')
  assert.equal(blockedMode.conflict,true)
  assert.ok(blockedMode.error?.includes('/api/subscriptions-auth.status'))
  assert.ok(blockedMode.error?.includes('请停用 dsh-plugin-subscriptions 后重载 Model Deck'))
  assert.equal(timerCount,0,'real Cordis rollback must clear timers')
  assert.equal(effectCount,0,'real Cordis rollback must dispose effects')
  assert.deepEqual(routeCtx.llm.listProviders(),[],'real Cordis rollback must unregister LLM adapters and deck-codex')
  assert.equal(fetchRoutes.has('/api/subscriptions-auth.providerSettings'),false,'real Cordis rollback must unregister partial auth routes')
  blockerDispose()
  // Reload Model Deck cleanly after removing the conflicting auth route.
  const recoveredManage=await installSubscriptions(routeCtx,routeFixtureApply)
  assert.deepEqual(await recoveredManage({action:'subscriptions-mode'}),{mode:'embedded'})
  assert.equal(timerCount,1)
  assert.equal(effectCount,1)
  assert.deepEqual(routeCtx.llm.listProviders().map(p=>p.id).sort(),expected)
  assert.equal(fetchRoutes.has('/api/subscriptions-auth.status'),true)
  const authRes=await fetchRoutes.get('/api/subscriptions-auth.status').fetch(new Request('https://example.invalid/api/subscriptions-auth.status',{method:'POST'}))
  assert.equal(authRes.status,200)
  assert.deepEqual(await authRes.json(),{owner:'embedded',endpoint:'status'})
  await routeCtx.fiber.dispose()
  assert.equal(timerCount,0)
  assert.equal(effectCount,0)
  assert.equal(fetchRoutes.size,0)
  console.log('PASS real Cordis child-fiber rollback & auth route conflict: collide -> rollback -> reload -> 200')
}
