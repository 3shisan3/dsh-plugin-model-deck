import { groupModels, exactModel } from '../host/agy-models.js'

export function oarChoices(rows) {
  const { models, routes } = groupModels(rows)
  return models.flatMap(({ id, label, efforts }) => {
    const route = routes.get(id)
    const levels = efforts ?? []
    if (efforts && !levels.length) return []
    const initial = levels.includes('medium') ? 'medium' : levels[0]
    return [{ id, label, levels, initial:exactModel(route, initial),
      variants:new Map(levels.map(level => [level, exactModel(route, level)])) }]
  })
}

export function selection(choices, model) {
  for (const choice of choices) {
    if (choice.initial === model && !choice.levels.length) return { choice, level:null }
    for (const [level, id] of choice.variants) {
      if (id === model) return { choice, level }
    }
  }
  return {}
}

export function saveArgs(base, draft, models, choices = oarChoices(models)) {
  const { model } = draft
  const effort = null
  if (base.state !== 'ready' || !selection(choices, model).choice) return null
  if (draft.effort != null && !base.efforts.includes(draft.effort)) return null
  if (model === base.model && effort === base.effort) return null
  return { model, effort, expectedModel:base.model, expectedEffort:base.effort }
}

export async function requestOar(rpc, args, signal) {
  try {
    const result = await rpc.call('/model-deck-oar', args ? 'save' : 'status', args ?? {}, signal)
    if (result?.ok && Array.isArray(result.value?.efforts)) return { base:result.value }
    return { error:result?.error?.code || 'failed' }
  } catch {
    return { error:'failed' }
  }
}
