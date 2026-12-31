import * as pageCache from '../ui/agy-selection.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'

// Fictional harness: no network, no real profile, no agy CLI.
const agyCode = transformSync(readFileSync(new URL('../ui/Agy.jsx', import.meta.url), 'utf8'), {
  loader: 'jsx', format: 'cjs',
}).code
const jsxStub = {
  jsx: (type, props, key) => ({ type, props, key }),
  jsxs: (type, props, key) => ({ type, props, key }),
  Fragment: Symbol('Fragment'),
}

function loadAgy(react, selection) {
  const modules = {
    react,
    'react/jsx-runtime': jsxStub,
    './agy-selection.js': { ...pageCache, ...selection },
    './AgyOar.jsx': { AgyOar() {}, agyRowStyles: { row: {}, bar: {}, label: {}, hint: {} } },
    '../vendor/subscriptions/lib/client/ProviderAccountManager.js': { useManagerDialog() { return {} } },
    '../vendor/subscriptions/lib/client/provider-visibility.js': {
      visibilityStyles: { switch: {}, switchOn: {}, error: {} },
    },
    '../vendor/subscriptions/lib/client/provider-settings-styles.js': { dialogLayout: {} },
  }
  const module = { exports: {} }
  const req = id => {
    if (Object.hasOwn(modules, id)) return modules[id]
    throw new Error(`unexpected fixture import: ${id}`)
  }
  new Function('require', 'module', 'exports', agyCode)(req, module, module.exports)
  return module.exports
}

function createRuntime() {
  const hooks = []
  let cursor = 0
  let rendering = false
  let dirty = false
  let mounted = false
  let unmounted = false
  let lateSetState = 0
  let component
  let lastResult

  function renderOnce() {
    cursor = 0
    rendering = true
    lastResult = component()
    for (const hook of hooks) {
      if (hook?.type === 'effect' && hook.run) {
        hook.run = false
        hook.cleanup?.()
        hook.cleanup = hook.fn()
      }
    }
    rendering = false
  }

  function flushRender() {
    if (unmounted) return
    let guard = 0
    do {
      dirty = false
      renderOnce()
      if (++guard > 100) throw new Error('render loop fixture guard')
    } while (dirty && !unmounted)
  }

  const React = {
    createElement(type, props, ...children) {
      return {
        type,
        props: { ...(props || {}), children: children.length <= 1 ? children[0] : children },
      }
    },
    Fragment: Symbol('Fragment'),
    useState(initial) {
      const index = cursor++
      let slot = hooks[index]
      if (!slot) slot = hooks[index] = { type: 'state', value: typeof initial === 'function' ? initial() : initial }
      const set = value => {
        if (unmounted) { lateSetState++; return }
        const next = typeof value === 'function' ? value(slot.value) : value
        if (Object.is(next, slot.value)) return
        slot.value = next
        if (rendering || !mounted) dirty = true
        else flushRender()
      }
      return [slot.value, set]
    },
    useRef(initial) {
      const index = cursor++
      return hooks[index] ?? (hooks[index] = { type: 'ref', current: initial })
    },
    useMemo(fn, deps) {
      const index = cursor++
      const slot = hooks[index]
      if (slot && deps && slot.deps && deps.length === slot.deps.length &&
          deps.every((dep, i) => Object.is(dep, slot.deps[i]))) return slot.value
      const value = fn()
      hooks[index] = { type: 'memo', value, deps }
      return value
    },
    useEffect(fn, deps) {
      const index = cursor++
      const slot = hooks[index]
      if (!slot) {
        hooks[index] = { type: 'effect', fn, deps, cleanup: undefined, run: true }
      } else {
        const changed = !deps || !slot.deps || deps.length !== slot.deps.length ||
          deps.some((dep, i) => !Object.is(dep, slot.deps[i]))
        slot.fn = fn
        if (changed) { slot.deps = deps; slot.run = true }
      }
    },
    useId() { return ':fixture:' },
  }

  return {
    React,
    setComponent(fn) { component = fn },
    mount() { mounted = true; flushRender() },
    unmount() {
      if (unmounted) return
      unmounted = true
      for (const hook of hooks) {
        if (hook?.type === 'effect' && hook.cleanup) {
          const cleanup = hook.cleanup
          hook.cleanup = undefined
          cleanup()
        }
      }
    },
    result() { return lastResult },
    get lateSetState() { return lateSetState },
  }
}

function makeSelection() {
  const seen = { data: [], native: [] }
  return {
    seen,
    restoreSelection(data) { seen.data.push(data); return data?.models ?? [] },
    nativeSelection(models, rows = []) { seen.native.push(rows); return rows },
  }
}

function mountPage(rpc, selection = makeSelection()) {
  const runtime = createRuntime()
  const { useAgyPage } = loadAgy(runtime.React, selection)
  runtime.setComponent(() => useAgyPage(rpc, key => key))
  runtime.mount()
  return Object.assign(runtime, { selection })
}

function rpcFrom(handler) {
  const calls = []
  return {
    calls,
    async call(path, name, args, signal) {
      const index = calls.length
      calls.push({ path, name, args, signal })
      return handler(index, { path, name, args, signal })
    },
  }
}

function installClock(start = 1_000_000) {
  const saved = {
    setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout,
    setInterval: globalThis.setInterval, clearInterval: globalThis.clearInterval, now: Date.now,
  }
  let now = start
  let nextId = 1
  const timers = new Map()
  globalThis.setTimeout = (fn, ms = 0) => {
    const id = nextId++
    timers.set(id, { fn, at: now + Math.max(0, ms || 0), every: 0 })
    return id
  }
  globalThis.clearTimeout = id => { timers.delete(id) }
  globalThis.setInterval = (fn, ms = 0) => {
    const id = nextId++
    const every = Math.max(1, ms || 1)
    timers.set(id, { fn, at: now + every, every })
    return id
  }
  globalThis.clearInterval = id => { timers.delete(id) }
  Date.now = () => now
  return {
    advance(ms) {
      const target = now + ms
      for (;;) {
        let nextKey, next
        for (const [key, timer] of timers) {
          if (timer.at <= target && (!next || timer.at < next.at)) { nextKey = key; next = timer }
        }
        if (!next) break
        now = next.at
        if (next.every) next.at = now + next.every
        else timers.delete(nextKey)
        next.fn()
      }
      now = target
    },
    pending() { return timers.size },
    restore() {
      globalThis.setTimeout = saved.setTimeout
      globalThis.clearTimeout = saved.clearTimeout
      globalThis.setInterval = saved.setInterval
      globalThis.clearInterval = saved.clearInterval
      Date.now = saved.now
    },
  }
}

// setImmediate drains queued promise continuations without touching fake timers.
const drain = () => new Promise(resolve => setImmediate(resolve))

const baseScan = overrides => ({
  available: true, login: '已登录', email: 'user@example.invalid',
  quota: 'Test 剩余 40%', models: [{ id: 'fixture-model', label: 'Fixture', hidden: false }],
  oarModels: [{ id: 'fixture-model', label: 'Fixture' }], scanning: false,
  ...overrides,
})

test('loading a cold account is not reported as unavailable or stale', async () => {
  const page = mountPage(rpcFrom(() => ({ ok:true, value:{ scanning:true, stale:true, available:false, models:[] } })))
  try {
    await drain()
    assert.equal(page.result().scanning, '更新中…')
    assert.doesNotMatch(page.result().status, /agyGuide|agyFailed|旧值|agyUnknown/)
    assert.equal(page.result().oar.props.loading, true)
  } finally { page.unmount() }
})

test('scanning status keeps polling until false and then stops', async () => {
  const clock = installClock()
  try {
    const rpc = rpcFrom(index => {
      if (index === 0) return { ok: true, value: baseScan({ scanning: true }) }
      if (index < 3) return { ok: true, value: baseScan({ scanning: true, quota: 'Test 剩余 41%' }) }
      return { ok: true, value: baseScan({ scanning: false, quota: 'Test 剩余 50%' }) }
    })
    const page = mountPage(rpc)
    await drain()
    assert.equal(rpc.calls.length, 1)
    assert.equal(page.result().scanning, '更新中…')
    assert.equal(page.selection.seen.data.at(-1).quota, 'Test 剩余 40%')

    for (const expected of [2, 3]) {
      clock.advance(1500)
      await drain()
      assert.equal(rpc.calls.length, expected)
      assert.equal(page.result().scanning, '更新中…')
    }

    clock.advance(1500)
    await drain()
    assert.equal(rpc.calls.length, 4)
    assert.equal(page.result().scanning, null)
    assert.equal(page.selection.seen.data.at(-1).quota, 'Test 剩余 50%')
    assert.equal(page.selection.seen.data.at(-1).scanning, false)

    clock.advance(1500 * 5)
    await drain()
    assert.equal(rpc.calls.length, 4)
    assert.equal(clock.pending(), 0)
    page.unmount()
  } finally {
    clock.restore()
  }
})

test('scanning polls never overlap while a status request is pending', async () => {
  const clock = installClock()
  try {
    const releases = []
    const rpc = rpcFrom(() => new Promise(resolve => {
      releases.push(value => resolve({ ok: true, value }))
    }))
    const page = mountPage(rpc)
    await drain()
    assert.equal(rpc.calls.length, 1)
    clock.advance(6000)
    await drain()
    assert.equal(rpc.calls.length, 1)
    releases[0](baseScan({ scanning: true }))
    await drain()
    assert.equal(rpc.calls.length, 1)
    clock.advance(1500)
    await drain()
    assert.equal(rpc.calls.length, 2)
    clock.advance(6000)
    await drain()
    assert.equal(rpc.calls.length, 2)
    releases[1](baseScan({ scanning: false }))
    await drain()
    assert.equal(rpc.calls.length, 2)
    assert.equal(page.result().scanning, null)
    clock.advance(6000)
    await drain()
    assert.equal(rpc.calls.length, 2)
    assert.equal(clock.pending(), 0)
    page.unmount()
  } finally {
    clock.restore()
  }
})

test('scanning polling stops at the upper limit and keeps the updating hint', async () => {
  const clock = installClock()
  try {
    const rpc = rpcFrom(() => ({ ok: true, value: baseScan({ scanning: true }) }))
    const page = mountPage(rpc)
    await drain()
    assert.equal(rpc.calls.length, 1)
    let iterations = 0
    while (iterations < 200) {
      const before = rpc.calls.length
      clock.advance(1500)
      await drain()
      iterations++
      if (rpc.calls.length === before) break
    }
    assert.equal(rpc.calls.length, 61)
    assert.ok(iterations <= 62)
    assert.equal(page.result().scanning, '更新中…')
    clock.advance(15000)
    await drain()
    assert.equal(rpc.calls.length, 61)
    assert.equal(clock.pending(), 0)
    page.unmount()
  } finally {
    clock.restore()
  }
})

test('unmount stops scanning requests and avoids late state updates', async () => {
  const clock = installClock()
  try {
    const rpc = rpcFrom(() => ({ ok: true, value: baseScan({ scanning: true }) }))
    const page = mountPage(rpc)
    await drain()
    assert.equal(rpc.calls.length, 1)
    assert.ok(clock.pending() > 0)
    page.unmount()
    assert.equal(clock.pending(), 0)
    clock.advance(5000)
    await drain()
    assert.equal(rpc.calls.length, 1)
    assert.equal(page.lateSetState, 0)

    let release
    const pending = new Promise(resolve => { release = resolve })
    const rpc2 = rpcFrom(() => pending)
    const page2 = mountPage(rpc2)
    await drain()
    assert.equal(rpc2.calls.length, 1)
    page2.unmount()
    assert.equal(rpc2.calls[0].signal.aborted, true)
    release({ ok: true, value: baseScan({ scanning: true }) })
    await drain()
    clock.advance(5000)
    await drain()
    assert.equal(rpc2.calls.length, 1)
    assert.equal(page2.lateSetState, 0)
  } finally {
    clock.restore()
  }
})

test('header refresh button uses bilingual copy instead of a raw key', async () => {
  const clock = installClock()
  try {
    const rpc = rpcFrom(() => ({ ok: true, value: baseScan() }))
    const page = mountPage(rpc)
    await drain()
    const button = page.result().headerExtra
    assert.equal(button.props['data-agy-refresh'], '')
    assert.equal(button.props.children, '更新')
    page.unmount()
  } finally {
    clock.restore()
  }
})

test('stale snapshot merge preserves oarModels and newer fields', async () => {
  const clock = installClock()
  try {
    const initial = baseScan({ mainEnabled: true, legacyOff: true })
    let next = { ok: true, value: { ...initial } }
    const rpc = rpcFrom(() => next)
    const page = mountPage(rpc)
    await drain()
    assert.deepEqual(page.selection.seen.native.at(-1), initial.oarModels)

    next = { ok: true, value: { stale: true, models: [] } }
    await page.result().headerExtra.props.onClick()
    await drain()
    const data = page.selection.seen.data.at(-1)
    assert.equal(data.stale, true)
    assert.deepEqual(data.oarModels, initial.oarModels)
    assert.equal(data.mainEnabled, true)
    assert.equal(data.legacyOff, true)
    assert.equal(data.email, initial.email)
    assert.equal(data.quota, initial.quota)
    assert.deepEqual(data.models, initial.models)
    assert.deepEqual(page.selection.seen.native.at(-1), initial.oarModels)

    next = {
      ok: true,
      value: {
        stale: true, models: [{ id: 'next-model', label: 'Next' }],
        oarModels: [{ id: 'next-native', label: 'Next Native' }],
        mainEnabled: false, legacyOff: false,
      },
    }
    await page.result().headerExtra.props.onClick()
    await drain()
    const updated = page.selection.seen.data.at(-1)
    assert.deepEqual(updated.oarModels, next.value.oarModels)
    assert.equal(updated.mainEnabled, false)
    assert.equal(updated.legacyOff, false)
    assert.deepEqual(updated.models, next.value.models)
    page.unmount()
  } finally {
    clock.restore()
  }
})

test('unavailable quota does not disable a verified model selection', () => {
  const data = baseScan({quota:undefined, catalogConfirmed:true, stale:true})
  assert.equal(pageCache.catalogReady(data), true)
  for (const invalid of [{scanning:true},{catalogConfirmed:false},{identityChanged:true},{oarModels:[]}]) {
    assert.equal(pageCache.catalogReady({...data, ...invalid}), false)
  }
})

test('main chat switch preserves checked models in both directions', async () => {
  const models = [{id:'a', hidden:false}, {id:'b', hidden:true}]
  const rpc = rpcFrom((_, {args}) => ({ok:true, value:baseScan({models, oarModels:models, mainEnabled:args.mainEnabled})}))
  const page = mountPage(rpc)
  const button = () => page.result().visibility().props.children[0].props.children[1].props
  assert.equal(button().disabled, true)
  assert.match(button().title, /正在加载模型/)
  await drain()
  for (const mainEnabled of [true, false]) {
    assert.equal(button()['aria-label'], '主会话接入')
    assert.equal(button().disabled, false)
    await button().onClick()
    assert.deepEqual(rpc.calls.at(-1).args, {action:'set-visibility', mainEnabled, hidden:['b']})
    assert.equal(button()['aria-checked'], mainEnabled)
    assert.equal(button().children[1], mainEnabled ? '已开启' : '已关闭')
    assert.deepEqual(page.result().editor().props.models.filter(m => !m.hidden).map(m => m.id), ['a'])
  }
  page.unmount()
})

test("warm 4/8 remount, save beats status, identity failure clears", async () => {
  const models = Array.from({length:8}, (_,i) => ({id:`m${i}`, label:`M${i}`, hidden:i>=4}))
  const value = baseScan({ models, oarModels:models })
  let reply = {ok:true,value}
  const rpc = rpcFrom(() => reply)
  const first = mountPage(rpc)
  await drain()
  first.unmount()
  let resolve
  reply = new Promise(done => { resolve = done })
  const warm = mountPage(rpc)
  assert.equal(warm.result().email, value.email)
  const editor = warm.result().editor().props
  assert.equal(editor.models.filter(m => !m.hidden).length, 4)
  assert.equal(editor.busy, false)
  reply = {ok:true,value:{...value,models:models.map(m => ({...m,hidden:false}))}}
  await editor.save([])
  assert.equal(rpc.calls.at(-1).args.action, "set-visibility")
  resolve({ok:true,value})
  await drain()
  assert.equal(warm.result().editor().props.models.some(m => m.hidden), false)
  reply = {ok:true,value:{...value,scanning:true,oarModels:[]}}
  await warm.result().headerExtra.props.onClick()
  assert.equal(warm.result().editor().props.busy,true)
  reply = {ok:true,value:{...value,reason:"identity_unknown"}}
  await warm.result().headerExtra.props.onClick()
  assert.equal(warm.result().email, "")
  assert.doesNotMatch(warm.result().status,/identity_unknown/)
  assert.equal(pageCache.recentPage(rpc), undefined)
  warm.unmount()
})
