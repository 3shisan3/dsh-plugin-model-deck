import { isValidNativeReceipt, normalizeNativeSnapshot } from './native-session.js'
import { poolFor, scopedRouting } from './routing.js'

// Poll the read-only native status and the session routing snapshot for the
// mounted main-chat session in the same round. One request pair at a time;
// abort both and clear the timer when the session changes or the view closes.
export function createChatStatusWatcher({ sessionId, rpc, onChange, intervalMs = 2000, timers = globalThis }) {
  let disposed = false, timer = null, inflight = null, snapshot = null, signature = null

  async function refresh() {
    if (disposed || !sessionId || typeof rpc?.call !== 'function' || inflight) return false
    const controller = new AbortController()
    inflight = controller
    try {
      const [nativeResult, routingResult] = await Promise.all([
        Promise.resolve().then(() => rpc.call('/model-deck', 'native',
          { sessionId, provider: 'codex', action: 'status' }, controller.signal)).catch(() => null),
        Promise.resolve().then(() => rpc.call('/api', 'model-deck/routing',
          { sessionId }, controller.signal)).catch(() => null),
      ])
      if (disposed || controller.signal.aborted) return false
      let native = null
      if (nativeResult?.ok === true) {
        try { native = normalizeNativeSnapshot(nativeResult.value, sessionId) } catch { native = null }
      }
      let routing = null
      if (routingResult?.ok === true) {
        try { routing = scopedRouting(routingResult.value, sessionId) } catch { routing = null }
      }
      const next = { native, routing }
      const nextSignature = signatureOf(next)
      if (nextSignature !== signature) {
        signature = nextSignature
        snapshot = next
        try { onChange?.(next) } catch {}
      }
      return true
    } finally {
      if (inflight === controller) inflight = null
    }
  }

  if (sessionId && typeof rpc?.call === 'function') {
    timer = timers.setInterval(() => { void refresh() }, intervalMs)
    void refresh()
  }
  return {
    refresh,
    getSnapshot: () => snapshot,
    dispose() {
      if (disposed) return
      disposed = true
      if (timer !== null) timers.clearInterval(timer)
      timer = null
      inflight?.abort()
      inflight = null
    },
  }
}

function signatureOf({ native, routing }) {
  const nativePart = native
    ? JSON.stringify([native.enabled, native.bound, native.running, native.last ?? null])
    : 'null'
  const routingPart = routing
    ? JSON.stringify({
      accounts: routing.accounts.map(account => [account.id, account.provider, account.label, account.pooled,
        Array.isArray(account.windows) ? account.windows.map(w => [w.label, w.remaining ?? null]) : []]),
      rules: routing.rules.map(rule => [rule.provider, rule.scope, rule.value, rule.accountId]),
      pools: routing.pools.map(pool => [pool.provider, pool.model, pool.count, pool.accountIds ?? []]),
    })
    : 'null'
  return `${nativePart}|${routingPart}`
}

function dshSource(last, t) {
  if (!last.provider || last.provider === 'codex' || last.provider === 'deck-codex') return t('statusDshPool')
  return t('statusDshProvider', { provider: last.provider || 'DSH' })
}

// Derive the single compact main-chat status from the persisted switch, the
// in-memory last receipt and the session's account lock. Returns null when
// nothing non-default or factual needs to be shown.
export function describeChatStatus({ snapshot, model, t }) {
  if (!snapshot) return null
  const native = snapshot.native ?? (typeof snapshot.enabled === 'boolean' ? snapshot : null)
  const routing = snapshot.routing ?? null
  const provider = model?.provider
  const routeProvider = provider === 'deck-codex' ? 'codex' : provider
  const codex = provider === 'codex'
  const alias = provider === 'deck-codex'
  const build = (kind, tone, text, reason) => ({
    kind, tone, text,
    title: reason ? `${text} · ${reason} · ${t('statusSourceHint')}` : `${text} · ${t('statusSourceHint')}`,
  })
  const last = native && isValidNativeReceipt(native.last) ? native.last : null
  const enabled = native?.enabled === true
  const reason = (last?.kind === 'native' || last?.kind === 'dsh')
    && (last.outcome === 'error' || last.outcome === 'aborted') ? last.errorReason : undefined

  const rules = Array.isArray(routing?.rules) ? routing.rules : []
  const rule = routeProvider
    ? rules.find(row => row && row.provider === routeProvider && row.scope === 'session'
      && typeof row.accountId === 'string' && row.accountId)
    : null
  const lockedAccountId = rule?.accountId || ''
  const account = lockedAccountId
    ? (Array.isArray(routing?.accounts) ? routing.accounts : [])
      .find(row => row.provider === routeProvider && row.id === lockedAccountId) || null
    : null
  const pool = routing && model ? poolFor(routing.pools, model) : undefined
  const poolIds = Array.isArray(pool?.accountIds) ? pool.accountIds : []
  const lockedStale = !!lockedAccountId
    && (!account || account.pooled === false || !poolIds.includes(lockedAccountId))
  const lockedView = () => {
    if (!lockedAccountId) return null
    const label = account?.label || t('sourceAccountGone')
    return lockedStale
      ? build('locked-stale', 'warn', t('statusSessionLockedStale', { label }))
      : build('locked', 'info', t('statusSessionLocked', { label }))
  }

  if (codex) {
    if (!native) return lockedView()
    if (native.running || (last?.kind === 'native' && last.outcome === 'running')) {
      return build('running', 'running', t('statusNativeRunning'))
    }
    if (enabled) {
      if (!last) {
        return native.bound
          ? build('pending-bound', 'info', t('statusNativePendingBound'))
          : build('pending', 'info', t('statusNativePending'))
      }
      if (last.kind === 'dsh') {
        if (last.outcome === 'running') return build('dsh-running', 'running', t('statusDshRunning'))
        if (last.outcome === 'error') return build('dsh-error', 'error', t('statusDshError'), reason)
        if (last.outcome === 'aborted') return build('dsh-aborted', 'warn', t('statusDshAborted'), reason)
        return build('pending-dsh', 'info', t('statusNativePendingDsh', { source: dshSource(last, t) }))
      }
      if (last.outcome === 'ok') return build('native-ok', 'ok', t('statusNativeOk'))
      if (last.outcome === 'error') return build('native-error', 'error', t('statusNativeError'), reason)
      if (last.outcome === 'aborted') return build('native-aborted', 'warn', t('statusNativeAborted'), reason)
    }
    if (lockedAccountId) return lockedView()
    if (last?.kind === 'native') {
      if (last.outcome === 'ok') return build('closed-ok', 'warn', t('statusNativeClosedOk'))
      if (last.outcome === 'error') return build('closed-error', 'error', t('statusNativeClosedError'), reason)
      return build('closed-aborted', 'warn', t('statusNativeClosedAborted'), reason)
    }
    return null
  }

  if (alias) {
    if (enabled) {
      if (native?.running || (last?.kind === 'native' && last.outcome === 'running')) {
        return build('running', 'running', t('statusNativeRunning'))
      }
      return build('legacy-alias', 'warn', t('statusNativeAlias'))
    }
    if (lockedAccountId) return lockedView()
    if (last?.kind === 'native') {
      if (last.outcome === 'ok') return build('closed-ok', 'warn', t('statusNativeClosedOk'))
      if (last.outcome === 'error') return build('closed-error', 'error', t('statusNativeClosedError'), reason)
      return build('closed-aborted', 'warn', t('statusNativeClosedAborted'), reason)
    }
    return null
  }

  // Native mode belongs to Codex sessions only; other providers show their own lock.
  return lockedView()
}
