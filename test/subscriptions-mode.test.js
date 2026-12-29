import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const stub = `
export class LlmAdapter {
  providerInfo(id) { return { id, name: id } }
  imageRequestTarget(_p, _m, img) { return img }
}
export class LlmError extends Error {
  constructor(message, code) { super(message); this.code = code }
}
`
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id === '@deepseek-ai/dsh-llm') return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stub) }
    return next(id, context)
  }
})
const { LlmError } = await import('@deepseek-ai/dsh-llm')
const { installSubscriptions } = await import('../host/subscriptions.js')
const { InputError } = await import('../host/store.js')
hooks.deregister()

const UPSTREAM_IDS = ['codex', 'claude', 'grok', 'copilot', 'google-ai-ultra']

function makeAdapter(tag, models = [{ id: 'gpt-5.4', name: 'GPT-5.4', contextWindow: 272000 }, { id: 'gpt-5.3', name: 'GPT-5.3', contextWindow: 128000 }]) {
  return {
    tag,
    providerInfo(id) { return { id, name: `${tag}:${id}` } },
    providerRetryPolicy(id) { return { source: `${tag}:${id}`, maxAttempts: 3 } },
    imageRequestPricing(id, model) { return { provider: id, model, unit: 1 } },
    imageRequestTarget(id, model, image) { return { provider: id, model, image } },
    async listModels(provider) { return models.map(m => ({ ...m, provider })) },
    async resolveModel(provider, id) {
      const found = models.find(m => m.id === id)
      return found ? { ...found, provider, context: { contextWindow: found.contextWindow } } : undefined
    },
    async prepareCall(provider, id) {
      const model = await this.resolveModel(provider, id)
      return {
        model,
        async *stream() { yield { type: 'text-delta', text: `${tag}:${id}` } }
      }
    }
  }
}

function createHarness(options = {}) {
  const { withPlugin = true, withConnection = true, degradedLlm = false } = options
  const registrations = new Map()
  const records = new Map()
  const listeners = new Map()
  const routes = new Map()
  const emitted = []
  const warnings = []
  const rootDisposers = []
  const activeFibers = new Set()

  const emitEvent = (event, ...args) => {
    emitted.push([event, ...args])
    for (const fn of [...(listeners.get(event) ?? [])]) fn(...args)
  }

  const getAdapter = id => {
    if (!registrations.has(id)) throw new LlmError(`no adapter registered for "${id}"`, 'NO_ADAPTER')
    return registrations.get(id).adapter
  }

  const makeLlm = registerOwnerEffect => {
    const base = {
      listProviders: () => [...registrations.entries()].map(([id, entry]) => {
        if (entry.info) return { ...entry.info }
        const info = entry.adapter.providerInfo?.(id)
        return info ?? { id, name: id }
      }),
      registerAdapter(providers, adapter) {
        for (const id of providers) {
          if (registrations.has(id)) throw new LlmError(`duplicate adapter "${id}"`, 'DUPLICATE_ADAPTER')
        }
        const owned = new Set(providers)
        let released = false
        for (const id of owned) registrations.set(id, { adapter, info: adapter.providerInfo?.(id) ?? { id, name: id } })
        emitEvent('llm/adapters-updated')
        const dispose = () => {
          if (released) return
          released = true
          for (const id of owned) registrations.delete(id)
          owned.clear()
          emitEvent('llm/adapters-updated')
        }
        dispose.replace = next => {
          for (const id of owned) registrations.delete(id)
          owned.clear()
          for (const id of next) {
            registrations.set(id, { adapter, info: adapter.providerInfo?.(id) ?? { id, name: id } })
            owned.add(id)
          }
          emitEvent('llm/adapters-updated')
        }
        registerOwnerEffect?.(dispose)
        return dispose
      },
    }
    if (!degradedLlm) {
      base.listModels = async id => getAdapter(id).listModels(id)
      base.resolveModelInfo = async (id, model, signal) => getAdapter(id).resolveModel(id, model, signal)
      base.providerRetryPolicy = id => getAdapter(id).providerRetryPolicy?.(id)
      base.imageRequestPricing = (id, model) => registrations.get(id)?.adapter.imageRequestPricing?.(id, model)
      base.imageRequestTarget = (id, model, img) => getAdapter(id).imageRequestTarget?.(id, model, img)
      base.stream = async function* (opts) {
        const call = await getAdapter(opts.provider).prepareCall(opts.provider, opts.model, opts.signal)
        yield* call.stream(opts)
      }
    }
    // Explicitly guard that private llm.registration() is never accessed.
    Object.defineProperty(base, 'registration', {
      configurable: true,
      enumerable: false,
      get() {
        throw new Error('Private LlmRuntime.registration() must not be accessed')
      },
    })
    return base
  }

  const connection = withConnection
    ? {
        fetch: {
          register(route) {
            if (routes.has(route.path)) {
              throw new Error(`connection: exact Fetch route ${JSON.stringify(route.path)} is already registered`)
            }
            routes.set(route.path, route)
            return () => {
              if (routes.get(route.path) === route) routes.delete(route.path)
            }
          },
        },
      }
    : undefined

  // Lightweight Cordis-compatible fiber factory for testing real child fiber lifecycle,
  // async inject error propagation, and complete rollback on failure.
  function createFiberContext(parentDisposers, ownLlm) {
    const fiberDisposers = []
    const runEffect = fn => {
      const cleanup = fn()
      if (typeof cleanup === 'function') fiberDisposers.push(cleanup)
      return () => {
        if (typeof cleanup === 'function') cleanup()
      }
    }
    const scopedLlm = ownLlm ?? makeLlm(dispose => fiberDisposers.push(dispose))
    const target = {
      llm: scopedLlm,
      connection,
      logger: { warn: msg => warnings.push(msg), error: msg => warnings.push(String(msg)) },
      credentials: {
        readRecord: async key => structuredClone(records.get(key)),
        modifyRecord: async (key, fn) => records.set(key, await fn(structuredClone(records.get(key)))),
      },
      get(name) {
        if (name === 'connection') return connection
        if (name === 'llm') return scopedLlm
        return undefined
      },
      emit(event, ...args) { emitEvent(event, ...args) },
      on(event, fn) {
        if (!listeners.has(event)) listeners.set(event, new Set())
        listeners.get(event).add(fn)
        const off = () => listeners.get(event)?.delete(fn)
        fiberDisposers.push(off)
        return off
      },
      effect(fn) {
        return runEffect(fn)
      },
      extend(meta = {}) {
        const child = Object.create(this)
        for (const key of Reflect.ownKeys(meta)) {
          Object.defineProperty(child, key, Reflect.getOwnPropertyDescriptor(meta, key))
        }
        return child
      },
      inject(deps, callback) {
        const depList = Array.isArray(deps) ? deps : Object.keys(deps ?? {})
        const satisfied = depList.every(d => d === 'llm' || (d === 'connection' && Boolean(connection)))
        const sub = createFiberContext(fiberDisposers)
        let error = null
        let disposed = false
        const disposeSub = async () => {
          if (disposed) return
          disposed = true
          activeFibers.delete(fiber)
          for (const d of sub.disposers.splice(0).reverse()) await d()
        }
        let inertia
        if (satisfied) {
          inertia = (async () => {
            await Promise.resolve()
            if (disposed) return
            try {
              await callback(sub.ctx)
            } catch (err) {
              error = err
              // Cordis Fiber._reload catches errors and unloads partial effects inside the child fiber.
              for (const d of sub.disposers.splice(0).reverse()) await d()
            }
          })()
        }
        const fiber = {
          dispose: disposeSub,
          async await() {
            if (inertia) await inertia
            if (error) throw error
            return fiber
          },
        }
        const wrapped = Object.create(fiber)
        wrapped.then = (onFulfilled, onRejected) => fiber.await().then(onFulfilled, onRejected)
        activeFibers.add(fiber)
        fiberDisposers.push(disposeSub)
        return wrapped
      },
    }
    if (withPlugin) {
      target.plugin = pluginObj => {
        const applyFn = typeof pluginObj === 'function' ? pluginObj : pluginObj.apply
        const child = createFiberContext(fiberDisposers)
        let error = null
        let disposed = false
        const disposeChild = async () => {
          if (disposed) return
          disposed = true
          activeFibers.delete(fiber)
          for (const d of child.disposers.splice(0).reverse()) await d()
        }
        const inertia = (async () => {
          await Promise.resolve()
          if (disposed) return
          try {
            await applyFn(child.ctx)
          } catch (err) {
            error = err
            for (const d of child.disposers.splice(0).reverse()) await d()
          }
        })()
        const fiber = {
          dispose: disposeChild,
          async await() {
            await inertia
            if (error) throw error
            return fiber
          },
        }
        const wrapped = Object.create(fiber)
        wrapped.then = (onFulfilled, onRejected) => fiber.await().then(onFulfilled, onRejected)
        activeFibers.add(fiber)
        fiberDisposers.push(disposeChild)
        return wrapped
      }
    }
    return { ctx: target, disposers: fiberDisposers, llm: scopedLlm }
  }

  let root = createFiberContext(rootDisposers)

  function mountExternal(providerIds = UPSTREAM_IDS, tag = 'external') {
    const extLlm = makeLlm()
    const handles = providerIds.map(id => extLlm.registerAdapter([id], makeAdapter(tag)))
    return () => {
      for (const dispose of handles) dispose()
    }
  }

  async function disposeDeck() {
    for (const cleanup of root.disposers.splice(0).reverse()) await cleanup()
  }

  async function reloadDeck(upstreamApply) {
    await disposeDeck()
    root = createFiberContext(rootDisposers)
    return installSubscriptions(root.ctx, upstreamApply)
  }

  return {
    get ctx() { return root.ctx },
    get llm() { return root.llm },
    registrations,
    records,
    routes,
    emitted,
    warnings,
    activeFibers,
    listeners,
    getAdapter,
    mountExternal,
    disposeDeck,
    reloadDeck,
  }
}

test('standalone mode exposes codex in model selector while keeping deck-codex hidden from selector yet routable', async () => {
  const { ctx, llm, getAdapter } = createHarness()
  let vendorScopedLlm = null
  const upstreamApply = async (scoped, cfg) => {
    vendorScopedLlm = scoped.llm
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }

  const manage = await installSubscriptions(ctx, upstreamApply)
  assert.deepEqual(await manage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
  assert.deepEqual(llm.listProviders().map(p => p.id).sort(), [...UPSTREAM_IDS, 'deck-codex'].sort())

  // Mirror DSH buildModelCatalog: listProviders() -> listModels(p.id) -> filter(models.length > 0).
  const catalogGroups = (await Promise.all(
    llm.listProviders().map(async p => ({ ...p, models: await llm.listModels(p.id) })),
  )).filter(group => group.models.length > 0)

  assert.deepEqual(catalogGroups.map(g => g.id).sort(), [...UPSTREAM_IDS].sort())
  const codexEntries = catalogGroups.filter(g => g.id === 'codex' || g.id === 'deck-codex')
  assert.equal(codexEntries.length, 1, 'model selector must expose only codex and never deck-codex')
  assert.equal(codexEntries[0].id, 'codex')
  assert.equal(codexEntries[0].name, 'embedded:codex')
  assert.deepEqual(await llm.listModels('deck-codex'), [])

  // Legacy deck-codex references remain fully routable (resolveModel, prepareCall, stream, metadata hooks).
  const resolved = await llm.resolveModelInfo('deck-codex', 'gpt-5.4')
  assert.equal(resolved.provider, 'deck-codex')
  assert.equal(resolved.id, 'gpt-5.4')
  assert.equal(resolved.context.contextWindow, 272000)
  const chunks = await Array.fromAsync(llm.stream({ provider: 'deck-codex', model: 'gpt-5.4' }))
  assert.deepEqual(chunks, [{ type: 'text-delta', text: 'embedded:gpt-5.4' }])
  assert.deepEqual(llm.providerRetryPolicy('deck-codex'), { source: 'embedded:codex', maxAttempts: 3 })
  assert.deepEqual(llm.imageRequestPricing('deck-codex', 'gpt-5.4'), { provider: 'codex', model: 'gpt-5.4', unit: 1 })
  assert.deepEqual(llm.imageRequestTarget('deck-codex', 'gpt-5.4', 'img'), { provider: 'codex', model: 'gpt-5.4', image: 'img' })

  // Vendor's internal scoped.llm.listModels('codex') (used by modelDefaults.catalog) returns visible models.
  assert.deepEqual((await vendorScopedLlm.listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])

  // Hiding a model via codex-visibility filters codex catalog + vendor scoped listModels and blocks both codex and deck-codex routing.
  await manage({ action: 'codex-visibility', hidden: ['gpt-5.3'] })
  assert.deepEqual((await llm.listModels('codex')).map(m => m.id), ['gpt-5.4'])
  assert.deepEqual(await llm.listModels('deck-codex'), [])
  assert.deepEqual((await vendorScopedLlm.listModels('codex')).map(m => m.id), ['gpt-5.4'])
  await assert.rejects(getAdapter('codex').prepareCall('codex', 'gpt-5.3'), { code: 'MODEL_NOT_FOUND' })
  await assert.rejects(getAdapter('deck-codex').prepareCall('deck-codex', 'gpt-5.3'), { code: 'MODEL_NOT_FOUND' })
})

test('alias deck-codex is normalized to codex across status, refresh, visibility, and legacy codex actions', async () => {
  const { ctx, emitted, getAdapter } = createHarness()
  const upstreamApply = async (scoped, cfg) => {
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }

  const manage = await installSubscriptions(ctx, upstreamApply)

  const aliasStatus = await manage({ action: 'subscription-status', provider: 'deck-codex' })
  assert.equal(aliasStatus.mode, 'embedded')
  assert.equal(aliasStatus.subscription.provider, 'codex')
  assert.equal(aliasStatus.subscription.editable, true)
  assert.deepEqual(aliasStatus.subscription.models.map(m => m.id), ['gpt-5.4', 'gpt-5.3'])

  const aliasRefresh = await manage({ action: 'subscription-refresh', provider: 'deck-codex' })
  assert.equal(aliasRefresh.subscription.provider, 'codex')
  assert.deepEqual(aliasRefresh.subscription.models.map(m => m.id), ['gpt-5.4', 'gpt-5.3'])

  const legacyStatus = await manage({ action: 'codex-status' })
  assert.equal(legacyStatus.mode, 'embedded')
  assert.equal(legacyStatus.codex.provider, 'codex')
  assert.equal(legacyStatus.codex.state, 'ready')

  emitted.length = 0
  await manage({ action: 'subscription-visibility', provider: 'deck-codex', hidden: ['gpt-5.3'] })
  const hideEvents = emitted.filter(([ev]) => ev === 'llm/models-updated').map(([, id]) => id)
  assert.ok(hideEvents.includes('codex'))
  assert.ok(hideEvents.includes('deck-codex'))
  assert.deepEqual((await getAdapter('codex').listModels('codex')).map(m => m.id), ['gpt-5.4'])
  assert.deepEqual(await getAdapter('deck-codex').listModels('deck-codex'), [])
  assert.equal((await getAdapter('deck-codex').resolveModel('deck-codex', 'gpt-5.4')).id, 'gpt-5.4')
  await assert.rejects(getAdapter('deck-codex').resolveModel('deck-codex', 'gpt-5.3'), { code: 'MODEL_NOT_FOUND' })

  await manage({ action: 'subscription-visibility', provider: 'deck-codex', hidden: [] })
  assert.deepEqual((await getAdapter('codex').listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(await getAdapter('deck-codex').listModels('deck-codex'), [])
  assert.equal((await getAdapter('deck-codex').resolveModel('deck-codex', 'gpt-5.3')).id, 'gpt-5.3')

  await assert.rejects(manage({ action: 'subscription-status', provider: 'unknown-provider' }), InputError)
})

test('startup route conflict reports clear Chinese message without crashing, without duplicate registration, and without runtime mode switch', async () => {
  const h = createHarness()
  const disposeExternal = h.mountExternal(['codex', 'claude'])
  const externalCodex = h.getAdapter('codex')
  const externalClaude = h.getAdapter('claude')

  let applyCount = 0
  const upstreamApply = async (scoped, cfg) => {
    applyCount += 1
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }

  const manage = await installSubscriptions(h.ctx, upstreamApply)
  assert.equal(applyCount, 0, 'bundled subscriptions must not start when routes are occupied')
  assert.deepEqual(h.llm.listProviders().map(p => p.id).sort(), ['claude', 'codex'])
  assert.equal(h.registrations.has('deck-codex'), false, 'deck-codex must not be registered during conflict')
  assert.equal(h.getAdapter('codex'), externalCodex)
  assert.equal(h.getAdapter('claude'), externalClaude)

  const modeRes = await manage({ action: 'subscriptions-mode' })
  assert.equal(modeRes.mode, 'conflict')
  assert.equal(modeRes.conflict, true)
  assert.match(modeRes.error, /检测到其他插件占用订阅路由（codex、claude），请使用现有独立入口。仅当确认由独立订阅插件占用且希望改用内置订阅时，请停用 dsh-plugin-subscriptions 后重载 Model Deck/)
  assert.ok(h.warnings.some(msg => msg.includes('检测到其他插件占用订阅路由（codex、claude）')))

  const statusRes = await manage({ action: 'subscription-status', provider: 'codex' })
  assert.equal(statusRes.mode, 'conflict')
  assert.equal(statusRes.subscription.editable, false)
  assert.deepEqual(statusRes.subscription.models, [])
  assert.match(statusRes.subscription.error, /请停用 dsh-plugin-subscriptions 后重载 Model Deck/)

  const legacyRes = await manage({ action: 'codex-status' })
  assert.equal(legacyRes.mode, 'conflict')
  assert.equal(legacyRes.codex.state, 'unavailable')
  assert.match(legacyRes.codex.error, /请停用 dsh-plugin-subscriptions 后重载 Model Deck/)

  await assert.rejects(
    manage({ action: 'subscription-visibility', provider: 'codex', hidden: [] }),
    err => err instanceof InputError && err.message.includes('检测到其他插件占用订阅路由'),
  )
  await assert.rejects(
    manage({ action: 'subscription-provider-list' }),
    err => err instanceof InputError && err.message.includes('检测到其他插件占用订阅路由'),
  )
  await assert.rejects(
    manage({ action: 'subscription-provider-visibility', provider: 'codex', hidden: true }),
    err => err instanceof InputError && err.message.includes('检测到其他插件占用订阅路由'),
  )

  // Removing external providers at runtime must NOT trigger dual-mode switching.
  disposeExternal()
  for (let i = 0; i < 6; i++) await Promise.resolve()
  assert.equal(applyCount, 0)
  assert.equal((await manage({ action: 'subscriptions-mode' })).mode, 'conflict')
  assert.deepEqual(h.llm.listProviders(), [])

  // Reloading Model Deck after disabling the conflicting plugin starts cleanly in embedded mode.
  const reloadedManage = await h.reloadDeck(upstreamApply)
  assert.equal(applyCount, 1)
  assert.deepEqual(await reloadedManage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
  assert.deepEqual(h.llm.listProviders().map(p => p.id).sort(), [...UPSTREAM_IDS, 'deck-codex'].sort())
  assert.deepEqual((await h.llm.listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(await h.llm.listModels('deck-codex'), [])
})

test('external route appearing mid-startup aborts without duplicate adapters, rolls back cleanly, and reports Chinese conflict', async () => {
  const h = createHarness()
  const externalCodex = makeAdapter('late-external')
  const upstreamApply = async (scoped, cfg) => {
    scoped.llm.registerAdapter(['claude'], makeAdapter('embedded'))
    // Another plugin grabs codex before embedded finishes registering it.
    h.registrations.set('codex', { adapter: externalCodex })
    for (const id of cfg.providers) {
      if (id !== 'claude') scoped.llm.registerAdapter([id], makeAdapter('embedded'))
    }
  }

  const manage = await installSubscriptions(h.ctx, upstreamApply)
  const modeRes = await manage({ action: 'subscriptions-mode' })
  assert.equal(modeRes.mode, 'conflict')
  assert.equal(modeRes.conflict, true)
  assert.match(modeRes.error, /检测到其他插件占用订阅路由（codex）/)
  assert.equal(h.registrations.has('claude'), false, 'partial embedded registration must roll back')
  assert.equal(h.registrations.has('deck-codex'), false, 'deck-codex must not be registered on conflict')
  assert.equal(h.getAdapter('codex'), externalCodex)
})

test('stays embedded and rejects duplicate external codex registration while embedded is active', async () => {
  const { ctx, llm } = createHarness()
  let applyCount = 0
  const upstreamApply = async (scoped, cfg) => {
    applyCount += 1
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }
  const manage = await installSubscriptions(ctx, upstreamApply)
  assert.equal(applyCount, 1)
  assert.deepEqual(await manage({ action: 'subscriptions-mode' }), { mode: 'embedded' })

  assert.throws(() => llm.registerAdapter(['codex'], makeAdapter('late-external')), { code: 'DUPLICATE_ADAPTER' })
  assert.deepEqual(await manage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
  assert.equal(applyCount, 1)
  assert.deepEqual((await llm.listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(await llm.listModels('deck-codex'), [])
})

for (const withPlugin of [true, false]) {
  test(`failed embedded load rolls back effects, timers, listeners, injects, routes, and LLM handles completely, then reloads cleanly (withPlugin=${withPlugin})`, async () => {
    const h = createHarness({ withPlugin, withConnection: true })

    let attempt = 0
    let activeEffects = 0
    let activeTimers = 0
    let injectCleanups = 0
    let customEvents = 0

    const upstreamApply = async (scoped, cfg) => {
      attempt += 1
      activeEffects += 1
      scoped.effect(() => () => { activeEffects -= 1 })

      const timer = setInterval(() => {}, 60_000)
      timer.unref()
      activeTimers += 1
      scoped.effect(() => () => {
        clearInterval(timer)
        activeTimers -= 1
      })

      scoped.on('custom/ping', () => { customEvents += 1 })

      scoped.inject(['connection'], connCtx => {
        const conn = connCtx.get('connection')
        connCtx.effect(() => () => { injectCleanups += 1 })
        connCtx.effect(() => conn.fetch.register({
          path: '/api/subscriptions-auth.status',
          methods: ['POST'],
          fetch: async () => Response.json({ ok: true, attempt }),
        }))
      })

      scoped.llm.registerAdapter(['claude'], makeAdapter('embedded'))
      if (attempt === 1) {
        throw new Error('simulated mid-startup failure')
      }
      for (const id of cfg.providers) {
        if (id !== 'claude') scoped.llm.registerAdapter([id], makeAdapter('embedded'))
      }
    }

    // Attempt 1 fails mid-startup: must not crash and must roll back every resource created before the throw.
    const failedManage = await installSubscriptions(h.ctx, upstreamApply)
    const failedMode = await failedManage({ action: 'subscriptions-mode' })
    assert.equal(failedMode.mode, 'unavailable')
    assert.ok(failedMode.error.includes('simulated mid-startup failure'))
    assert.equal(attempt, 1)
    assert.equal(activeEffects, 0, 'effects must be disposed on rollback')
    assert.equal(activeTimers, 0, 'timers must be cleared on rollback')
    assert.equal(h.routes.size, 0, 'auth routes must be unregistered on rollback')
    assert.equal(h.registrations.has('claude'), false, 'partial LLM adapters must be unregistered on rollback')
    assert.equal(h.registrations.has('deck-codex'), false, 'deck-codex must not be registered on failed load')
    if (withPlugin) assert.equal(h.activeFibers.size, 0, 'failed child/grandchild fibers must be disposed')
    h.ctx.emit('custom/ping')
    assert.equal(customEvents, 0, 'event listeners registered by failed attempt must be removed')

    // Attempt 2 reloads Model Deck and succeeds cleanly with zero leaked duplicates.
    const reloadedManage = await h.reloadDeck(upstreamApply)
    assert.deepEqual(await reloadedManage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
    assert.equal(attempt, 2)
    assert.equal(activeEffects, 1)
    assert.equal(activeTimers, 1)
    assert.equal(h.routes.has('/api/subscriptions-auth.status'), true)
    assert.deepEqual(h.llm.listProviders().map(p => p.id).sort(), [...UPSTREAM_IDS, 'deck-codex'].sort())

    const res = await h.routes.get('/api/subscriptions-auth.status').fetch(new Request('https://example.invalid/api/subscriptions-auth.status', { method: 'POST' }))
    assert.equal(res.status, 200)
    assert.deepEqual(await res.json(), { ok: true, attempt: 2 })

    h.ctx.emit('custom/ping')
    assert.equal(customEvents, 1, 'listener must fire exactly once (no leak from attempt 1)')

    // Disposing Model Deck disposes the embedded scope/fiber and deck-codex alias cleanly.
    await h.disposeDeck()
    assert.equal(activeEffects, 0)
    assert.equal(activeTimers, 0)
    assert.equal(h.routes.size, 0)
    assert.equal(h.registrations.size, 0)
    assert.ok(injectCleanups >= 1)
  })
}

test('async registerAuthRpc route collision rolls back completely, reports clear Chinese conflict, and succeeds after reload', async () => {
  const h = createHarness({ withPlugin: true, withConnection: true })

  // Simulate another plugin holding an auth route even if LLM adapters are absent.
  const externalAuthDispose = h.ctx.connection.fetch.register({
    path: '/api/subscriptions-auth.status',
    methods: ['POST'],
    fetch: async () => Response.json({ owner: 'external' }),
  })

  let attempt = 0
  let activeTimers = 0
  const upstreamApply = (scoped, cfg) => {
    attempt += 1
    const timer = setInterval(() => {}, 60_000)
    timer.unref()
    activeTimers += 1
    scoped.effect(() => () => {
      clearInterval(timer)
      activeTimers -= 1
    })
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
    // Mirror vendor/subscriptions registerAuthRpc: fire-and-forget async ctx.inject(['connection'], ...).
    scoped.inject(['connection'], connCtx => {
      const conn = connCtx.get('connection')
      connCtx.effect(() => conn.fetch.register({
        path: '/api/subscriptions-auth.providerSettings',
        methods: ['POST'],
        fetch: async () => Response.json({ owner: 'embedded', endpoint: 'providerSettings' }),
      }))
      connCtx.effect(() => conn.fetch.register({
        path: '/api/subscriptions-auth.status',
        methods: ['POST'],
        fetch: async () => Response.json({ owner: 'embedded', endpoint: 'status' }),
      }))
    })
  }

  const manage = await installSubscriptions(h.ctx, upstreamApply)
  assert.equal(attempt, 1)
  assert.equal(activeTimers, 0, 'timers must roll back when auth route registration fails')
  assert.equal(h.routes.has('/api/subscriptions-auth.providerSettings'), false, 'partial auth route before collision must roll back')
  assert.equal(h.routes.has('/api/subscriptions-auth.status'), true, 'external route must remain untouched')
  for (const id of [...UPSTREAM_IDS, 'deck-codex']) {
    assert.equal(h.registrations.has(id), false, `provider ${id} must roll back on auth route collision`)
  }
  assert.ok(
    h.warnings.some(msg => msg.includes('/api/subscriptions-auth.status') && msg.includes('请停用 dsh-plugin-subscriptions 后重载 Model Deck')),
    `expected Chinese auth route conflict warning, got ${JSON.stringify(h.warnings)}`,
  )

  const modeDuringConflict = await manage({ action: 'subscriptions-mode' })
  assert.equal(modeDuringConflict.mode, 'conflict')
  assert.equal(modeDuringConflict.conflict, true)
  assert.ok(modeDuringConflict.error?.includes('/api/subscriptions-auth.status'))
  assert.ok(modeDuringConflict.error?.includes('请停用 dsh-plugin-subscriptions 后重载 Model Deck'))

  const statusDuringConflict = await manage({ action: 'subscription-status', provider: 'codex' })
  assert.equal(statusDuringConflict.mode, 'conflict')
  assert.equal(statusDuringConflict.subscription.editable, false)
  assert.ok(statusDuringConflict.subscription.error?.includes('/api/subscriptions-auth.status'))

  // After external plugin releases its auth route and Model Deck reloads, embedded starts cleanly.
  externalAuthDispose()
  const reloadedManage = await h.reloadDeck(upstreamApply)
  assert.deepEqual(await reloadedManage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
  assert.equal(activeTimers, 1)
  assert.equal(h.routes.has('/api/subscriptions-auth.providerSettings'), true)
  assert.equal(h.routes.has('/api/subscriptions-auth.status'), true)

  const statusResp = await h.routes.get('/api/subscriptions-auth.status').fetch(new Request('https://example.invalid/api/subscriptions-auth.status', { method: 'POST' }))
  assert.equal(statusResp.status, 200)
  assert.deepEqual(await statusResp.json(), { owner: 'embedded', endpoint: 'status' })

  await h.disposeDeck()
  assert.equal(activeTimers, 0)
  assert.equal(h.routes.size, 0)
})

test('degraded public LLM API detects conflict via listProviders without touching private llm.registration()', async () => {
  const h = createHarness({ degradedLlm: true })
  const disposeExternal = h.mountExternal(['codex'])

  let applyCount = 0
  const upstreamApply = async (scoped, cfg) => {
    applyCount += 1
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }

  const manage = await installSubscriptions(h.ctx, upstreamApply)
  assert.equal(applyCount, 0)
  const modeRes = await manage({ action: 'subscriptions-mode' })
  assert.equal(modeRes.mode, 'conflict')
  assert.equal(modeRes.conflict, true)
  assert.match(modeRes.error, /检测到其他插件占用订阅路由（codex）/)
  assert.deepEqual(h.llm.listProviders().map(p => p.id), ['codex'])

  disposeExternal()
  const reloadedManage = await h.reloadDeck(upstreamApply)
  assert.deepEqual(await reloadedManage({ action: 'subscriptions-mode' }), { mode: 'embedded' })
  assert.equal(applyCount, 1)
  assert.deepEqual(h.llm.listProviders().map(p => p.id).sort(), [...UPSTREAM_IDS, 'deck-codex'].sort())
})

test('catalog refresh publishes without altering visibility or returning stale account models', async () => {
  const { ctx, emitted } = createHarness()
  const adapter = makeAdapter('live')
  const manage = await installSubscriptions(ctx, async scoped => { scoped.llm.registerAdapter(['codex'], adapter) })
  const refresh = () => manage({action:'subscription-refresh', provider:'codex'})
  emitted.length = 0
  assert.equal((await refresh()).subscription.visibleCount, 2)
  assert.deepEqual(emitted, [['llm/models-updated','codex']])
  adapter.listModels = async () => []
  assert.equal((await refresh()).subscription.visibleCount, 0)
  await manage({action:'subscription-provider-visibility', provider:'codex', hidden:true})
  adapter.listModels = makeAdapter('new').listModels
  assert.equal((await refresh()).subscription.visibleCount, 0)
  assert.equal((await manage({action:'subscription-provider-list'})).providers.find(p=>p.provider==='codex').hidden,true)
})

test('provider-level visibility hides and restores subscription provider in listModels without affecting routing, management, or model-level visibility', async () => {
  const { ctx, llm, records, emitted } = createHarness()
  let vendorScopedLlm = null
  const manage = await installSubscriptions(ctx, async (scoped, cfg) => {
    vendorScopedLlm = scoped.llm
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  })

  assert.deepEqual(await manage({ action: 'subscription-provider-list' }), {
    providers: UPSTREAM_IDS.map(provider => ({ provider, hidden: false })),
  })

  // Keep a model-level hidden entry on claude to verify provider toggle leaves it intact.
  await manage({ action: 'subscription-visibility', provider: 'claude', hidden: ['gpt-5.3'] })
  assert.deepEqual((await llm.listModels('claude')).map(m => m.id), ['gpt-5.4'])

  emitted.length = 0
  const hiddenRes = await manage({ action: 'subscription-provider-visibility', provider: 'claude', hidden: true })
  assert.deepEqual(hiddenRes, { provider: 'claude', hidden: true })
  assert.deepEqual(await llm.listModels('claude'), [])
  assert.deepEqual((await llm.listModels('grok')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(
    emitted.filter(([ev]) => ev === 'llm/models-updated').map(([, id]) => id),
    ['claude'],
  )

  // Hidden provider remains routable, manageable, and visible to vendor settings/modelDefaults.
  assert.equal((await llm.resolveModelInfo('claude', 'gpt-5.4')).id, 'gpt-5.4')
  const chunks = await Array.fromAsync(llm.stream({ provider: 'claude', model: 'gpt-5.4' }))
  assert.deepEqual(chunks, [{ type: 'text-delta', text: 'embedded:gpt-5.4' }])
  assert.deepEqual((await vendorScopedLlm.listModels('claude')).map(m => m.id), ['gpt-5.4'])
  const statusWhileHidden = await manage({ action: 'subscription-status', provider: 'claude' })
  assert.deepEqual(statusWhileHidden.subscription.models.map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.equal(statusWhileHidden.subscription.editable, true)
  const listWhileHidden = await manage({ action: 'subscription-provider-list' })
  assert.deepEqual(
    listWhileHidden.providers.filter(p => p.hidden).map(p => p.provider),
    ['claude'],
  )

  // Restoring claude immediately brings back visible models while preserving model-level hide list.
  emitted.length = 0
  const shownRes = await manage({ action: 'subscription-provider-visibility', provider: 'claude', hidden: false })
  assert.deepEqual(shownRes, { provider: 'claude', hidden: false })
  assert.deepEqual((await llm.listModels('claude')).map(m => m.id), ['gpt-5.4'])
  assert.deepEqual(
    emitted.filter(([ev]) => ev === 'llm/models-updated').map(([, id]) => id),
    ['claude'],
  )
  assert.deepEqual(records.get('model-deck/claude-visibility'), { kind: 'grant', payload: { hidden: ['gpt-5.3'] } })
})

test('codex provider visibility controls codex catalog while deck-codex stays hidden from selector and normalizes alias input', async () => {
  const h = createHarness()
  const manage = await installSubscriptions(h.ctx, async (scoped, cfg) => {
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  })

  assert.deepEqual((await h.llm.listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(await h.llm.listModels('deck-codex'), [])

  // Hide codex -> codex catalog becomes empty, deck-codex stays empty, both stay routable, and models-updated fires.
  h.emitted.length = 0
  assert.deepEqual(
    await manage({ action: 'subscription-provider-visibility', provider: 'codex', hidden: true }),
    { provider: 'codex', hidden: true },
  )
  assert.deepEqual(await h.llm.listModels('codex'), [])
  assert.deepEqual(await h.llm.listModels('deck-codex'), [])
  const hideEvents = h.emitted.filter(([ev]) => ev === 'llm/models-updated').map(([, id]) => id)
  assert.ok(hideEvents.includes('codex'))
  assert.ok(hideEvents.includes('deck-codex'))
  assert.equal((await h.llm.resolveModelInfo('codex', 'gpt-5.4')).id, 'gpt-5.4')
  assert.equal((await h.llm.resolveModelInfo('deck-codex', 'gpt-5.4')).id, 'gpt-5.4')

  // Restore via alias deck-codex -> normalized to codex; codex returns to selector while deck-codex remains catalog-hidden.
  h.emitted.length = 0
  assert.deepEqual(
    await manage({ action: 'subscription-provider-visibility', provider: 'deck-codex', hidden: false }),
    { provider: 'codex', hidden: false },
  )
  assert.deepEqual((await h.llm.listModels('codex')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
  assert.deepEqual(await h.llm.listModels('deck-codex'), [])
  const showEvents = h.emitted.filter(([ev]) => ev === 'llm/models-updated').map(([, id]) => id)
  assert.ok(showEvents.includes('codex'))
  assert.ok(showEvents.includes('deck-codex'))

  // Hide via alias deck-codex -> stored canonical id is codex (never deck-codex).
  assert.deepEqual(
    await manage({ action: 'subscription-provider-visibility', provider: 'deck-codex', hidden: true }),
    { provider: 'codex', hidden: true },
  )
  assert.deepEqual(h.records.get('model-deck/provider-visibility'), { kind: 'grant', payload: { hidden: ['codex'] } })
  assert.deepEqual(await h.llm.listModels('codex'), [])
  assert.deepEqual(await h.llm.listModels('deck-codex'), [])
})

test('provider-level visibility persists credential record structure and restores across reload', async () => {
  const shared = new Map()
  const makeReloadable = () => {
    const h = createHarness()
    h.ctx.credentials = {
      readRecord: async key => structuredClone(shared.get(key)),
      modifyRecord: async (key, fn) => shared.set(key, await fn(structuredClone(shared.get(key)))),
    }
    return h
  }
  const upstreamApply = async (scoped, cfg) => {
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  }

  const h1 = makeReloadable()
  const manage1 = await installSubscriptions(h1.ctx, upstreamApply)
  await manage1({ action: 'subscription-visibility', provider: 'grok', hidden: ['gpt-5.3'] })
  await manage1({ action: 'subscription-provider-visibility', provider: 'grok', hidden: true })
  await manage1({ action: 'subscription-provider-visibility', provider: 'deck-codex', hidden: true })

  assert.deepEqual(shared.get('model-deck/provider-visibility'), {
    kind: 'grant',
    payload: { hidden: ['codex', 'grok'] },
  })
  assert.deepEqual(shared.get('model-deck/grok-visibility'), {
    kind: 'grant',
    payload: { hidden: ['gpt-5.3'] },
  })
  await h1.disposeDeck()

  const h2 = makeReloadable()
  const manage2 = await installSubscriptions(h2.ctx, upstreamApply)
  assert.deepEqual(await manage2({ action: 'subscription-provider-list' }), {
    providers: [
      { provider: 'codex', hidden: true },
      { provider: 'claude', hidden: false },
      { provider: 'grok', hidden: true },
      { provider: 'copilot', hidden: false },
      { provider: 'google-ai-ultra', hidden: false },
    ],
  })
  assert.deepEqual(await h2.llm.listModels('codex'), [])
  assert.deepEqual(await h2.llm.listModels('deck-codex'), [])
  assert.deepEqual(await h2.llm.listModels('grok'), [])
  assert.deepEqual((await h2.llm.listModels('claude')).map(m => m.id), ['gpt-5.4', 'gpt-5.3'])
})

test('subscription-provider-visibility rejects invalid provider or hidden value with readable InputError', async () => {
  const { ctx, records } = createHarness()
  const manage = await installSubscriptions(ctx, async (scoped, cfg) => {
    for (const id of cfg.providers) scoped.llm.registerAdapter([id], makeAdapter('embedded'))
  })

  for (const badProvider of ['openai', '', undefined, null, 42]) {
    await assert.rejects(
      manage({ action: 'subscription-provider-visibility', provider: badProvider, hidden: true }),
      err => err instanceof InputError && err.message.includes('未知订阅服务商'),
    )
  }
  for (const badHidden of ['true', 1, 0, undefined, null, []]) {
    await assert.rejects(
      manage({ action: 'subscription-provider-visibility', provider: 'claude', hidden: badHidden }),
      err => err instanceof InputError && err.message.length > 0,
    )
  }
  assert.equal(records.has('model-deck/provider-visibility'), false)
})
