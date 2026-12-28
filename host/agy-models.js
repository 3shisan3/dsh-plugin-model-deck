const order = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max']

export function groupModels(rows) {
  const routes = new Map(rows.map(row => [row.id, row]))
  const groups = new Map()
  for (const row of routes.values()) {
    const match = /^(.+)[-_](none|minimal|low|medium|high|xhigh|max)$/i.exec(row.id)
    const title = /^(.+?) (?:\(([^()]+)\)|([a-z]+))$/i.exec(row.label)
    const effort = match?.[2].toLowerCase()
    if (!match || !title || (title[2] ?? title[3]).toLowerCase() !== effort || routes.has(match[1])) {
      groups.set(row.id, row)
      continue
    }
    const id = match[1], label = title[1]
    const group = groups.get(id) ?? { id, label, variants: new Map() }
    if (group.label !== label || group.variants.has(effort)) {
      groups.set(row.id, row)
      continue
    }
    group.variants.set(effort, row.id)
    groups.set(id, group)
  }
  const models = []
  for (const group of groups.values()) {
    const { id, label, variants } = group
    if (!variants) {
      routes.set(id, { ...group, reasoning: { defaultEffort: 'medium', efforts: [{ id: 'medium', name: 'medium' }] } })
      models.push(group)
      continue
    }
    const efforts = order.filter(e => variants.has(e))
    const defaultEffort = variants.has('medium') ? 'medium' : efforts[0]
    routes.set(id, { ...group, reasoning: { defaultEffort, efforts: efforts.map(id => ({ id, name: id })) } })
    models.push({ id, label, efforts })
  }
  return { models, routes }
}

export function exactModel(route, effort) {
  if (!route?.variants) return effort === undefined || effort === 'medium' ? route?.id : undefined
  return route.variants.get(effort === undefined ? route.reasoning.defaultEffort : effort)
}
