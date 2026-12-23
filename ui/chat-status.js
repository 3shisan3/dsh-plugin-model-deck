import { isValidNativeReceipt, normalizeNativeSnapshot } from './native-session.js'

// Poll the read-only native status for the mounted main-chat session. One
// request at a time; abort and clear the timer when the session changes.
export function createNativeStatusWatcher({ sessionId, rpc, onChange, intervalMs = 2000, timers = globalThis }) {
  let disposed = false, timer = null, inflight = null, snapshot = undefined

  async function refresh() {
    if (disposed || !sessionId || typeof rpc?.call !== 'function' || inflight) return false
    const controller = new AbortController()
    inflight = controller
    try {
      const result = await rpc.call('/model-deck', 'native',
        { sessionId, provider: 'codex', action: 'status' }, controller.signal)
      if (disposed) return false
      let next = null
      if (result?.ok === true) {
        try { next = normalizeNativeSnapshot(result.value, sessionId) } catch { next = null }
      }
      snapshot = next
      onChange?.(next)
      return true
    } catch {
      if (!disposed) {
        snapshot = null
        onChange?.(null)
      }
      return false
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

function dshSource(last, t) {
  if (!last.provider || last.provider === 'codex' || last.provider === 'deck-codex') return t('statusDshPool')
  return t('statusDshProvider', { provider: last.provider || 'DSH' })
}

// Derive the single compact main-chat status from the persisted switch (enabled)
// and the in-memory last receipt. Returns null when neither needs attention.
export function describeChatStatus({ snapshot, model, t }) {
  if (!snapshot) return null
  const enabled = snapshot.enabled === true
  const last = isValidNativeReceipt(snapshot.last) ? snapshot.last : null
  if (!enabled && last?.kind !== 'native') return null
  const openHint = t('statusOpenHint')
  const build = (kind, tone, text, reason) => ({
    kind, tone, text,
    title: reason ? `${text} · ${reason} · ${openHint}` : `${text} · ${openHint}`,
  })
  const reason = (last?.kind === 'native' || last?.kind === 'dsh') && (last.outcome === 'error' || last.outcome === 'aborted')
    ? last.errorReason : undefined

  if (snapshot.running || (last?.kind === 'native' && last.outcome === 'running')) {
    return build('running', 'running', t('statusNativeRunning'))
  }

  if (enabled) {
    const provider = model?.provider
    if (provider === 'codex') {
      if (!last) {
        return snapshot.bound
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
    if (provider === 'deck-codex') return build('legacy-alias', 'warn', t('statusNativeAlias'))
    if (!model || !provider) return build('no-model', 'warn', t('statusNativeNoModel'))
    return build('other-model', 'warn', t('statusNativeWrongModel'))
  }

  if (last.outcome === 'ok') return build('closed-ok', 'warn', t('statusNativeClosedOk'))
  if (last.outcome === 'error') return build('closed-error', 'error', t('statusNativeClosedError'), reason)
  return build('closed-aborted', 'warn', t('statusNativeClosedAborted'), reason)
}
