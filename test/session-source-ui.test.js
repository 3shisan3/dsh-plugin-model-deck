import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { transformSync } from 'esbuild'

// Real React + jsdom mount of the model-menu session source row and pane.
// Run with DSH_ROOT pointing at a built DSH source checkout; no live API.
const checkout = process.env.DSH_ROOT
test('session source row and pane mount with real React and cover source flows', {
  skip: !checkout && 'Set DSH_ROOT to the DSH checkout', timeout: 30000,
}, async t => {
  const web = createRequire(join(checkout, 'apps/web/package.json'))
  const { JSDOM } = web('jsdom')
  const dom = new JSDOM('', { url: 'https://test.invalid' })
  const { window } = dom
  const { document } = window
  window.HTMLDialogElement.prototype.close ??= function () { this.open = false }
  const previous = new Map()
  function provide(key, value) {
    previous.set(key, Object.getOwnPropertyDescriptor(globalThis, key))
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  }
  const modules = new Map(['react', 'react-dom', 'react/jsx-runtime'].map(id => [id, pathToFileURL(web.resolve(id)).href]))
  const hooks = registerHooks({
    resolve(id, context, next) {
      if (id === '@deepseek-ai/dsh-client-ui-primitives') return { shortCircuit: true, url: new URL('../ui/primitives.jsx', import.meta.url).href }
      if (modules.has(id)) return { shortCircuit: true, url: modules.get(id) }
      return next(id, context)
    },
    load(url, context, next) {
      if (!url.endsWith('.jsx')) return next(url, context)
      const source = transformSync(readFileSync(new URL(url), 'utf8'), { loader: 'jsx', format: 'esm' }).code
      return { shortCircuit: true, format: 'module', source }
    },
  })
  const cleanup = []
  t.after(async () => {
    for (const release of cleanup.reverse()) await release?.()
    hooks.deregister()
    window.close()
    for (const [key, before] of previous) {
      if (before) Object.defineProperty(globalThis, key, before)
      else delete globalThis[key]
    }
  })
  provide('window', window)
  provide('document', document)
  provide('IS_REACT_ACT_ENVIRONMENT', true)
  for (const key of ['localStorage', 'HTMLElement', 'Element', 'Node']) provide(key, window[key])
  provide('fetch', async (_, { body }) => {
    const payload = JSON.parse(body)
    if (payload.action === 'subscription-provider-list') {
      return Response.json({ providers: [{ provider: 'codex', hidden: false }] })
    }
    return Response.json({ revision: 1, providers: [] })
  })
  provide('loadSubscriptions', () => ({ apply() {} }))

  const React = web('react')
  const { createRoot } = web('react-dom/client')

  // Per-session model directory with a live current selection.
  const currentBySession = new Map()
  const directoryListeners = new Map()
  const directoryFor = sessionId => ({
    async load() { return { current: currentBySession.get(sessionId) ?? null } },
    store: {
      getSnapshot: () => ({ current: currentBySession.get(sessionId) ?? null }),
      subscribe(fn) {
        if (!directoryListeners.has(sessionId)) directoryListeners.set(sessionId, new Set())
        directoryListeners.get(sessionId).add(fn)
        return () => directoryListeners.get(sessionId)?.delete(fn)
      },
    },
  })
  function setCurrent(sessionId, model) {
    currentBySession.set(sessionId, model)
    for (const fn of directoryListeners.get(sessionId) ?? []) fn()
  }

  const accounts = [
    { provider: 'codex', id: 'acc-a', label: 'Codex A', pooled: true, windows: [{ label: '5h', remaining: 90 }] },
    { provider: 'codex', id: 'acc-b', label: 'Codex B', pooled: true, windows: [] },
    { provider: 'codex', id: 'acc-c', label: 'Codex C', pooled: true, windows: [] },
    { provider: 'claude', id: 'cl-1', label: 'Claude 1', pooled: true, windows: [] },
  ]
  const pools = [
    { provider: 'codex', model: 'gpt-5', count: 2, accountIds: ['acc-a', 'acc-b'] },
    { provider: 'codex', model: 'codex-mini', count: 1, accountIds: ['acc-c'] },
    { provider: 'claude', model: 'claude-1', count: 1, accountIds: ['cl-1'] },
  ]
  const nativeBySession = new Map()
  const routingBySession = new Map()
  const calls = []
  let failNative = false
  let failRoute = false
  let failRoutingRead = false
  const rpc = {
    async call(channel, endpoint, payload, signal) {
      calls.push({ channel, endpoint, payload, signal })
      if (channel === '/api' && endpoint === 'model-deck/routing') {
        if (failRoutingRead) return { ok: false, error: { message: 'routing down' } }
        const data = routingBySession.get(payload.sessionId) ?? { accounts, pools, rules: [] }
        return { ok: true, value: data }
      }
      if (channel === '/model-deck' && endpoint === 'native') {
        const current = nativeBySession.get(payload.sessionId) ?? { enabled: false, bound: false, running: false, last: null }
        if (payload.action === 'status') return { ok: true, value: current }
        if (payload.action === 'set-mode') {
          if (failNative) return { ok: false, error: { message: 'running' } }
          const next = { ...current, enabled: payload.enabled }
          nativeBySession.set(payload.sessionId, next)
          return { ok: true, value: next }
        }
      }
      if (channel === '/api' && endpoint === 'model-deck/set-route') {
        if (failRoute) return { ok: false, error: { message: 'refused' } }
        const data = routingBySession.get(payload.value) ?? { accounts, pools, rules: [] }
        const rules = (data.rules ?? []).filter(rule => !(rule.provider === payload.provider && rule.scope === 'session' && rule.value === payload.value))
        if (payload.accountId) rules.push({ provider: payload.provider, scope: 'session', value: payload.value, accountId: payload.accountId })
        routingBySession.set(payload.value, { ...data, rules })
        return { ok: true, value: { ok: true } }
      }
      throw new Error('unexpected rpc ' + channel + ' ' + endpoint)
    },
  }

  const slots = new Map()
  const dictionaries = new Map()
  let language = 'zh'
  const services = { connection: { rpc }, modelDirectories: { directoryFor } }
  const { default: plugin } = await import('../ui/main.jsx')
  plugin.apply({
    get: key => services[key],
    effect(fn) {
      const release = fn()
      if (typeof release === 'function') cleanup.push(release)
      return release
    },
    slots: {
      inject: (_, setup) => setup(),
      register(spec, Component) {
        const key = `${spec.name}:${spec.key || spec.id}`
        slots.set(key, { spec, Component })
        return () => slots.delete(key)
      },
    },
    locale: {
      register(ns, dict) { dictionaries.set(ns, dict); return () => dictionaries.delete(ns) },
      bind: ns => (key, params) => {
        let text = dictionaries.get(ns)?.[language]?.[key] ?? key
        for (const [name, value] of Object.entries(params ?? {})) text = text.replaceAll(`{${name}}`, String(value))
        return text
      },
    },
  })
  await new Promise(resolve => setImmediate(resolve))
  const rowSlot = slots.get('conversation.input.model.options:model-deck-session-source')
  const paneSlot = slots.get('conversation.input.model.pane:model-deck-session-source')
  const statusSlot = slots.get('conversation.composer.dock:model-deck-native-status')
  assert.ok(rowSlot, 'row slot registered')
  assert.ok(paneSlot, 'pane slot registered')
  assert.ok(statusSlot, 'status slot registered')
  assert.equal(paneSlot.spec.key, 'model-deck-session-source')

  async function flush(turns = 8) {
    for (let i = 0; i < turns; i++) {
      await React.act(async () => { await new Promise(resolve => setImmediate(resolve)) })
    }
  }
  function mountElement(element) {
    const host = document.createElement('div')
    document.body.append(host)
    const root = createRoot(host)
    cleanup.push(() => React.act(() => root.unmount()))
    React.act(() => { root.render(element) })
    return { host, root }
  }
  async function mountRow(sessionId, controls = {}) {
    const { spec, Component } = rowSlot
    const props = {
      ...spec.inject(sessionId),
      locked: false,
      dismiss: controls.dismiss ?? (() => {}),
      reportFailure: controls.reportFailure ?? (() => {}),
      openPane: pane => { (controls.opened ??= []).push(pane) },
    }
    const mounted = mountElement(React.createElement(Component, props))
    await flush()
    return { ...mounted, controls }
  }
  async function mountPane(sessionId, controls = {}) {
    const { spec, Component } = paneSlot
    const state = {
      dismiss: 0,
      failures: [],
      ...controls,
    }
    const props = {
      ...spec.inject(sessionId),
      locked: state.locked ?? false,
      dismiss: () => { state.dismiss++; state.onDismiss?.() },
      reportFailure: message => { state.failures.push(message) },
    }
    const mounted = mountElement(React.createElement(Component, props))
    await flush()
    return { ...mounted, state }
  }
  const buttons = (host, selector) => [...host.querySelectorAll(selector)]
  const option = (host, value) => host.querySelector(`button[data-source-option="${value}"]`)
  const click = async element => { assert.ok(element, 'element exists'); await React.act(async () => { element.click() }); await flush() }
  const resetCapture = () => {
    calls.length = 0
    failNative = false
    failRoute = false
    failRoutingRead = false
  }

  // 1. Root row visibility and value.
  setCurrent('A', { provider: 'codex', model: 'gpt-5' })
  setCurrent('B', { provider: 'codex', model: 'codex-mini' })
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  resetCapture()
  const rowA = await mountRow('A')
  let rowButton = rowA.host.querySelector('button[role="menuitem"]')
  assert.ok(rowButton, 'row shown for a pooled model')
  assert.equal(rowButton.getAttribute('data-model-menu-pane'), 'model-deck-session-source')
  assert.match(rowButton.textContent, /本会话来源/)
  assert.match(rowButton.textContent, /自动账号池/)
  await click(rowButton)
  assert.deepEqual(rowA.controls.opened, [{ key: 'model-deck-session-source', title: '本会话来源' }])
  React.act(() => rowA.root.unmount())

  // Unpooled model without rule/native is hidden.
  setCurrent('C', { provider: 'custom', model: 'plain' })
  nativeBySession.set('C', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('C', { accounts, pools, rules: [] })
  const rowC = await mountRow('C')
  assert.equal(rowC.host.querySelector('button[role="menuitem"]'), null, 'hidden for custom/unpooled models')
  React.act(() => rowC.root.unmount())

  // Codex native keeps the row visible even outside a pool; other providers ignore it.
  setCurrent('D', { provider: 'codex', model: 'unsupported' })
  nativeBySession.set('D', { enabled: true, bound: false, running: false, last: null })
  routingBySession.set('D', { accounts, pools, rules: [] })
  const rowD = await mountRow('D')
  assert.match(rowD.host.querySelector('button[role="menuitem"]').textContent, /本机 Codex 原生/)
  React.act(() => rowD.root.unmount())
  setCurrent('E', { provider: 'claude', model: 'other-claude' })
  nativeBySession.set('E', { enabled: true, bound: false, running: false, last: null })
  routingBySession.set('E', { accounts, pools, rules: [] })
  const rowE = await mountRow('E')
  assert.equal(rowE.host.querySelector('button[role="menuitem"]'), null, 'Codex native does not show on unrelated models')
  React.act(() => rowE.root.unmount())

  // Session rule for a now-unsupported model still shows the row so it can be changed.
  setCurrent('F', { provider: 'codex', model: 'unsupported' })
  nativeBySession.set('F', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('F', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'F', accountId: 'acc-c' }] })
  const rowF = await mountRow('F')
  assert.match(rowF.host.querySelector('button[role="menuitem"]').textContent, /Codex C/)
  React.act(() => rowF.root.unmount())

  // A source read failure stays visible, and the row can retry it.
  resetCapture()
  setCurrent('G', { provider: 'codex', model: 'gpt-5' })
  nativeBySession.set('G', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('G', { accounts, pools, rules: [] })
  failRoutingRead = true
  const rowG = await mountRow('G')
  const retryRow = rowG.host.querySelector('button[data-model-deck-source-retry]')
  assert.ok(retryRow, 'failed load shows a retry entry instead of disappearing')
  assert.match(retryRow.textContent, /读取失败/)
  failRoutingRead = false
  await click(retryRow)
  assert.match(rowG.host.querySelector('button[role="menuitem"]').textContent, /自动账号池/)
  React.act(() => rowG.root.unmount())

  // A Codex session without any account pool can enable native for the first time.
  resetCapture()
  setCurrent('H', { provider: 'codex', model: 'no-pool' })
  nativeBySession.set('H', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('H', { accounts, pools: [], rules: [] })
  const rowH = await mountRow('H')
  assert.ok(rowH.host.querySelector('button[role="menuitem"]'), 'native-only Codex session is reachable')
  const paneH = await mountPane('H')
  assert.match(option(paneH.host, 'native').textContent, /尚未验证/)
  assert.equal(option(paneH.host, 'native').getAttribute('aria-checked'), 'false')
  assert.equal(option(paneH.host, 'auto').getAttribute('aria-checked'), 'true')
  await click(option(paneH.host, 'native'))
  assert.equal(nativeBySession.get('H').enabled, true)
  assert.equal(paneH.state.dismiss, 1)
  React.act(() => { rowH.root.unmount(); paneH.root.unmount() })

  // 2. Pane lists only current-model pool members, with native details and back button.
  setCurrent('A', { provider: 'codex', model: 'gpt-5' })
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  resetCapture()
  const paneA = await mountPane('A')
  assert.match(paneA.host.textContent, /Codex \/ gpt-5/)
  assert.match(paneA.host.textContent, /只影响本会话；不切换模型/)
  assert.ok(option(paneA.host, 'auto'))
  assert.ok(option(paneA.host, 'account:acc-a'))
  assert.ok(option(paneA.host, 'account:acc-b'))
  assert.equal(option(paneA.host, 'account:acc-c'), null, 'same-provider account outside this model pool is not listed')
  assert.equal(option(paneA.host, 'account:cl-1'), null, 'other provider accounts are not listed')
  assert.equal(option(paneA.host, 'auto').getAttribute('aria-checked'), 'true')
  assert.equal(option(paneA.host, 'native').getAttribute('role'), 'menuitemradio')
  assert.equal(option(paneA.host, 'native').getAttribute('aria-checked'), 'false')
  assert.match(option(paneA.host, 'native').textContent, /本机 Codex 原生续聊（只读）/)
  assert.match(option(paneA.host, 'native').textContent, /本机 CLI 默认登录/)
  assert.match(option(paneA.host, 'native').textContent, /不走账号池/)
  assert.match(option(paneA.host, 'native').textContent, /不导入旧聊天/)
  assert.match(option(paneA.host, 'account:acc-a').textContent, /5h 90%/)
  const back = paneA.host.querySelector('button[data-model-deck-source-back]')
  assert.ok(back)
  assert.match(back.textContent, /返回模型/)
  await click(back)
  assert.equal(paneA.state.dismiss, 1)
  assert.equal(failNative || failRoute, false)
  React.act(() => paneA.root.unmount())

  // 3. Selecting an account writes the session rule and dismisses.
  resetCapture()
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneAcc = await mountPane('A')
  await click(option(paneAcc.host, 'account:acc-a'))
  const routeCalls = calls.filter(call => call.endpoint === 'model-deck/set-route')
  assert.equal(routeCalls.length, 1)
  assert.deepEqual(routeCalls[0].payload, { provider: 'codex', scope: 'session', value: 'A', accountId: 'acc-a' })
  assert.equal(calls.some(call => call.endpoint === 'native' && call.payload.action === 'set-mode'), false)
  assert.equal(paneAcc.state.dismiss, 1)
  assert.equal(option(paneAcc.host, 'account:acc-a').getAttribute('aria-checked'), 'true')
  React.act(() => paneAcc.root.unmount())

  // 4. Native enabled: account/auto first disable native, then write the rule.
  resetCapture()
  nativeBySession.set('A', { enabled: true, bound: true, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  nativeBySession.get('A').preflight = { ready: false, reason: 'CLI missing', sandbox: 'unknown' }
  const paneFromNative = await mountPane('A')
  assert.equal(option(paneFromNative.host, 'native').disabled, true)
  assert.match(option(paneFromNative.host, 'native').textContent, /CLI missing/)
  assert.equal(option(paneFromNative.host, 'native').getAttribute('aria-checked'), 'true')
  await click(option(paneFromNative.host, 'account:acc-b'))
  assert.deepEqual(calls.filter(call => call.endpoint === 'native' || call.endpoint === 'model-deck/set-route').map(call => [
    call.endpoint, call.payload.action ?? 'set-route', call.payload.enabled ?? call.payload.accountId,
  ]), [
    ['native', 'status', undefined],
    ['native', 'set-mode', false],
    ['model-deck/set-route', 'set-route', 'acc-b'],
  ])
  assert.equal(paneFromNative.state.dismiss, 1)
  React.act(() => paneFromNative.root.unmount())

  resetCapture()
  nativeBySession.set('A', { enabled: true, bound: true, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'A', accountId: 'acc-b' }] })
  const paneAuto = await mountPane('A')
  await click(option(paneAuto.host, 'auto'))
  assert.deepEqual(calls.filter(call => call.payload?.action === 'set-mode' || call.endpoint === 'model-deck/set-route')
    .map(call => [call.payload.action ?? 'set-route', call.payload.enabled ?? call.payload.accountId]), [
    ['set-mode', false], ['set-route', ''],
  ])
  assert.equal(paneAuto.state.dismiss, 1)
  React.act(() => paneAuto.root.unmount())

  // 5. Native selection enables native, then clears the session lock.
  resetCapture()
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'A', accountId: 'acc-a' }] })
  const paneNative = await mountPane('A')
  assert.equal(option(paneNative.host, 'account:acc-a').getAttribute('aria-checked'), 'true')
  await click(option(paneNative.host, 'native'))
  assert.deepEqual(calls.filter(call => call.payload?.action === 'set-mode' || call.endpoint === 'model-deck/set-route')
    .map(call => [call.payload.action ?? 'set-route', call.payload.enabled ?? call.payload.accountId]), [
    ['set-mode', true], ['set-route', ''],
  ])
  assert.equal(paneNative.state.dismiss, 1)
  assert.equal(option(paneNative.host, 'native').getAttribute('aria-checked'), 'true')
  assert.deepEqual(paneNative.state.failures, [])
  React.act(() => paneNative.root.unmount())

  // 6. Failures report through reportFailure and never dismiss as success.
  resetCapture()
  failNative = true
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneNativeFail = await mountPane('A')
  await click(option(paneNativeFail.host, 'native'))
  assert.equal(paneNativeFail.state.dismiss, 0)
  assert.equal(paneNativeFail.state.failures.length, 1)
  assert.match(paneNativeFail.state.failures[0], /无法开启本机 Codex 原生续聊/)
  assert.equal(calls.some(call => call.endpoint === 'model-deck/set-route'), false, 'does not clear lock after failed enable')
  assert.match(paneNativeFail.host.querySelector('[role=alert]').textContent, /无法开启本机 Codex/)
  React.act(() => paneNativeFail.root.unmount())

  resetCapture()
  failRoute = true
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'A', accountId: 'acc-a' }] })
  const paneClearFail = await mountPane('A')
  await click(option(paneClearFail.host, 'native'))
  assert.equal(paneClearFail.state.dismiss, 0)
  assert.equal(paneClearFail.state.failures.length, 1)
  assert.match(paneClearFail.state.failures[0], /未能清除本会话账号锁定/)
  assert.deepEqual(calls.filter(call => call.payload?.action === 'set-mode').map(call => call.payload.enabled),
    [true, false], 'route-clear failure rolls native back to its previous state')
  assert.equal(nativeBySession.get('A').enabled, false)
  assert.equal(option(paneClearFail.host, 'account:acc-a').getAttribute('aria-checked'), 'true')
  assert.match(paneClearFail.state.failures[0], /已恢复之前的来源/)
  React.act(() => paneClearFail.root.unmount())

  // Switching from native to a locked account also rolls back if the route write fails.
  resetCapture()
  failRoute = true
  nativeBySession.set('A', { enabled: true, bound: true, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneNativeRouteFail = await mountPane('A')
  await click(option(paneNativeRouteFail.host, 'account:acc-a'))
  assert.equal(paneNativeRouteFail.state.dismiss, 0)
  assert.equal(nativeBySession.get('A').enabled, true, 'native source restored after route failure')
  assert.equal(option(paneNativeRouteFail.host, 'native').getAttribute('aria-checked'), 'true')
  assert.deepEqual(calls.filter(call => call.payload?.action === 'set-mode').map(call => call.payload.enabled), [false, true])
  assert.match(paneNativeRouteFail.state.failures[0], /未能保存本会话来源/)
  assert.match(paneNativeRouteFail.state.failures[0], /已恢复之前的来源/)
  React.act(() => paneNativeRouteFail.root.unmount())

  resetCapture()
  failRoute = true
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneRouteFail = await mountPane('A')
  await click(option(paneRouteFail.host, 'account:acc-a'))
  assert.equal(paneRouteFail.state.dismiss, 0)
  assert.equal(paneRouteFail.state.failures.length, 1)
  assert.match(paneRouteFail.state.failures[0], /未能保存本会话来源/)
  assert.equal(option(paneRouteFail.host, 'account:acc-a').disabled, false, 'retry stays possible after failure')
  React.act(() => paneRouteFail.root.unmount())

  resetCapture()
  failNative = true
  nativeBySession.set('A', { enabled: true, bound: true, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneDisableFail = await mountPane('A')
  await click(option(paneDisableFail.host, 'account:acc-a'))
  assert.equal(paneDisableFail.state.dismiss, 0)
  assert.match(paneDisableFail.state.failures[0], /无法关闭本机 Codex 原生续聊/)
  assert.equal(calls.some(call => call.endpoint === 'model-deck/set-route'), false)
  React.act(() => paneDisableFail.root.unmount())

  // 7. Non-Codex model: no native option and no native set-mode write even when Codex native is on.
  resetCapture()
  nativeBySession.set('A', { enabled: true, bound: false, running: false, last: null })
  setCurrent('A', { provider: 'claude', model: 'claude-1' })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneClaude = await mountPane('A')
  assert.equal(option(paneClaude.host, 'native'), null, 'native option only for exact codex provider')
  assert.ok(option(paneClaude.host, 'account:cl-1'))
  assert.equal(option(paneClaude.host, 'account:acc-a'), null)
  await click(option(paneClaude.host, 'account:cl-1'))
  assert.equal(calls.some(call => call.action === 'set-mode' || call.payload?.action === 'set-mode'), false)
  const claudeRoute = calls.find(call => call.endpoint === 'model-deck/set-route')
  assert.deepEqual(claudeRoute.payload, { provider: 'claude', scope: 'session', value: 'A', accountId: 'cl-1' })
  assert.equal(nativeBySession.get('A').enabled, true, 'Codex native stays on for other providers')
  assert.equal(paneClaude.state.dismiss, 1)
  React.act(() => paneClaude.root.unmount())

  // 8. Stale lock warning and clearing via automatic.
  resetCapture()
  setCurrent('A', { provider: 'codex', model: 'gpt-5' })
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'A', accountId: 'acc-c' }] })
  const paneStale = await mountPane('A')
  assert.match(paneStale.host.querySelector('[role=status]').textContent, /当前会话锁定的账号已不适用于此模型或已失效/)
  assert.equal(option(paneStale.host, 'account:acc-c'), null)
  assert.equal(option(paneStale.host, 'auto').getAttribute('aria-checked'), 'false')
  assert.equal(option(paneStale.host, 'native').getAttribute('aria-checked'), 'false')
  await click(option(paneStale.host, 'auto'))
  assert.deepEqual(calls.find(call => call.endpoint === 'model-deck/set-route').payload,
    { provider: 'codex', scope: 'session', value: 'A', accountId: '' })
  assert.equal(paneStale.state.dismiss, 1)
  React.act(() => paneStale.root.unmount())

  // 9. Keyboard focus stays inside the pane on Tab/Arrow keys; Escape is left to DSH.
  resetCapture()
  setCurrent('A', { provider: 'codex', model: 'gpt-5' })
  routingBySession.set('A', { accounts, pools, rules: [] })
  const paneKeys = await mountPane('A')
  const auto = option(paneKeys.host, 'auto')
  const accA = option(paneKeys.host, 'account:acc-a')
  const backBtn = paneKeys.host.querySelector('button[data-model-deck-source-back]')
  auto.focus()
  const tab = new window.KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
  await React.act(async () => { auto.dispatchEvent(tab) })
  assert.equal(tab.defaultPrevented, true, 'pane handles Tab instead of letting DSH dismiss')
  assert.equal(document.activeElement, accA)
  const arrow = new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true })
  await React.act(async () => { accA.dispatchEvent(arrow) })
  assert.equal(arrow.defaultPrevented, true)
  assert.notEqual(document.activeElement, accA)
  backBtn.focus()
  const shiftTab = new window.KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
  await React.act(async () => { backBtn.dispatchEvent(shiftTab) })
  assert.equal(shiftTab.defaultPrevented, true)
  assert.notEqual(document.activeElement, backBtn)
  const escape = new window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
  await React.act(async () => { backBtn.dispatchEvent(escape) })
  assert.equal(escape.defaultPrevented, false, 'Escape stays available for DSH to return to the root menu')
  await click(backBtn)
  assert.equal(paneKeys.state.dismiss, 1)
  React.act(() => paneKeys.root.unmount())

  // 10. Two sessions do not leak state into each other.
  resetCapture()
  setCurrent('A', { provider: 'codex', model: 'gpt-5' })
  setCurrent('B', { provider: 'codex', model: 'codex-mini' })
  nativeBySession.set('A', { enabled: false, bound: false, running: false, last: null })
  nativeBySession.set('B', { enabled: false, bound: false, running: false, last: null })
  routingBySession.set('A', { accounts, pools, rules: [] })
  routingBySession.set('B', { accounts, pools, rules: [{ provider: 'codex', scope: 'session', value: 'B', accountId: 'acc-c' }] })
  const rowA2 = await mountRow('A'), rowB2 = await mountRow('B')
  assert.match(rowA2.host.textContent, /自动账号池/)
  assert.match(rowB2.host.textContent, /Codex C/)
  const paneA2 = await mountPane('A'), paneB2 = await mountPane('B')
  assert.deepEqual(buttons(paneA2.host, 'button[data-source-option^="account:"]').map(b => b.dataset.sourceOption),
    ['account:acc-a', 'account:acc-b'])
  assert.deepEqual(buttons(paneB2.host, 'button[data-source-option^="account:"]').map(b => b.dataset.sourceOption),
    ['account:acc-c'])
  assert.equal(option(paneB2.host, 'account:acc-c').getAttribute('aria-checked'), 'true')
  await click(option(paneA2.host, 'account:acc-b'))
  assert.equal(paneA2.state.dismiss, 1)
  assert.equal(paneB2.state.dismiss, 0)
  assert.deepEqual(calls.filter(call => call.endpoint === 'model-deck/set-route').map(call => [call.payload.value, call.payload.accountId]),
    [['A', 'acc-b']], 'write uses the clicked session id only')
  assert.equal(routingBySession.get('B').rules[0].accountId, 'acc-c', 'session B rule untouched')
  React.act(() => { rowA2.root.unmount(); rowB2.root.unmount(); paneA2.root.unmount(); paneB2.root.unmount() })
})