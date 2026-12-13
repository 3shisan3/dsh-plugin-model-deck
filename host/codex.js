import {codexWindows} from './capacity.js'
import { LlmAdapter,LlmError } from '@deepseek-ai/dsh-llm'
import {discover,openCodex} from './codex-rpc.js'
import {streamCodex} from './codex-turn.js'
import {InputError} from './store.js'
const route='deck-codex'
const key='model-deck/codex-visibility'

class LocalCodex extends LlmAdapter {
  models=[]
  providerInfo(){return {id:route,name:'Codex · 本机'}}
  async listModels(){
    return this.models.map(({id,name,contextWindow})=>({id,contextWindow,name:'Codex · '+name,provider:route,inputModalities:['text']}))
  }
  async resolveModel(provider,id) {
    const model = (await this.listModels(provider)).find(m=>m.id===id)
    if (!model) throw new LlmError('Model unavailable in Model Deck','MODEL_NOT_FOUND')
    const {contextWindow,...info} = model
    return {...info,context:{contextWindow}}
  }
  async *stream(options){
    if(!this.models.some(m=>m.id===options.model)) throw new LlmError('Codex model unavailable','MODEL_NOT_FOUND')
    const signal=AbortSignal.any([this.signal,options.signal,AbortSignal.timeout(600000)].filter(Boolean))
    yield* streamCodex(options,{open:openCodex,signal})
  }
}

export function localCodex(ctx,signal,probe=discover) {
  const adapter=new LocalCodex();adapter.signal=signal
  let data={state:'loading',models:[]},hidden=[],registration
  function publish(){
    if(signal.aborted) return
    adapter.models=data.models.filter(m=>!hidden.includes(m.id))
    if(registration) registration.replace(adapter.models.length?[route]:[])
    else if(adapter.models.length) registration=ctx.llm.registerAdapter([route],adapter)
    ctx.emit('llm/models-updated',route)
  }
  async function refresh(){
    try {
      const rec=await ctx.credentials.readRecord(key)
      hidden=Array.isArray(rec?.payload?.hidden)?rec.payload.hidden:[]
      data=await probe(signal)
      data={...data,models:await codexWindows(data.models)}
    }catch{data={state:'unavailable',models:[]}}
    publish()
  }
  let pending=refresh()
  return async function manage(cmd){
    await pending
    if(cmd.action==='codex-refresh') await (pending=refresh())
    if(cmd.action==='codex-visibility'){
      if(!Array.isArray(cmd.hidden)||cmd.hidden.some(id=>!data.models.some(m=>m.id===id)&&!hidden.includes(id))) throw new InputError('请刷新 Codex 模型。')
      const next=[...new Set(cmd.hidden)]
      await ctx.credentials.modifyRecord(key,async()=>({kind:'grant',payload:{hidden:next}}))
      hidden=next;publish()
    }
    return {providers:[],codex:{...data,hidden}}
  }
}
