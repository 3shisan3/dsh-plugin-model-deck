// main is root-scoped. DSH 0.3 marks the selected session by retention, not
// list order. Keep the actual viewed child, not its sidebar ancestor.
const text = value => typeof value === 'string' && value.trim() ? value : null
export function mainSession({ byId } = {}) {
  const viewed = Object.values(byId || {}).filter(row => row?.retainedBy?.mainView > 0)
  return viewed.length === 1 ? text(viewed[0].id) : null
}

export const providerNames = new Map([
  ['codex', 'Codex'], ['claude', 'Claude'], ['grok', 'Grok'],
  ['copilot', 'GitHub Copilot'], ['google-ai-ultra', 'Google AI Ultra'],
])

export const scopes = ['session', 'workspace', 'task']
export function scopedRouting(data, sessionId) {
  if (!Array.isArray(data?.accounts) || !Array.isArray(data.pools) || !Array.isArray(data.rules)) {
    throw new Error('Invalid routing snapshot')
  }
  const { last, taskSource } = data
  const task = sessionId && ['agent', 'user'].includes(taskSource) ? text(data.task) : null
  const targets = { session: sessionId || null, workspace: sessionId ? text(data.cwd) : null, task }
  const accounts = data.accounts.filter(a => text(a?.provider) && text(a.id))
  const labels = new Set(), duplicates = new Set()
  for (const account of accounts) {
    const key = JSON.stringify([account.provider, account.label])
    if (labels.has(key)) duplicates.add(key)
    labels.add(key)
  }
  return {
    targets, taskSource: task ? taskSource : null,
    last: sessionId && text(last?.provider) && text(last.accountId) && text(last.model) ? last : null,
    accounts: accounts.map(a => ({
      ...a, pooled: a.pooled === true,
      label: !text(a.label) ? a.id : duplicates.has(JSON.stringify([a.provider, a.label])) ? `${a.label} · ${a.id}` : a.label,
      windows: Array.isArray(a.windows) ? a.windows.filter(w => text(w?.label)) : [],
    })),
    rules: data.rules.filter(r => text(r?.provider) && text(r.accountId) && scopes.includes(r.scope)
      && text(r.value) && r.value === targets[r.scope]),
    pools: data.pools.filter(p => text(p?.provider) && text(p.model) && Number.isInteger(p.count) && p.count >= 0),
  }
}

export function routingClient(rpc, sessionId) {
  async function call(method, payload) {
    const response = await rpc.call('/api', method, payload)
    if (!response?.ok) throw new Error(response?.error?.message || 'Routing unavailable')
    return response.value
  }
  async function write(method, payload) {
    if (!sessionId || !(await call(method, payload))?.ok) throw new Error('Routing update failed')
  }
  return {
    async load() {
      return scopedRouting(await call('model-deck/routing', sessionId ? { sessionId } : {}), sessionId)
    },
    setRoute({ provider, scope, value, accountId }) {
      return write('model-deck/set-route', { provider, scope, value, accountId })
    },
    setTask(task) {
      return write('model-deck/set-task', { sessionId, task: task.trim() })
    },
  }
}

export function providerPlan(data, provider) {
  const accounts = data.accounts.filter(a => a.provider === provider)
  const options = accounts.filter(a => a.pooled)
  const rules = scopes.map(scope => data.rules.find(r => r.provider === provider && r.scope === scope))
  return { accounts, options, rules, priority: rules.find(Boolean), pools: data.pools.filter(p => p.provider === provider) }
}

export function poolFor(pools, current) {
  const provider = current?.provider === 'deck-codex' ? 'codex' : current?.provider
  return pools.find(p => p.provider === provider && p.model === current?.model)
}

export function percent(value) {
  return Number.isFinite(value) && value >= 0 && value <= 100 ? `${+value.toFixed(2)}%` : null
}

export function localTime(ms, locale) {
  if (!Number.isFinite(ms) || ms <= 0 || ms > 8.64e15) return null
  return new Date(ms).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })
}
