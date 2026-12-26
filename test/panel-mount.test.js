import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire, registerHooks } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { transformSync } from 'esbuild'

// Run with the React and test dependencies in a DSH source checkout. No client build or live API.
const checkout = process.env.DSH_ROOT
test('Subscriptions mounts only usage dashboard and account management; model menu slots register', {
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
  const slots = new Map(), dictionaries = new Map(), calls = [], logins = [], listeners = new Set()
  let language = 'zh'
  const current = { current: { provider: 'codex', model: 'one' } }
  const directory = { load: async () => current, store: {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    getSnapshot: () => current,
  } }
  const rpc = { async call(channel, method, payload) {
    if (method === 'model-deck/routing') {
      return { ok: true, value: { accounts: [], rules: [], pools: [] } }
    }
    if (method === 'model-deck/set-route') return { ok: true, value: { ok: true } }
    if (method === 'subscriptions-auth.status') return { ok: true, value: { providers: { codex: { accounts: [] } } } }
    if (method === 'subscriptions-auth.login' || method === 'subscriptions-auth.cancel') {
      logins.push([method, payload.provider])
      return { ok: true, value: { authorizeUrl: 'https://auth.invalid' } }
    }
    if (method.startsWith('subscriptions-auth.')) return { ok: false }
    calls.push({ channel, method, ...payload })
    return { ok: true, value: { enabled: false, bound: false, running: false } }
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
      bind: ns => (key, params) => {
        let text = dictionaries.get(ns)?.[language]?.[key] ?? key
        for (const [name, value] of Object.entries(params ?? {})) text = text.replaceAll(`{${name}}`, String(value))
        return text
      },
    },
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal([...slots.keys()].some(key => key.startsWith('settings.')), false)
  assert.equal(slots.get('sidebar.panellist:subscriptions').spec.label(), '订阅')
  assert.ok(slots.get('conversation.input.model.options:model-deck-session-source'))
  assert.ok(slots.get('conversation.input.model.pane:model-deck-session-source'))
  assert.ok(slots.get('conversation.composer.dock:model-deck-native-status'))
  const { Component, spec } = slots.get('main:subscriptions')
  const node = document.createElement('div')
  document.body.append(node)
  const root = createRoot(node)
  cleanup.push(() => React.act(() => root.unmount()))
  const render = () => React.act(async () => {
    root.render(React.createElement(Component, { ...spec.inject(), useSessions: fn => fn({ byId: {} }) }))
  })
  const button = (label, area = node) => [...area.querySelectorAll('button')].find(b => b.textContent === label)
  const click = element => React.act(async () => element.click())
  await render()
  assert.equal(node.querySelectorAll('[role=tablist]').length, 1)
  assert.deepEqual([...node.querySelectorAll('[role=tab]')].map(tab => tab.textContent), ['用量看板', '账号管理'])
  assert.equal(node.querySelector('.mdk-routing'), null, 'no session routing widget on Subscriptions')
  assert.equal(node.querySelector('.mdk-nav'), null)
  assert.equal(button('账号调度'), undefined)
  assert.equal(button('账号与用量'), undefined)
  assert.equal(button('本机 Codex 续聊（只读）'), undefined)
  assert.equal(button('本机 Codex 原生续聊（只读）'), undefined)
  assert.equal(node.querySelector('select[aria-label="管理服务商"]'), null)
  assert.equal(node.querySelector('select[aria-label="本会话账号"]'), null)
  assert.doesNotMatch(node.textContent, /请先打开一个 DSH 会话|仅筛选账号与开关|上次订阅成功|当前所选模型/)
  const usage = node.querySelector('[data-subscriptions-tabpanel=usage]')
  const management = node.querySelector('[data-subscriptions-tabpanel=accounts]')
  assert.equal(usage.hidden, false)
  assert.equal(management.hidden, true)
  assert.equal(usage.querySelectorAll('[role=switch]').length, 0)
  assert.ok(management.contains(button('自定义 API')), 'custom API stays folded under Account management')
  assert.equal(management.querySelector('.mdk-routing'), null)
  assert.deepEqual(calls, [{ channel: '/model-deck', method: 'agy', action: 'status' }],
    'only cached CLI quota is read without a session from Subscriptions')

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
  await click(button('账号管理'))
  await click(button('取消', codex))
  assert.deepEqual(logins, [['subscriptions-auth.login', 'codex'], ['subscriptions-auth.cancel', 'codex']])
  await click(api)
  assert.ok(!editor.hidden && button('保存', editor))
  assert.equal(actions.filter(action => action === 'list').length, 1)
  await click(button('用量看板'))
  for (const call of calls) assert.deepEqual(call, { channel: '/model-deck', method: 'agy', action: 'status' },
    'tab changes should not write routes or re-run CLI discovery')

  language = 'en'
  await render()
  assert.equal(slots.get('sidebar.panellist:subscriptions').spec.label(), 'Subscriptions')
  assert.ok(management.contains(button('Custom API')))
})
