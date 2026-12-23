import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { transformSync } from 'esbuild'

// Run with the React and test dependencies in a DSH source checkout. No client build or live API.
const checkout = process.env.DSH_ROOT
test('Subscriptions mounts the actual page with a single session-scoped native control', {
  skip: !checkout && 'Set DSH_ROOT to the DSH checkout', timeout: 15000,
}, async t => {
  const web = createRequire(join(checkout, 'apps/web/package.json'))
  const { JSDOM } = web('jsdom')
  const dom = new JSDOM('', { url: 'https://test.invalid' })
  const { window } = dom
  const { document } = window
  // jsdom 29 lacks close(); the account dialogs close on initial mount.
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
  const actions = []
  provide('fetch', async (_, { body }) => {
    const { action } = JSON.parse(body)
    actions.push(action)
    return Response.json(action === 'list' ? { revision: 1, providers: [] } : { providers: [{ provider: 'codex', hidden: false }] })
  })
  const React = web('react')
  const { createRoot } = web('react-dom/client')
  const subscriptions = await import('../vendor/subscriptions/lib/client/index.js')
  provide('loadSubscriptions', () => subscriptions)
  const { default: plugin } = await import('../ui/main.jsx')
  const slots = new Map(), dictionaries = new Map(), calls = [], listeners = new Set()
  let language = 'zh', current = { current: { provider: 'codex', model: 'one' } }
  const directory = { load: async () => current, store: {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    getSnapshot: () => current,
  } }
  const enabled = new Set(), logins = [], routes = []
  const accounts = [{ provider: 'codex', id: 'one', pooled: true }, { provider: 'claude', id: 'two', pooled: true }]
  const rules = [{ provider: 'codex', scope: 'session', value: 'B', accountId: 'one' }]
  const rpc = { async call(channel, method, payload) {
    if (method === 'model-deck/routing') {
      if (payload.sessionId === 'broken') return { ok: false }
      return { ok: true, value: { accounts, rules, pools: [{ provider: 'claude', model: 'two', count: 1 }] } }
    }
    if (method === 'model-deck/set-route') {
      routes.push({ channel, ...payload })
      rules.push(payload)
      return { ok: true, value: { ok: true } }
    }
    if (method === 'subscriptions-auth.status') return { ok: true, value: { providers: { codex: { accounts: [] } } } }
    if (method === 'subscriptions-auth.login' || method === 'subscriptions-auth.cancel') {
      logins.push([method, payload.provider])
      return { ok: true, value: { authorizeUrl: 'https://auth.invalid' } }
    }
    if (method.startsWith('subscriptions-auth.')) return { ok: false }
    calls.push({ channel, method, ...payload })
    if (payload.action === 'set-mode') enabled[payload.enabled ? 'add' : 'delete'](payload.sessionId)
    return { ok: true, value: { enabled: enabled.has(payload.sessionId), bound: payload.action !== 'reset', running: false } }
  } }
  const services = { connection: { rpc }, modelDirectories: { directoryFor: () => directory } }
  plugin.apply({
    get: key => services[key],
    effect(fn) { const release = fn(); cleanup.push(release); return release },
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
      bind: ns => key => dictionaries.get(ns)[language][key],
    },
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal([...slots.keys()].some(key => key.startsWith('settings.')), false)
  assert.equal(slots.get('sidebar.panellist:subscriptions').spec.label(), '订阅')
  const { Component, spec } = slots.get('main:subscriptions')
  const node = document.createElement('div')
  document.body.append(node)
  const root = createRoot(node)
  cleanup.push(() => React.act(() => root.unmount()))
  const render = id => React.act(async () => {
    const byId = id ? { [id]: { id, retainedBy: { mainView: 1 } } } : {}
    root.render(React.createElement(Component, { ...spec.inject(), useSessions: fn => fn({ byId }) }))
  })
  const button = (label, area = node) => [...area.querySelectorAll('button')].find(b => b.textContent === label)
  const click = element => React.act(async () => element.click())
  const choose = (select, value) => React.act(async () => {
    assert.ok(!select.disabled)
    select.value = value
    select.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
  const provider = () => node.querySelector('select[aria-label="管理服务商"]')
  const account = () => node.querySelector('select[aria-label="本会话账号"]')
  const native = () => button('本机 Codex 续聊（只读）')
  const checked = () => native().getAttribute('aria-checked')
  const more = () => node.querySelector('.mdk-routing button[aria-expanded]')
  await render(null)
  assert.equal(node.querySelectorAll('[role=tablist]').length, 1)
  assert.deepEqual([...node.querySelectorAll('[role=tab]')].map(tab => tab.textContent), ['用量看板', '账号管理'])
  assert.equal(node.querySelector('.mdk-nav'), null)
  assert.equal(button('账号调度'), undefined)
  assert.equal(button('账号与用量'), undefined)
  const usage = node.querySelector('[data-subscriptions-tabpanel=usage]')
  const management = node.querySelector('[data-subscriptions-tabpanel=accounts]')
  assert.equal(usage.hidden, false)
  assert.equal(management.hidden, true)
  assert.ok(usage.contains(native()))
  assert.ok(management.contains(button('自定义 API')))
  assert.ok(account().disabled)
  assert.ok(native().disabled)
  assert.match(node.textContent, /请先打开一个 DSH 会话/)
  assert.equal(calls.length, 0)
  await render('A')
  assert.equal(usage.querySelectorAll('[role=switch]').length, 1)
  assert.equal(native().getAttribute('role'), 'switch')
  assert.ok(node.textContent.includes('仅筛选账号与开关，不会切换主聊天模型'))
  assert.equal(provider().value, 'codex')
  assert.equal(account().value, '')
  assert.equal(more().getAttribute('aria-expanded'), 'false')
  assert.equal(button('解除绑定'), undefined)
  assert.equal(node.querySelector('textarea'), null)
  assert.equal(checked(), 'false')
  await React.act(async () => native().click())
  assert.equal(checked(), 'true')
  assert.ok(account().disabled)
  assert.match(usage.textContent, /已开启/)
  await click(more())
  assert.match(usage.textContent, /已绑定原生线程/)
  await React.act(async () => {
    current = { current: { provider: 'claude', model: 'two' } }
    for (const fn of listeners) fn()
  })
  assert.ok(node.textContent.includes('claude / two'))
  await choose(provider(), 'claude')
  assert.equal(native(), undefined)
  assert.equal(usage.querySelectorAll('[role=switch]').length, 0)
  assert.deepEqual([...account().options].map(option => option.value), ['', 'two'])
  await choose(account(), 'two')
  assert.equal(account().value, 'two')
  assert.deepEqual(routes, [{ channel: '/api', provider: 'claude', scope: 'session', value: 'A', accountId: 'two' }])
  assert.equal(calls.length, 2)
  await render('B')
  assert.equal(provider().value, 'codex')
  assert.equal(account().value, 'one')
  assert.equal(more().getAttribute('aria-expanded'), 'false')
  assert.equal(checked(), 'false')
  await choose(provider(), 'claude')
  assert.equal(account().value, '')
  assert.equal(native(), undefined)
  await render('A')
  assert.equal(checked(), 'true')
  assert.equal(account().value, '')
  await click(more())
  window.confirm = () => false
  await React.act(async () => button('解除绑定').click())
  assert.equal(calls.length, 4)
  window.confirm = () => true
  await React.act(async () => button('解除绑定').click())
  assert.equal(checked(), 'true')
  assert.equal(button('解除绑定'), undefined)
  assert.deepEqual(calls.map(c => [c.sessionId, c.action]), [['A','status'], ['A','set-mode'], ['B','status'], ['A','status'], ['A','reset']])
  assert.ok(calls.every(c => c.provider === 'codex' && c.channel === '/model-deck' && c.method === 'native'))

  await click(button('账号管理'))
  assert.equal(usage.hidden, true)
  assert.equal(management.hidden, false)
  const api = button('自定义 API')
  assert.equal(api.getAttribute('aria-expanded'), 'false')
  assert.equal(actions.includes('list'), false)
  await click(api)
  assert.equal(api.getAttribute('aria-expanded'), 'true')
  await click(button('添加服务商', management))
  await click(button('自定义兼容服务', management))
  const editor = document.getElementById(api.getAttribute('aria-controls'))
  assert.ok(button('保存', editor))
  await click(api)
  assert.ok(editor.hidden)
  const codex = management.querySelector('[data-subscription-provider=codex]')
  const opened = []
  window.open = url => opened.push(url)
  await click(button('登录', codex))
  assert.deepEqual(opened, ['https://auth.invalid'])
  await click(button('用量看板'))
  assert.equal(usage.hidden, false)
  assert.equal(checked(), 'true')
  await click(button('账号管理'))
  await click(button('取消', codex))
  assert.deepEqual(logins, [['subscriptions-auth.login', 'codex'], ['subscriptions-auth.cancel', 'codex']])
  await click(api)
  assert.ok(!editor.hidden && button('保存', editor))
  assert.equal(actions.filter(action => action === 'list').length, 1)
  await click(button('用量看板'))

  language = 'en'
  await render('broken')
  assert.match(node.textContent, /Routing unavailable/)
  assert.ok(!button('Native Codex chat (read-only)').disabled)
  assert.equal(slots.get('sidebar.panellist:subscriptions').spec.label(), 'Subscriptions')
  assert.ok(management.contains(button('Custom API')))
})
