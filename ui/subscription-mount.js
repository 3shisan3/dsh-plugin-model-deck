import { createSubscriptionContext } from './quota-ui.js'

export function mountSubscriptions(ctx, { modelDeck, loadSubscriptions, wrapBadge, wrapPage }) {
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
      // The host refuses this read if another plugin owns the providers.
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
