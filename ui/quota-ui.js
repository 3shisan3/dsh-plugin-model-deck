const dock = 'conversation.composer.dock'
const AUTH_CHANNEL = '/api'
const AUTH_PREFIX = 'subscriptions-auth.'
const SUBSCRIPTION_PROVIDERS = new Set(['codex', 'claude', 'grok', 'copilot', 'google-ai-ultra'])
const UNLOADED_MESSAGE = '订阅额度暂不可用'
const FAILED_MESSAGE = '额度读取失败'
const DEFAULT_RETRY_BASE_MS = 2000
const DEFAULT_RETRY_MAX_MS = 30000

function toDisposer(handle) {
  if (typeof handle === 'function') return () => handle()
  if (handle && typeof handle.dispose === 'function') return () => handle.dispose()
  return null
}

function isSubscriptionsAuthCall(channel, endpoint) {
  return channel === AUTH_CHANNEL && typeof endpoint === 'string' && endpoint.startsWith(AUTH_PREFIX)
}

export function isUnloadedRouteError(error) {
  if (!error) return false
  if (typeof error === 'object') {
    if (error.status === 404 || error.code === 'NOT_FOUND' || error.code === 'not-found') return true
  }
  const text = typeof error === 'string' ? error : (error.message || String(error))
  return /\b404\b|not\s+found|unmounted|unknown\s+\/subscriptions-auth/i.test(text)
}

function createBadgeState() {
  let hasSucceeded = false
  let matchedSubscription = false
  let snapshot = { degraded: false, showFallback: false, label: '', reason: '', routeUnloaded: false }
  const listeners = new Set()

  function publish(next) {
    const showFallback = next.degraded && matchedSubscription && !hasSucceeded
    if (
      snapshot.degraded === next.degraded
      && snapshot.showFallback === showFallback
      && snapshot.label === next.label
      && snapshot.reason === next.reason
      && snapshot.routeUnloaded === next.routeUnloaded
    ) return
    snapshot = { ...next, showFallback }
    for (const listener of listeners) {
      try { listener(snapshot) } catch {}
    }
  }

  return {
    get: () => snapshot,
    subscribe(listener) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    setProvider(provider) {
      matchedSubscription = Boolean(provider && SUBSCRIPTION_PROVIDERS.has(provider))
      publish(snapshot)
    },
    succeed() {
      hasSucceeded = true
      publish({ degraded: false, label: '', reason: '', routeUnloaded: false })
    },
    fail(reason, unloaded = false) {
      publish({
        degraded: true,
        label: unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE,
        reason: reason || (unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE),
        routeUnloaded: Boolean(unloaded),
      })
    },
    clearUnloaded() {
      if (!snapshot.routeUnloaded) return
      publish({ ...snapshot, routeUnloaded: false })
    },
    dispose() {
      listeners.clear()
    },
  }
}

function wrapEffectCall(target, fn, rest, isDisposed, track, skip) {
  if (isDisposed() || typeof target?.effect !== 'function') return skip()
  let innerCleanup
  let innerCleaned = false
  const runInner = () => {
    if (innerCleaned) return
    innerCleaned = true
    if (typeof innerCleanup === 'function') return innerCleanup()
  }
  const handle = target.effect(() => {
    if (isDisposed()) return
    const result = fn()
    if (typeof result === 'function') {
      innerCleanup = result
      return runInner
    }
    return result
  }, ...rest)
  return track(handle ?? runInner)
}

// Adapt the private client and track every registered slot, effect, and inject
// fiber so failed registrations can unmount cleanly without leaking duplicates.
export function createSubscriptionContext(ctx, options = {}) {
  const skip = () => () => {}
  const now = typeof options.now === 'function' ? options.now : Date.now
  const retryBaseMs = typeof options.retryBaseMs === 'number' && options.retryBaseMs >= 0
    ? options.retryBaseMs
    : DEFAULT_RETRY_BASE_MS
  const retryMaxMs = typeof options.retryMaxMs === 'number' && options.retryMaxMs >= retryBaseMs
    ? options.retryMaxMs
    : Math.max(DEFAULT_RETRY_MAX_MS, retryBaseMs)
  let disposed = false
  const disposers = new Set()
  const badgeState = createBadgeState()
  const wrappedRpcs = new WeakMap()
  const wrappedDirectories = new WeakMap()
  let consecutive404s = options.routeAvailable === false ? 1 : 0
  let retryAt = options.routeAvailable === false ? now() + retryBaseMs : 0

  function normalizeCodexSelection(state) {
    if (!state || state.current?.provider !== 'deck-codex') return state
    return { ...state, current: { ...state.current, provider: 'codex' } }
  }

  function wrapModelDirectory(dir) {
    if (!dir || typeof dir !== 'object') return dir
    return new Proxy(dir, {
      get(target, prop) {
        if (prop === 'load' && typeof target.load === 'function') {
          return async (...args) => normalizeCodexSelection(await target.load(...args))
        }
        if (prop === 'store' && target.store && typeof target.store.getSnapshot === 'function') {
          return new Proxy(target.store, {
            get(sTarget, sProp) {
              if (sProp === 'getSnapshot') {
                return (...args) => normalizeCodexSelection(sTarget.getSnapshot(...args))
              }
              const sVal = Reflect.get(sTarget, sProp, sTarget)
              return typeof sVal === 'function' ? sVal.bind(sTarget) : sVal
            },
          })
        }
        const value = Reflect.get(target, prop, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
  }

  function wrapModelDirectories(directories) {
    if (!directories || typeof directories.directoryFor !== 'function') return directories
    const existing = wrappedDirectories.get(directories)
    if (existing) return existing
    const wrapped = new Proxy(directories, {
      get(target, prop) {
        if (prop === 'directoryFor') {
          return (...args) => wrapModelDirectory(target.directoryFor(...args))
        }
        const value = Reflect.get(target, prop, target)
        return typeof value === 'function' ? value.bind(target) : value
      },
    })
    wrappedDirectories.set(directories, wrapped)
    return wrapped
  }

  function isCircuitOpen() {
    return retryAt > 0 && now() < retryAt
  }

  function clearCircuit() {
    consecutive404s = 0
    retryAt = 0
  }

  function tripCircuit(detail) {
    const alreadyOpen = isCircuitOpen()
    let delay = 0
    if (!alreadyOpen) {
      consecutive404s = Math.min(consecutive404s + 1, 10)
      delay = Math.min(retryMaxMs, retryBaseMs * (2 ** (consecutive404s - 1)))
      retryAt = now() + delay
    }
    badgeState.fail(detail || UNLOADED_MESSAGE, true)
    if (!alreadyOpen && !disposed) options.onRouteUnavailable?.(delay)
  }

  function resetRoute({ keepBackoff = false } = {}) {
    if (disposed) return
    retryAt = 0
    if (!keepBackoff) consecutive404s = 0
    badgeState.clearUnloaded()
  }

  function track(handle) {
    const fn = toDisposer(handle)
    if (!fn) return skip()
    if (disposed) {
      try { fn() } catch {}
      return skip()
    }
    let done = false
    const release = () => {
      if (done) return
      done = true
      disposers.delete(release)
      return fn()
    }
    disposers.add(release)
    return release
  }

  function wrapBadgeRpc(baseRpc) {
    if (!baseRpc || typeof baseRpc.call !== 'function') return baseRpc
    const existing = wrappedRpcs.get(baseRpc)
    if (existing) return existing
    const wrapped = {
      ...baseRpc,
      async call(channel, endpoint, ...rest) {
        if (!isSubscriptionsAuthCall(channel, endpoint)) {
          return baseRpc.call(channel, endpoint, ...rest)
        }
        if (disposed) {
          return { ok: false, error: { code: 'unavailable', message: UNLOADED_MESSAGE, details: {} } }
        }
        if (isCircuitOpen()) {
          badgeState.fail(UNLOADED_MESSAGE, true)
          return { ok: false, error: { code: 'unavailable', message: UNLOADED_MESSAGE, details: {} } }
        }
        try {
          const result = await baseRpc.call(channel, endpoint, ...rest)
          if (result && result.ok === false) {
            const err = result.error
            if (isUnloadedRouteError(err)) {
              tripCircuit(err?.message || UNLOADED_MESSAGE)
              return { ok: false, error: { code: 'unavailable', message: UNLOADED_MESSAGE, details: {} } }
            }
            clearCircuit()
            badgeState.fail(err?.message || FAILED_MESSAGE, false)
            return result
          }
          if (result && result.ok === true) {
            clearCircuit()
            badgeState.succeed()
          }
          return result
        } catch (error) {
          const unloaded = isUnloadedRouteError(error)
          const msg = unloaded ? UNLOADED_MESSAGE : FAILED_MESSAGE
          const detail = error instanceof Error && error.message ? `${msg}：${error.message}` : msg
          if (unloaded) {
            tripCircuit(detail)
          } else {
            clearCircuit()
            badgeState.fail(detail, false)
          }
          return { ok: false, error: { code: 'unavailable', message: msg, details: {} } }
        }
      },
    }
    wrappedRpcs.set(baseRpc, wrapped)
    return wrapped
  }

  const slots = {
    inject(name, setup) {
      if (disposed) return skip()
      return track(ctx.slots.inject(name, () => (disposed ? skip() : setup())))
    },
    register(spec, component) {
      if (disposed) return skip()
      if (spec.name === 'main' && spec.key === 'subscriptions' && options.wrapPage) {
        return track(ctx.slots.register(spec, options.wrapPage(component)))
      }
      if (spec.name !== dock || spec.id !== 'subscription-usage') {
        return track(ctx.slots.register(spec, component))
      }
      const wrappedComponent = typeof options.wrapBadge === 'function'
        ? options.wrapBadge(component, badgeState)
        : component
      return track(ctx.slots.register({
        ...spec,
        inject(sessionId) {
          let props
          try {
            props = typeof spec.inject === 'function' ? spec.inject(sessionId) : {}
          } catch {
            props = {}
          }
          const baseCurrentModel = props?.currentModel
          const hasRpc = props && Object.hasOwn(props, 'rpc')
          const safeRpc = hasRpc ? wrapBadgeRpc(props.rpc) : undefined
          return {
            ...props,
            ...(hasRpc ? { rpc: safeRpc } : {}),
            async currentModel() {
              if (disposed || typeof baseCurrentModel !== 'function') return undefined
              let model
              try {
                model = await baseCurrentModel()
              } catch {
                return undefined
              }
              const resolved = model?.provider === 'deck-codex' ? { ...model, provider: 'codex' } : model
              if (resolved !== undefined) badgeState.setProvider(resolved?.provider)
              return resolved
            },
          }
        },
      }, wrappedComponent))
    },
  }

  const adapted = {
    slots,
    locale: ctx.locale,
    get: key => {
      // The Model Deck manage bridge is injected here instead of letting the
      // upstream client reach for `fetch` on its own.
      if (key === 'modelDeck') return options.modelDeck
      const value = ctx.get?.(key)
      return key === 'modelDirectories' ? wrapModelDirectories(value) : value
    },
    effect: (fn, ...args) => wrapEffectCall(ctx, fn, args, () => disposed, track, skip),
    inject: (deps, callback, ...rest) => {
      if (disposed || typeof ctx.inject !== 'function') return skip()
      const handle = ctx.inject(deps, (scope, ...cbRest) => {
        if (disposed || typeof callback !== 'function') return
        const wrappedScope = scope && typeof scope === 'object'
          ? new Proxy(scope, {
            get(target, prop) {
              if (prop === 'effect') {
                return (fn, ...eArgs) => wrapEffectCall(target, fn, eArgs, () => disposed, track, skip)
              }
              const value = Reflect.get(target, prop, target)
              return typeof value === 'function' ? value.bind(target) : value
            },
          })
          : scope
        return callback(wrappedScope, ...cbRest)
      }, ...rest)
      return track(handle)
    },
  }

  function dispose() {
    if (disposed) return
    disposed = true
    const list = [...disposers].reverse()
    disposers.clear()
    for (const release of list) {
      try { release() } catch {}
    }
    badgeState.dispose()
  }

  return { ctx: adapted, dispose, badgeState, resetRoute }
}

// Backwards-compatible wrapper returning only the adapted context.
export function subscriptionContext(ctx, options) {
  return createSubscriptionContext(ctx, options).ctx
}
