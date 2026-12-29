import { normalizeNativeSnapshot } from './native-session.js'
import { percent, poolFor, scopedRouting } from './routing.js'

export function routeProviderOf(provider) {
  return provider === 'deck-codex' ? 'codex' : (typeof provider === 'string' && provider ? provider : null)
}

export function findSessionRule(data, sessionId, provider) {
  const target = routeProviderOf(provider)
  if (!target || !sessionId || !Array.isArray(data?.rules)) return null
  return data.rules.find(rule => rule && rule.provider === target && rule.scope === 'session'
    && rule.value === sessionId && typeof rule.accountId === 'string' && rule.accountId) || null
}

export function quotaHint(account) {
  const list = Array.isArray(account?.windows) ? account.windows : []
  const window = list.find(item => item && typeof item.label === 'string' && percent(item.remaining))
  return window ? `${window.label} ${percent(window.remaining)}` : null
}

export function sessionSourceState({ data, sessionId, model, native } = {}) {
  const provider = typeof model?.provider === 'string' && model.provider ? model.provider : null
  const modelId = typeof model?.model === 'string' && model.model ? model.model : null
  const routeProvider = routeProviderOf(provider)
  const pool = provider && modelId ? poolFor(data?.pools, { provider, model: modelId }) : undefined
  const poolAccountIds = Array.isArray(pool?.accountIds)
    ? [...new Set(pool.accountIds.filter(id => typeof id === 'string' && id))]
    : []
  const rule = findSessionRule(data, sessionId, provider)
  const lockedAccountId = rule?.accountId || ''
  const accountMap = new Map()
  for (const account of Array.isArray(data?.accounts) ? data.accounts : []) {
    if (account && account.provider === routeProvider && typeof account.id === 'string') accountMap.set(account.id, account)
  }
  const poolAccounts = poolAccountIds.map(id => accountMap.get(id)).filter(Boolean)
  const lockedAccount = lockedAccountId ? accountMap.get(lockedAccountId) || null : null
  const lockedInPool = !!lockedAccountId && poolAccountIds.includes(lockedAccountId)
  const lockedStale = !!lockedAccountId && (!lockedInPool || !lockedAccount || lockedAccount.pooled === false)
  const nativeAvailable = provider === 'codex'
  const nativeEnabled = nativeAvailable && native?.enabled === true
  const accounts = poolAccounts.filter(account => account.pooled !== false)
  const selection = nativeEnabled ? 'native' : lockedAccountId ? (lockedStale ? 'stale' : 'locked') : 'auto'
  const visible = !!provider && !!modelId
    && (poolAccountIds.length > 0 || !!lockedAccountId || nativeEnabled || nativeAvailable)
  return {
    provider, modelId, routeProvider, pool, poolAccountIds, accounts, accountMap,
    rule, lockedAccountId, lockedAccount, lockedStale,
    nativeAvailable, nativeEnabled, selection, visible,
  }
}

export function sessionSourceValue(state, t) {
  if (state.selection === 'native') return t('sourceValueNative')
  if (state.lockedAccountId) return state.lockedAccount?.label || t('sourceAccountGone')
  return t('sourceValueAuto')
}

// Load the routing snapshot and, for Codex, the session's native snapshot.
// The caller owns the AbortController; a failed part fails the whole load so
// the pane can report it instead of offering a wrong source.
export async function fetchSessionSource({ rpc, sessionId, provider, signal }) {
  if (!rpc || typeof rpc.call !== 'function' || !sessionId) throw new Error('Session source unavailable')
  const routingRequest = Promise.resolve().then(() =>
    rpc.call('/api', 'model-deck/routing', { sessionId }, signal))
  const nativeRequest = provider === 'codex'
    ? Promise.resolve().then(async () => {
      const status = await rpc.call('/model-deck', 'native', { sessionId, provider: 'codex', action: 'status' }, signal)
      return { status }
    })
    : Promise.resolve(null)
  const [routingResult, nativeResult] = await Promise.all([routingRequest, nativeRequest])
  if (signal?.aborted) throw new Error('Session source unavailable')
  if (routingResult?.ok !== true) throw new Error(routingResult?.error?.message || 'Routing unavailable')
  const data = scopedRouting(routingResult.value, sessionId)
  let native = null
  if (provider === 'codex') {
    if (nativeResult.status?.ok !== true) throw new Error(nativeResult.status?.error?.message || 'Native unavailable')
    native = normalizeNativeSnapshot(nativeResult.status.value, sessionId)
    if (nativeResult.status.value?.preflight && typeof nativeResult.status.value.preflight === 'object') {
      native.preflight = nativeResult.status.value.preflight
    }
  }
  return { data, native }
}
