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
test('agy thread and usage card', {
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


  const { SessionSourcePane } = await import('../ui/SessionSource.jsx')
  const { Agy } = await import('../ui/Agy.jsx')
  const { panelLocale } = await import('../ui/panel-locale.js')
  const calls = []
  const rpc = { async call(path, name, args) {
    calls.push([path, name, args])
    return { ok:true, value:{ available:true, login:args.action === 'refresh' ? '未登录' : '已登录', bound:true, models:[], quota:'Gemini weekly 剩余 69.7% · 重置 2026-12-26T22:20:09Z' } }
  } }
  const root = createRoot(document.body)
  cleanup.push(() => React.act(async () => root.unmount()))
  const props = { rpc, t:key => panelLocale.zh[key] }
  async function progress(pill, running, last) {
    const mock = { async call() { return { ok:true, value:{ running, last } } } }
    await React.act(async () => root.render(React.createElement(Agy, {
      rpc:mock, sessionId:'s', pill, t:key => panelLocale[pill ? 'en' : 'zh'][key],
    })))
    return document.body.textContent
  }
  assert.match(await progress(false, true, { phase:'tool', toolCount:0 }), /正在调用工具 · 工具调用: 0/)
  assert.match(await progress(true, true, { phase:'approval', toolCount:2 }), /Awaiting approval · Tool calls: 2/)
  assert.equal(await progress(true, true, { phase:'unknown', toolCount:-1 }), 'agy · Running')
  assert.equal(await progress(true, true), 'agy · Running')
  assert.equal(await progress(true, false, { phase:'tool', outcome:'ok' }), 'agy · Last turn succeeded')
  setCurrent('s', { provider:'deck-agy', model:'m' })
  await React.act(async () => root.render(React.createElement(SessionSourcePane, { ...props, sessionId:'s', models:() => ({directoryFor}) })))
  assert.match(document.body.textContent, /不导入 DSH/)
  const reset = document.querySelector('[data-model-deck-source-action=reset]')
  window.confirm = () => false
  reset.click()
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0], ['/model-deck', 'agy', { action: 'status', sessionId: 's', model: 'm' }])
  window.confirm = () => true
  await React.act(async () => reset.click())
  assert.deepEqual(calls.at(-1), ['/model-deck','agy',{action:'reset',sessionId:'s',model:'m'}])
  await React.act(async () => root.render(React.createElement(Agy, props)))
  assert.match(document.body.textContent, /已登录/)
  assert.equal(document.querySelector('progress').value,69.7)
  await React.act(async () => document.querySelector('button').click())
  assert.deepEqual(calls.at(-1), ['/model-deck','agy',{action:'refresh'}])
  assert.match(document.body.textContent, /未登录/)
  assert.equal(document.querySelector('progress'), null)
  const refresh = () => React.act(async () => document.querySelector('button').click())
  let value = { email:'a', quota:'Test 剩余 40%', models:[] }
  rpc.call = async () => value && ({ ok:true, value })
  await refresh()
  for (value of [{ stale:true, models:[] }, null]) {
    await refresh()
    assert.match(document.body.textContent, /旧值/)
    assert.equal(document.querySelector('progress').value,40)
  }
  value = { stale:true, email:'b', models:[] }
  await refresh()
  assert.equal(document.querySelector('progress'), null)
})
