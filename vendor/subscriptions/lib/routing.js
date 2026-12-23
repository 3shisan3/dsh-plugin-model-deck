import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { isAbsolute, win32 } from 'node:path'
import { LlmError } from '@deepseek-ai/dsh-llm'

// Never serialize provider account keys (including workspace IDs and emails).
const idOf = (provider, account) => createHash('sha256').update(JSON.stringify([provider, account])).digest('hex').slice(0, 32)
const validId = id => typeof id === 'string' && /^[0-9a-f]{32}$/.test(id)
const validText = (s, limit) => typeof s === 'string' && s.length <= limit && !!s.trim() && !/[\x00-\x1f\x7f]/.test(s)
const validCount = n => Number.isSafeInteger(n) && n >= 0
const scopes = ['session', 'workspace', 'task']
const empty = () => ({ rules: [], tasks: [], usage: [] })
const workspace = value => /^[a-z]:[\\/]/i.test(value) || value.startsWith('\\\\')
  ? win32.normalize(value).replace(/\\$/, '').toLowerCase() : value
const same = (scope, a, b) => scope === 'workspace' ? workspace(a) === workspace(b) : a === b
function validRule({ scope, value, accountId, provider }, providers, clearing = false) {
  return providers.includes(provider) && scopes.includes(scope) && (validId(accountId) || clearing && accountId === '')
    && validText(value, scope === 'workspace' ? 4096 : 256)
    && (scope !== 'workspace' || isAbsolute(value) || win32.isAbsolute(value))
}

function load(path, providers) {
  try {
    const state = JSON.parse(readFileSync(path, 'utf8'))
    if (state.rules.every(rule => validRule(rule, providers))
      && state.tasks.every(t => validText(t.sessionId, 256) && validText(t.task, 80))
      && state.usage.every(u => providers.includes(u.provider) && validId(u.id) && validCount(u.requests)
        && [u.input, u.output, u.cached].every(n => n === null || validCount(n)))) return state
  } catch (error) {
    if (error.code === 'ENOENT') return empty()
  }
  // A corrupt policy must not silently turn a mandatory pin into automatic routing.
  throw new Error('Model Deck 订阅路由配置不可读，请检查 model-deck-routing.json。')
}

function summary(row) {
  const { input = null, output = null, cached = null, requests = 0 } = row ?? {}
  const hitRate = input > 0 && cached !== null ? Math.min(100, cached / input * 100) : null
  return { input, output, cached, requests, hitRate }
}

// DSH inputTokens excludes cache reads AND cache writes. A missing bucket
// must not show up as a measured zero or produce an inflated hit rate.
function accumulate(row, usage) {
  const read = usage?.cacheReadTokens
  const write = usage?.cacheWriteTokens ?? 0
  const input = usage?.inputTokens
  const total = [input, read ?? 0, write].every(validCount) ? input + (read ?? 0) + write : null
  for (const [field, value] of Object.entries({ input: total, output: usage?.outputTokens, cached: read })) {
    const sum = validCount(value) && row[field] !== null ? (row[field] ?? 0) + value : null
    row[field] = validCount(sum) ? sum : null
  }
  row.requests++
}

function quotaWindows(snapshot) {
  if (!snapshot || snapshot.stale || snapshot.refreshFailed) return []
  return (snapshot.windows ?? []).map(({ kind, usedPercent, resetsAt, scope }) => {
    const resetAt = Number.isFinite(resetsAt) && resetsAt > 0 ? resetsAt : null
    const remaining = Number.isFinite(usedPercent) && (!resetAt || resetAt > Date.now())
      ? Math.max(0, Math.min(100, 100 - usedPercent)) : null
    const label = kind === 'session' ? '5h' : kind === 'weekly' ? '7d' : '其他'
    return { label: validText(scope, 80) ? `${label} · ${scope}` : label, remaining, resetAt }
  })
}

export class RoutingInputError extends Error {}
export function pinError(code = 'NO_ADAPTER') {
  return new LlmError('手动指定的订阅账号不可用、额度不足或不支持该模型。请检查账号或清除规则；未切换账号。', code)
}

export class SubscriptionRouting {
  last = new Map()
  pending = Promise.resolve()

  constructor(options) {
    this.options = options
    this.state = load(options.path, options.providers)
  }

  // Serialize writes across concurrent calls. Never acknowledge an unsaved policy.
  update(change) {
    const job = this.pending.then(async () => {
      const draft = structuredClone(this.state)
      change(draft)
      await this.options.write(draft, this.options.path)
      this.state = draft
    })
    this.pending = job.catch(() => {})
    return job
  }

  context(sessionId) {
    const { ctx } = this.options
    const agent = sessionId ? ctx.get('agents')?.get(sessionId) : undefined
    // workspace-root/change moves the session without changing its original header.
    const session = agent?.session
    const cwd = session ? ctx.get('workingDirectory')?.get(session) ?? session.header?.cwd ?? null : null
    let name
    try {
      if (agent) name = ctx.get('subagents')?.namesOf(agent)?.self
    } catch { /* no live collaboration tree */ }
    // DSH namesOf falls back to the session id; lead is shared by all roots.
    const named = validText(name, 256) && name !== 'lead' && name !== sessionId
    const task = named ? name : this.state.tasks.find(t => t.sessionId === sessionId)?.task ?? null
    return { cwd, task, taskSource: named ? 'agent' : task ? 'user' : null }
  }

  // prepareCall has no session identity. Only bind a rule at stream time.
  pin({ provider, sessionId }) {
    if (!sessionId || !this.state.rules.length) return
    // Session scope is the only active pin level. Legacy workspace/task rules
    // remain readable and writable for compatibility, but never override it.
    const rule = this.state.rules.find(r => r.provider === provider && r.scope === 'session' && r.value === sessionId)
    if (rule) return account => idOf(provider, account) === rule.accountId
  }

  async success({ provider, account, model, sessionId, usage, at }) {
    const id = idOf(provider, account)
    if (sessionId) {
      this.last.delete(sessionId)
      this.last.set(sessionId, { provider, accountId: id, model, at })
      if (this.last.size > 1000) this.last.delete(this.last.keys().next().value)
    }
    await this.update(state => {
      let row = state.usage.find(u => u.id === id)
      if (!row) {
        row = { provider, id, requests: 0 }
        state.usage.push(row)
      }
      accumulate(row, usage)
    }).catch(() => this.options.warn('订阅账号统计写入失败。'))
  }

  async clear(provider) {
    const matches = row => provider === 'all' || row.provider === provider
    for (const [key, row] of this.last) if (matches(row)) this.last.delete(key)
    await this.pending
    if (this.state.usage.some(matches)) await this.update(state => { state.usage = state.usage.filter(row => !matches(row)) })
  }

  async accounts(provider, details) {
    const { tokens, preferences, quota, automatic } = this.options
    const list = await tokens.get(provider)?.list() ?? []
    const settings = preferences.get(provider).accounts
    return Promise.all(list.map(async ({ key, session }, i) => {
      const id = idOf(provider, key)
      const pref = settings && Object.hasOwn(settings, key) ? settings[key] : undefined
      const allowed = pref?.poolEnabled !== false && pref?.poolModels?.length !== 0
      if (!details) return { id, allowed }
      const hint = provider === 'codex' ? this.options.workspaceHint(session) : null
      const label = pref?.alias || `${provider} #${i + 1} · ${hint || id.slice(0, 6)}`
      const snapshot = await quota()?.displaySnapshotFor(provider, key).catch(() => undefined)
      return { id, provider, label, pooled: automatic && allowed, windows: quotaWindows(snapshot) }
    }))
  }

  async snapshot(sessionId) {
    const { tokens, pool } = this.options
    const [groups, definitions] = await Promise.all([
      Promise.all([...tokens.keys()].map(provider => this.accounts(provider, true))),
      pool()?.pools(),
    ])
    await this.pending
    const knownIds = new Map()
    for (const account of groups.flat()) {
      if (!knownIds.has(account.provider)) knownIds.set(account.provider, new Set())
      knownIds.get(account.provider).add(account.id)
    }
    // Tier members may omit the account to mean the provider's default login.
    const defaultKeys = new Map()
    for (const [, definition] of definitions ?? []) {
      for (const member of definition.members) {
        if (member.provider && (typeof member.account !== 'string' || !member.account) && !defaultKeys.has(member.provider)) {
          defaultKeys.set(member.provider, null)
        }
      }
    }
    for (const provider of defaultKeys.keys()) {
      const list = await tokens.get(provider)?.list() ?? []
      defaultKeys.set(provider, list[0]?.key ?? null)
    }
    const pools = []
    for (const [key, definition] of definitions ?? []) {
      const provider = key.split('/')[0]
      const model = key.slice(provider.length + 1)
      const known = knownIds.get(provider)
      const ids = []
      const seen = new Set()
      for (const member of definition.members) {
        if (member.provider !== provider || member.model !== model) continue
        const account = typeof member.account === 'string' && member.account ? member.account : defaultKeys.get(provider)
        if (typeof account !== 'string' || !account) continue
        const id = idOf(provider, account)
        if (!known?.has(id) || seen.has(id)) continue
        seen.add(id)
        ids.push(id)
      }
      if (ids.length) pools.push({ provider, model, count: ids.length, accountIds: ids })
    }
    const context = this.context(sessionId)
    const rules = this.state.rules.map(({ provider, scope, value, accountId }) => ({
      provider, scope, accountId,
      value: scope === 'workspace' && context.cwd && same(scope, context.cwd, value) ? context.cwd : value,
    }))
    const accounts = groups.flat().map(account => ({
      ...account, usage: summary(this.state.usage.find(row => row.id === account.id)),
    }))
    return { ...context, accounts, last: this.last.get(sessionId) ?? null, rules, pools }
  }

  async dispatch(endpoint, payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new RoutingInputError('无效的路由参数。')
    const { sessionId, task, scope, value, accountId, provider } = payload
    if (endpoint === 'routing' && (sessionId === undefined || validText(sessionId, 256))) return this.snapshot(sessionId)
    if (endpoint === 'set-task' && validText(sessionId, 256) && (task === '' || validText(task, 80))) {
      if (task && this.context(sessionId).taskSource === 'agent') throw new RoutingInputError('此任务已由 Agent 名称标识。')
      await this.update(state => {
        state.tasks = state.tasks.filter(t => t.sessionId !== sessionId)
        if (task) state.tasks.push({ sessionId, task: task.trim() })
      })
    } else if (endpoint === 'set-route' && validRule(payload, this.options.providers, true)) {
      if (accountId && !(await this.accounts(provider, false)).some(a => a.id === accountId && a.allowed)) {
        throw new RoutingInputError('指定账号未授权、不属于此服务商或未启用。')
      }
      await this.update(state => {
        state.rules = state.rules.filter(r => r.provider !== provider || r.scope !== scope || !same(scope, value, r.value))
        if (accountId) state.rules.push({ provider, scope, value, accountId })
      })
    } else throw new RoutingInputError('路由参数、工作区或任务标识无效。')
    return { ok: true }
  }
}
