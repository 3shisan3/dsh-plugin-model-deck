import {validWindow} from './capacity.js'
import { randomUUID } from 'node:crypto'

export const recordKey = 'model-deck/providers'
export class InputError extends Error {}
function check(ok, message) { if (!ok) throw new InputError(message) }
function text(value, max) {
  check(typeof value === 'string' && value.trim() && value.length <= max && !/[\p{Cc}\p{Cf}]/u.test(value), '请检查名称、地址和模型 ID。')
  return value.trim()
}
function endpoint(raw) {
  const url = URL.parse(text(raw, 1024))
  check(url && !url.username && !url.password && !/[?#]/.test(url.href), '地址不可包含账户、参数或片段。')
  const local = ['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  check(url.protocol === 'https:' || (local && url.protocol === 'http:'), '非本机地址必须使用 HTTPS。')
  const baseUrl = url.href.replace(/\/+$/, '')
  check(!baseUrl.endsWith('/chat/completions'), '请填 API 根地址，不含 /chat/completions。')
  return {baseUrl, local}
}

export function decode(record) {
  if (record === undefined) return {revision:0, providers:[]}
  check(record.kind === 'grant' && Array.isArray(record.payload?.providers) && Number.isSafeInteger(record.payload.revision), '无法识别已保存配置，未覆盖。')
  return record.payload
}
export function publicState(state) {
  return {revision:state.revision, providers:state.providers.map(({id, name, preset, baseUrl, hidden, models, key}) =>
    ({id, name, preset, baseUrl, hidden, models:models.map(({id,hidden,contextWindow})=>({id,hidden,...(validWindow(contextWindow)?{contextWindow}:{})})), hasKey:!!key}))}
}

export function change(state, cmd) {
  check(cmd?.revision === state.revision, '配置已更新，请刷新后重试。')
  const providers = state.providers.slice()
  if (cmd.action === 'delete') {
    const index = providers.findIndex(p => p.id === cmd.id)
    check(index >= 0, '服务商不存在。')
    providers.splice(index,1)
  } else {
    check(cmd.action === 'save' && cmd.provider, '操作无效。')
    const item = cmd.provider
    const index = providers.findIndex(p => p.id === item.id)
    const old = providers[index]
    check(old || (!item.id && providers.length < 100), '找不到服务商或已达 100 项。')
    const name = text(item.name,80)
    check(!providers.some(p=>p!==old && p.name===name), '已有同名服务商，请换一个名称。')
    const {baseUrl, local} = endpoint(item.baseUrl)
    const key = cmd.key || (!cmd.clearKey && old?.baseUrl === baseUrl ? old.key : '')
    check(typeof key === 'string' && /^[!-~]{0,4096}$/.test(key) && (local || key), '请提供有效的 API Key。地址变更后须重新输入。')
    check(Array.isArray(item.models) && item.models.length && item.models.length <= 256, '请配置 1–256 个模型。')
    const ids = new Set()
    const models = item.models.map(model=>{
      const id = text(model?.id, 256)
      check(!ids.has(id) && !/\s/.test(id), '模型 ID 重复或含空格。')
      ids.add(id)
      const size=model.contextWindow
      if(size!=null) check(validWindow(size),'上下文窗口须为 1024 到 100000000 之间的整数。')
      return {id,hidden:model.hidden === true,...(size!=null?{contextWindow:size}:{})}
    })
    const id = old?.id ?? 'deck-' + randomUUID()
    providers[old ? index : providers.length] = {id, name, baseUrl, key, hidden:item.hidden === true, preset:text(item.preset || 'custom',64), models}
  }
  return {revision:state.revision+1, providers}
}
