import { createSubscriptionContext } from './quota-ui.js'

export function mountSubscriptions(ctx, { getMode, modelDeck, loadSubscriptions, wrapBadge, wrapPage }) {
  let mounted, pending, timer, error = null
  let disposed = false
  const listeners = new Set()
  function report(message) {
    error = message
    for (const listener of listeners) listener()
  }
  async function start() {
    let candidate
    try {
      if (getMode) {
        let state
        try { state = await getMode() } catch (cause) {
          // Older hosts/mocks do not implement subscriptions-mode; preserve the
          // legacy embedded mount flow unless this is an explicit conflict.
          if (cause?.status === 'external-conflict' || /external-conflict/i.test(cause?.message || '')) throw cause
          state = null
        }
        if (disposed) return
        // Undefined/legacy responses mean the host has no mode RPC; continue
        // mounting the embedded client for backwards compatibility.
        if (state && (state.mode === 'external' || state.mode === 'conflict' || state.status === 'external-conflict')) {
          throw Object.assign(Error(state.mode || 'external-conflict'), { status: 'external-conflict' })
        }
        if (state && state.mode !== 'embedded') throw Error(state.mode || 'unavailable')
      }
      // Probe only after mode detection; blocked modes never touch providers.
      if (disposed) return
      await modelDeck.listProviderVisibility()
      if (disposed) return
      candidate = createSubscriptionContext(ctx, { modelDeck, wrapBadge, wrapPage,
        onRouteUnavailable(delay) {
          clearTimeout(timer)
          timer = setTimeout(() => candidate.resetRoute({ keepBackoff: true }), delay)
        },
      })
      loadSubscriptions().apply(candidate.ctx)
      mounted = candidate
      report(null)
    } catch (cause) {
      clearTimeout(timer)
      candidate?.dispose()
      if (!disposed) report(`订阅未加载：${cause?.message || '请检查插件是否冲突。'}`)
    }
  }
  function retry() {
    if (!disposed && !mounted) pending ??= start().finally(() => { pending = null })
    return pending
  }
  function dispose() {
    disposed = true
    clearTimeout(timer)
    mounted?.dispose()
    listeners.clear()
  }
  ctx.effect(() => dispose)
  return { ready: retry(), retry, dispose, getError: () => error,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
  }
}
