import test from 'node:test'
import assert from 'node:assert/strict'
import { createSubscriptionContext, subscriptionContext } from '../ui/quota-ui.js'
import { isValidManageResponse } from '../ui/subscriptions-panel.js'

test('quota badge', async () => {
  const registrations = []
  const ctx = subscriptionContext({ slots: {
    inject: (_, init) => init(), register: spec => registrations.push(spec)
  } })
  const dock = 'conversation.composer.dock'
  const model = Object.freeze({ provider: 'deck-codex', model: 'astra' })
  let current = model
  ctx.slots.inject(dock, () => ctx.slots.register({ name: dock, id: 'subscription-usage',
    inject: rpc => ({ rpc, currentModel: async () => current }) }))
  ctx.slots.inject('main', () => ctx.slots.register({ name: 'main' }))
  assert.equal(registrations.length, 2)
  assert.equal(registrations[0].id, 'subscription-usage')
  const props = registrations[0].inject('session')
  assert.equal(props.rpc, 'session')
  assert.deepEqual(await props.currentModel(), { provider: 'codex', model: 'astra' })
  for (const provider of ['codex', 'gemini']) {
    current = { provider }
    assert.equal((await props.currentModel()).provider, provider)
  }
  current = undefined
  assert.equal(await props.currentModel(), undefined)
})

test('local context mounts full UI services and cleans up slots, effects, and inject fibers on dispose', async () => {
  const activeSlots = new Map()
  const activeEffects = new Set()
  const activeCommands = new Set()
  const disposedFibers = []
  const services = {
    connection: { rpc: { call: async () => ({ ok: true, value: {} }) } },
    layout: { selectPanel() {} },
    modelDirectories: { directoryFor() { return { load: async () => ({ current: null }) } } },
    commandUi: {
      register(cmd) {
        activeCommands.add(cmd.name)
        return () => activeCommands.delete(cmd.name)
      },
    },
  }
  const hostCtx = {
    locale: { register: () => () => {}, bind: () => k => k },
    get: key => services[key],
    slots: {
      inject(name, setup) {
        const regDispose = setup()
        return () => { if (typeof regDispose === 'function') regDispose() }
      },
      register(spec) {
        const key = `${spec.name}:${spec.id ?? spec.key ?? ''}`
        activeSlots.set(key, spec)
        return () => activeSlots.delete(key)
      },
    },
    effect(fn) {
      const cleanup = fn()
      const token = Symbol()
      activeEffects.add(token)
      return () => {
        activeEffects.delete(token)
        if (typeof cleanup === 'function') cleanup()
      }
    },
    inject(deps, cb) {
      const scopeEffects = []
      const scope = {
        get: key => services[key],
        effect(fn) {
          const cleanup = fn()
          scopeEffects.push(cleanup)
          return () => { if (typeof cleanup === 'function') cleanup() }
        },
      }
      cb(scope)
      return {
        dispose() {
          disposedFibers.push(deps.join(','))
          for (const clean of scopeEffects.splice(0).reverse()) clean?.()
        },
      }
    },
  }

  const { ctx, dispose } = createSubscriptionContext(hostCtx)
  assert.equal(ctx.get('connection'), services.connection)
  assert.equal(ctx.get('layout'), services.layout)
  assert.equal(ctx.get('modelDirectories'), ctx.get('modelDirectories'), 'wrapped modelDirectories keeps stable identity')
  assert.deepEqual(await ctx.get('modelDirectories').directoryFor('s1').load(), { current: null })
  assert.equal(ctx.locale, hostCtx.locale)

  let dictActive = false
  ctx.effect(() => {
    dictActive = true
    return () => { dictActive = false }
  })
  ctx.slots.inject('settings.section', () => ctx.slots.register({ name: 'settings.section', id: 'subscriptions' }))
  ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({ name: 'sidebar.panellist', id: 'subscriptions' }))
  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock', id: 'subscription-usage', inject: () => ({ rpc: services.connection.rpc, currentModel: async () => undefined }),
  }))
  ctx.inject(['commandUi'], scope => {
    const command = scope.get('commandUi')
    scope.effect(() => command.register({ name: 'fast' }))
  })

  assert.equal(dictActive, true)
  assert.equal(activeSlots.size, 3)
  assert.equal(activeEffects.size, 1)
  assert.deepEqual([...activeCommands], ['fast'])

  dispose()
  dispose() // idempotent

  assert.equal(dictActive, false)
  assert.equal(activeSlots.size, 0)
  assert.equal(activeEffects.size, 0)
  assert.equal(activeCommands.size, 0)
  assert.deepEqual(disposedFibers, ['commandUi'])
})

test('badge RPC guard blocks unloaded /api/subscriptions-auth.* calls, degrades cleanly, and never throws into model selector', async () => {
  const registrations = []
  let rpcCalls = 0
  let unavailableNotifications = 0
  const baseRpc = {
    async call(channel, endpoint) {
      rpcCalls++
      if (endpoint === 'subscriptions-auth.status') {
        throw new Error('transport failure for /api/subscriptions-auth.status: HTTP 404')
      }
      return { ok: true, value: {} }
    },
  }
  const { ctx, dispose, badgeState } = createSubscriptionContext({
    slots: {
      inject: (_, init) => init(),
      register: spec => { registrations.push(spec); return () => {} },
    },
  }, {
    onRouteUnavailable: () => { unavailableNotifications++ },
  })

  let throwModel = false
  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'subscription-usage',
    inject: () => ({
      rpc: baseRpc,
      currentModel: async () => {
        if (throwModel) throw new Error('directory not ready')
        return { provider: 'deck-codex', model: 'gpt-6.3-astra' }
      },
    }),
  }))

  const props1 = registrations[0].inject('s1')
  const props2 = registrations[0].inject('s1')
  assert.equal(props1.rpc, props2.rpc, 'wrapped rpc keeps stable identity within a mount')

  assert.deepEqual(await props1.currentModel(), { provider: 'codex', model: 'gpt-6.3-astra' })
  throwModel = true
  assert.equal(await props1.currentModel(), undefined, 'currentModel failure never throws')

  // First 404 hits transport once, trips circuit breaker, and produces readable degradation.
  const first = await props1.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(first.ok, false)
  assert.equal(first.error.code, 'unavailable')
  assert.equal(rpcCalls, 1)
  assert.equal(unavailableNotifications, 1)
  assert.equal(badgeState.get().degraded, true)
  assert.equal(badgeState.get().showFallback, true)
  assert.equal(badgeState.get().label, '订阅额度暂不可用')

  // Subsequent calls to unloaded /api/subscriptions-auth.* are blocked locally without hitting transport.
  const second = await props1.rpc.call('/api', 'subscriptions-auth.usage', { provider: 'codex', account: 'a1' })
  assert.equal(second.ok, false)
  assert.equal(rpcCalls, 1)
  assert.equal(unavailableNotifications, 1)

  // After dispose, even a fresh mount with routeAvailable=true never hits /api/subscriptions-auth.* once disposed.
  dispose()
  let postDisposeCalls = 0
  const fresh = createSubscriptionContext({
    slots: {
      inject: (_, init) => init(),
      register: spec => { registrations.push(spec); return () => {} },
    },
  })
  fresh.ctx.slots.inject('conversation.composer.dock', () => fresh.ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'subscription-usage',
    inject: () => ({
      rpc: { async call() { postDisposeCalls++; return { ok: true, value: {} } } },
      currentModel: async () => ({ provider: 'codex', model: 'm1' }),
    }),
  }))
  const freshProps = registrations[1].inject('s2')
  fresh.dispose()
  const blocked = await freshProps.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(blocked.ok, false)
  assert.equal(postDisposeCalls, 0)
  assert.equal(await freshProps.currentModel(), undefined)
})

test('transient 404 opens circuit with exponential backoff and recovers after cooldown or resetRoute', async () => {
  const registrations = []
  let clock = 1000
  let return404 = true
  let rpcCalls = 0
  const retryDelays = []
  const baseRpc = {
    async call(channel, endpoint) {
      rpcCalls++
      if (return404) {
        throw new Error(`transport failure for ${channel}/${endpoint}: HTTP 404`)
      }
      return { ok: true, value: { providers: {} } }
    },
  }
  const { ctx, dispose, badgeState, resetRoute } = createSubscriptionContext({
    slots: {
      inject: (_, init) => init(),
      register: spec => { registrations.push(spec); return () => {} },
    },
  }, {
    now: () => clock,
    retryBaseMs: 2000,
    retryMaxMs: 8000,
    onRouteUnavailable: delay => retryDelays.push(delay),
  })

  ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
    name: 'conversation.composer.dock',
    id: 'subscription-usage',
    inject: () => ({
      rpc: baseRpc,
      currentModel: async () => ({ provider: 'deck-codex', model: 'gpt-6.3-astra' }),
    }),
  }))

  const props = registrations[0].inject('s1')
  assert.deepEqual(await props.currentModel(), { provider: 'codex', model: 'gpt-6.3-astra' })

  // 1st transient 404 trips breaker for 2000ms.
  const first = await props.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(first.ok, false)
  assert.equal(rpcCalls, 1)
  assert.deepEqual(retryDelays, [2000])
  assert.equal(badgeState.get().degraded, true)
  assert.equal(badgeState.get().routeUnloaded, true)
  assert.equal(badgeState.get().showFallback, true)

  // Within cooldown window, call is blocked locally.
  clock = 2500
  const blocked = await props.rpc.call('/api', 'subscriptions-auth.usage', {})
  assert.equal(blocked.ok, false)
  assert.equal(rpcCalls, 1)

  // After 2000ms cooldown expires, still 404 -> probes once and backs off to 4000ms.
  clock = 3000
  const second404 = await props.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(second404.ok, false)
  assert.equal(rpcCalls, 2)
  assert.deepEqual(retryDelays, [2000, 4000])

  clock = 6999
  assert.equal((await props.rpc.call('/api', 'subscriptions-auth.status', {})).ok, false)
  assert.equal(rpcCalls, 2)

  // Route recovers -> once cooldown expires, probe succeeds and clears degraded state.
  return404 = false
  clock = 7000
  const recovered = await props.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(recovered.ok, true)
  assert.equal(rpcCalls, 3)
  assert.equal(badgeState.get().degraded, false)
  assert.equal(badgeState.get().routeUnloaded, false)
  assert.equal(badgeState.get().showFallback, false)

  // Another transient 404 restarts backoff at base 2000ms; explicit resetRoute recovers immediately.
  return404 = true
  clock = 8000
  assert.equal((await props.rpc.call('/api', 'subscriptions-auth.status', {})).ok, false)
  assert.equal(rpcCalls, 4)
  assert.deepEqual(retryDelays, [2000, 4000, 2000])

  return404 = false
  clock = 8100
  assert.equal((await props.rpc.call('/api', 'subscriptions-auth.status', {})).ok, false, 'still in cooldown before reset')
  assert.equal(rpcCalls, 4)

  resetRoute()
  assert.equal(badgeState.get().routeUnloaded, false)
  const immediateRecovery = await props.rpc.call('/api', 'subscriptions-auth.status', {})
  assert.equal(immediateRecovery.ok, true)
  assert.equal(rpcCalls, 5)
  assert.equal(badgeState.get().degraded, false)

  dispose()
})

test('local modelDirectories normalizes deck-codex to codex for /fast and SpeedSelect', async () => {
  let current = { provider: 'deck-codex', model: 'gpt-5.4' }
  const rawDirectories = {
    directoryFor() {
      return {
        store: { getSnapshot: () => ({ current, groups: [] }) },
        load: async () => ({ current, groups: [] }),
      }
    },
  }
  const hostCtx = {
    get: key => (key === 'modelDirectories' ? rawDirectories : undefined),
    slots: { inject: () => () => {}, register: () => () => {} },
  }

  const local = createSubscriptionContext(hostCtx)
  const localDirs = local.ctx.get('modelDirectories')
  assert.equal(localDirs, local.ctx.get('modelDirectories'))
  assert.deepEqual((await localDirs.directoryFor('s1').load()).current, { provider: 'codex', model: 'gpt-5.4' })
  assert.deepEqual(localDirs.directoryFor('s1').store.getSnapshot().current, { provider: 'codex', model: 'gpt-5.4' })

  current = { provider: 'codex', model: 'gpt-5.4' }
  assert.deepEqual((await localDirs.directoryFor('s1').load()).current, { provider: 'codex', model: 'gpt-5.4' })

  current = { provider: 'claude', model: 'claude-sonnet' }
  assert.deepEqual((await localDirs.directoryFor('s1').load()).current, { provider: 'claude', model: 'claude-sonnet' })


  local.dispose()
})

test('isValidManageResponse accepts new provider visibility actions and API lists', () => {
  assert.equal(isValidManageResponse('subscription-provider-list', { providers: [{ provider: 'codex', hidden: false }] }), true)
  assert.equal(isValidManageResponse('subscription-provider-list', { mode: 'local' }), false)
  assert.equal(isValidManageResponse('subscription-provider-visibility', { provider: 'claude', hidden: true }), true)
  assert.equal(isValidManageResponse('subscription-provider-visibility', { provider: 'claude' }), false)
  assert.equal(isValidManageResponse('list', { providers: [] }), true)
  assert.equal(isValidManageResponse('list', {}), false)
})

test('subscription context exposes the Model Deck manage bridge to the upstream client', () => {
  const bridge = { listProviderVisibility: async () => [], setProviderVisibility: async () => ({}) }
  const hostCtx = {
    get: () => undefined,
    slots: { inject: () => () => {}, register: () => () => {} },
  }

  const withBridge = createSubscriptionContext(hostCtx, { modelDeck: bridge })
  assert.equal(withBridge.ctx.get('modelDeck'), bridge, 'the bridge reaches the upstream client')
  withBridge.dispose()

  const withoutBridge = createSubscriptionContext(hostCtx)
  assert.equal(withoutBridge.ctx.get('modelDeck'), undefined, 'a missing bridge stays undefined')
  withoutBridge.dispose()
})
