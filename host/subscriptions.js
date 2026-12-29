import { LlmAdapter, LlmError } from '@deepseek-ai/dsh-llm'
import { InputError } from './store.js'

const ids = ['codex','claude','grok','copilot','google-ai-ultra']
const alias = 'deck-codex'
const key = id => `model-deck/${id}-visibility`
const providerVisibilityKey = 'model-deck/provider-visibility'
const normalizeProvider = id => id === alias ? 'codex' : id
// Keep the legacy remediation text as a compatibility suffix, while the leading
// wording remains neutral about which external component owns the route.
const legacyConflictHint = '请停用 dsh-plugin-subscriptions 后重载 Model Deck'
const conflictMessage = taken => {
  const providers = taken.join('、')
  return `订阅路由已被占用（${providers}），请使用现有独立入口，或确认路由归属后重载 Model Deck。兼容提示：检测到其他插件占用订阅路由（${providers}），${legacyConflictHint}`
}
const authConflictMessage = detail => `订阅认证路由已被占用（${detail}），请使用现有独立入口，或确认路由归属后重载 Model Deck。兼容提示：检测到其他插件占用订阅认证路由（${detail}），${legacyConflictHint}`

// Bind directly to the account-aware adapter. Never dispatch via a second LLM call.
class Route extends LlmAdapter {
  constructor(source, lookup, hidden, { hideCatalog = false, aliasName } = {}) {
    super()
    Object.assign(this,{source,lookup,hidden,hideCatalog,aliasName})
  }
  get adapter() {
    const adapter = this.lookup(this.source)
    if (!adapter) throw new LlmError(`Subscription provider ${this.source} unavailable`,'NO_ADAPTER')
    return adapter
  }
  requireAdapter() {
    const adapter = this.lookup(this.source)
    if (!adapter) throw new LlmError(`Subscription provider ${this.source} unavailable`,'NO_ADAPTER')
    return adapter
  }
  providerInfo(id) {
    if (id === alias) return { id, name: this.aliasName || 'Codex · Model Deck' }
    return this.adapter.providerInfo?.(id) ?? { id, name: id }
  }
  providerRetryPolicy() { return this.lookup(this.source)?.providerRetryPolicy?.(this.source) }
  imageRequestPricing(_, model) { return this.lookup(this.source)?.imageRequestPricing?.(this.source, model) }
  imageRequestTarget(_, ...args) {
    const adapter = this.lookup(this.source)
    const target = adapter?.imageRequestTarget?.(this.source, ...args)
    return target !== undefined ? target : super.imageRequestTarget?.(this.source, ...args)
  }
  async listModels(provider) {
    // DSH core has no provider-level hidden flag; buildModelCatalog filters out
    // groups with 0 models while keeping resolveModel/prepareCall/stream routable.
    if (typeof this.hideCatalog === 'function' ? this.hideCatalog() : this.hideCatalog) return []
    const adapter = this.lookup(this.source)
    if (!adapter) return []
    let rows
    try {
      rows = await adapter.listModels(this.source)
    } catch (error) {
      if (error?.code !== 'NO_ADAPTER') throw error
      return []
    }
    return rows.filter(row=>!this.hidden.has(row.id)).map(row=>({...row,provider}))
  }
  check(id) {
    if (this.hidden.has(id)) throw new LlmError('Hidden subscription model','MODEL_NOT_FOUND')
  }
  async resolveModel(provider,id,signal) {
    this.check(id)
    const model = await this.requireAdapter().resolveModel(this.source,id,signal)
    return model && {...model,provider}
  }
  async prepareCall(provider,id,signal) {
    this.check(id)
    const call = await this.requireAdapter().prepareCall(this.source,id,signal)
    return {...call,model:{...call.model,provider},stream:options=>{
      this.check(id)
      return call.stream({...options,provider:this.source,model:id})
    }}
  }
  async *stream(options) {
    const call = await this.prepareCall(options.provider,options.model,options.signal)
    yield* call.stream(options)
  }
}

function normalizeDeps(deps) {
  if (Array.isArray(deps)) return deps
  if (deps && typeof deps === 'object') return Object.keys(deps)
  return []
}

function hasConnectionService(targetCtx) {
  try {
    if (typeof targetCtx?.get === 'function') return Boolean(targetCtx.get('connection'))
  } catch {}
  return Boolean(targetCtx?.connection)
}

function disposeHandle(handle) {
  if (typeof handle === 'function') handle()
  else if (handle && typeof handle.dispose === 'function') return handle.dispose()
}

async function listManageModels(provider, adapter) {
  const raw = await adapter.listModels(provider)
  return Promise.all(raw.map(async ({ id, name, contextWindow }) => {
    if (contextWindow === undefined && typeof adapter.resolveModel === 'function') {
      try {
        const info = await adapter.resolveModel(provider, id)
        contextWindow = info?.context?.contextWindow
      } catch {}
    }
    return { id, name: name ?? id, contextWindow }
  }))
}

export async function installSubscriptions(ctx, upstreamApply, subscriptionsMode = 'auto') {
  if (!['auto','external','embedded'].includes(subscriptionsMode)) throw new InputError('无效 subscriptionsMode')
  const external = subscriptionsMode === 'external'
  const llm = ctx.llm
  const hidden = new Map()
  for (const id of ids) {
    const saved = !external && (await ctx.credentials.readRecord(key(id)))?.payload?.hidden
    hidden.set(id,new Set(Array.isArray(saved) ? saved.filter(v=>typeof v==='string') : []))
  }
  const savedHiddenProviders = !external && (await ctx.credentials.readRecord(providerVisibilityKey))?.payload?.hidden
  const hiddenProviders = new Set(
    Array.isArray(savedHiddenProviders)
      ? savedHiddenProviders.filter(v => typeof v === 'string').map(normalizeProvider).filter(v => ids.includes(v))
      : [],
  )


  let disposed = false
  let loaded = false
  let loading = null
  let conflict = null
  let loadError = null
  let authRouteError = null
  let aliasHandle = null
  const adapters = new Map()
  let activeDispose = null
  ctx.effect?.(() => () => {
    disposed = true
    adapters.clear()
    const handle = aliasHandle
    aliasHandle = null
    if (handle) {
      try { disposeHandle(handle) } catch {}
    }
    const dispose = activeDispose
    activeDispose = null
    if (dispose) return dispose()
  })

  // Probe only public LlmRuntime APIs (never private llm.registration()).
  const listProviders = () => (typeof llm.listProviders === 'function' ? llm.listProviders() : [])
  const occupied = () => [...ids, alias].filter(id => listProviders().some(p => p?.id === id))
  const lookup = id => adapters.get(normalizeProvider(id))

  const aliasRoute = new Route('codex', lookup, hidden.get('codex'), {
    // The compatibility alias stays routable for existing sessions but never appears
    // in the model picker; the vendor codex provider is the single visible entry.
    hideCatalog: true,
    aliasName: 'Codex · Model Deck',
  })
  const ensureAlias = () => {
    if (disposed || aliasHandle || !adapters.has('codex')) return
    aliasHandle = llm.registerAdapter([alias], aliasRoute)
  }

  const recordAuthRouteError = error => {
    const message = error instanceof Error ? error.message : String(error)
    authRouteError = message
    ctx.logger?.warn?.(`model-deck: subscription auth route registration failed: ${message}`)
  }

  const createInjectTracker = (deps, callback) => {
    const depNames = normalizeDeps(deps)
    const entry = {
      deps: depNames,
      isConnection: depNames.includes('connection'),
      ran: false,
      error: null,
      pending: null,
      fiber: null,
      wrapped: null,
    }
    entry.wrapped = (subCtx, cfg) => {
      entry.ran = true
      entry.error = null
      try {
        const result = callback(subCtx, cfg)
        if (result && typeof result.then === 'function') {
          const pending = Promise.resolve(result).catch(err => {
            entry.error = err
            if (entry.isConnection) recordAuthRouteError(err)
            throw err
          })
          entry.pending = pending
          return pending
        }
        return result
      } catch (err) {
        entry.error = err
        if (entry.isConnection) recordAuthRouteError(err)
        throw err
      }
    }
    return entry
  }

  const verifyInjected = async (targetCtx, entries) => {
    const hasConnection = hasConnectionService(targetCtx)
    for (const entry of entries) {
      if (entry.fiber && typeof entry.fiber.then === 'function') await entry.fiber
      if (entry.pending) await entry.pending
      if (entry.error) throw entry.error
      if (entry.isConnection && hasConnection && !entry.ran) {
        const err = new Error('Subscription auth routes did not activate on connection service')
        recordAuthRouteError(err)
        throw err
      }
    }
  }

  async function loadEmbedded() {
    if (loaded) return true
    if (disposed) return false
    if (loading) return loading
    loading = (async () => {
      const staged = new Map()
      let childFiber = null
      let disposeFallback = null
      const registerEmbeddedAdapter = (targetLlm, providers, adapter) => {
        const [id] = providers
        if (providers.length !== 1 || !hidden.has(id)) {
          return targetLlm.registerAdapter(providers, adapter)
        }
        // Guarantee two adapters for the same subscription provider are never active simultaneously.
        if (adapters.has(id) || staged.has(id) || listProviders().some(p => p?.id === id)) {
          throw new LlmError(`Subscription provider ${id} already registered`, 'DUPLICATE_ADAPTER')
        }
        staged.set(id, adapter)
        try {
          return targetLlm.registerAdapter(
            providers,
            new Route(id, () => adapters.get(id) ?? staged.get(id), hidden.get(id), {
              hideCatalog: () => hiddenProviders.has(id),
            }),
          )
        } catch (error) {
          staged.delete(id)
          throw error
        }
      }
      const createLlmProxy = (targetLlm, onHandle) => new Proxy(targetLlm, {
        get(target, prop) {
          if (prop === 'registerAdapter') {
            return (providers, adapter) => {
              const handle = registerEmbeddedAdapter(target, providers, adapter)
              if (onHandle) onHandle(handle)
              return handle
            }
          }
          if (prop === 'listModels') {
            return async provider => {
              const own = adapters.get(provider) ?? staged.get(provider)
              if (own) {
                const rows = await own.listModels(provider)
                const modelHidden = hidden.get(provider)
                return modelHidden ? rows.filter(row => !modelHidden.has(row.id)) : rows
              }
              return target.listModels(provider)
            }
          }
          const value = Reflect.get(target, prop, target)
          return typeof value === 'function' ? value.bind(target) : value
        },
      })
      const rollbackAttempt = async () => {
        const handle = aliasHandle
        aliasHandle = null
        if (handle) {
          try { await disposeHandle(handle) } catch {}
        }
        adapters.clear()
        if (childFiber) {
          const fiberToDispose = childFiber
          childFiber = null
          try { await fiberToDispose.dispose() } catch {}
        }
        if (disposeFallback) {
          const fallbackToDispose = disposeFallback
          disposeFallback = null
          try { await fallbackToDispose() } catch {}
        }
      }
      try {
        authRouteError = null
        if (!upstreamApply) upstreamApply = (await import('../vendor/subscriptions/lib/index.js')).apply
        if (disposed) return false
        const takenBeforeApply = occupied()
        if (takenBeforeApply.length > 0) {
          conflict = conflictMessage(takenBeforeApply)
          loadError = null
          ctx.logger?.warn?.(`model-deck: ${conflict}`)
          return false
        }
        if (typeof ctx.plugin === 'function') {
          const injected = []
          childFiber = ctx.plugin({
            name: 'dsh-plugin-model-deck:subscriptions',
            inject: ['llm'],
            async apply(childCtx) {
              const childLlm = childCtx.llm
              const scoped = childCtx.extend({
                llm: createLlmProxy(childLlm),
                inject(deps, callback) {
                  const entry = createInjectTracker(deps, callback)
                  entry.fiber = childCtx.inject(deps, entry.wrapped)
                  injected.push(entry)
                  return entry.fiber
                },
              })
              await upstreamApply(scoped, { providers: [...ids] })
              await verifyInjected(childCtx, injected)
            },
          })
          await childFiber
        } else {
          // Minimal harness fallback (without Cordis ctx.plugin): own an independent disposable scope
          // so failed loads never leak effects, timers, listeners, injects, routes, or LLM handles.
          const scopeDisposers = []
          const injected = []
          let scopeDisposed = false
          disposeFallback = async () => {
            if (scopeDisposed) return
            scopeDisposed = true
            for (const fn of scopeDisposers.splice(0).reverse()) {
              try { await fn() } catch {}
            }
          }
          const trackEffect = fn => {
            if (scopeDisposed) throw new Error('cannot create effect on disposed scope')
            let cleaned = false
            const localDisposers = []
            const runLocal = async () => {
              if (cleaned) return
              cleaned = true
              for (const d of localDisposers.splice(0).reverse()) {
                try { await d() } catch {}
              }
            }
            scopeDisposers.push(runLocal)
            const collect = value => {
              if (typeof value === 'function') localDisposers.push(value)
            }
            try {
              const res = fn()
              if (typeof res === 'function') collect(res)
              else if (res && typeof res.then === 'function') {
                Promise.resolve(res).then(collect, () => { void runLocal() })
              } else if (res && typeof res[Symbol.iterator] === 'function') {
                for (const item of res) collect(item)
              }
            } catch (error) {
              void runLocal()
              throw error
            }
            return runLocal
          }
          const wrapScoped = base => {
            const sub = Object.create(base)
            sub.effect = fn => trackEffect(fn)
            if (typeof base.on === 'function') {
              sub.on = (event, listener) => {
                const off = base.on(event, listener)
                if (typeof off === 'function') scopeDisposers.push(off)
                return off
              }
            }
            if (typeof base.inject === 'function') {
              sub.inject = (deps, callback) => {
                const entry = createInjectTracker(deps, (subCtx, cfg) => callback(wrapScoped(subCtx ?? base), cfg))
                const res = base.inject(deps, entry.wrapped)
                if (typeof res === 'function') scopeDisposers.push(res)
                else if (res && typeof res.dispose === 'function') scopeDisposers.push(() => res.dispose())
                entry.fiber = res
                injected.push(entry)
                return res
              }
            }
            return sub
          }
          const scoped = wrapScoped(ctx)
          Object.defineProperty(scoped, 'llm', {
            value: createLlmProxy(llm, handle => {
              if (typeof handle === 'function') scopeDisposers.push(handle)
            }),
            configurable: true,
          })
          await upstreamApply(scoped, { providers: [...ids] })
          await verifyInjected(ctx, injected)
        }
        if (disposed) {
          await rollbackAttempt()
          return false
        }
        for (const [id, adapter] of staged) adapters.set(id, adapter)
        ensureAlias()
        if (disposeFallback) activeDispose = disposeFallback
        else if (childFiber) activeDispose = () => childFiber.dispose()
        loaded = true
        conflict = null
        loadError = null
        return true
      } catch (error) {
        await rollbackAttempt()
        const raw = error instanceof Error ? error.message : String(error)
        const takenNow = occupied()
        if (takenNow.length > 0) {
          conflict = conflictMessage(takenNow)
          loadError = null
          ctx.logger?.warn?.(`model-deck: ${conflict}`)
        } else if (authRouteError || error?.code === 'DUPLICATE_ADAPTER' || /already registered/i.test(raw)) {
          conflict = authConflictMessage(authRouteError || raw)
          loadError = null
          ctx.logger?.warn?.(`model-deck: ${conflict}`)
        } else {
          loadError = raw
          ctx.logger?.warn?.(`model-deck: failed to activate embedded subscriptions: ${raw}`)
        }
        return false
      } finally {
        loading = null
      }
    })()
    return loading
  }

  const taken = external ? [] : occupied()
  if (external) {
    loadError = '外部订阅模式，请在独立入口管理账号和模型。'
  } else if (taken.length > 0) {
    conflict = conflictMessage(taken)
    ctx.logger?.warn?.(`model-deck: ${conflict}`)
  } else {
    await loadEmbedded()
  }

  const currentMode = () => external ? 'external' : (loaded ? 'embedded' : (conflict ? 'conflict' : 'unavailable'))

  return async cmd => {
    if (cmd.action === 'subscriptions-mode') {
      if (external) return { mode: 'external', providers: occupied() }
      if (loaded) return { mode: 'embedded' }
      if (conflict) return { mode: 'conflict', status: 'external-conflict', conflict: true, error: conflict }
      return { mode: 'unavailable', error: loadError || authRouteError || '内置订阅暂不可用，请重载 Model Deck。' }
    }
    if (cmd.action === 'subscription-provider-list') {
      if (conflict) throw new InputError(`[external-conflict] ${conflict}`)
      if (!loaded) throw new InputError(conflict || loadError || authRouteError || '内置订阅暂不可用，请重载 Model Deck。')
      return { providers: ids.map(provider => ({ provider, hidden: hiddenProviders.has(provider) })) }
    }
    if (cmd.action === 'subscription-provider-visibility') {
      if (!loaded) throw new InputError(conflict || loadError || authRouteError || '内置订阅暂不可用，请重载 Model Deck。')
      const provider = typeof cmd.provider === 'string' ? normalizeProvider(cmd.provider) : ''
      if (!ids.includes(provider)) throw new InputError('未知订阅服务商。')
      if (typeof cmd.hidden !== 'boolean') throw new InputError('服务商显示状态参数无效。')
      const next = ids.filter(id => (id === provider ? cmd.hidden : hiddenProviders.has(id)))
      await ctx.credentials.modifyRecord(providerVisibilityKey, async () => ({ kind: 'grant', payload: { hidden: next } }))
      hiddenProviders.clear()
      next.forEach(id => hiddenProviders.add(id))
      ctx.emit?.('llm/models-updated', provider)
      if (provider === 'codex' && aliasHandle) ctx.emit?.('llm/models-updated', alias)
      return { provider, hidden: cmd.hidden }
    }
    const legacy = cmd.action.startsWith('codex-')
    const provider = normalizeProvider(legacy ? 'codex' : cmd.provider)
    const set = hidden.get(provider)
    if (!set) throw new InputError('未知订阅服务商。')
    const adapter = lookup(provider)
    let models = []
    let error
    if (adapter) {
      try {
        models = await listManageModels(provider, adapter)
      } catch (cause) {
        if (cause?.code !== 'NO_ADAPTER') throw cause
        error = conflict || loadError || `订阅服务商 ${provider} 暂不可用。`
      }
    } else {
      error = conflict || loadError || `订阅服务商 ${provider} 暂不可用。`
    }
    const editable = loaded && !!adapter
    if (cmd.action.endsWith('-visibility')) {
      if (!editable) throw new InputError(conflict || loadError || '请刷新订阅模型后重试。')
      const known = new Set([...set,...models.map(m=>m.id)])
      if (!Array.isArray(cmd.hidden) || cmd.hidden.some(id=>!known.has(id))) throw new InputError('请刷新订阅模型后重试。')
      const next = [...new Set(cmd.hidden)]
      await ctx.credentials.modifyRecord(key(provider),async()=>({kind:'grant',payload:{hidden:next}}))
      set.clear()
      next.forEach(id=>set.add(id))
      ctx.emit?.('llm/models-updated',provider)
      if (provider === 'codex' && aliasHandle) ctx.emit?.('llm/models-updated',alias)
    }
    const mode = currentMode()
    const subscription = {provider,models,hidden:[...set],editable,...(error ? {error} : {}),...(conflict ? {status: 'external-conflict'} : {})}
    if (cmd.action === 'subscription-refresh' || cmd.action === 'codex-refresh') {
      subscription.visibleCount = hiddenProviders.has(provider) ? 0 : models.filter(m => !set.has(m.id)).length
      if (editable && !error) ctx.emit?.('llm/models-updated', provider)
    }
    return legacy ? {mode,providers:[],codex:{...subscription,state:models.length?'ready':'unavailable'}} : {mode,subscription}
  }
}
