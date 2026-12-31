import { groupModels } from '../host/agy-models.js'

export function restoreSelection(data, read = key => localStorage.getItem(key)) {
  const models = data?.models ?? []
  if (!data?.legacyOff) return models
  try {
    const saved = JSON.parse(read('model-deck.agy.visible:' + (data.email?.trim() ?? '')))
    if (Array.isArray(saved) && models.some(m => saved.includes(m.id))) {
      return models.map(m => ({ ...m, hidden: !saved.includes(m.id) }))
    }
  } catch { /* Storage unavailable: use the host default. */ }
  return models
}

export function nativeSelection(models, rows = []) {
  const { routes } = groupModels(rows)
  const selected = new Set()
  for (const { id, hidden } of models) {
    if (hidden) continue
    const route = routes.get(id)
    if (!route) continue
    for (const native of route.variants?.values() ?? [id]) selected.add(native)
  }
  return rows.filter(row => selected.has(row.id)).map(({ id, label }) => ({ id, label }))
}

const pages = new WeakMap()
export function recentPage(rpc) {
  const entry = pages.get(rpc)
  if (entry && Date.now() < entry.until) return entry
  pages.delete(rpc)
}

export function rememberPage(rpc, data) {
  const old = recentPage(rpc)
  if (!catalogReady(data)) return pages.delete(rpc)
  const oar = old?.data.email === data.email && old.oarUntil > Date.now() ? old.oar : undefined
  pages.set(rpc, { data, until:Date.now()+30000, oar, oarUntil:old?.oarUntil })
}

export function catalogReady(data) {
  if (!data?.email?.trim() || data.unverified || data.scanning || (data.stale && !data.catalogConfirmed) || data.identityChanged || data.signedOut ||
      data.available === false || data.reason === "identity_unknown" || data.login === "未登录" || data.reason === "未登录") return false
  const { models, oarModels } = data
  if (!models?.length || !oarModels?.length) return false
  const expected = new Set(groupModels(oarModels).models.map(m => m.id))
  return expected.size === models.length && models.every(m => expected.delete(m.id))
}
