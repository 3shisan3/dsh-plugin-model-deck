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
  window.HTMLDialogElement.prototype.showModal ??= function () { this.open = true }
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
  provide('requestAnimationFrame', fn => queueMicrotask(() => fn(performance.now())))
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
  let models = [], failSave = true, failRefresh = false
  const slots = new Map(), dictionaries = new Map(), calls = [], logins = [], listeners = new Set()
  let language = 'zh'
  const current = { current: { provider: 'codex', model: 'one' } }
  const directory = { load: async () => current, store: {
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
    getSnapshot: () => current,
  } }
  let email = 'fixture@example.invalid'
  let quota = 'Gemini weekly 剩余 42%\nFlash daily 剩余 88%'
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
    if (method === 'agy') {
      if (payload.action === 'refresh' && failRefresh) return { ok: false }
      if (payload.action === 'set-visibility') {
        if (failSave) return { ok: false }
        models = models.map(m => ({ ...m, hidden: payload.hidden.includes(m.id) }))
      }
      return { ok: true, value: { available: true, login: '已登录', email, quota, models } }
    }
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
  const rows = () => [...node.querySelectorAll('[data-provider-id]')]
  const order = () => rows().map(row => row.dataset.providerId)
  const initial = order()
  assert.ok(initial.includes('deck-agy') && initial.includes('codex'))
  const target = rows()[0]
  rows().forEach((row, i) => {
    row.getBoundingClientRect = () => new window.DOMRect(0, i * 100, 300, 100)
  })
  document.elementFromPoint = () => target
  const handle = rows().at(-1).querySelector('[data-provider-handle]')
  const pointer = (type, clientY) => React.act(async () => {
    handle.dispatchEvent(new window.PointerEvent(type, { bubbles: true, pointerId: 1, clientY, clientX: 10, isPrimary: true }))
  })
  await pointer('pointerdown', initial.length * 100 - 50)
  await pointer('pointermove', 10)
  await pointer('pointerup', 10)
  const moved = [initial.at(-1), ...initial.slice(0, -1)]
  assert.deepEqual(order(), moved)
  assert.deepEqual(JSON.parse(localStorage.getItem('model-deck.provider-order')), moved)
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

  assert.equal(calls.length, 1, 'tab changes reuse the cached snapshot')
  const card = () => management.querySelector('[data-agy-card]')
  await click(button('账号管理'))
  const toggle = () => node.querySelector('[data-account-toggle=deck-agy]')
  assert.equal(toggle().getAttribute('aria-expanded'), 'false')
  await click(toggle())
  assert.equal(toggle().getAttribute('aria-expanded'), 'true')
  assert.doesNotMatch(card().textContent, /本机默认账号/)
  assert.match(card().textContent, /已登录/)
  assert.ok(card().textContent.includes(email))
  await click(toggle())
  assert.equal(toggle().getAttribute('aria-expanded'), 'false')
  assert.ok(card().textContent.includes(email))
  await click(toggle())
  assert.ok(card().matches('.dsh-subscription-settings-card.dsh-subscription-provider-card'))
  assert.equal(usage.querySelector('[data-agy-card]'), null)
  assert.equal(management.querySelector('[data-agy-summary]'), null)
  const manage = () => card().querySelector('button[data-agy-manage]')
  assert.equal(manage().textContent.trim(), '管理')
  assert.ok(manage().querySelector('svg'))
  const dialog = () => document.querySelector('dialog[open]:has([data-agy-models])')
  const refresh = () => click(card().querySelector('button[data-agy-refresh]'))
  async function closeManager() {
    await click(button('关闭', dialog()))
    assert.ok(!dialog())
    assert.ok(!card().querySelector('[data-agy-models], [data-agy-search]'))
  }
  function snapshot(percent) {
    assert.match(card().textContent, /Gemini weekly/)
    assert.match(card().textContent, /Flash daily/)

    assert.deepEqual(card().textContent.match(/\d+%/g), [`${100 - parseInt(percent, 10)}%`, '12%'])
    assert.equal(usage.querySelector('[data-agy-summary]'), null)
    assert.doesNotMatch(usage.textContent, /Gemini weekly|Flash daily/)
  }
  snapshot('42%')
  assert.ok(!dialog())
  assert.match(card().textContent, /在模型选择器中显示/)
  assert.match(card().textContent, /刷新模型/)
  quota = 'Gemini weekly 剩余 17%\nFlash daily 剩余 88%'
  await refresh()
  snapshot('17%')
  await click(button('用量看板'))
  assert.deepEqual(calls, ['status', 'refresh'].map(action => ({ channel: '/model-deck', method: 'agy', action })))
  await click(button('账号管理'))
  email = undefined
  for (quota of ['未知', '']) {
    await refresh()
    assert.match(card().textContent, /本机默认账号/)
    assert.doesNotMatch(card().textContent, /@/)
    assert.match(card().textContent, /未知/)
    assert.doesNotMatch(card().textContent, /%|NaN|undefined/)
    assert.equal(card().querySelector('progress, [role=progressbar]'), null)
  }
  await click(manage())
  assert.match(dialog().textContent, /暂无可用模型/)
  await closeManager()
  models = [{ id:'a', label:'Alpha', efforts:['low','high'] }, { id:'b', label:'Beta', hidden:true }]
  await refresh()
  assert.match(card().textContent, /显示中/)
  await click(manage())
  const list = dialog()
  assert.match(list.textContent, /low · high/)
  const search = value => React.act(async () => {
    const input = list.querySelector('[data-agy-search]')
    Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set.call(input, value)
    input.dispatchEvent(new window.Event('input', { bubbles: true }))
  })
  await search('beta')
  assert.match(list.textContent, /Beta/)
  assert.doesNotMatch(list.textContent, /Alpha/)
  await search('')
  assert.match(list.textContent, /Alpha/)
  const first = () => list.querySelector('[role=switch]')
  await click(first())
  assert.deepEqual(calls.at(-1).hidden, ['b','a'])
  assert.equal(first().checked, true)
  assert.match(list.textContent, /保存失败/)
  failSave = false
  await click(first())
  assert.equal(first().checked, false)
  await click([...list.querySelectorAll('button')].find(b => b.textContent === '恢复全部'))
  assert.deepEqual(calls.at(-1).hidden, [])
  assert.equal(first().checked, true)
  await closeManager()
  assert.doesNotMatch(card().textContent, /Alpha|Beta/)
  failRefresh = true
  await refresh()
  assert.ok(card().querySelector('[role=alert]'))

  await React.act(async () => root.render(null))
  await render()
  await click(button('账号管理'))
  assert.deepEqual(order(), moved)

  language = 'en'
  await render()
  assert.equal(slots.get('sidebar.panellist:subscriptions').spec.label(), 'Subscriptions')
  assert.ok(node.contains(button('Custom API')))
})
