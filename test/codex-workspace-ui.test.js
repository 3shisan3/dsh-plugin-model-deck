import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createRequire } from 'node:module'
import {
  classifyCodexQuotaDiagnostic,
  classifyQuotaErrorCategory,
  extractCodexAccountInfo,
  formatCodexPlan,
  groupCodexAccountsByEmail,
  maskEmailAddress,
  maskEmailInText,
  normalizeCodexWorkspaces,
  normalizeEmailKey,
  redactDiagnosticText,
  sanitizeWorkspaceHint,
  summarizeAccountAnomalies,
} from '../vendor/subscriptions/lib/client/codex-workspace.js'
import { en, zh } from '../vendor/subscriptions/lib/client/locales.js'
import { providerSettingsCss } from '../vendor/subscriptions/lib/client/provider-settings-styles.js'
import { usageDashboardCss } from '../vendor/subscriptions/lib/client/usage-dashboard-styles.js'

const { transformSync } = createRequire(import.meta.url)('esbuild')

function createMiniReact() {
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
      if (!(idx in state.hooks)) state.hooks[idx] = `cw-id-${++idCounter}`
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
      if (!(idx in state.hooks)) state.hooks[idx] = { current: initial }
      return state.hooks[idx]
    },
    useCallback(fn, deps) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || depsChanged(prev.deps, deps)) state.hooks[idx] = { fn, deps }
      return state.hooks[idx].fn
    },
    useMemo(factory, deps) {
      const state = currentHookState
      const idx = hookIndex++
      const prev = state.hooks[idx]
      if (!prev || depsChanged(prev.deps, deps)) state.hooks[idx] = { value: factory(), deps }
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
      return node.map((child, i) => renderNode(child, `${path}[${i}]`, seenPaths)).filter(c => c !== null)
    }
    if (node.type === Fragment) {
      return renderNode(node.props?.children ?? [], `${path}/frag`, seenPaths)
    }
    const isForward = node.type && typeof node.type === 'object' && node.type.$$typeof === ForwardRef
    if (typeof node.type === 'function' || isForward) {
      const fn = isForward ? node.type.render : node.type
      const compPath = `${path}/${fn.name || 'Anon'}`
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
        isConnected: true,
        open: false,
        showModal() { this.open = true },
        close() { this.open = false },
        focus() {},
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
      .map((c, i) => renderNode(c, `${path}/${node.type}[${i}]`, seenPaths))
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
      queueMicrotask(() => { if (dirty) commit() })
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

function mountSubscriptionsPage({ rpcCall, lang = 'zh', innerWidth = 360, visibilityState, timers }) {
  const { React, mount } = createMiniReact()
  const storageMap = new Map()
  const storage = {
    getItem: key => (storageMap.has(key) ? storageMap.get(key) : null),
    setItem: (key, value) => { storageMap.set(String(key), String(value)) },
    removeItem: key => { storageMap.delete(String(key)) },
  }
  const openedUrls = []
  const confirmCalls = []
  const visibilityCalls = []
  const hiddenMap = visibilityState ?? {
    codex: false,
    claude: false,
    grok: false,
    copilot: false,
    'google-ai-ultra': false,
  }
  const win = {
    localStorage: storage,
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() { return true },
    matchMedia: () => ({ matches: false }),
    innerWidth,
    innerHeight: 720,
    open(url) { openedUrls.push(url) },
    confirm(msg) { confirmCalls.push(msg); return true },
  }
  const sandbox = {
    window: win,
    document: {
      visibilityState: 'visible',
      head: { appendChild() {} },
      body: {},
      createElement: () => ({ setAttribute() {}, remove() {}, textContent: '' }),
      addEventListener() {},
      removeEventListener() {},
      activeElement: null,
    },
    URL,
    Date,
    console,
    setTimeout,
    clearTimeout,
    setInterval: (fn, ms) => { if (ms === 2000) timers?.add(fn); return fn },
    clearInterval: fn => { timers?.delete(fn) },
    queueMicrotask,
    Promise,
    localStorage: storage,
    Event,
    CustomEvent,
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
      return { useDismissOnOutsidePointer() {}, DataOutline: () => null, Tooltip: ({ children }) => children }
    }
    throw new Error(`unexpected require(${id})`)
  }
  const cache = new Map()
  const context = vm.createContext(sandbox)
  function load(url) {
    if (cache.has(url.href)) return cache.get(url.href).exports
    const module = { exports: {} }
    cache.set(url.href, module)
    const { code } = transformSync(readFileSync(url, 'utf8'), { loader: 'jsx', format: 'cjs', target: 'es2022' })
    const run = vm.runInContext(`(function(module,exports,require){${code}\n})`, context, { filename: url.pathname })
    run(module, module.exports, id => (id.startsWith('.') ? load(new URL(id, url)) : external(id)))
    return module.exports
  }
  const { SubscriptionsPage } = load(new URL('../vendor/subscriptions/lib/client/SubscriptionsPage.js', import.meta.url))
  const dicts = load(new URL('../vendor/subscriptions/lib/client/locales.js', import.meta.url))
  const dict = lang === 'en' ? dicts.en : dicts.zh
  const t = (key, params) => {
    let text = dict[key] ?? dicts.en[key] ?? key
    for (const [name, value] of Object.entries(params ?? {})) {
      text = text.replaceAll(`{${name}}`, String(value))
    }
    return text
  }
  const modelDeck = {
    listProviderVisibility: async () => Object.entries(hiddenMap).map(([provider, hidden]) => ({ provider, hidden })),
    setProviderVisibility: async (provider, hidden) => {
      visibilityCalls.push({ provider, hidden })
      hiddenMap[provider] = hidden
      return { provider, hidden }
    },
  }
  const rpc = { call: rpcCall }
  const rendered = mount(() => React.createElement(SubscriptionsPage, { rpc, t, modelDeck }))
  return { rendered, openedUrls, confirmCalls, visibilityCalls }
}

function createMockRpc(overrides = {}) {
  return async (_channel, endpoint, payload) => {
    if (typeof overrides[endpoint] === 'function') return overrides[endpoint](payload)
    if (overrides[endpoint] !== undefined) return overrides[endpoint]
    if (endpoint === 'subscriptions-auth.proxyGet') return { ok: true, value: { enabled: false, url: '', bypass: [] } }
    if (endpoint === 'subscriptions-auth.usageDashboard') {
      return {
        ok: true,
        value: {
          generatedAt: Date.UTC(2026, 11, 14, 12, 0, 0),
          cleared: false,
          errors: [],
          summary: { totalTokens: 0, inputTokens: 0, outputTokens: 0, reasoningTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0, activeModels: 0, activeDays: 0, activeAccounts: 0 },
          providers: [],
          heatmap: [],
          daily: [],
          models: [],
          providerBreakdown: [],
          quotaCycles: [],
          activeWindows: [],
          clearInfo: { all: { accounts: 0, earlier: false } },
        },
      }
    }
    return { ok: false, error: { code: 'not-found', message: `unhandled ${endpoint}` } }
  }
}

async function openAccountsTab(rendered) {
  const tab = findAll(rendered.getTree(), n => n.type === 'button' && n.props.role === 'tab' && n.props['data-subscriptions-tab'] === 'accounts')[0]
  assert.ok(tab, 'Account management tab exists')
  tab.props.onClick()
  await rendered.flush()
}

async function expandAccountGroup(rendered, groupId) {
  const toggle = findAll(rendered.getTree(), n => n.type === 'button' && n.props['data-account-toggle'] === groupId)[0]
  assert.ok(toggle, `account group toggle exists: ${groupId}`)
  if (toggle.props['aria-expanded'] !== true) {
    toggle.props.onClick()
    await rendered.flush()
  }
}

test('second sign-in keeps polling; repeated default clicks serialize and poll success retains operation errors', async () => {
  const timers = new Set()
  let calls = 0, busy = true
  const accounts = [true, false].map((isDefault, i) => ({ key: `a${i}`, account: `u${i}@example.invalid`, isDefault }))
  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({ ok: true, value: { providers: {
      codex: { accounts, busy }, claude: { accounts: [] }, grok: { accounts: [] },
      copilot: { accounts: [] }, 'google-ai-ultra': { accounts: [] },
    } } }),
    'subscriptions-auth.setDefault': () => { calls++; return { ok: false, error: { code: 'internal', message: 'switch declined' } } },
  })
  const { rendered } = mountSubscriptionsPage({rpcCall, timers})
  await rendered.flush()
  await openAccountsTab(rendered)
  const poll = [...timers][0]
  assert.ok(poll)
  poll(); await rendered.flush()
  assert.ok(timers.has(poll))
  busy = false; poll(); await rendered.flush()
  assert.ok(!timers.has(poll))
  await expandAccountGroup(rendered, 'email:u1@example.invalid')
  const btn = findAll(rendered.getTree(), n => n.props['data-codex-set-default'] === 'true')[0]
  btn.props.onClick(); btn.props.onClick(); await rendered.flush()
  assert.equal(calls, 1)
  poll(); await rendered.flush()
  assert.match(textOf(rendered.getTree()), /switch declined/)
  rendered.unmount()
})

test('en and zh dictionaries have identical key counts, exact key parity, compliant copy, and narrow-screen CSS', () => {
  const enKeys = Object.keys(en).sort()
  const zhKeys = Object.keys(zh).sort()
  assert.equal(zhKeys.length, enKeys.length, 'en and zh key counts match')
  assert.deepEqual(zhKeys, enKeys, 'en and zh have identical keys')
  for (const key of enKeys) {
    assert.equal(typeof en[key], 'string')
    assert.ok(en[key].length > 0, `en.${key} non-empty`)
    assert.equal(typeof zh[key], 'string')
    assert.ok(zh[key].length > 0, `zh.${key} non-empty`)
    const enParams = [...en[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()
    const zhParams = [...zh[key].matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()
    assert.deepEqual(zhParams, enParams, `placeholder params match for ${key}`)
  }

  assert.equal(zh.codexAddWorkspace, '添加另一个工作空间')
  assert.equal(zh.codexAddWorkspaceHint, '工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间。')
  assert.equal(zh.codexWorkspaceGuidanceBody, '工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间。')
  assert.match(zh.codexDiagnosticPlanFree, /服务商回报该账号当前套餐为 \{plan\}/)
  assert.match(zh.codexDiagnosticPlanFree, /单独授权/)
  assert.doesNotMatch(zh.codexDiagnosticPlanFree, /无权使用|没有权限|无法使用/)

  assert.match(providerSettingsCss, /@media \(max-width: 520px\)/, 'has narrow-screen breakpoint')
  assert.match(providerSettingsCss, /\.dsh-subscription-account-header[\s\S]*flex-wrap:\s*wrap/, 'account header wraps')
  assert.match(providerSettingsCss, /\.dsh-codex-account-meta[\s\S]*flex-wrap:\s*wrap/, 'account metadata wraps')
  assert.match(providerSettingsCss, /\.dsh-codex-account-diag[\s\S]*overflow-wrap:\s*anywhere/, 'diagnostic lines wrap safely')
  assert.match(providerSettingsCss, /\.dsh-codex-diag-detail[\s\S]*overflow-wrap:\s*anywhere/, 'diagnostic detail wraps safely')
  assert.match(providerSettingsCss, /\.dsh-codex-workspace-item[\s\S]*flex-wrap:\s*wrap/, 'known workspace item wraps on narrow screen')
  assert.match(providerSettingsCss, /\.dsh-codex-workspace-item[\s\S]*overflow-wrap:\s*anywhere/, 'known workspace text wraps safely')
  assert.match(providerSettingsCss, /\.dsh-subscription-account-summary[\s\S]*flex-wrap:\s*wrap/, 'account summary wraps cleanly on narrow screen')
  assert.match(usageDashboardCss, /\.dsh-subscriptions-page-tabs[\s\S]*flex-wrap:\s*wrap/, 'top-level page tabs wrap cleanly on narrow screen')
  assert.equal(zh.codexKnownWorkspacesTitle, '已知工作空间')
  assert.match(zh.codexKnownWorkspacesNote, /仅作展示/)
  assert.match(zh.codexKnownWorkspacesNote, /无法判定当前会话绑定/)
  assert.equal(en.codexKnownWorkspacesTitle, 'Known workspaces')
  assert.match(en.codexKnownWorkspacesNote, /Display only/)
  assert.match(en.codexKnownWorkspacesNote, /cannot determine which workspace/)
})

test('pure helpers safely handle missing workspaceHint, all diagnostic codes, plan-free neutrality, and redaction', () => {
  const tZh = (key, params) => {
    let text = zh[key] ?? key
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }

  // Optional workspaceHint: valid short ID passes; UUID/JWT/missing return undefined without throwing.
  assert.equal(sanitizeWorkspaceHint('a1b2c3d4'), 'a1b2c3d4')
  assert.equal(sanitizeWorkspaceHint('#ws-9f3a'), 'ws-9f3a')
  assert.equal(sanitizeWorkspaceHint('11111111-2222-3333-4444-555555555555'), undefined)
  assert.equal(sanitizeWorkspaceHint('eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c2VyIn0.sig123456'), undefined)
  assert.equal(sanitizeWorkspaceHint(undefined), undefined)
  assert.equal(sanitizeWorkspaceHint(null), undefined)
  assert.equal(sanitizeWorkspaceHint(''), undefined)
  assert.equal(formatCodexPlan('free'), 'Free')
  assert.equal(formatCodexPlan('plus'), 'Plus')

  // Missing optional fields never throw.
  const minimal = extractCodexAccountInfo({ key: 'k-min' }, undefined, undefined, tZh)
  assert.equal(minimal.key, 'k-min')
  assert.equal(minimal.workspaceHint, undefined)
  assert.deepEqual(minimal.diagnostics, [])

  // Host diagnostic codes: ready, not-default, plan-free, auth-expired, unknown.
  const readyInfo = extractCodexAccountInfo(
    { key: 'k1', emailAddress: 'u@example.com', planType: 'plus', accountLabel: 'Work Plus', isDefault: true, workspaceHint: '1a2b3c4d', diagnostic: { code: 'ready' } },
    undefined, undefined, tZh,
  )
  assert.equal(readyInfo.email, 'u@example.com')
  assert.equal(readyInfo.rawPlan, 'plus')
  assert.equal(readyInfo.label, 'Work Plus')
  assert.equal(readyInfo.workspaceHint, '1a2b3c4d')
  assert.equal(readyInfo.diagnostics[0].code, 'ready')
  assert.match(readyInfo.diagnostics[0].text, /已就绪/)

  const freeNonDefault = extractCodexAccountInfo(
    { key: 'k2', emailAddress: 'u@example.com', planType: 'free', isDefault: false, diagnostic: { code: 'not-default' } },
    undefined, undefined, tZh,
  )
  assert.equal(freeNonDefault.workspaceHint, undefined)
  assert.deepEqual(freeNonDefault.diagnostics.map(d => d.code), ['not-default', 'plan-free'])
  const planFreeDiag = freeNonDefault.diagnostics.find(d => d.code === 'plan-free')
  assert.match(planFreeDiag.text, /服务商回报该账号当前套餐为 free/)
  assert.match(planFreeDiag.text, /单独授权/)
  assert.doesNotMatch(planFreeDiag.text, /无权使用|没有权限|无法使用/)

  const expiredInfo = extractCodexAccountInfo(
    { key: 'k3', emailAddress: 'e@example.com', planType: 'plus', isDefault: false, diagnostic: { code: 'auth-expired' } },
    undefined, undefined, tZh,
  )
  assert.equal(expiredInfo.diagnostics[0].code, 'auth-expired')
  assert.equal(expiredInfo.diagnostics[0].retryable, true)
  assert.match(expiredInfo.diagnostics[0].text, /授权已过期/)

  const unknownInfo = extractCodexAccountInfo(
    { key: 'k4', emailAddress: 'u2@example.com', isDefault: true, diagnostic: { code: 'unknown' } },
    undefined, undefined, tZh,
  )
  assert.equal(unknownInfo.diagnostics[0].code, 'unknown')
  assert.match(unknownInfo.diagnostics[0].text, /本地信息不足/)

  // Quota error classifier & credential redaction.
  assert.equal(classifyQuotaErrorCategory('HTTP 401 unauthorized'), 'auth')
  assert.equal(classifyQuotaErrorCategory('HTTP 403 forbidden'), 'permission')
  assert.equal(classifyQuotaErrorCategory('HTTP 429 rate_limit exceeded'), 'quota')
  assert.equal(classifyQuotaErrorCategory('HTTP 503 service unavailable'), 'unknown')

  const leaked = 'HTTP 401 Bearer secret_tok_abc123 sk-testsecret987654 chatgpt-account-id=11111111-2222-3333-4444-555555555555 https://cb.invalid/?code=oauthcode99&state=st88 eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.sig9999'
  const safe = redactDiagnosticText(leaked)
  assert.doesNotMatch(safe, /secret_tok_abc123|sk-testsecret987654|11111111-2222-3333-4444-555555555555|oauthcode99|sig9999/)
  assert.match(safe, /\[redacted/)

  const okDiag = classifyCodexQuotaDiagnostic({
    usage: { supported: true, plan: 'free', windows: [{ kind: 'session', usedPercent: 10 }] },
  })
  assert.equal(okDiag.category, 'ok')
})

test('Codex card and Manager show email, plan, default status, optional workspaceHint, diagnostics, direct setDefault, add-workspace OAuth, and keep existing controls', async () => {
  const rpcCalls = []
  let codexAccounts = [
    {
      key: '["ws-plus","user","u-1"]',
      account: 'user@example.com',
      emailAddress: 'user@example.com',
      planType: 'plus',
      plan: 'plus',
      accountLabel: 'user@example.com · Plus',
      workspaceHint: 'a1b2c3d4',
      isDefault: true,
      diagnostic: { code: 'ready' },
    },
    {
      key: '["ws-free","user","u-1"]',
      account: 'user@example.com',
      emailAddress: 'user@example.com',
      planType: 'free',
      plan: 'free',
      accountLabel: 'user@example.com · Free',
      // Deliberately omit workspaceHint to verify missing workspaceHint never throws.
      isDefault: false,
      diagnostic: { code: 'plan-free' },
    },
  ]

  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({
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
    }),
    'subscriptions-auth.usage': payload => {
      rpcCalls.push({ endpoint: 'usage', payload })
      return {
        ok: true,
        value: {
          supported: true,
          plan: payload.account === codexAccounts[0]?.key ? 'plus' : 'free',
          fetchedAt: Date.UTC(2026, 11, 14, 12, 0, 0),
          windows: [{ kind: 'session', usedPercent: 25 }],
        },
      }
    },
    'subscriptions-auth.login': payload => {
      rpcCalls.push({ endpoint: 'login', payload })
      return { ok: true, value: { authorizeUrl: 'https://auth.openai.com/oauth/authorize?codex_cli_simplified_flow=true&id_token_add_organizations=true' } }
    },
    'subscriptions-auth.cancel': payload => {
      rpcCalls.push({ endpoint: 'cancel', payload })
      return { ok: true, value: {} }
    },
    'subscriptions-auth.setDefault': payload => {
      rpcCalls.push({ endpoint: 'setDefault', payload })
      codexAccounts = codexAccounts
        .map(a => ({
          ...a,
          isDefault: a.key === payload.account,
          diagnostic: a.key === payload.account
            ? { code: a.planType === 'free' ? 'plan-free' : 'ready' }
            : { code: 'not-default' },
        }))
        .sort((a, b) => Number(b.isDefault) - Number(a.isDefault))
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
          tools: ['web_search'],
          settings: { displayName: '', accounts: {}, tools: { web_search: true } },
        },
      }
    },
    'subscriptions-auth.setProviderSettings': payload => {
      rpcCalls.push({ endpoint: 'setProviderSettings', payload })
      return { ok: true, value: {} }
    },
  })

  const { rendered, openedUrls, confirmCalls, visibilityCalls } = mountSubscriptionsPage({ rpcCall, lang: 'zh', innerWidth: 360 })
  await rendered.flush()
  await openAccountsTab(rendered)

  const codexCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const collapsedCardText = textOf(codexCard())

  // Same-email workspaces collapse into one group by default with masked email, auth count, plans, and default badge.
  assert.doesNotMatch(collapsedCardText, /user@example\.com/, 'full email is not exposed while collapsed')
  assert.match(collapsedCardText, /u\*\*\*r@example\.com/)
  assert.match(collapsedCardText, /2 个授权/)
  assert.match(collapsedCardText, /Plus/)
  assert.match(collapsedCardText, /Free/)
  assert.match(collapsedCardText, /默认/)

  // Expand the same-email collapsible group to inspect both workspaces and perform actions.
  await expandAccountGroup(rendered, 'email:user@example.com')
  const cardText = textOf(codexCard())

  // Approved workspace guidance copy (no fake enumeration).
  assert.match(cardText, /工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间/)

  // Both accounts rendered cleanly: plus default (with workspaceHint) and free non-default (without workspaceHint).
  const plusRow = findAll(codexCard(), n => n.props['data-account-key'] === '["ws-plus","user","u-1"]')[0]
  const freeRow = findAll(codexCard(), n => n.props['data-account-key'] === '["ws-free","user","u-1"]')[0]
  assert.ok(plusRow && freeRow, 'renders both Codex accounts')

  assert.match(textOf(plusRow), /邮箱：user@example\.com/)
  assert.match(textOf(plusRow), /套餐：plus/)
  assert.match(textOf(plusRow), /默认账号/)
  assert.match(textOf(plusRow), /空间 #a1b2c3d4/)
  assert.match(textOf(plusRow), /已就绪/)
  assert.equal(findAll(plusRow, n => n.type === 'button' && n.props['data-codex-set-default'] === 'true').length, 0, 'default account has no redundant direct set-default button')

  assert.match(textOf(freeRow), /邮箱：user@example\.com/)
  assert.match(textOf(freeRow), /套餐：free/)
  assert.match(textOf(freeRow), /非默认账号/)
  assert.doesNotMatch(textOf(freeRow), /空间 #/, 'missing workspaceHint is omitted cleanly')
  assert.match(textOf(freeRow), /服务商回报该账号当前套餐为 free/)
  assert.match(textOf(freeRow), /单独授权/)
  assert.doesNotMatch(textOf(freeRow), /无权使用|没有权限|无法使用/)

  // Existing visibility switch works.
  const visibilitySwitch = findAll(codexCard(), n => n.props.role === 'switch')[0]
  assert.ok(visibilitySwitch)
  visibilitySwitch.props.onClick()
  await rendered.flush()
  assert.deepEqual(visibilityCalls, [{ provider: 'codex', hidden: true }])

  // "添加另一个工作空间" reuses existing official login RPC (no custom OAuth).
  const addWsBtn = findAll(codexCard(), n => n.type === 'button' && n.props['data-codex-add-workspace'] === 'true')[0]
  assert.ok(addWsBtn)
  assert.equal(textOf(addWsBtn), '添加另一个工作空间')
  addWsBtn.props.onClick()
  await rendered.flush()
  assert.equal(openedUrls.length, 1)
  assert.ok(rpcCalls.some(c => c.endpoint === 'login' && c.payload.provider === 'codex' && c.payload.method === undefined))

  // Cancel busy login so management & direct setDefault actions are active again.
  const cancelBtn = findAll(codexCard(), n => n.type === 'button' && textOf(n) === '取消')[0]
  cancelBtn.props.onClick()
  await rendered.flush()

  // Direct "设为默认" button on the non-default free account switches default via original account key.
  const directSetDefault = findAll(
    findAll(codexCard(), n => n.props['data-account-key'] === '["ws-free","user","u-1"]')[0],
    n => n.type === 'button' && n.props['data-codex-set-default'] === 'true',
  )[0]
  assert.ok(directSetDefault, 'non-default account has direct Set as default button')
  assert.equal(textOf(directSetDefault), '设为默认')
  directSetDefault.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'setDefault' && c.payload.provider === 'codex' && c.payload.account === '["ws-free","user","u-1"]'))
  assert.equal(rpcCalls.some(c => c.payload?.account === 'a1b2c3d4'), false, 'never routes by workspaceHint')

  // Open Manager dialog: verify email, plan, default status, workspaceHint, diagnostics, add-workspace, and direct setDefault inside Manager.
  const manageBtn = findAll(codexCard(), n => n.type === 'button' && textOf(n).includes('管理'))[0]
  manageBtn.props.onClick()
  await rendered.flush()

  const dialog = () => findAll(rendered.getTree(), n => n.type === 'dialog' && n.props.className === 'dsh-subscription-manager')[0]
  assert.ok(dialog())
  assert.match(textOf(dialog()), /工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间/)

  // Manager also exposes "添加另一个工作空间" reusing official login flow.
  const managerAddWs = findAll(dialog(), n => n.type === 'button' && n.props['data-codex-add-workspace'] === 'true')[0]
  assert.ok(managerAddWs)
  assert.equal(textOf(managerAddWs), '添加另一个工作空间')

  const tabs = findAll(dialog(), n => n.type === 'button' && n.props.role === 'tab')
  assert.equal(tabs.length, 2)
  // Switch to the now non-default plus account tab and set it back to default directly inside Manager.
  tabs[1].props.onClick()
  await rendered.flush()
  const plusPanel = findAll(dialog(), n => n.props.role === 'tabpanel' && n.props['data-account-key'] === '["ws-plus","user","u-1"]')[0]
  assert.match(textOf(plusPanel), /邮箱：user@example\.com/)
  assert.match(textOf(plusPanel), /套餐：plus/)
  assert.match(textOf(plusPanel), /非默认账号/)
  assert.match(textOf(plusPanel), /空间 #a1b2c3d4/)
  assert.match(textOf(plusPanel), /当前不是默认账号/)

  const managerSetDefault = findAll(plusPanel, n => n.type === 'button' && n.props['data-codex-set-default'] === 'true')[0]
  assert.ok(managerSetDefault, 'Manager panel provides direct Set as default button for non-default account')
  managerSetDefault.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'setDefault' && c.payload.provider === 'codex' && c.payload.account === '["ws-plus","user","u-1"]'))

  // Edit alias and save under original account key.
  const aliasInput = findAll(plusPanel, n => n.type === 'input' && n.props.placeholder === 'user@example.com')[0]
  aliasInput.props.onChange({ target: { value: '主工作空间' } })
  await rendered.flush()
  const saveBtn = findAll(dialog(), n => n.type === 'button' && textOf(n) === '保存更改')[0]
  saveBtn.props.onClick()
  await rendered.flush()
  const saveCall = rpcCalls.find(c => c.endpoint === 'setProviderSettings')
  assert.equal(saveCall.payload.settings.accounts['["ws-plus","user","u-1"]']?.alias, '主工作空间')

  // Logout uses original account key.
  const freeRowAfter = findAll(codexCard(), n => n.props['data-account-key'] === '["ws-free","user","u-1"]')[0]
  const logoutBtn = findAll(freeRowAfter, n => n.type === 'button' && textOf(n) === '退出登录')[0]
  logoutBtn.props.onClick()
  await rendered.flush()
  assert.equal(confirmCalls.length, 1)
  assert.ok(rpcCalls.some(c => c.endpoint === 'logout' && c.payload.account === '["ws-free","user","u-1"]'))

  rendered.unmount()
})

test('read failures are isolated per account and retryable on card, status, and Manager without affecting sibling accounts', async () => {
  let failStatusOnce = true
  let failAcc2UsageOnce = true
  let failAcc2CatalogOnce = true
  const usageCalls = []
  let statusCalls = 0
  let settingsCalls = 0

  const accounts = [
    {
      key: 'acc-ok',
      account: 'ok@example.com',
      emailAddress: 'ok@example.com',
      planType: 'plus',
      plan: 'plus',
      workspaceHint: '11223344',
      isDefault: true,
      diagnostic: { code: 'ready' },
    },
    {
      key: 'acc-fail',
      account: 'fail@example.com',
      emailAddress: 'fail@example.com',
      planType: 'free',
      plan: 'free',
      isDefault: false,
      diagnostic: { code: 'auth-expired' },
    },
  ]

  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => {
      statusCalls++
      if (failStatusOnce) {
        failStatusOnce = false
        return { ok: false, error: { code: 'internal', message: 'temporary status read error' } }
      }
      return {
        ok: true,
        value: {
          providers: {
            codex: { accounts },
            claude: { accounts: [] },
            grok: { accounts: [] },
            copilot: { accounts: [] },
            'google-ai-ultra': { accounts: [] },
          },
        },
      }
    },
    'subscriptions-auth.usage': payload => {
      usageCalls.push(payload)
      if (payload.account === 'acc-fail' && failAcc2UsageOnce) {
        failAcc2UsageOnce = false
        return { ok: false, error: { code: 'auth', message: 'HTTP 401 Bearer secret_tok_999 chatgpt-account-id=11111111-2222-3333-4444-555555555555' } }
      }
      return {
        ok: true,
        value: {
          supported: true,
          plan: payload.account === 'acc-ok' ? 'plus' : 'free',
          fetchedAt: Date.UTC(2026, 11, 14, 12, 0, 0),
          windows: [{ kind: 'session', usedPercent: 18 }],
        },
      }
    },
    'subscriptions-auth.providerSettings': () => {
      settingsCalls++
      const unavailable = failAcc2CatalogOnce
      failAcc2CatalogOnce = false
      return {
        ok: true,
        value: {
          accounts: [
            { key: 'acc-ok', label: 'ok@example.com', models: [{ id: 'gpt-5.4', name: 'GPT-5.4' }] },
            { key: 'acc-fail', label: 'fail@example.com', models: unavailable ? [] : [{ id: 'gpt-5.4', name: 'GPT-5.4' }], ...(unavailable ? { unavailable: true } : {}) },
          ],
          models: [{ id: 'gpt-5.4', name: 'GPT-5.4', efforts: [{ id: 'high', name: 'High' }] }],
          tools: ['web_search'],
          settings: { displayName: '', accounts: {}, tools: { web_search: true } },
        },
      }
    },
  })

  const { rendered } = mountSubscriptionsPage({ rpcCall, lang: 'zh', innerWidth: 360 })
  await rendered.flush()
  await openAccountsTab(rendered)

  const codexCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]

  // 1. Status read failure shows retry button and recovers when clicked.
  assert.match(textOf(codexCard()), /temporary status read error/)
  const retryStatusBtn = findAll(codexCard(), n => n.type === 'button' && n.props['data-codex-retry-status'] === 'true')[0]
  assert.ok(retryStatusBtn, 'status read failure provides Retry button')
  retryStatusBtn.props.onClick()
  await rendered.flush()
  assert.equal(statusCalls, 2)

  // Collapsed summary surfaces anomaly badge for acc-fail before expanding, while acc-ok has no anomaly badge.
  const okGroupCollapsed = findAll(codexCard(), n => n.props['data-account-group'] === 'email:ok@example.com')[0]
  const failGroupCollapsed = findAll(codexCard(), n => n.props['data-account-group'] === 'email:fail@example.com')[0]
  assert.equal(findAll(okGroupCollapsed, n => typeof n.props['data-account-anomaly-summary'] === 'string').length, 0)
  assert.ok(findAll(failGroupCollapsed, n => typeof n.props['data-account-anomaly-summary'] === 'string').length > 0, 'failed account shows anomaly summary while collapsed')
  assert.match(textOf(failGroupCollapsed), /授权过期/)

  await expandAccountGroup(rendered, 'email:ok@example.com')
  await expandAccountGroup(rendered, 'email:fail@example.com')

  // 2. Per-account usage failure on acc-fail leaves acc-ok unaffected, redacts secrets, and retries only acc-fail.
  const okRow = () => findAll(codexCard(), n => n.props['data-account-key'] === 'acc-ok')[0]
  const failRow = () => findAll(codexCard(), n => n.props['data-account-key'] === 'acc-fail')[0]
  assert.match(textOf(okRow()), /已用 18%/)
  assert.doesNotMatch(textOf(okRow()), /用量查询失败/)
  assert.match(textOf(failRow()), /用量查询失败/)
  assert.doesNotMatch(textOf(failRow()), /secret_tok_999|11111111-2222-3333-4444-555555555555/)
  assert.match(textOf(failRow()), /\[redacted/)

  const retryUsageBtn = findAll(failRow(), n => n.type === 'button' && n.props['data-codex-retry-usage'] === 'true')[0]
  assert.ok(retryUsageBtn, 'failed account usage provides inline Retry button')
  const okUsageCountBefore = usageCalls.filter(c => c.account === 'acc-ok').length
  retryUsageBtn.props.onClick()
  await rendered.flush()
  assert.equal(usageCalls.filter(c => c.account === 'acc-ok').length, okUsageCountBefore, 'retrying acc-fail does not refetch acc-ok')
  assert.match(textOf(failRow()), /已用 18%/, 'acc-fail recovers after retry')
  assert.doesNotMatch(textOf(failRow()), /用量查询失败/)

  // 3. Per-account catalog unavailable inside Manager leaves acc-ok intact and provides Retry.
  const manageBtn = findAll(codexCard(), n => n.type === 'button' && textOf(n).includes('管理'))[0]
  manageBtn.props.onClick()
  await rendered.flush()
  const dialog = () => findAll(rendered.getTree(), n => n.type === 'dialog' && n.props.className === 'dsh-subscription-manager')[0]
  const okPanel = () => findAll(dialog(), n => n.props.role === 'tabpanel' && n.props['data-account-key'] === 'acc-ok')[0]
  const failPanel = () => findAll(dialog(), n => n.props.role === 'tabpanel' && n.props['data-account-key'] === 'acc-fail')[0]
  assert.doesNotMatch(textOf(okPanel()), /暂时无法获取模型目录/)
  assert.match(textOf(failPanel()), /暂时无法获取模型目录/)

  const retryCatalogBtn = findAll(failPanel(), n => n.type === 'button' && n.props['data-codex-retry-catalog'] === 'true')[0]
  assert.ok(retryCatalogBtn, 'unavailable account in Manager provides Retry button')
  retryCatalogBtn.props.onClick()
  await rendered.flush()
  assert.equal(settingsCalls, 2)
  assert.doesNotMatch(textOf(failPanel()), /暂时无法获取模型目录/, 'catalog failure clears after retry')

  rendered.unmount()
})

test('English locale renders Codex workspace controls, diagnostics, and neutral plan-free copy cleanly on narrow screen', async () => {
  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({
      ok: true,
      value: {
        providers: {
          codex: {
            accounts: [
              {
                key: 'en-acc-1',
                account: 'dev@example.com',
                emailAddress: 'dev@example.com',
                planType: 'free',
                plan: 'free',
                workspaceHint: 'abcd1234',
                isDefault: false,
                diagnostic: { code: 'plan-free' },
              },
            ],
          },
          claude: { accounts: [] },
          grok: { accounts: [] },
          copilot: { accounts: [] },
          'google-ai-ultra': { accounts: [] },
        },
      },
    }),
    'subscriptions-auth.usage': () => ({
      ok: true,
      value: { supported: true, plan: 'free', windows: [{ kind: 'session', usedPercent: 10 }] },
    }),
  })

  const { rendered } = mountSubscriptionsPage({ rpcCall, lang: 'en', innerWidth: 360 })
  await rendered.flush()
  assert.equal(textOf(findAll(rendered.getTree(), n => n.props['data-subscriptions-tab'] === 'usage')[0]), 'Usage dashboard')
  assert.equal(textOf(findAll(rendered.getTree(), n => n.props['data-subscriptions-tab'] === 'accounts')[0]), 'Account management')
  await openAccountsTab(rendered)
  assert.doesNotMatch(textOf(findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]), /dev@example\.com/)
  await expandAccountGroup(rendered, 'email:dev@example.com')

  const codexCard = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const text = textOf(codexCard)
  assert.match(text, /Add another workspace/)
  assert.match(text, /Workspaces are selected on the official authorization page; this plugin cannot list workspaces that have not been authorized/)
  assert.match(text, /Email: dev@example\.com/)
  assert.match(text, /Plan: free/)
  assert.match(text, /Non-default/)
  assert.match(text, /Set as default/)
  assert.match(text, /WS #abcd1234/)
  assert.match(text, /The provider reports this account’s current plan as free/)
  assert.match(text, /authorize that workspace separately/)

  rendered.unmount()
})

test('normalizeCodexWorkspaces handles missing/malformed inputs, strips raw IDs, and preserves title/role/isDefault', () => {
  assert.deepEqual(normalizeCodexWorkspaces(undefined), [])
  assert.deepEqual(normalizeCodexWorkspaces(null), [])
  assert.deepEqual(normalizeCodexWorkspaces('invalid'), [])
  assert.deepEqual(normalizeCodexWorkspaces([]), [])
  assert.deepEqual(normalizeCodexWorkspaces([null, {}, { id: 'org-rawsecret123456' }]), [])

  const normalized = normalizeCodexWorkspaces([
    {
      id: 'org-alpha-999999999999',
      hint: 'a1b2c3d4',
      title: 'Personal Workspace',
      role: 'owner',
      isDefault: true,
    },
    {
      id: 'org-alpha-999999999999',
      hint: 'a1b2c3d4',
      title: 'Duplicate Should Be Skipped',
      role: 'member',
      isDefault: false,
    },
    {
      id: '11111111-2222-3333-4444-555555555555',
      hint: 'e5f60718',
      title: 'Acme Team',
      role: 'member',
      isDefault: false,
    },
    {
      hint: '99aabbcc',
      title: 'org-shouldnotshow999',
    },
    {
      hint: 'org-rawHint999999',
      title: 'Team With Raw Hint',
      role: 'reader',
    },
  ])

  assert.deepEqual(normalized, [
    { hint: 'a1b2c3d4', title: 'Personal Workspace', role: 'owner', isDefault: true },
    { hint: 'e5f60718', title: 'Acme Team', role: 'member', isDefault: false },
    { hint: '99aabbcc' },
    { title: 'Team With Raw Hint', role: 'reader' },
  ])
  const serialized = JSON.stringify(normalized)
  assert.doesNotMatch(serialized, /org-alpha-999999999999|11111111-2222-3333-4444-555555555555|org-shouldnotshow999|org-rawHint999999/)
})

test('Codex account row and Manager render optional Known workspaces (display-only, no raw id, no bound claim) and handle missing workspaces cleanly', async () => {
  const rawOrgId1 = 'org-personal-secret123456'
  const rawOrgId2 = 'org-team-secret654321'
  const accounts = [
    {
      key: '["ws-team","user","u-orgs"]',
      account: 'orgs@example.com',
      emailAddress: 'orgs@example.com',
      planType: 'team',
      plan: 'team',
      workspaceHint: '1122aabb',
      isDefault: true,
      diagnostic: { code: 'ready' },
      workspaces: [
        { id: rawOrgId1, hint: 'deadbeef', title: 'Personal', role: 'owner', isDefault: true },
        { id: rawOrgId2, hint: 'cafebabe', title: 'Acme Engineering', role: 'member', isDefault: false },
        { hint: '01020304' },
      ],
    },
    {
      key: '["ws-plain","user","u-orgs"]',
      account: 'orgs@example.com',
      emailAddress: 'orgs@example.com',
      planType: 'free',
      plan: 'free',
      isDefault: false,
      diagnostic: { code: 'not-default' },
      // Intentionally omit `workspaces` to verify missing field never throws or renders an empty list.
    },
  ]

  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({
      ok: true,
      value: {
        providers: {
          codex: { accounts },
          claude: { accounts: [] },
          grok: { accounts: [] },
          copilot: { accounts: [] },
          'google-ai-ultra': { accounts: [] },
        },
      },
    }),
    'subscriptions-auth.usage': () => ({
      ok: true,
      value: { supported: true, plan: 'team', windows: [{ kind: 'session', usedPercent: 12 }] },
    }),
    'subscriptions-auth.providerSettings': () => ({
      ok: true,
      value: {
        // providerSettings omits `workspaces`; Manager must still enrich from statusAccounts.
        accounts: accounts.map(a => ({ key: a.key, label: a.account, models: [{ id: 'gpt-5.4', name: 'GPT-5.4' }] })),
        models: [{ id: 'gpt-5.4', name: 'GPT-5.4', efforts: [{ id: 'high', name: 'High' }] }],
        tools: ['web_search'],
        settings: { displayName: '', accounts: {}, tools: { web_search: true } },
      },
    }),
  })

  // 1. Chinese locale: verify account row & Manager modal on 360px narrow screen.
  const zhMount = mountSubscriptionsPage({ rpcCall, lang: 'zh', innerWidth: 360 })
  await zhMount.rendered.flush()
  await openAccountsTab(zhMount.rendered)
  await expandAccountGroup(zhMount.rendered, 'email:orgs@example.com')

  const zhCard = findAll(zhMount.rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const zhTeamRow = findAll(zhCard, n => n.props['data-account-key'] === '["ws-team","user","u-orgs"]')[0]
  const zhPlainRow = findAll(zhCard, n => n.props['data-account-key'] === '["ws-plain","user","u-orgs"]')[0]

  const zhRowWsBlock = findAll(zhTeamRow, n => n.props['data-codex-known-workspaces'] === 'true')[0]
  assert.ok(zhRowWsBlock, 'account row renders Known workspaces block when workspaces is present')
  assert.equal(findAll(zhPlainRow, n => n.props['data-codex-known-workspaces'] === 'true').length, 0, 'account without workspaces omits Known workspaces block')
  assert.equal(findAll(zhRowWsBlock, n => n.type === 'button' || n.type === 'input' || n.type === 'select').length, 0, 'Known workspaces list is display-only')

  const zhRowWsText = textOf(zhRowWsBlock)
  assert.match(zhRowWsText, /已知工作空间/)
  assert.match(zhRowWsText, /仅作展示，无法判定当前会话绑定哪一个工作空间/)
  assert.match(zhRowWsText, /Personal/)
  assert.match(zhRowWsText, /角色：owner/)
  assert.match(zhRowWsText, /默认/)
  assert.match(zhRowWsText, /Acme Engineering/)
  assert.match(zhRowWsText, /角色：member/)
  assert.match(zhRowWsText, /非默认/)
  assert.match(zhRowWsText, /未命名工作空间/)
  assert.doesNotMatch(zhRowWsText, new RegExp(`${rawOrgId1}|${rawOrgId2}`), 'never displays raw organization ids')
  assert.doesNotMatch(zhRowWsText, /当前已绑定|已绑定此工作空间/, 'never claims which workspace is currently bound')

  // Open Manager modal and verify Known workspaces appears for the team account and omits cleanly for the plain account.
  const manageBtn = findAll(zhCard, n => n.type === 'button' && textOf(n).includes('管理'))[0]
  manageBtn.props.onClick()
  await zhMount.rendered.flush()

  const dialog = findAll(zhMount.rendered.getTree(), n => n.type === 'dialog' && n.props.className === 'dsh-subscription-manager')[0]
  const teamPanel = findAll(dialog, n => n.props.role === 'tabpanel' && n.props['data-account-key'] === '["ws-team","user","u-orgs"]')[0]
  const plainPanel = findAll(dialog, n => n.props.role === 'tabpanel' && n.props['data-account-key'] === '["ws-plain","user","u-orgs"]')[0]

  const mgrWsBlock = findAll(teamPanel, n => n.props['data-codex-known-workspaces'] === 'true')[0]
  assert.ok(mgrWsBlock, 'Manager panel renders Known workspaces enriched from status')
  assert.equal(findAll(plainPanel, n => n.props['data-codex-known-workspaces'] === 'true').length, 0, 'Manager omits Known workspaces when missing')
  assert.equal(findAll(mgrWsBlock, n => n.type === 'button' || n.type === 'input' || n.type === 'select').length, 0, 'Manager Known workspaces is display-only')

  const mgrWsText = textOf(mgrWsBlock)
  assert.match(mgrWsText, /已知工作空间/)
  assert.match(mgrWsText, /仅作展示，无法判定当前会话绑定哪一个工作空间/)
  assert.match(mgrWsText, /Personal/)
  assert.match(mgrWsText, /角色：owner/)
  assert.match(mgrWsText, /Acme Engineering/)
  assert.match(mgrWsText, /角色：member/)
  assert.match(mgrWsText, /未命名工作空间/)
  assert.doesNotMatch(mgrWsText, new RegExp(`${rawOrgId1}|${rawOrgId2}`))
  assert.match(textOf(dialog), /添加另一个工作空间/)
  assert.match(textOf(dialog), /工作空间在官方授权页面选择，本插件无法列出尚未授权的工作空间/)

  zhMount.rendered.unmount()

  // 2. English locale renders localized Known workspaces cleanly.
  const enMount = mountSubscriptionsPage({ rpcCall, lang: 'en', innerWidth: 360 })
  await enMount.rendered.flush()
  await openAccountsTab(enMount.rendered)
  await expandAccountGroup(enMount.rendered, 'email:orgs@example.com')

  const enCard = findAll(enMount.rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const enTeamRow = findAll(enCard, n => n.props['data-account-key'] === '["ws-team","user","u-orgs"]')[0]
  const enWsBlock = findAll(enTeamRow, n => n.props['data-codex-known-workspaces'] === 'true')[0]
  assert.ok(enWsBlock)
  const enWsText = textOf(enWsBlock)
  assert.match(enWsText, /Known workspaces/)
  assert.match(enWsText, /Display only; cannot determine which workspace this session is bound to/)
  assert.match(enWsText, /Personal/)
  assert.match(enWsText, /Role: owner/)
  assert.match(enWsText, /Default/)
  assert.match(enWsText, /Acme Engineering/)
  assert.match(enWsText, /Role: member/)
  assert.match(enWsText, /Non-default/)
  assert.match(enWsText, /Unnamed workspace/)
  assert.doesNotMatch(enWsText, new RegExp(`${rawOrgId1}|${rawOrgId2}`))

  enMount.rendered.unmount()
})

test('Codex card folds long guidance, Known workspaces, and detailed diagnostics in native <details> while keeping alerts/retry visible and long emails wrapped at 360px', async () => {
  const longEmail = 'very.long.enterprise.workspace.member+subaddress@subdomain.example-organization.com'
  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({
      ok: true,
      value: {
        providers: {
          codex: {
            accounts: [
              {
                key: '["ws-long","user","u-long"]',
                account: longEmail,
                emailAddress: longEmail,
                planType: 'pro',
                plan: 'pro',
                workspaceHint: 'feed1234',
                isDefault: true,
                diagnostic: { code: 'auth-expired' },
                workspaces: [{ hint: 'aa11bb22', title: 'Enterprise Org Alpha', role: 'owner', isDefault: true }],
              },
            ],
          },
          claude: { accounts: [] },
          grok: { accounts: [] },
          copilot: { accounts: [] },
          'google-ai-ultra': { accounts: [] },
        },
      },
    }),
    'subscriptions-auth.usage': () => ({ ok: false, error: { code: 'auth', message: 'HTTP 401 unauthorized' } }),
  })

  const { rendered } = mountSubscriptionsPage({ rpcCall, lang: 'zh', innerWidth: 360 })
  await rendered.flush()
  await openAccountsTab(rendered)

  // Before expanding, long email is masked and auth error summary is immediately visible.
  const collapsedCard = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  assert.doesNotMatch(textOf(collapsedCard), new RegExp(longEmail.replace(/[.+]/g, '\\$&')), 'long email is masked while collapsed')
  assert.match(textOf(collapsedCard), /ve\*\*\*s@subdomain\.example-organization\.com/)
  assert.match(textOf(collapsedCard), /授权过期/)

  await expandAccountGroup(rendered, `email:${longEmail.toLowerCase()}`)

  const codexCard = findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  assert.ok(codexCard)

  // Long guidance, Known workspaces, and quota diagnostics are native <details> (collapsed by default).
  const guideDetails = findAll(codexCard, n => n.type === 'details' && n.props.className === 'dsh-codex-workspace-guide')[0]
  const wsDetails = findAll(codexCard, n => n.type === 'details' && n.props['data-codex-known-workspaces'] === 'true')[0]
  const diagDetails = findAll(codexCard, n => n.type === 'details' && n.props.className === 'dsh-codex-diagnostics')[0]
  assert.ok(guideDetails && !guideDetails.props.open, 'workspace guidance collapses in native <details>')
  assert.ok(wsDetails && !wsDetails.props.open, 'Known workspaces collapses in native <details>')
  assert.ok(diagDetails && !diagDetails.props.open, 'detailed quota diagnostics collapse in native <details>')

  // Priority copy states default is priority, not exclusive; Known workspaces never claims bound org.
  assert.match(textOf(guideDetails), /优先使用该账号，并非独占/)
  assert.doesNotMatch(textOf(wsDetails), /当前已绑定|已绑定此工作空间/)

  // Error summary and Retry buttons are rendered OUTSIDE <details> so they remain always visible.
  const collectOutsideDetails = (node, acc = []) => {
    if (!node || typeof node === 'string') return acc
    if (Array.isArray(node)) { for (const c of node) collectOutsideDetails(c, acc); return acc }
    if (node.type === 'details') return acc
    acc.push(node)
    for (const c of node.children || []) collectOutsideDetails(c, acc)
    return acc
  }
  const outsideNodes = collectOutsideDetails(codexCard)
  assert.ok(outsideNodes.some(n => n.props?.role === 'alert' && n.props['data-codex-account-diagnostic'] === 'auth-expired'), 'account auth error alert stays outside <details>')
  assert.ok(outsideNodes.some(n => n.type === 'button' && n.props['data-codex-retry-account'] === 'true'), 'account retry button stays outside <details>')
  assert.ok(outsideNodes.some(n => n.type === 'button' && n.props['data-codex-retry-usage'] === 'true'), 'usage retry button stays outside <details>')
  assert.match(textOf(codexCard), new RegExp(longEmail.replace(/[.+]/g, '\\$&')))

  rendered.unmount()
})

test('maskEmailAddress, normalizeEmailKey, groupCodexAccountsByEmail, and summarizeAccountAnomalies handle edge cases cleanly', () => {
  // Masking never leaks the raw full email regardless of local-part length.
  for (const sample of ['a@example.com', 'ok@example.com', 'bob@example.com', 'user@example.com', 'alice.smith@example.com']) {
    const masked = maskEmailAddress(sample)
    assert.ok(masked && masked.includes('@example.com'))
    assert.notEqual(masked, sample, `masked differs from original: ${sample}`)
    assert.equal(masked.includes(sample), false)
  }
  assert.equal(maskEmailAddress('a@example.com'), '*@example.com')
  assert.equal(maskEmailAddress('ok@example.com'), 'o*@example.com')
  assert.equal(maskEmailAddress('user@example.com'), 'u***r@example.com')
  assert.equal(maskEmailAddress('alice@example.com'), 'al***e@example.com')
  assert.equal(maskEmailInText('Work (alice@example.com) · Plus'), 'Work (al***e@example.com) · Plus')
  assert.equal(maskEmailInText('octocat'), 'octocat')

  // Normalization ignores case and leading/trailing whitespace; empty/invalid emails return undefined.
  assert.equal(normalizeEmailKey('  Alice@Example.COM  '), 'alice@example.com')
  assert.equal(normalizeEmailKey(''), undefined)
  assert.equal(normalizeEmailKey('   '), undefined)
  assert.equal(normalizeEmailKey('not-an-email'), undefined)

  // Grouping merges same normalized real email without mutating or merging underlying account objects; empty emails stay separate.
  const rawAccounts = [
    { key: 'k-plus', emailAddress: '  Alice@Example.COM ', planType: 'plus', isDefault: true },
    { key: 'k-empty-1', emailAddress: '', account: '', planType: 'pro', isDefault: false },
    { key: 'k-free', emailAddress: 'alice@example.com', planType: 'free', isDefault: false },
    { key: 'k-empty-2', emailAddress: '   ', account: 'alice@example.com', planType: 'team', isDefault: false },
    { key: 'k-team', account: 'ALICE@example.com  ', plan: 'team', isDefault: false },
  ]
  const groups = groupCodexAccountsByEmail(rawAccounts)
  assert.equal(groups.length, 3, 'one email group + two unmerged empty-email accounts')
  assert.equal(groups[0].id, 'email:alice@example.com')
  assert.equal(groups[0].maskedEmail, 'al***e@example.com')
  assert.equal(groups[0].hasDefault, true)
  assert.deepEqual(groups[0].accounts.map(a => a.key), ['k-plus', 'k-free', 'k-team'])
  assert.equal(groups[0].accounts[0], rawAccounts[0], 'keeps original account object references unmerged')
  assert.equal(groups[1].id, 'account:k-empty-1')
  assert.deepEqual(groups[1].accounts.map(a => a.key), ['k-empty-1'])
  assert.equal(groups[2].id, 'account:k-empty-2')
  assert.deepEqual(groups[2].accounts.map(a => a.key), ['k-empty-2'])

  // Anomaly summary prioritizes error over warn and counts multiple distinct anomalies.
  const tZh = (key, params) => {
    let text = zh[key] ?? key
    for (const [k, v] of Object.entries(params ?? {})) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
  const anomaly = summarizeAccountAnomalies({
    provider: 'codex',
    accounts: [
      { key: 'k1', diagnostic: { code: 'auth-expired' } },
      { key: 'k2', diagnostic: { code: 'ready' } },
    ],
    usages: { 'codex:k2': { supported: true, refreshFailed: true } },
    usageErrors: {},
    t: tZh,
  })
  assert.equal(anomaly.tone, 'error')
  assert.equal(anomaly.code, 'auth-expired')
  assert.match(anomaly.text, /授权过期 \(\+1\)/)
})

test('Codex same-email different-plan collapsible group normalizes case/whitespace, keeps empty emails unmerged, shows anomaly summaries, and binds every expanded workspace action to its original key', async () => {
  const rpcCalls = []
  let codexAccounts = [
    {
      key: '["ws-plus","user","u-multi"]',
      account: '  Alice@Example.COM ',
      emailAddress: '  Alice@Example.COM ',
      planType: 'plus',
      plan: 'plus',
      workspaceHint: '1111aaaa',
      isDefault: true,
      diagnostic: { code: 'ready' },
    },
    {
      key: '["ws-free","user","u-multi"]',
      account: 'alice@example.com',
      emailAddress: 'alice@example.com',
      planType: 'free',
      plan: 'free',
      workspaceHint: '2222bbbb',
      isDefault: false,
      diagnostic: { code: 'plan-free' },
    },
    {
      key: '["ws-team","user","u-multi"]',
      account: 'ALICE@example.com  ',
      emailAddress: 'ALICE@example.com  ',
      planType: 'team',
      plan: 'team',
      workspaceHint: '3333cccc',
      isDefault: false,
      diagnostic: { code: 'auth-expired' },
    },
    {
      key: '["ws-empty-1","user","u-e1"]',
      account: '',
      emailAddress: '',
      planType: 'pro',
      plan: 'pro',
      workspaceHint: '4444dddd',
      isDefault: false,
      diagnostic: { code: 'unknown' },
    },
    {
      key: '["ws-empty-2","user","u-e2"]',
      account: '',
      emailAddress: '   ',
      planType: 'plus',
      plan: 'plus',
      workspaceHint: '5555eeee',
      isDefault: false,
      diagnostic: { code: 'ready' },
    },
  ]

  const quotaByKey = {
    '["ws-plus","user","u-multi"]': { supported: true, plan: 'plus', windows: [{ kind: 'session', usedPercent: 20 }] },
    '["ws-free","user","u-multi"]': { supported: true, plan: 'free', windows: [{ kind: 'session', usedPercent: 65 }] },
    '["ws-team","user","u-multi"]': { supported: true, plan: 'team', windows: [{ kind: 'session', usedPercent: 90 }] },
    '["ws-empty-1","user","u-e1"]': { supported: true, plan: 'pro', windows: [{ kind: 'session', usedPercent: 10 }] },
    '["ws-empty-2","user","u-e2"]': { supported: true, plan: 'plus', windows: [{ kind: 'session', usedPercent: 40 }] },
  }

  const rpcCall = createMockRpc({
    'subscriptions-auth.status': () => ({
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
    }),
    'subscriptions-auth.usage': payload => {
      rpcCalls.push({ endpoint: 'usage', payload })
      return { ok: true, value: quotaByKey[payload.account] }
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
  })

  const { rendered, confirmCalls } = mountSubscriptionsPage({ rpcCall, lang: 'zh', innerWidth: 360 })
  await rendered.flush()
  await openAccountsTab(rendered)

  const codexCard = () => findAll(rendered.getTree(), n => n.props['data-subscription-provider'] === 'codex')[0]
  const groups = () => findAll(codexCard(), n => typeof n.props['data-account-group'] === 'string')

  // 1. Collapsed by default: 3 same-email workspaces merge into 1 group; 2 empty-email accounts stay separate (total 3 groups).
  assert.equal(groups().length, 3, 'one same-email group + two unmerged empty-email items')
  const emailGroup = groups().find(g => g.props['data-account-group'] === 'email:alice@example.com')
  assert.ok(emailGroup, 'case/whitespace variants grouped under email:alice@example.com')
  assert.equal(emailGroup.props['data-codex-email-group'], 'true')
  assert.equal(emailGroup.props['data-account-count'], 3)
  assert.equal(emailGroup.props['data-expanded'], 'false')

  // Summary shows masked email, auth count, all 3 plans, default flag, and anomaly badge; never exposes raw full email.
  const summaryText = textOf(emailGroup)
  assert.doesNotMatch(summaryText, /alice@example\.com/i, 'full email hidden while collapsed')
  assert.match(summaryText, /al\*\*\*e@example\.com/)
  assert.match(summaryText, /3 个授权/)
  assert.match(summaryText, /Plus/)
  assert.match(summaryText, /Free/)
  assert.match(summaryText, /Team/)
  assert.match(summaryText, /默认/)
  assert.match(summaryText, /授权过期/, 'collapsed group surfaces auth-expired anomaly summary')

  // Empty-email accounts are NOT merged.
  assert.ok(groups().find(g => g.props['data-account-group'] === 'account:["ws-empty-1","user","u-e1"]'))
  assert.ok(groups().find(g => g.props['data-account-group'] === 'account:["ws-empty-2","user","u-e2"]'))

  // 2. Expand the same-email group: all 3 workspaces render separately with their own quotas and original-key bindings.
  await expandAccountGroup(rendered, 'email:alice@example.com')
  const rowOf = key => findAll(codexCard(), n => n.props['data-account-key'] === key)[0]

  const plusRow = rowOf('["ws-plus","user","u-multi"]')
  const freeRow = rowOf('["ws-free","user","u-multi"]')
  const teamRow = rowOf('["ws-team","user","u-multi"]')
  assert.ok(plusRow && freeRow && teamRow, 'all three workspaces render separately when expanded')
  assert.match(textOf(plusRow), /已用 20%/)
  assert.match(textOf(freeRow), /已用 65%/)
  assert.match(textOf(teamRow), /已用 90%/)

  // 3. Per-workspace usage refresh targets ONLY the clicked workspace's original key.
  const usageCallsBefore = rpcCalls.filter(c => c.endpoint === 'usage').length
  const freeRefreshBtn = findAll(freeRow, n => n.type === 'button' && textOf(n) === '刷新')[0]
  assert.ok(freeRefreshBtn, 'Free workspace has its own usage refresh button')
  freeRefreshBtn.props.onClick()
  await rendered.flush()
  const newUsageCalls = rpcCalls.filter(c => c.endpoint === 'usage').slice(usageCallsBefore)
  assert.deepEqual(newUsageCalls.map(c => ({ ...c.payload })), [{ provider: 'codex', account: '["ws-free","user","u-multi"]', force: true }])

  // 4. Per-workspace setDefault targets Free workspace's original key while group stays expanded.
  const freeSetDefault = findAll(freeRow, n => n.type === 'button' && n.props['data-codex-set-default'] === 'true')[0]
  assert.ok(freeSetDefault)
  freeSetDefault.props.onClick()
  await rendered.flush()
  assert.ok(rpcCalls.some(c => c.endpoint === 'setDefault' && c.payload.account === '["ws-free","user","u-multi"]'))
  assert.ok(rowOf('["ws-free","user","u-multi"]'), 'group stays expanded after setDefault')
  assert.match(textOf(rowOf('["ws-free","user","u-multi"]')), /默认账号/)
  assert.match(textOf(rowOf('["ws-plus","user","u-multi"]')), /非默认账号/)

  // 5. Per-workspace logout removes ONLY Team workspace by its original key; Plus and Free remain intact.
  const teamLogout = findAll(rowOf('["ws-team","user","u-multi"]'), n => n.type === 'button' && textOf(n) === '退出登录')[0]
  assert.ok(teamLogout)
  teamLogout.props.onClick()
  await rendered.flush()
  assert.equal(confirmCalls.length, 1)
  assert.ok(rpcCalls.some(c => c.endpoint === 'logout' && c.payload.account === '["ws-team","user","u-multi"]'))
  assert.equal(rowOf('["ws-team","user","u-multi"]'), undefined, 'Team workspace removed')
  assert.ok(rowOf('["ws-plus","user","u-multi"]') && rowOf('["ws-free","user","u-multi"]'), 'sibling workspaces untouched')
  assert.equal(groups().find(g => g.props['data-account-group'] === 'email:alice@example.com').props['data-account-count'], 2)

  rendered.unmount()
})
