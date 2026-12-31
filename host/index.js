import {apiFallback,validWindow} from './capacity.js'
import * as llm from '@deepseek-ai/dsh-llm'
import { registerNative } from './native.js'
import { registerAgy, loopCheck } from './agy-host.js'
import { registerOar } from './agy-oar-rpc.js'
import { registerCodebuddy } from './codebuddy-host.js'
import {installSubscriptions} from './subscriptions.js'
import { streamChat } from './chat.js'
import { recordKey, change, decode, publicState, InputError } from './store.js'

export const name = 'dsh-plugin-model-deck'
export const inject = ['llm','credentials']
const { LlmAdapter, LlmError } = llm

class Deck extends LlmAdapter {
  routes = new Map()
  controller = new AbortController()
  providerInfo(id) { return {id, name:this.routes.get(id).name} }
  async listModels(provider) {
    const row = this.routes.get(provider)
    return (row?.models || []).filter(m=>!m.hidden).map(({id,contextWindow})=>({
      contextWindow:validWindow(contextWindow)?contextWindow:apiFallback,
      id, name:id, provider, inputModalities:['text']
    }))
  }
  async resolveModel(provider,id) {
    const model = (await this.listModels(provider)).find(m=>m.id===id)
    if (!model) throw new LlmError('Model unavailable in Model Deck','MODEL_NOT_FOUND')
    const {contextWindow,...info} = model
    return {...info,context:{contextWindow}}
  }
  async prepareCall(provider,id) {
    const row = this.routes.get(provider)
    const model = await this.resolveModel(provider,id)
    if (!model) throw new LlmError('Model unavailable in Model Deck','MODEL_NOT_FOUND')
    return {model,stream:options=>{
      if (row !== this.routes.get(provider)) throw new LlmError('Provider changed; retry','MODEL_NOT_FOUND')
      return this.call(row,id,options)
    }}
  }
  call(row,model,options) {
    return streamChat(options,{baseUrl:row.baseUrl,key:row.key,model,signal:this.controller.signal})
  }
  async *stream(options) {
    const prepared = await this.prepareCall(options.provider,options.model)
    yield* prepared.stream(options)
  }
}

export async function apply(ctx, config = {}) {
  const deck = new Deck()
  let registration
  ctx.effect(()=>()=>deck.controller.abort())
  function replace(state) {
    const prev = deck.routes
    deck.routes = new Map(state.providers.filter(p=>!p.hidden && p.models.some(m=>!m.hidden)).map(p=>[p.id,p]))
    try {
      const ids = [...deck.routes.keys()]
      if (registration) registration.replace(ids)
      else if (ids.length) registration = ctx.llm.registerAdapter(ids,deck)
    } catch (error) { deck.routes=prev; throw error }
    for (const id of new Set([...prev.keys(),...deck.routes.keys()])) ctx.emit('llm/models-updated',id)
  }
  const subscriptions = await installSubscriptions(ctx, undefined, config.subscriptionsMode)
  const { mode } = await subscriptions({ action: 'subscriptions-mode' })
  let native
  if (mode === 'embedded') registerNative(ctx, loopCheck(ctx, llm), undefined, (scope, handle) => {
    native = handle
    scope.effect(() => () => { if (native === handle) native = undefined })
  })
  const shared = {}
  ctx.inject({ connection: { required: true }, configEditor: { required: false }, tools: { required: false }, subagents: { required: false } }, scope => {
    if (scope.connection?.rpc?.handle) registerOar(scope, undefined, undefined, shared)
  })
  ctx.inject(['connection', 'sessions'], scope => {
    if (!scope.connection?.rpc?.handle || !scope.sessions) return
    registerAgy(scope, llm, undefined, (...args) => native?.(...args) ?? {
      ok: false, error: { code: 'model-deck/native', message: '原生通道不可用。', details: {} },
    }, shared)
    registerCodebuddy(scope)
  })
  async function manage(cmd) {
    if (['codex-status','codex-refresh','codex-visibility','subscriptions-mode','subscription-status','subscription-refresh','subscription-visibility','subscription-provider-visibility','subscription-provider-list'].includes(cmd?.action)) return subscriptions(cmd)
    let state, previous
    if (cmd?.action === 'list') state=decode(await ctx.credentials.readRecord(recordKey))
    else {
      await ctx.credentials.modifyRecord(recordKey,async current=>{
        previous=current
        state=change(decode(current),cmd)
        return {kind:'grant',payload:state}
      })
    }
    if (revision !== state.revision) {
      try { replace(state); revision=state.revision } catch (error) {
        if (cmd.action !== 'list') {
          try {
            await ctx.credentials.modifyRecord(recordKey,async current=>{
              if (decode(current).revision!==state.revision) throw new Error('concurrent update')
              return previous
            })
          } catch {
            deck.routes.clear(); registration?.replace([]); revision=-1
          }
        }
        throw error
      }
    }
    return publicState(state)
  }
  let revision = -1
  await manage({action:'list'})
  let pending = Promise.resolve()
  ctx.inject(['connection'],scope=>scope.effect(()=>scope.connection.fetch.register({
    path:'/api/model-deck/manage', methods:['POST'], requestBody:'buffered',
    async fetch(req) {
      const send=(data,status=200)=>Response.json(data,{status,headers:{'cache-control':'no-store'}})
      if (req.headers.get('x-model-deck')!=='1' || !req.headers.get('content-type')?.startsWith('application/json')) return send({error:'无效请求。'},403)
      if (req.headers.get('sec-fetch-site')==='cross-site') return send({error:'跨站请求已拒绝。'},403)
      try {
        const bytes=await req.arrayBuffer()
        if (bytes.byteLength>131072) return send({error:'请求过大。'},413)
        const cmd=JSON.parse(new TextDecoder().decode(bytes))
        const task=pending.then(()=>manage(cmd))
        pending=task.catch(()=>{})
        return send(await task)
      } catch (e) {
        if (e instanceof InputError) return send({error:e.message},400)
        return send({error:'模型库操作失败，请刷新后检查配置。'},500)
      }
    }
  })))
}
