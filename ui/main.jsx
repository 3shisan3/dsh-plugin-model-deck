import React from 'react'
import Deck from './Deck.jsx'
import { presets } from '../catalog.js'

async function request(payload) {
  const res = await fetch('/api/model-deck/manage', {method:'POST', credentials:'same-origin', redirect:'error', cache:'no-store',
    headers:{'content-type':'application/json','x-model-deck':'1'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)})
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.providers) throw Error(data?.error || '无法访问模型库，请刷新页面或检查权限。')
  return data
}

export default {
  inject: ['slots'],
  apply(ctx) {
    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name:'settings.section', id:'model-deck', order:73, label:()=>'模型库'
    }, () => <Deck request={request} presets={presets} />))
  }
}
