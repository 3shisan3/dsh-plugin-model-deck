import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
const { transformSync } = createRequire(import.meta.url)('esbuild')

function createMiniReact({ onFocusTrack } = {}) {
  const Fragment = Symbol('Fragment')
  const ForwardRef = Symbol('ForwardRef')
  const instances = new Map()
  let currentHookState = null
  let hookIndex = 0
  let pendingEffects = []
  let onStateUpdate = () => {}
  let idCounter = 0

  function depsChanged(prev, next) {
    if (!prev || !next || prev.length !== next.length) return true
    for (let i = 0; i < prev.length; i++) {
      if (!Object.is(prev[i], next[i])) return true
    }
    return false
  }

  const React = {
    Fragment,
    forwardRef: fn => ({ $$typeof: ForwardRef, render: fn, name: fn.name || 'ForwardRef' }),
    memo: fn => fn,
    useId() {
      const state = currentHookState
      const idx = hookIndex++
      if (!(idx in state.hooks)) {
        state.hooks[idx] = `test-id-${++idCounter}`
      }
      return state.hooks[idx]
    },
    useLayoutEffect(effect, deps) { return React.useEffect(effect, deps) },
    useImperativeHandle(ref, createHandle, deps) {
      React.useEffect(() => {
        if (!ref) return
        const value = createHandle()
        if (typeof ref === 'function') ref(value)
        else ref.current = value
        return () => {
          if (typeof ref === 'function') ref(null)
          else ref.current = null
        }
      }, deps)
    },
    useReducer(reducer, init, initFn) {
      const [s, setS] = React.useState(() => (initFn ? initFn(init) : init))
      return [s, action => setS(prev => reducer(prev, action))]
    },
    Component: class Component {
      constructor(props) { this.props = props; this.state = {} }
      render() { return this.props.children ?? null }
    },
    cloneElement(child, props) { return { ...child, props: { ...child.props, ...props } } },
    createElement(type, props, ...children) {
      const flat = children.flat(Infinity).filter(c => c !== null && c !== undefined && c !== false && c !== true)
      return {
        type,
        props: { ...(props || {}), ...(flat.length === 1 ? { children: flat[0] } : flat.length > 1 ? { children: flat } : {}) },
      }
    },
    useState(initial) {
      const state = currentHookState
      const idx = hookIndex++
      if (!(idx in state.hooks)) {
        state.hooks[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setState = next => {
        const prevVal = state.hooks[idx]
        const nextVal = typeof next === 'function' ? next(prevVal) : next
        if (!Object.is(prevVal, nextVal)) {
          state.hooks[idx] = nextVal
          onStateUpdate()
        }
      }
      return [state.hooks[idx], setState]
    },
    useRef(initial) {
      const state = currentHookState
      const idx = hookIndex++
      if (!(idx in state.hooks)) {
        state.hooks[idx] = { current: initial }
      }
      return state.hooks[idx]
    },
    useCallback(fn, deps) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || depsChanged(prev.deps, deps)) {
        state.hooks[idx] = { fn, deps }
      }
      return state.hooks[idx].fn
    },
    useMemo(factory, deps) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || depsChanged(prev.deps, deps)) {
        state.hooks[idx] = { value: factory(), deps }
      }
      return state.hooks[idx].value
    },
    useSyncExternalStore(subscribe, getSnapshot) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || prev.subscribe !== subscribe || prev.getSnapshot !== getSnapshot) {
        state.hooks[idx] = { subscribe, getSnapshot, value: getSnapshot() }
      }
      React.useEffect(() => subscribe(() => {
        const next = getSnapshot()
        if (!Object.is(next, state.hooks[idx]?.value)) {
          state.hooks[idx].value = next
          onStateUpdate()
        }
      }), [subscribe, getSnapshot])
      return state.hooks[idx].value
    },
    useEffect(effect, deps) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || depsChanged(prev.deps, deps)) {
        pendingEffects.push(() => {
          if (typeof prev?.cleanup === 'function') prev.cleanup()
          const cleanup = effect()
          state.hooks[idx] = { deps, cleanup }
        })
      }
    },
  }

  function renderNode(node, path, seenPaths) {
    if (node === null || node === undefined || typeof node === 'boolean') return null
    if (typeof node === 'string' || typeof node === 'number') return String(node)
    if (Array.isArray(node)) {
      return node.map((child, i) => renderNode(child, path + '[' + i + ']', seenPaths)).filter(c => c !== null)
    }
    if (node.type === Fragment) {
      return renderNode(node.props?.children ?? [], path + '/frag', seenPaths)
    }
    const isForward = node.type && typeof node.type === 'object' && node.type.$$typeof === ForwardRef
    if (typeof node.type === 'function' || isForward) {
      const fn = isForward ? node.type.render : node.type
      const compPath = path + '/' + (fn.name || 'Anon')
      seenPaths.add(compPath)
      let inst = instances.get(compPath)
      if (!inst) {
        inst = { hooks: [] }
        instances.set(compPath, inst)
      }
      const prevState = currentHookState
      const prevIdx = hookIndex
      currentHookState = inst
      hookIndex = 0
      let rendered
      try {
        const props = node.props || {}
        rendered = isForward ? fn(props, props.ref) : fn(props)
      } finally {
        currentHookState = prevState
        hookIndex = prevIdx
      }
      return renderNode(rendered, compPath, seenPaths)
    }
    if (node.props?.ref) {
      const fakeDom = {
        tagName: String(node.type).toUpperCase(),
        id: node.props.id ?? '',
        dataset: { ...(node.props['data-subscriptions-tab'] ? { subscriptionsTab: node.props['data-subscriptions-tab'] } : {}) },
        isConnected: true,
        open: false,
        focused: false,
        showModal() { this.open = true },
        close() { this.open = false },
        focus() { this.focused = true; onFocusTrack?.(this) },
        querySelector() { return null },
        getBoundingClientRect: () => ({ left: 0, right: 200, top: 0, bottom: 40, width: 200, height: 40 }),
        scrollWidth: 200,
        clientWidth: 200,
        scrollLeft: 0,
        scrollBy() {},
        scrollTo() {},
        parentElement: null,
      }
      if (typeof node.props.ref === 'function') node.props.ref(fakeDom)
      else if (typeof node.props.ref === 'object') node.props.ref.current = fakeDom
    }
    const rawChildren = node.props?.children
    const childList = rawChildren === undefined ? [] : (Array.isArray(rawChildren) ? rawChildren : [rawChildren])
    const renderedChildren = childList
      .map((c, i) => renderNode(c, path + '/' + node.type + '[' + i + ']', seenPaths))
      .flat(Infinity)
      .filter(c => c !== null)
    return { type: node.type, props: node.props || {}, children: renderedChildren }
  }

  function mount(renderRoot) {
    let tree = null
    let dirty = false
    function commit() {
      dirty = false
      const seen = new Set()
      pendingEffects = []
      tree = renderNode(renderRoot(), 'root', seen)
      for (const [k, inst] of [...instances.entries()]) {
        if (!seen.has(k)) {
          for (const h of inst.hooks) {
            if (typeof h?.cleanup === 'function') h.cleanup()
          }
          instances.delete(k)
        }
      }
      const effects = pendingEffects.splice(0)
      for (const run of effects) run()
    }
    onStateUpdate = () => {
      if (dirty) return
      dirty = true
      queueMicrotask(() => {
        if (dirty) commit()
      })
    }
    commit()
    return {
      getTree: () => tree,
      async flush(turns = 16) {
        for (let i = 0; i < turns; i++) {
          await new Promise(resolve => setImmediate(resolve))
          if (dirty) commit()
        }
      },
      unmount() {
        for (const inst of instances.values()) {
          for (const h of inst.hooks) {
            if (typeof h?.cleanup === 'function') h.cleanup()
          }
        }
        instances.clear()
      },
    }
  }

  return { React, mount }
}

function findAll(node, predicate, acc = []) {
  if (!node || typeof node === 'string') return acc
  if (Array.isArray(node)) {
    for (const child of node) findAll(child, predicate, acc)
    return acc
  }
  if (predicate(node)) acc.push(node)
  for (const child of node.children || []) findAll(child, predicate, acc)
  return acc
}

function textOf(node) {
  if (node === null || node === undefined) return ''
  if (typeof node === 'string') return node
  if (Array.isArray(node)) return node.map(textOf).join('')
  return (node.children || []).map(textOf).join('')
}

function okJson(body) {
  return { ok: true, status: 200, async json() { return body } }
}

function errJson(status, body) {
  return { ok: false, status, async json() { return body } }
}

function loadSourcePlugin({ fetchImpl, rpcCall, initialStorage = {}, withLayout = true, timers, modelDirectories } = {}) {
  const focusedElements = []
  const { React, mount } = createMiniReact({ onFocusTrack: el => focusedElements.push(el) })

  const fakeStyle = () => ({ setAttribute() {}, remove() {}, textContent: '' })
  const storageMap = new Map(Object.entries(initialStorage))
  const storage = {
    getItem: key => (storageMap.has(key) ? storageMap.get(key) : null),
    setItem: (key, value) => { storageMap.set(String(key), String(value)) },
    removeItem: key => { storageMap.delete(String(key)) },
  }
  const windowListeners = new Map()
  const openedUrls = []
  const confirmCalls = []
  const win = {
    localStorage: storage,
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, new Set())
      windowListeners.get(type).add(fn)
    },
    removeEventListener(type, fn) {
      windowListeners.get(type)?.delete(fn)
    },
    dispatchEvent(event) {
      const set = windowListeners.get(event.type)
      if (set) {
        for (const fn of [...set]) fn(event)
      }
      return true
    },
    matchMedia: () => ({ matches: false }),
    innerWidth: 1280,
    innerHeight: 800,
    open(url) { openedUrls.push(url) },
    confirm(msg) { confirmCalls.push(msg); return true },
  }
  const sandbox = {
    window: win,
    document: {
      visibilityState: 'visible',
      head: { appendChild() {} },
      body: {},
      createElement: fakeStyle,
      addEventListener() {},
      removeEventListener() {},
      activeElement: null,
    },
    fetch: fetchImpl,
    AbortSignal,
    AbortController,
    DOMException,
    URL,
    Date,
    console,
    setTimeout,
    clearTimeout,
    // The vendor client polls with setInterval; a stub keeps the test process
    // from staying alive after the assertions are done.
    setInterval: (fn, ms) => { if (ms === 2000) timers?.add(fn); return fn },
    clearInterval: fn => { timers?.delete(fn) },
    queueMicrotask,
    Promise,
    localStorage: storage,
    Event,
    CustomEvent,
    // Minimal DOM shims for the upstream client (no layout in the sandbox).
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} },
    MutationObserver: class { observe() {} disconnect() {} },
    HTMLElement: class {},
    Element: class {},
    Node: class {},
  }
  const jsxRuntime = {
    Fragment: React.Fragment,
    jsx: (type, props) => React.createElement(type, props),
    jsxs: (type, props) => React.createElement(type, props),
  }
  function external(id) {
    if (id === 'react') return React
    if (id === 'react/jsx-runtime') return jsxRuntime
    if (id === 'react-dom') return { createPortal: el => el }
    if (id === '@deepseek-ai/dsh-client-ui-primitives') {
      return {
        useDismissOnOutsidePointer() {},
        DataOutline: () => null,
        Tooltip: ({ children }) => children,
      }
    }
    throw new Error('unexpected require(' + id + ')')
  }
  // Execute individual sources in memory; never read or regenerate client.js.
  const cache = new Map()
  const context = vm.createContext(sandbox)
  function load(url) {
    if (cache.has(url.href)) return cache.get(url.href).exports
    const module = { exports: {} }
    cache.set(url.href, module)
    const { code } = transformSync(readFileSync(url, 'utf8'), { loader: 'jsx', format: 'cjs', target: 'es2022' })
    const run = vm.runInContext('(function(module,exports,require){' + code + '\n})', context, { filename: url.pathname })
    run(module, module.exports, id => id.startsWith('.') ? load(new URL(id, url)) : external(id))
    return module.exports
  }
  sandbox.loadSubscriptions = () => load(new URL('../vendor/subscriptions/lib/client/index.js', import.meta.url))
  const plugin = load(new URL('../ui/main.jsx', import.meta.url)).default
  const slots = []
  const activeSlots = new Set()
  const sections = []
  const mainPages = []
  const sidebarEntries = []
  const dockSlots = []
  const dictionaries = new Map()
  const selectedPanels = []
  const services = {
    connection: { rpc: rpcCall ? { call: rpcCall } : undefined },
    ...(modelDirectories ? { modelDirectories } : {}),
    ...(withLayout ? {
      layout: {
        panelInfo: { getSnapshot: () => ({ activePanelId: selectedPanels.at(-1) ?? null }) },
        selectPanel(id) { selectedPanels.push(id) },
      },
    } : {}),
  }
  const ctx = {
    get: key => services[key],
    locale: {
      register(ns, dicts) {
        dictionaries.set(ns, dicts)
        return () => dictionaries.delete(ns)
      },
      bind(ns) {
        return (key, params) => {
          const dicts = dictionaries.get(ns) ?? {}
          let text = dicts.zh?.[key] ?? dicts.en?.[key] ?? key
          for (const [name, value] of Object.entries(params ?? {})) {
            text = text.replaceAll('{' + name + '}', String(value))
          }
          return text
        }
      },
    },
    slots: {
      inject: (_name, setup) => setup(),
      register: (spec, comp) => {
        const entry = { spec, comp }
        slots.push(spec)
        activeSlots.add(entry)
        if (spec.name === 'settings.section') sections.push(entry)
        if (spec.name === 'main') mainPages.push(entry)
        if (spec.name === 'sidebar.panellist') sidebarEntries.push(entry)
        if (spec.name === 'conversation.composer.dock') dockSlots.push(entry)
        return () => { activeSlots.delete(entry) }
      },
    },
    effect: fn => { fn(); return () => {} },
    inject: () => () => {},
  }
  plugin.apply(ctx)
  assert.equal(slots.some(s => s.name.startsWith('settings.')), false, 'no settings entries')
  return {
    React, mount, sections, mainPages, sidebarEntries, dockSlots, slots, activeSlots,
    storageMap, win, selectedPanels, openedUrls, confirmCalls, focusedElements, load,
  }
}

async function settle(turns = 30) {
  for (let i = 0; i < turns; i++) await new Promise(resolve => setImmediate(resolve))
}

function defaultDashboardResponse() {
  return {
    generatedAt: Date.UTC(2026, 11, 14, 12, 0, 0),
    cleared: false,
    errors: [],
    summary: {
      totalTokens: 12000,
      inputTokens: 8000,
      outputTokens: 3000,
      reasoningTokens: 500,
      cacheReadTokens: 800,
      cacheWriteTokens: 200,
      activeModels: 2,
      activeDays: 3,
      activeAccounts: 1,
    },
    providers: [
      { provider: 'codex', totalTokens: 12000, accounts: [{ key: 'acc-1', label: 'alice@example.com', loggedIn: true }] },
    ],
    heatmap: [{ date: '2026-12-14', totalTokens: 12000, models: [{ provider: 'codex', model: 'gpt-5.4', totalTokens: 12000 }] }],
    daily: [{ date: '2026-12-14', inputTokens: 8000, outputTokens: 3000, cacheReadTokens: 800, cacheWriteTokens: 200, totalTokens: 12000 }],
    models: [{ provider: 'codex', model: 'gpt-5.4', totalTokens: 12000, inputTokens: 8000, outputTokens: 3000, cacheReadTokens: 800, cacheWriteTokens: 200 }],
    providerBreakdown: [{ provider: 'codex', totalTokens: 12000 }],
    quotaCycles: [],
    activeWindows: [],
    clearInfo: { all: { accounts: 1, from: '2026-12-01', to: '2026-12-14', earlier: false } },
  }
}

function subscriptionsRpc(overrides = {}) {
  return async (channel, endpoint, payload) => {
    if (typeof overrides[endpoint] === 'function') {
      return overrides[endpoint](payload, channel)
    }
    if (overrides[endpoint] !== undefined) return overrides[endpoint]
    if (endpoint === 'subscriptions-auth.status') {
      return {
        ok: true,
        value: {
          providers: {
            codex: { accounts: [] },
            claude: { accounts: [] },
            grok: { accounts: [] },
            copilot: { accounts: [] },
            'google-ai-ultra': { accounts: [] },
          },
        },
      }
    }
    if (endpoint === 'subscriptions-auth.proxyGet') {
      return { ok: true, value: { enabled: false, url: '', bypass: [] } }
    }
    if (endpoint === 'subscriptions-auth.usageDashboard') {
      return { ok: true, value: defaultDashboardResponse() }
    }
    return { ok: false, error: { code: 'not-found', message: 'unknown' } }
  }
}

function okManageFetch(providerHidden = {
  codex: false,
  claude: false,
  grok: false,
  copilot: false,
  'google-ai-ultra': false,
}, manageCalls = []) {
  return async (_url, init) => {
    const payload = JSON.parse(init.body)
    manageCalls.push(payload)
    if (payload.action === 'list') return okJson({ revision: 1, providers: [] })
    if (payload.action === 'subscription-provider-list') {
      return okJson({
        providers: Object.entries(providerHidden).map(([provider, hidden]) => ({ provider, hidden })),
      })
    }
    if (payload.action === 'subscription-provider-visibility') {
      providerHidden[payload.provider] = payload.hidden
      return okJson({ provider: payload.provider, hidden: payload.hidden })
    }
    return errJson(400, { error: 'unexpected action' })
  }
}

test('custom API management loads only inside the Account management disclosure', async () => {
  const manageCalls = []
  const { React, mount, mainPages } = loadSourcePlugin({
    fetchImpl: okManageFetch(undefined, manageCalls), rpcCall: subscriptionsRpc(),
  })
  await settle()
  const page = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(page.comp, page.spec.inject()))
  await rendered.flush()
  const disclosure = () => findAll(rendered.getTree(), n => n.type === 'button' && textOf(n) === '自定义 API')
  assert.equal(disclosure().length, 1)
  assert.doesNotMatch(textOf(tabPanelOf(rendered.getTree(), 'usage')), /自定义 API|添加服务商/)
  await openAccountsTab(rendered)
  assert.equal(disclosure()[0].props['aria-expanded'], false)
  assert.equal(manageCalls.some(call => call.action === 'list'), false)
  disclosure()[0].props.onClick()
  await rendered.flush()
  assert.equal(disclosure()[0].props['aria-expanded'], true)
  const tree = findAll(tabPanelOf(rendered.getTree(), 'accounts'), n => n.props.id === disclosure()[0].props['aria-controls'])[0]
  assert.equal(tree.props.hidden, false)
  assert.equal(manageCalls.filter(call => call.action === 'list').length, 1)
  assert.equal(findAll(tree, n => n.props.role === 'switch').length, 0, 'no visibility switch in the model library')
  assert.equal(findAll(tree, n => n.type === 'section' && n.props['aria-label'] === '用量总览').length, 0, 'no usage overview panel')
  assert.equal(findAll(tree, n => n.type === 'section' && n.props['aria-label'] === '服务商显示').length, 0, 'no provider visibility panel')
  assert.equal(findAll(tree, n => n.type === 'details' && n.props.className === 'subscriptions').length, 0, 'no subscription model list')
  assert.doesNotMatch(textOf(tree), /用量总览/)
  assert.doesNotMatch(textOf(tree), /设置 → 订阅/)
  assert.match(textOf(tree), /添加服务商/, 'custom API management stays available')

  rendered.unmount()
})

test('registers left-sidebar main Subscriptions page only, never global Settings → Subscriptions, even with legacy hidden sidebar preference', async () => {
  const { sections, mainPages, sidebarEntries, dockSlots, slots, activeSlots, selectedPanels, win, load } = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall: subscriptionsRpc(),
    initialStorage: {
      'dsh.subscriptions.sidebarEntry': 'hidden',
      'dsh.subscriptions.usageBadgeMode': 'hidden',
      'dsh.subscriptions.quotaDisplayMode': 'remaining',
    },
  })
  await settle()

  assert.deepEqual(sections, [], 'no global settings section for either subscriptions or custom API')
  assert.equal(slots.some(s => s.name === 'settings.section' && s.id === 'subscriptions'), false, 'no global settings.section for subscriptions')
  assert.equal(slots.some(s => s.name === 'settings.section.icon' && s.id === 'subscriptions'), false, 'no global settings.section.icon for subscriptions')

  const mainPage = mainPages.find(p => p.spec.key === 'subscriptions')
  assert.ok(mainPage, 'registers main subscriptions page')
  assert.ok(mainPage.spec.inject().modelDeck, 'injects modelDeck bridge into main page')

  const sidebarEntry = sidebarEntries.find(s => s.spec.id === 'subscriptions')
  assert.ok(sidebarEntry, 'registers left sidebar entry even when legacy localStorage has sidebarEntry=hidden')
  assert.equal(sidebarEntry.spec.label(), '订阅')
  assert.equal(activeSlots.has(sidebarEntry), true)

  // Storage event attempting to hide sidebar entry must never unregister or navigate away.
  win.dispatchEvent(Object.assign(new Event('storage'), { key: 'dsh.subscriptions.sidebarEntry', newValue: 'hidden' }))
  assert.equal(activeSlots.has(sidebarEntry), true, 'sidebar entry stays registered after storage event')
  assert.deepEqual(selectedPanels, [], 'never navigates away from subscriptions panel')

  // Legacy preferences helpers: sidebarEntry always reports shown; badge & quota modes still honor stored values.
  const prefs = load(new URL('../vendor/subscriptions/lib/client/usage-badge-preferences.js', import.meta.url))
  assert.equal(prefs.readSidebarEntry(), 'shown')
  assert.equal(prefs.readUsageBadgeMode(), 'hidden')
  assert.equal(prefs.readQuotaDisplayMode(), 'remaining')

  // Quota badge jump action navigates directly to the main subscriptions page.
  const badgeSlot = dockSlots.find(s => s.spec.id === 'subscription-usage')
  assert.ok(badgeSlot, 'registers composer quota badge')
  const badgeProps = badgeSlot.spec.inject('s1')
  assert.equal(typeof badgeProps.openSubscriptions, 'function')
  badgeProps.openSubscriptions()
  assert.deepEqual(selectedPanels, ['subscriptions'], 'badge opens main subscriptions page directly')

  const statusSlot = dockSlots.find(s => s.spec.id === 'model-deck-native-status')
  assert.ok(statusSlot, 'registers main-chat read-only status pill')
  const statusProps = statusSlot.spec.inject('s1')
  assert.equal(statusProps.sessionId, 's1')
  assert.equal(typeof statusProps.openSubscriptions, 'undefined', 'status pill never navigates to Subscriptions')
  const entries = [...activeSlots]
  const optionsSlot = entries.find(entry => entry.spec.name === 'conversation.input.model.options')
  const paneSlot = entries.find(entry => entry.spec.name === 'conversation.input.model.pane')
  assert.ok(optionsSlot, 'registers the session source model-menu row')
  assert.ok(paneSlot, 'registers the session source model-menu pane')
  assert.equal(optionsSlot.spec.id, 'model-deck-session-source')
  assert.equal(paneSlot.spec.key, 'model-deck-session-source')
  assert.equal(optionsSlot.spec.inject('s1').sessionId, 's1')
  assert.equal(paneSlot.spec.inject('s1').sessionId, 's1')
  assert.deepEqual(selectedPanels, ['subscriptions'])
})

function pageTabOf(tree, key) {
  return findAll(tree, n => n.type === 'button' && n.props.role === 'tab' && n.props['data-subscriptions-tab'] === key)[0]
}

function tabPanelOf(tree, key) {
  return findAll(tree, n => n.props.role === 'tabpanel' && n.props['data-subscriptions-tabpanel'] === key)[0]
}

async function openAccountsTab(rendered) {
  const accountsTab = pageTabOf(rendered.getTree(), 'accounts')
  assert.ok(accountsTab, 'renders Account management tab')
  accountsTab.props.onClick()
  await rendered.flush()
}

test('main Subscriptions page renders five provider cards with visibility switches and full usage dashboard', async () => {
  const providerHidden = {
    codex: false,
    claude: true,
    grok: false,
    copilot: false,
    'google-ai-ultra': false,
  }
  const manageCalls = []
  const { React, mount, mainPages, slots } = loadSourcePlugin({
    fetchImpl: okManageFetch(providerHidden, manageCalls),
    rpcCall: subscriptionsRpc(),
  })
  await settle()

  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  assert.ok(mainPage, 'main subscriptions page is registered')
  assert.equal(slots.filter(s => s.id === 'subscription-usage').length, 1)

  const props = mainPage.spec.inject()
  const rendered = mount(() => React.createElement(mainPage.comp, props))
  await rendered.flush()

  const initialTree = rendered.getTree()
  // Default open to Usage dashboard tab; Account management tabpanel is mounted but hidden.
  const tablist = findAll(initialTree, n => n.props.role === 'tablist' && n.props.className === 'dsh-subscriptions-page-tabs')[0]
  assert.ok(tablist, 'renders top-level Subscriptions tablist')
  assert.deepEqual(findAll(initialTree, n => n.props.role === 'tab').map(textOf), ['用量看板', '账号管理'])
  assert.equal(findAll(initialTree, n => n.props.className === 'mdk-nav').length, 0)
  assert.equal(pageTabOf(initialTree, 'usage').props['aria-selected'], true, 'opens Usage dashboard by default')
  assert.equal(pageTabOf(initialTree, 'accounts').props['aria-selected'], false)
  assert.equal(tabPanelOf(initialTree, 'usage').props.hidden, false, 'Usage tabpanel visible initially')
  assert.equal(tabPanelOf(initialTree, 'accounts').props.hidden, true, 'Account management tabpanel hidden initially')

  // Full usage dashboard is rendered on the default Usage tab.
  const usageText = textOf(tabPanelOf(initialTree, 'usage'))
  assert.match(usageText, /订阅用量/)
  assert.match(usageText, /活跃热力图/)
  assert.match(usageText, /每日 Token 趋势/)
  assert.match(usageText, /额度周期统计/)
  assert.match(usageText, /清空历史…/)

  // Switch to Account management tab to inspect provider cards and visibility switches.
  await openAccountsTab(rendered)
  assert.equal(pageTabOf(rendered.getTree(), 'accounts').props['aria-selected'], true)
  assert.equal(tabPanelOf(rendered.getTree(), 'accounts').props.hidden, false)
  assert.equal(tabPanelOf(rendered.getTree(), 'usage').props.hidden, true)

  const switches = findAll(tabPanelOf(rendered.getTree(), 'accounts'), n => n.props.role === 'switch')
  assert.equal(switches.length, 6, 'five subscription switches and the local Antigravity switch')
  assert.equal(switches.filter(n => n.props['data-agy-toggle'] !== undefined).length, 1)
  const byProvider = provider => {
    const card = findAll(tabPanelOf(rendered.getTree(), 'accounts'), n => n.props['data-subscription-provider'] === provider)[0]
    assert.ok(card, 'provider card ' + provider)
    assert.notEqual(card.props.hidden, true, 'provider card is visible on Account management tab: ' + provider)
    return findAll(card, n => n.props.role === 'switch')[0]
  }
  assert.equal(byProvider('codex').props['aria-checked'], true)
  assert.equal(byProvider('claude').props['aria-checked'], false)
  assert.equal(byProvider('grok').props['aria-checked'], true)
  assert.equal(byProvider('copilot').props['aria-checked'], true)
  assert.equal(byProvider('google-ai-ultra').props['aria-checked'], true)
  assert.match(textOf(byProvider('claude')), /已隐藏/)

  byProvider('grok').props.onClick()
  await rendered.flush()

  const visibilityCalls = manageCalls.filter(call => call.action === 'subscription-provider-visibility')
  assert.deepEqual(visibilityCalls, [{ action: 'subscription-provider-visibility', provider: 'grok', hidden: true }])
  assert.equal(byProvider('grok').props['aria-checked'], false, 'switch reflects the confirmed state')

  rendered.unmount()
})

test('main Subscriptions page supports full provider management: login, logout, default account, and account/model manager', async () => {
  const rpcCalls = []
  let codexAccounts = [
    { key: 'acc-1', account: 'alice@example.com', plan: 'Plus', isDefault: true },
    { key: 'acc-2', account: 'bob@example.com', plan: 'Pro', isDefault: false },
  ]
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.status': () => {
      rpcCalls.push({ endpoint: 'status' })
      return {
        ok: true,
        value: {
          providers: {
            codex: { accounts: codexAccounts },
            claude: { accounts: [] },
            grok: { accounts: [] },
            copilot: { accounts: [] },
            'google-ai-ultra': { accounts: [] },
          },
        },
      }
    },
    'subscriptions-auth.usage': payload => {
      rpcCalls.push({ endpoint: 'usage', payload })
      return {
        ok: true,
        value: {
          supported: true,
          plan: 'Plus',
          windows: [{ kind: 'session', usedPercent: 35 }],
        },
      }
    },
    'subscriptions-auth.login': payload => {
      rpcCalls.push({ endpoint: 'login', payload })
      return { ok: true, value: { authorizeUrl: 'https://auth.example.invalid/claude' } }
    },
    'subscriptions-auth.cancel': payload => {
      rpcCalls.push({ endpoint: 'cancel', payload })
      return { ok: true, value: {} }
    },
    'subscriptions-auth.setDefault': payload => {
      rpcCalls.push({ endpoint: 'setDefault', payload })
      codexAccounts = codexAccounts.map(a => ({ ...a, isDefault: a.key === payload.account }))
      return { ok: true, value: {} }
    },
    'subscriptions-auth.logout': payload => {
      rpcCalls.push({ endpoint: 'logout', payload })
      codexAccounts = codexAccounts.filter(a => a.key !== payload.account)
      return { ok: true, value: {} }
    },
    'subscriptions-auth.providerSettings': payload => {
      rpcCalls.push({ endpoint: 'providerSettings', payload })
      return {
        ok: true,
        value: {
          accounts: codexAccounts.map(a => ({ key: a.key, label: a.account, models: [{ id: 'gpt-5.4', name: 'GPT-5.4' }] })),
          models: [{ id: 'gpt-5.4', name: 'GPT-5.4', efforts: [{ id: 'high', name: 'High' }] }],
          tools: ['web_search', 'image_generate'],
          settings: { displayName: '', accounts: {}, tools: { web_search: true, image_generate: true } },
        },
      }
    },
    'subscriptions-auth.setProviderSettings': payload => {
      rpcCalls.push({ endpoint: 'setProviderSettings', payload })
      return { ok: true, value: {} }
    },
  })

  const { React, mount, mainPages, openedUrls, confirmCalls } = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall,
  })
  await settle()

  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()
  await openAccountsTab(rendered)

  const cardOf = provider => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === provider)[0]

  // With Codex connected, default auto mode shows Codex card directly and groups unbound providers under More providers.
  assert.ok(cardOf('codex'), 'connected Codex card is directly visible')
  assert.equal(cardOf('claude'), undefined, 'unbound Claude card is grouped under More providers by default')
  // Accounts are collapsed by default with masked emails (full email not exposed directly).
  assert.doesNotMatch(textOf(cardOf('codex')), /alice@example\.com|bob@example\.com/)
  assert.match(textOf(cardOf('codex')), /al\*\*\*e@example\.com/)
  assert.match(textOf(cardOf('codex')), /b\*\*\*b@example\.com/)

  const showClaudeBtn = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-more-show'] === 'claude')[0]
  assert.ok(showClaudeBtn, 'Claude can be revealed from More providers')
  showClaudeBtn.props.onClick()
  await rendered.flush()

  // 1. Login on Claude opens OAuth URL and allows Cancel.
  const claudeLogin = findAll(cardOf('claude'), n => n.type === 'button' && textOf(n) === '登录')[0]
  assert.ok(claudeLogin, 'Claude card has login button')
  claudeLogin.props.onClick()
  await rendered.flush()
  assert.deepEqual(openedUrls, ['https://auth.example.invalid/claude'])
  assert.ok(rpcCalls.some(c => c.endpoint === 'login' && c.payload.provider === 'claude'))
  const claudeCancel = findAll(cardOf('claude'), n => n.type === 'button' && textOf(n) === '取消')[0]
  assert.ok(claudeCancel, 'Claude card shows cancel button while busy')
  claudeCancel.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'cancel' && c.payload.provider === 'claude'))

  // 2. Expand bob@example.com account and set it as default on Codex.
  const bobToggle = findAll(cardOf('codex'), n => n.type === 'button' && n.props['data-account-toggle'] === 'email:bob@example.com')[0]
  assert.ok(bobToggle && bobToggle.props['aria-expanded'] === false, 'Bob account is collapsed by default')
  bobToggle.props.onClick()
  await rendered.flush()
  const setDefaultBtn = findAll(cardOf('codex'), n => n.type === 'button' && n.props.title === '设为默认')[0]
  assert.ok(setDefaultBtn, 'non-default account has set-default star button once expanded')
  setDefaultBtn.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'setDefault' && c.payload.provider === 'codex' && c.payload.account === 'acc-2'))

  // 3. Open Manage dialog (ProviderAccountManager), edit subscription display name, and save.
  const manageBtn = findAll(cardOf('codex'), n => n.type === 'button' && textOf(n).includes('管理'))[0]
  assert.ok(manageBtn, 'Codex card has Manage button')
  manageBtn.props.onClick()
  await rendered.flush()

  const managerDialog = findAll(rendered.getTree(), n => n.type === 'dialog' && n.props.className === 'dsh-subscription-manager')[0]
  assert.ok(managerDialog, 'opens ProviderAccountManager dialog')
  assert.match(textOf(managerDialog), /管理 Codex \(ChatGPT\)/)
  assert.match(textOf(managerDialog), /编辑模型列表/)
  assert.match(textOf(managerDialog), /网页搜索/)

  const nameInput = findAll(managerDialog, n => n.type === 'input' && n.props.placeholder === 'Codex (ChatGPT)')[0]
  assert.ok(nameInput, 'has subscription display name input')
  nameInput.props.onChange({ target: { value: '我的 Codex' } })
  await rendered.flush()

  const saveBtn = findAll(rendered.getTree(), n => n.type === 'button' && textOf(n) === '保存更改')[0]
  assert.ok(saveBtn && !saveBtn.props.disabled, 'save changes button becomes enabled after edit')
  saveBtn.props.onClick()
  await rendered.flush()

  const saveCall = rpcCalls.find(c => c.endpoint === 'setProviderSettings')
  assert.ok(saveCall, 'persists changes via setProviderSettings')
  assert.equal(saveCall.payload.provider, 'codex')
  assert.equal(saveCall.payload.settings.displayName, '我的 Codex')
  assert.equal(findAll(rendered.getTree(), n => n.type === 'dialog' && n.props.className === 'dsh-subscription-manager').length, 0, 'dialog closes after save')

  // 4. Logout one Codex account.
  const logoutBtn = findAll(cardOf('codex'), n => n.type === 'button' && textOf(n) === '退出登录')[0]
  assert.ok(logoutBtn, 'Codex account row has logout button')
  logoutBtn.props.onClick()
  await rendered.flush()
  assert.equal(confirmCalls.length, 1)
  assert.ok(rpcCalls.some(c => c.endpoint === 'logout' && c.payload.provider === 'codex'))
  assert.equal(codexAccounts.length, 1)

  rendered.unmount()
})

test('top-right gear expands and collapses inline preferences (badge, percentage, proxy) without sidebar entry option', async () => {
  const rpcCalls = []
  let proxyState = { enabled: false, url: '', bypass: [] }
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.proxyGet': () => ({ ok: true, value: proxyState }),
    'subscriptions-auth.proxyTest': payload => {
      rpcCalls.push({ endpoint: 'proxyTest', payload })
      return { ok: true, value: { ok: true, viaProxy: true, status: 200, latencyMs: 42 } }
    },
    'subscriptions-auth.proxySet': payload => {
      rpcCalls.push({ endpoint: 'proxySet', payload })
      proxyState = { enabled: payload.enabled, url: payload.url, bypass: payload.bypass }
      return { ok: true, value: proxyState }
    },
  })

  const { React, mount, mainPages, storageMap, win } = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall,
  })
  await settle()

  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()

  const gearBtn = () => findAll(rendered.getTree(), n => n.type === 'button' && n.props.className === 'dsh-subscriptions-prefs-toggle')[0]
  const prefsPanel = () => findAll(rendered.getTree(), n => n.type === 'section' && n.props.className === 'dsh-subscriptions-preferences-panel')[0]

  // Initially collapsed.
  assert.ok(gearBtn(), 'renders top-right gear toggle button')
  assert.equal(gearBtn().props['aria-expanded'], false)
  assert.equal(prefsPanel(), undefined, 'preferences panel is collapsed initially')

  // Click gear to expand inline preferences.
  gearBtn().props.onClick()
  await rendered.flush()

  assert.equal(gearBtn().props['aria-expanded'], true)
  const panel = prefsPanel()
  assert.ok(panel, 'inline preferences panel expands inside the page')
  assert.equal(panel.props.id, gearBtn().props['aria-controls'])

  // Contains status-bar quota, quota percentages, and proxy; does NOT contain sidebar entry toggle or open-dashboard button.
  const badgeSelect = findAll(panel, n => n.type === 'select' && n.props['aria-label'] === '状态栏额度显示')[0]
  const quotaSelect = findAll(panel, n => n.type === 'select' && n.props['aria-label'] === '额度百分比')[0]
  const sidebarSelect = findAll(panel, n => n.type === 'select' && n.props['aria-label'] === '左侧边栏入口')[0]
  const openDashboardBtn = findAll(panel, n => n.type === 'button' && textOf(n) === '打开用量看板')[0]
  assert.ok(badgeSelect, 'shows status-bar quota display select')
  assert.ok(quotaSelect, 'shows quota percentage display select')
  assert.equal(sidebarSelect, undefined, 'no hide-sidebar-entry option')
  assert.equal(openDashboardBtn, undefined, 'no redundant open-dashboard button')
  assert.match(textOf(panel), /代理/)

  // Changing badge and percentage preferences persists to localStorage.
  badgeSelect.props.onChange({ currentTarget: { value: 'hidden' } })
  quotaSelect.props.onChange({ currentTarget: { value: 'remaining' } })
  await rendered.flush()
  assert.equal(storageMap.get('dsh.subscriptions.usageBadgeMode'), 'hidden')
  assert.equal(storageMap.get('dsh.subscriptions.quotaDisplayMode'), 'remaining')

  // Proxy configure button opens proxy dialog, tests, and saves.
  const proxyCfgBtn = findAll(prefsPanel(), n => n.type === 'button' && textOf(n) === '配置…')[0]
  assert.ok(proxyCfgBtn, 'shows proxy configure button')
  proxyCfgBtn.props.onClick()
  await rendered.flush()

  const proxyEnable = findAll(rendered.getTree(), n => n.type === 'input' && n.props.type === 'checkbox')[0]
  const proxyUrlInput = findAll(rendered.getTree(), n => n.type === 'input' && n.props.placeholder === 'http://localhost:7890')[0]
  assert.ok(proxyEnable && proxyUrlInput, 'proxy modal opens with fields')
  proxyEnable.props.onChange({ target: { checked: true } })
  proxyUrlInput.props.onChange({ target: { value: 'http://127.0.0.1:7890' } })
  await rendered.flush()

  const testBtn = findAll(rendered.getTree(), n => n.type === 'button' && textOf(n) === '测试')[0]
  testBtn.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'proxyTest' && c.payload.proxy.url === 'http://127.0.0.1:7890'))

  const saveProxyBtn = findAll(rendered.getTree(), n => n.type === 'button' && textOf(n) === '保存')[0]
  saveProxyBtn.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'proxySet' && c.payload.enabled === true && c.payload.url === 'http://127.0.0.1:7890'))
  assert.match(textOf(prefsPanel()), /已启用 · http:\/\/127\.0\.0\.1:7890/)

  // Clicking close button collapses inline preferences.
  const closeBtn = findAll(prefsPanel(), n => n.type === 'button' && textOf(n) === '收起')[0]
  assert.ok(closeBtn, 'inline preferences panel has close button')
  closeBtn.props.onClick()
  await rendered.flush()
  assert.equal(gearBtn().props['aria-expanded'], false)
  assert.equal(prefsPanel(), undefined, 'preferences panel collapses via close button')

  // Re-open with gear, then close with Escape key.
  gearBtn().props.onClick()
  await rendered.flush()
  assert.ok(prefsPanel())
  win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }))
  await rendered.flush()
  assert.equal(gearBtn().props['aria-expanded'], false)
  assert.equal(prefsPanel(), undefined, 'preferences panel collapses via Escape')

  rendered.unmount()
})

test('failed visibility toggle shows a readable error and retries through the manage API', async () => {
  let failToggle = true
  const manageCalls = []
  const fetchImpl = async (_url, init) => {
    const payload = JSON.parse(init.body)
    manageCalls.push(payload)
    if (payload.action === 'list') return okJson({ revision: 1, providers: [] })
    if (payload.action === 'subscription-provider-list') {
      return okJson({ providers: [{ provider: 'codex', hidden: false }] })
    }
    if (payload.action === 'subscription-provider-visibility') {
      if (failToggle) {
        failToggle = false
        return errJson(500, { error: '写入失败，请重试' })
      }
      return okJson({ provider: payload.provider, hidden: payload.hidden })
    }
    return errJson(400, { error: 'unexpected action' })
  }

  const { React, mount, mainPages } = loadSourcePlugin({ fetchImpl, rpcCall: subscriptionsRpc() })
  await settle()
  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const props = mainPage.spec.inject()
  const rendered = mount(() => React.createElement(mainPage.comp, props))
  await rendered.flush()
  await openAccountsTab(rendered)

  const card = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const toggle = () => findAll(card(), n => n.props.role === 'switch')[0]
  toggle().props.onClick()
  await rendered.flush()

  assert.equal(toggle().props['aria-checked'], true, 'state rolls back after a failed toggle')
  assert.match(textOf(card()), /写入失败，请重试/)
  const retry = findAll(card(), n => n.type === 'button' && textOf(n) === '重试')[0]
  assert.ok(retry, 'renders a retry button for the failed toggle')
  retry.props.onClick()
  await rendered.flush()

  const visibilityCalls = manageCalls.filter(call => call.action === 'subscription-provider-visibility')
  assert.equal(visibilityCalls.length, 2)
  assert.deepEqual(visibilityCalls[1], { action: 'subscription-provider-visibility', provider: 'codex', hidden: true })
  assert.equal(toggle().props['aria-checked'], false, 'retry applies the requested state')

  rendered.unmount()
})

test('failed visibility read shows a readable hint with a retry button', async () => {
  let failList = true, preflight = true
  const fetchImpl = async (_url, init) => {
    const payload = JSON.parse(init.body)
    if (payload.action === 'list') return okJson({ revision: 1, providers: [] })
    if (payload.action === 'subscription-provider-list') {
      if (preflight) { preflight = false; return okJson({ providers: [] }) }
      if (failList) return errJson(500, { error: '读取失败' })
      return okJson({ providers: [{ provider: 'codex', hidden: false }] })
    }
    return errJson(400, { error: 'unexpected action' })
  }

  const { React, mount, mainPages } = loadSourcePlugin({ fetchImpl, rpcCall: subscriptionsRpc() })
  await settle()
  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const props = mainPage.spec.inject()
  const rendered = mount(() => React.createElement(mainPage.comp, props))
  await rendered.flush()
  await openAccountsTab(rendered)

  const card = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  assert.equal(findAll(card, n => n.props.role === 'switch')[0].props.disabled, true)
  assert.match(textOf(card), /读取显示状态失败/)
  const retry = findAll(card, n => n.type === 'button' && textOf(n) === '重试')[0]
  assert.ok(retry, 'renders a retry button for the failed read')

  failList = false
  retry.props.onClick()
  await rendered.flush()

  const cardAfter = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  assert.doesNotMatch(textOf(cardAfter), /读取显示状态失败/)
  assert.equal(findAll(cardAfter, n => n.props.role === 'switch')[0].props['aria-checked'], true)

  rendered.unmount()
})

test('provider conflict registers neither duplicate subscription slots nor a separate API entry', async () => {
  const actions = []
  const fetchImpl = async (_url, init) => {
    actions.push(JSON.parse(init.body).action)
    return errJson(409, { error: '插件冲突' })
  }
  const { slots } = loadSourcePlugin({ fetchImpl, rpcCall: subscriptionsRpc() })
  await settle()
  assert.deepEqual(actions, ['subscriptions-mode'])
  assert.deepEqual(slots, [])
})

for (const mode of ['external', 'conflict', 'unavailable']) test(`${mode}: only local API and agy entry`, async () => {
  const actions = []
  const fetchImpl = async (_url, init) => {
    actions.push(JSON.parse(init.body).action)
    if (mode === 'conflict') return okJson({mode, status:'external-conflict', conflict:true, error:'路由被占用'})
    if (mode === 'unavailable') return okJson({mode, error:'内置订阅暂不可用'})
    return okJson({mode, providers:['codex']})
  }
  const { slots } = loadSourcePlugin({ fetchImpl, rpcCall: subscriptionsRpc() })
  await settle()
  assert.deepEqual(actions, ['subscriptions-mode'])
  assert.deepEqual(slots.map(slot => slot.id), ['model-deck-local'])
})

test('connected-first card display: show/hide unbound providers, show all, reset auto, persist, and never touch model visibility', async () => {
  const manageCalls = []
  const providerHidden = {
    codex: false,
    claude: true,
    grok: false,
    copilot: false,
    'google-ai-ultra': false,
  }
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.status': () => ({
      ok: true,
      value: {
        providers: {
          codex: { accounts: [{ key: 'acc-1', account: 'alice@example.com', plan: 'Plus', isDefault: true }] },
          claude: { accounts: [] },
          grok: { accounts: [] },
          copilot: { accounts: [] },
          'google-ai-ultra': { accounts: [] },
        },
      },
    }),
    'subscriptions-auth.usage': () => ({
      ok: true,
      value: { supported: true, plan: 'Plus', windows: [{ kind: 'session', usedPercent: 22 }] },
    }),
  })

  const plugin1 = loadSourcePlugin({ fetchImpl: okManageFetch(providerHidden, manageCalls), rpcCall })
  await settle()
  const mainPage1 = plugin1.mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered1 = plugin1.mount(() => plugin1.React.createElement(mainPage1.comp, mainPage1.spec.inject()))
  await rendered1.flush()
  await openAccountsTab(rendered1)

  const visibleCardIds = tree => findAll(tree, n => typeof n.props['data-subscription-provider'] === 'string')
    .map(n => n.props['data-subscription-provider'])

  // 1. Default auto mode with Codex connected shows only Codex card; 4 unbound providers live in native <details>.
  assert.deepEqual(visibleCardIds(rendered1.getTree()), ['codex'])
  const moreDetails = findAll(rendered1.getTree(), n => n.type === 'details' && n.props['data-more-providers'] === 'true')[0]
  assert.ok(moreDetails, 'unbound providers are grouped in native <details> More providers')
  assert.match(textOf(moreDetails), /更多服务商 \(4\)/)
  assert.equal(findAll(rendered1.getTree(), n => n.props['data-hide-provider-card'] === 'codex').length, 0, 'connected card has no hide button')
  assert.equal(findAll(rendered1.getTree(), n => n.props['data-subscriptions-empty-state'] === 'true').length, 0, 'no empty-state banner when connected')

  // 2. Reveal Claude individually from More providers -> Codex stays first, Claude appears, preference persists.
  const showClaude = findAll(moreDetails, n => n.type === 'button' && n.props['data-more-show'] === 'claude')[0]
  assert.ok(showClaude)
  showClaude.props.onClick()
  await rendered1.flush()
  assert.deepEqual(visibleCardIds(rendered1.getTree()), ['codex', 'claude'])
  assert.match(textOf(findAll(rendered1.getTree(), n => n.props['data-more-providers'] === 'true')[0]), /更多服务商 \(3\)/)
  const savedAfterClaude = plugin1.storageMap.get('dsh.subscriptions.providerCardDisplay')
  assert.ok(savedAfterClaude, 'persists preference to browser localStorage')
  assert.deepEqual(JSON.parse(savedAfterClaude), { mode: 'auto', shown: ['claude'], hidden: [] })

  // 3. Remount with persisted localStorage -> Claude stays shown across reload.
  rendered1.unmount()
  const plugin2 = loadSourcePlugin({
    fetchImpl: okManageFetch(providerHidden, manageCalls),
    rpcCall,
    initialStorage: { 'dsh.subscriptions.providerCardDisplay': savedAfterClaude },
  })
  await settle()
  const mainPage2 = plugin2.mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered2 = plugin2.mount(() => plugin2.React.createElement(mainPage2.comp, mainPage2.spec.inject()))
  await rendered2.flush()
  await openAccountsTab(rendered2)
  assert.deepEqual(visibleCardIds(rendered2.getTree()), ['codex', 'claude'])

  // 4. Hide Claude from its card -> returns to Codex only.
  const hideClaude = findAll(rendered2.getTree(), n => n.type === 'button' && n.props['data-hide-provider-card'] === 'claude')[0]
  assert.ok(hideClaude, 'unbound shown card has a Hide button')
  hideClaude.props.onClick()
  await rendered2.flush()
  assert.deepEqual(visibleCardIds(rendered2.getTree()), ['codex'])

  // 5. Open always-reachable "Manage display" panel: connected Codex is locked, Show all reveals all 5, Reset auto restores Codex only.
  const manageDisplayBtn = findAll(rendered2.getTree(), n => n.type === 'button' && n.props['data-subscriptions-display-toggle'] === 'true')[0]
  assert.ok(manageDisplayBtn)
  manageDisplayBtn.props.onClick()
  await rendered2.flush()

  const panel = () => findAll(rendered2.getTree(), n => n.props['data-subscriptions-display-panel'] === 'true')[0]
  assert.ok(panel(), 'Manage display panel opens')
  const codexToggle = findAll(panel(), n => n.type === 'button' && n.props['data-display-toggle-provider'] === 'codex')[0]
  assert.equal(codexToggle.props.disabled, true, 'connected Codex cannot be hidden')

  const showAllBtn = findAll(panel(), n => n.type === 'button' && n.props['data-display-action'] === 'show-all')[0]
  showAllBtn.props.onClick()
  await rendered2.flush()
  assert.equal(visibleCardIds(rendered2.getTree()).length, 5, 'Show all reveals all five provider cards')
  assert.equal(visibleCardIds(rendered2.getTree())[0], 'codex', 'connected provider stays first')
  assert.equal(findAll(rendered2.getTree(), n => n.props['data-more-providers'] === 'true').length, 0, 'More providers disappears when none are hidden')
  assert.deepEqual(JSON.parse(plugin2.storageMap.get('dsh.subscriptions.providerCardDisplay')), { mode: 'all', shown: [], hidden: [] })

  const resetAutoBtn = findAll(panel(), n => n.type === 'button' && n.props['data-display-action'] === 'reset-auto')[0]
  resetAutoBtn.props.onClick()
  await rendered2.flush()
  assert.deepEqual(visibleCardIds(rendered2.getTree()), ['codex'], 'Reset to auto restores connected-only view')
  assert.equal(plugin2.storageMap.has('dsh.subscriptions.providerCardDisplay'), false, 'Reset to auto clears custom storage key')

  // Escape closes Manage display panel.
  plugin2.win.dispatchEvent(Object.assign(new Event('keydown'), { key: 'Escape' }))
  await rendered2.flush()
  assert.equal(panel(), undefined, 'Escape closes Manage display panel')

  // 6. Card display changes NEVER trigger model-selector visibility API mutations.
  assert.deepEqual(
    manageCalls.filter(call => call.action === 'subscription-provider-visibility'),
    [],
    'card show/hide/all/reset never mutates model-selector visibility',
  )

  // 7. Toggling Codex model-selector switch does not write card display preferences.
  const codexSwitch = findAll(rendered2.getTree(), n => n.props.role === 'switch')[0]
  codexSwitch.props.onClick()
  await rendered2.flush()
  assert.equal(manageCalls.filter(call => call.action === 'subscription-provider-visibility').length, 1)
  assert.equal(plugin2.storageMap.has('dsh.subscriptions.providerCardDisplay'), false)

  rendered2.unmount()
})

test('busy and errored unbound providers promote to visible cards and cannot be hidden', async () => {
  let failLogin = false
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.status': () => ({
      ok: true,
      value: {
        providers: {
          codex: { accounts: [{ key: 'acc-1', account: 'alice@example.com', plan: 'Plus', isDefault: true }] },
          claude: { accounts: [] },
          grok: { accounts: [] },
          copilot: { accounts: [] },
          'google-ai-ultra': { accounts: [] },
        },
      },
    }),
    'subscriptions-auth.usage': () => ({
      ok: true,
      value: { supported: true, plan: 'Plus', windows: [{ kind: 'session', usedPercent: 15 }] },
    }),
    'subscriptions-auth.login': payload => {
      if (failLogin) return { ok: false, error: { code: 'internal', message: 'oauth start failed' } }
      return { ok: true, value: { authorizeUrl: `https://auth.example.invalid/${payload.provider}` } }
    },
    'subscriptions-auth.cancel': () => ({ ok: true, value: {} }),
  })

  const { React, mount, mainPages } = loadSourcePlugin({ fetchImpl: okManageFetch(), rpcCall })
  await settle()
  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()
  await openAccountsTab(rendered)

  // Direct login from More providers promotes Claude while busy and locks hiding.
  const claudeMoreLogin = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-more-login'] === 'claude')[0]
  assert.ok(claudeMoreLogin)
  claudeMoreLogin.props.onClick()
  await rendered.flush()

  const claudeCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'claude')[0]
  assert.ok(claudeCard(), 'busy Claude promotes to main provider card')
  assert.equal(findAll(claudeCard(), n => n.props['data-hide-provider-card'] === 'claude').length, 0, 'busy card cannot be hidden')

  // Open Manage display and verify Claude toggle is disabled while signing in.
  const manageBtn = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-subscriptions-display-toggle'] === 'true')[0]
  manageBtn.props.onClick()
  await rendered.flush()
  const busyToggle = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-display-toggle-provider'] === 'claude')[0]
  assert.equal(busyToggle.props.disabled, true, 'busy provider is locked in Manage display')

  // Cancel returns Claude to More providers; then a failed login keeps Grok visible & locked with error alert.
  const cancelBtn = findAll(claudeCard(), n => n.type === 'button' && textOf(n) === '取消')[0]
  cancelBtn.props.onClick()
  await rendered.flush()
  assert.equal(claudeCard(), undefined, 'idle unbound Claude returns to More providers after cancel')

  failLogin = true
  const grokMoreLogin = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-more-login'] === 'grok')[0]
  assert.ok(grokMoreLogin)
  grokMoreLogin.props.onClick()
  await rendered.flush()

  const grokCard = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'grok')[0]
  assert.ok(grokCard, 'errored Grok stays visible as a main card')
  assert.match(textOf(grokCard), /oauth start failed/)
  assert.equal(findAll(grokCard, n => n.props['data-hide-provider-card'] === 'grok').length, 0, 'errored card cannot be hidden')
  const errorToggle = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-display-toggle-provider'] === 'grok')[0]
  assert.equal(errorToggle.props.disabled, true, 'errored provider is locked in Manage display')

  rendered.unmount()
})

test('first-time empty state offers direct binding entry and tolerates broken/blocked localStorage', async () => {
  const rpcCalls = []
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.login': payload => {
      rpcCalls.push(payload)
      return { ok: true, value: { authorizeUrl: `https://auth.example.invalid/${payload.provider}` } }
    },
  })

  // 1. Corrupt localStorage JSON never crashes; empty state renders direct binding banner and all 5 cards.
  const plugin = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall,
    initialStorage: { 'dsh.subscriptions.providerCardDisplay': '{not-valid-json' },
  })
  await settle()
  const mainPage = plugin.mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = plugin.mount(() => plugin.React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()
  await openAccountsTab(rendered)

  const emptyBanner = findAll(rendered.getTree(), n => n.props['data-subscriptions-empty-state'] === 'true')[0]
  assert.ok(emptyBanner, 'renders direct-binding empty state when zero accounts are connected')
  const emptyLoginBtns = findAll(emptyBanner, n => n.type === 'button' && typeof n.props['data-empty-login'] === 'string')
  assert.equal(emptyLoginBtns.length, 5, 'empty state offers direct binding entry for all five providers')

  // Simulate blocked localStorage writes (QuotaExceededError / SecurityError) while hiding Claude.
  plugin.win.localStorage.setItem = () => { throw new DOMException('Blocked', 'QuotaExceededError') }
  const hideClaude = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-hide-provider-card'] === 'claude')[0]
  assert.ok(hideClaude)
  hideClaude.props.onClick()
  await rendered.flush()

  const visibleIds = findAll(rendered.getTree(), n => typeof n.props['data-subscription-provider'] === 'string')
    .map(n => n.props['data-subscription-provider'])
  assert.equal(visibleIds.includes('claude'), false, 'hide works in-memory even when localStorage write throws')
  assert.ok(findAll(rendered.getTree(), n => n.props['data-display-storage-warning'] === 'true').length > 0, 'surfaces non-blocking storage warning')

  // Clicking empty-state direct login starts login for Claude immediately.
  const emptyClaudeLogin = findAll(emptyBanner, n => n.type === 'button' && n.props['data-empty-login'] === 'claude')[0]
  emptyClaudeLogin.props.onClick()
  await rendered.flush()
  assert.deepEqual(rpcCalls.map(call => call.provider), ['claude'])
  assert.equal(plugin.openedUrls[0], 'https://auth.example.invalid/claude')

  // Even when localStorage.getItem itself throws SecurityError, read degrades safely without throwing.
  plugin.win.localStorage.getItem = () => { throw new DOMException('Denied', 'SecurityError') }
  const displayPrefs = plugin.load(new URL('../vendor/subscriptions/lib/client/provider-display-preferences.js', import.meta.url))
  assert.doesNotThrow(() => displayPrefs.readProviderCardDisplay())

  rendered.unmount()
})

test('Subscriptions tabs default to Usage dashboard and support full keyboard navigation with roving tabIndex', async () => {
  const { React, mount, mainPages, focusedElements } = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall: subscriptionsRpc(),
  })
  await settle()

  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()

  const usageTab = () => pageTabOf(rendered.getTree(), 'usage')
  const accountsTab = () => pageTabOf(rendered.getTree(), 'accounts')
  const usagePanel = () => tabPanelOf(rendered.getTree(), 'usage')
  const accountsPanel = () => tabPanelOf(rendered.getTree(), 'accounts')

  assert.equal(textOf(usageTab()), '用量看板')
  assert.equal(textOf(accountsTab()), '账号管理')
  assert.equal(usageTab().props['aria-selected'], true)
  assert.equal(usageTab().props.tabIndex, 0)
  assert.equal(accountsTab().props['aria-selected'], false)
  assert.equal(accountsTab().props.tabIndex, -1)
  assert.equal(usageTab().props['aria-controls'], usagePanel().props.id)
  assert.equal(accountsTab().props['aria-controls'], accountsPanel().props.id)
  assert.equal(usagePanel().props['aria-labelledby'], usageTab().props.id)
  assert.equal(accountsPanel().props['aria-labelledby'], accountsTab().props.id)
  assert.equal(usagePanel().props.hidden, false)
  assert.equal(accountsPanel().props.hidden, true)

  const sendKey = async (tabNode, key) => {
    let prevented = false
    tabNode.props.onKeyDown({ key, preventDefault() { prevented = true } })
    await rendered.flush()
    return prevented
  }

  // ArrowRight moves selection and focus from Usage -> Account management.
  assert.equal(await sendKey(usageTab(), 'ArrowRight'), true)
  assert.equal(accountsTab().props['aria-selected'], true)
  assert.equal(accountsTab().props.tabIndex, 0)
  assert.equal(usageTab().props.tabIndex, -1)
  assert.equal(accountsPanel().props.hidden, false)
  assert.equal(usagePanel().props.hidden, true)
  assert.equal(focusedElements.at(-1)?.dataset?.subscriptionsTab, 'accounts')

  // ArrowRight wraps around back to Usage.
  assert.equal(await sendKey(accountsTab(), 'ArrowRight'), true)
  assert.equal(usageTab().props['aria-selected'], true)
  assert.equal(focusedElements.at(-1)?.dataset?.subscriptionsTab, 'usage')

  // ArrowLeft wraps around to Account management.
  assert.equal(await sendKey(usageTab(), 'ArrowLeft'), true)
  assert.equal(accountsTab().props['aria-selected'], true)
  assert.equal(focusedElements.at(-1)?.dataset?.subscriptionsTab, 'accounts')

  // Home jumps to Usage; End jumps to Account management.
  assert.equal(await sendKey(accountsTab(), 'Home'), true)
  assert.equal(usageTab().props['aria-selected'], true)
  assert.equal(focusedElements.at(-1)?.dataset?.subscriptionsTab, 'usage')

  assert.equal(await sendKey(usageTab(), 'End'), true)
  assert.equal(accountsTab().props['aria-selected'], true)
  assert.equal(focusedElements.at(-1)?.dataset?.subscriptionsTab, 'accounts')

  // Space / Enter activates the targeted tab cleanly; unrelated key is ignored.
  assert.equal(await sendKey(usageTab(), 'Enter'), true)
  assert.equal(usageTab().props['aria-selected'], true)
  assert.equal(await sendKey(accountsTab(), ' '), true)
  assert.equal(accountsTab().props['aria-selected'], true)
  assert.equal(await sendKey(accountsTab(), 'Tab'), false)
  assert.equal(accountsTab().props['aria-selected'], true)

  rendered.unmount()
})

test('switching tabs never interrupts in-flight OAuth polling or loses drafts, expanded accounts, display panel, usage filters, or preferences', async () => {
  const timers = new Set()
  let claudeBusy = false
  let statusCalls = 0
  const rpcCall = subscriptionsRpc({
    'subscriptions-auth.status': () => {
      statusCalls++
      return {
        ok: true,
        value: {
          providers: {
            codex: { accounts: [{ key: 'acc-1', account: 'alice@example.com', plan: 'Plus', isDefault: true }] },
            claude: {
              accounts: [{ key: 'cl-1', account: 'claude.user@example.com', plan: 'Pro', isDefault: true }],
              busy: claudeBusy,
            },
            grok: { accounts: [] },
            copilot: { accounts: [{ key: 'gh-1', account: 'octocat', isDefault: true }] },
            'google-ai-ultra': { accounts: [] },
          },
        },
      }
    },
    'subscriptions-auth.usage': () => ({
      ok: true,
      value: { supported: true, plan: 'Plus', windows: [{ kind: 'session', usedPercent: 25 }] },
    }),
    'subscriptions-auth.login': () => {
      claudeBusy = true
      return { ok: true, value: { authorizeUrl: 'https://auth.example.invalid/claude-oauth' } }
    },
  })

  const { React, mount, mainPages } = loadSourcePlugin({
    fetchImpl: okManageFetch(),
    rpcCall,
    timers,
  })
  await settle()

  const mainPage = mainPages.find(entry => entry.spec.key === 'subscriptions')
  const rendered = mount(() => React.createElement(mainPage.comp, mainPage.spec.inject()))
  await rendered.flush()

  // 1. On Usage tab, select 7D range filter and open inline Preferences drawer.
  const range7d = findAll(tabPanelOf(rendered.getTree(), 'usage'), n => n.type === 'button' && textOf(n) === '7 天')[0]
  assert.ok(range7d)
  range7d.props.onClick()
  await rendered.flush()
  assert.equal(findAll(tabPanelOf(rendered.getTree(), 'usage'), n => n.type === 'button' && textOf(n) === '7 天')[0].props['aria-pressed'], true)

  const gearBtn = () => findAll(rendered.getTree(), n => n.type === 'button' && n.props.className === 'dsh-subscriptions-prefs-toggle')[0]
  gearBtn().props.onClick()
  await rendered.flush()
  assert.ok(findAll(rendered.getTree(), n => n.props.className === 'dsh-subscriptions-preferences-panel')[0], 'preferences open on Usage tab')

  // 2. Switch to Account management tab: preferences stay open; non-Codex accounts are collapsed with masked email & readable username.
  await openAccountsTab(rendered)
  assert.ok(findAll(rendered.getTree(), n => n.props.className === 'dsh-subscriptions-preferences-panel')[0], 'preferences stay open after tab switch')

  const claudeCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'claude')[0]
  const copilotCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'copilot')[0]
  assert.doesNotMatch(textOf(claudeCard()), /claude\.user@example\.com/, 'non-Codex email is masked while collapsed')
  assert.match(textOf(claudeCard()), /cl\*\*\*r@example\.com/)
  assert.match(textOf(copilotCard()), /octocat/, 'non-email username stays readable')

  // Expand Codex account, open Manage display panel, start Claude OAuth login, and type into manual callback draft.
  const codexToggle = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-account-toggle'] === 'email:alice@example.com')[0]
  codexToggle.props.onClick()
  await rendered.flush()
  assert.equal(findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-account-toggle'] === 'email:alice@example.com')[0].props['aria-expanded'], true)

  const displayBtn = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-subscriptions-display-toggle'] === 'true')[0]
  displayBtn.props.onClick()
  await rendered.flush()
  assert.ok(findAll(rendered.getTree(), n => n.props['data-subscriptions-display-panel'] === 'true')[0])

  const claudeAddOAuth = findAll(claudeCard(), n => n.type === 'button' && textOf(n).includes('浏览器授权'))[0]
  assert.ok(claudeAddOAuth)
  claudeAddOAuth.props.onClick()
  await rendered.flush()
  assert.equal(timers.size, 1, 'OAuth polling timer started')

  const manualInput = findAll(claudeCard(), n => n.type === 'input')[0]
  assert.ok(manualInput, 'manual callback input appears while busy')
  manualInput.props.onChange({ target: { value: 'https://callback.invalid/?code=draft-123' } })
  await rendered.flush()

  // 3. Switch back to Usage tab while login is busy: polling keeps running and Usage 7D filter is preserved!
  pageTabOf(rendered.getTree(), 'usage').props.onClick()
  await rendered.flush()
  assert.equal(timers.size, 1, 'switching to Usage tab does NOT stop OAuth polling')
  assert.equal(findAll(tabPanelOf(rendered.getTree(), 'usage'), n => n.type === 'button' && textOf(n) === '7 天')[0].props['aria-pressed'], true, 'Usage tab preserves filter state')

  // Tick the active poller while on Usage tab.
  const statusBeforePoll = statusCalls
  const poll = [...timers][0]
  poll()
  await rendered.flush()
  assert.ok(statusCalls > statusBeforePoll, 'OAuth status poll continues firing while viewing Usage tab')
  assert.equal(timers.size, 1, 'poller stays active while backend remains busy')

  // 4. Switch back to Account management tab: busy state, manual draft, expanded account, and display panel are ALL preserved!
  await openAccountsTab(rendered)
  assert.ok(findAll(claudeCard(), n => n.type === 'button' && textOf(n) === '取消')[0], 'Cancel button remains available')
  assert.equal(findAll(claudeCard(), n => n.type === 'input')[0].props.value, 'https://callback.invalid/?code=draft-123', 'manual callback draft is preserved')
  assert.equal(findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-account-toggle'] === 'email:alice@example.com')[0].props['aria-expanded'], true, 'expanded account stays expanded')
  assert.ok(findAll(rendered.getTree(), n => n.props['data-subscriptions-display-panel'] === 'true')[0], 'Manage display panel stays open')

  rendered.unmount()
})

test('main-chat status pill shows receipts and locked accounts, polls both sources and never navigates', async () => {
  const timers = new Set()
  const nativeCalls = [], routingCalls = []
  let response = {
    enabled: true, bound: true, running: false,
    last: { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'ok', at: 1 },
  }
  let routing = {
    accounts: [{ provider: 'codex', id: 'acc-a', label: 'Codex A', pooled: true, windows: [] }],
    rules: [],
    pools: [{ provider: 'codex', model: 'gpt-test', count: 1, accountIds: ['acc-a'] }],
  }
  const baseRpc = subscriptionsRpc()
  const rpcCall = async (channel, endpoint, payload) => {
    if (channel === '/model-deck' && endpoint === 'native') {
      nativeCalls.push({ channel, endpoint, ...payload })
      return { ok: true, value: response }
    }
    if (channel === '/api' && endpoint === 'model-deck/routing') {
      routingCalls.push({ channel, endpoint, ...payload })
      return { ok: true, value: routing }
    }
    return baseRpc(channel, endpoint, payload)
  }
  let current = { provider: 'codex', model: 'gpt-test' }
  const listeners = new Set()
  const directory = {
    load: async () => ({ current }),
    store: { getSnapshot: () => ({ current }), subscribe: fn => { listeners.add(fn); return () => listeners.delete(fn) } },
  }
  const { React, mount, dockSlots, selectedPanels } = loadSourcePlugin({
    fetchImpl: okManageFetch(), rpcCall, timers,
    modelDirectories: { directoryFor: () => directory },
  })
  await settle()
  const slot = dockSlots.find(s => s.spec.id === 'model-deck-native-status')
  assert.ok(slot)
  const props = slot.spec.inject('s1')
  assert.equal(typeof props.openSubscriptions, 'undefined')
  const rendered = mount(() => React.createElement(slot.comp, props))
  await rendered.flush()
  assert.match(textOf(rendered.getTree()), /上轮由本机 Codex 回答/)
  const pill = findAll(rendered.getTree(), n => n.props.className === 'mdk-chat-status')[0]
  assert.ok(pill)
  assert.match(pill.props.title, /在模型菜单的「本会话来源」中更改/)
  assert.equal(findAll(rendered.getTree(), n => n.type === 'button').length, 0, 'status pill is not clickable')
  assert.ok(nativeCalls.length >= 1)
  assert.ok(nativeCalls.every(call => call.provider === 'codex' && call.action === 'status'), 'read-only native polling only')
  assert.ok(routingCalls.length >= 1)
  assert.ok(routingCalls.every(call => call.sessionId === 's1'))
  assert.equal(timers.size, 1, 'single poll scheduled')

  response = {
    enabled: true, bound: true, running: true,
    last: { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'running', at: 2 },
  }
  const poll = [...timers][0]
  poll()
  await rendered.flush()
  assert.match(textOf(rendered.getTree()), /本机 Codex 原生续聊中/)
  assert.deepEqual(selectedPanels, [])

  // Native off + session account lock shows the locked label instead of hiding.
  response = { enabled: false, bound: false, running: false, last: null }
  routing = {
    accounts: [{ provider: 'codex', id: 'acc-a', label: 'Codex A', pooled: true, windows: [] }],
    rules: [{ provider: 'codex', scope: 'session', value: 's1', accountId: 'acc-a' }],
    pools: [{ provider: 'codex', model: 'gpt-test', count: 1, accountIds: ['acc-a'] }],
  }
  poll()
  await rendered.flush()
  assert.match(textOf(rendered.getTree()), /本会话固定账号：Codex A/)
  assert.match(findAll(rendered.getTree(), n => n.props.className === 'mdk-chat-status')[0].props.title,
    /在模型菜单的「本会话来源」中更改/)

  // Non-Codex model with Codex native enabled on: no warning, no lock -> hidden.
  current = { provider: 'claude', model: 'c' }
  for (const fn of listeners) fn()
  response = { enabled: true, bound: false, running: false, last: null }
  routing = { accounts: [], rules: [], pools: [] }
  poll()
  await rendered.flush()
  assert.equal(textOf(rendered.getTree()), '')
  assert.deepEqual(selectedPanels, [])

  rendered.unmount()
  await settle(4)
  assert.equal(timers.size, 0, 'poll cleared on unmount')
  assert.ok(nativeCalls.every(call => call.action === 'status'))
})

test('main-chat status degrades quietly when status RPC is unavailable', async () => {
  const timers = new Set()
  const rpcCall = async () => ({ ok: false, error: { code: 'unavailable', message: 'offline' } })
  const directory = {
    load: async () => ({ current: { provider: 'codex', model: 'gpt-test' } }),
    store: { getSnapshot: () => ({ current: { provider: 'codex', model: 'gpt-test' } }), subscribe: () => () => {} },
  }
  const { React, mount, dockSlots, selectedPanels } = loadSourcePlugin({
    fetchImpl: okManageFetch(), rpcCall, timers,
    modelDirectories: { directoryFor: () => directory }, withLayout: false,
  })
  await settle()
  const slot = dockSlots.find(s => s.spec.id === 'model-deck-native-status')
  assert.ok(slot)
  const rendered = mount(() => React.createElement(slot.comp, slot.spec.inject('s1')))
  await rendered.flush()
  assert.equal(textOf(rendered.getTree()), '')
  assert.deepEqual(selectedPanels, [])
  rendered.unmount()
})

test('main-chat native status reads the raw model provider so legacy deck-codex is not mistaken for codex', async () => {
  const timers = new Set()
  const rpcCall = async (channel, endpoint, payload) => {
    if (channel === '/model-deck' && endpoint === 'native') {
      assert.equal(payload.action, 'status')
      return { ok: true, value: { enabled: true, bound: false, running: false, last: null } }
    }
    return subscriptionsRpc()(channel, endpoint, payload)
  }
  const current = { provider: 'deck-codex', model: 'gpt-test' }
  const directory = {
    load: async () => ({ current }),
    store: { getSnapshot: () => ({ current }), subscribe: () => () => {} },
  }
  const { React, mount, dockSlots, selectedPanels } = loadSourcePlugin({
    fetchImpl: okManageFetch(), rpcCall, timers,
    modelDirectories: { directoryFor: () => directory },
  })
  await settle()
  const slot = dockSlots.find(s => s.spec.id === 'model-deck-native-status')
  const rendered = mount(() => React.createElement(slot.comp, slot.spec.inject('s1')))
  await rendered.flush()
  assert.match(textOf(rendered.getTree()), /旧别名 deck-codex 不会接管/)
  assert.deepEqual(selectedPanels, [])
  rendered.unmount()
})
