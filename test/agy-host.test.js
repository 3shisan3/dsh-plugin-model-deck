import test from 'node:test'
import assert from 'node:assert/strict'
import { registerAgy, loopCheck } from '../host/agy-host.js'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

test('profile uses the launcher request registry, never a second peer registry', { skip: !process.env.DSH_ROOT }, () => {
  const installAnchor = join(process.env.DSH_ROOT, 'apps/cli/package.json')
  const host = createRequire(installAnchor)('@deepseek-ai/dsh-llm')
  const loop = createRequire(join(process.env.DSH_ROOT, 'packages/core/agent-loop/package.json'))('@deepseek-ai/dsh-llm')
  const check = loopCheck({ get: key => key === 'profileContext' && { installAnchor } }, { isAgentLoopRequest: () => false })
  const req = loop.markAgentLoopRequest(Object.freeze({}))
  assert.equal(check, host.isAgentLoopRequest)
  assert.equal(check(req), true)
  assert.equal(check({ ...req }), false)
})

test('source Web uses the active host registry even when lib is resolvable', { skip: !process.env.DSH_ROOT }, () => {
  const installAnchor = join(process.env.DSH_ROOT, 'apps/cli/package.json')
  const fromHost = createRequire(installAnchor)
  const url = new URL('../src/index.ts', pathToFileURL(fromHost.resolve('@deepseek-ai/dsh-llm'))).href
  const req = Object.freeze({})
  const checked = new WeakSet([req])
  const loadCache = new Map([[url, { module: { getNamespace: () => ({ isAgentLoopRequest: r => checked.has(r) }) } }]])
  const ctx = { get: () => ({ installAnchor }), loader: { internal: { loadCache } } }
  const check = loopCheck(ctx, { isAgentLoopRequest: () => true })
  assert.equal(check(req), true)
  assert.equal(check({ ...req }), false)
  assert.equal(check(fromHost('@deepseek-ai/dsh-llm').markAgentLoopRequest({})), false)
})

async function fixture(store = {}, rows) {
  const events = {}, calls = [], sessions = new Map(['s', 't'].map(id => [id, { id }]))
  let adapter, handle, scans = 0, turn = 0
  const ctx = {
    sessions, credentials: { readRecord: k => store[k], modifyRecord: async (k, f) => { store[k] = await f(store[k]) } },
    llm: { registerAdapter(ids, a) { adapter = a; assert.deepEqual(ids, ['deck-agy']) } },
    connection: { rpc: { handle(path, f) { assert.equal(path, '/model-deck'); handle = f } } },
    on(k, f) { events[k] = f }, effect() {}, emit() {},
  }
  registerAgy(ctx, { LlmAdapter: class {}, isAgentLoopRequest: r => r.loop }, {
    discoverAgy() { scans++; return { available: true, email: 'demo@example.test', models: rows ?? ['a','b'].map(id => ({ id, label: id })) } },
    async runAgyTurn(options) {
      calls.push(options)
      const { prompt, signal, onDelta, conversationId } = options
      onDelta('hi')
      if (prompt === 'wait') await new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('PRIVATE'))))
      return { conversationId: conversationId ?? 'thread-' + calls.length, text: 'hi' }
    },
  }, () => 'native')
  const rpc = (action = 'status', model = 'a') => handle('agy', { action, sessionId: 's', model }, null, { principal: { kind: 'owner' } })
  await rpc()
  async function send({ model = 'a', sessionId = 's', text = 'hello', type = 'text', signal = new AbortController().signal, ...options } = {}) {
    const modelSelection = { provider: 'deck-agy', model }
    const messages = [{ role: 'user', source: { kind: 'user', principal: options.principal, rpcId: String(++turn) }, content: [{ type, text }] }]
    await events['agent/pre-step']({ signal: options.preSignal ?? signal, step: 1, turn, modelSelection, agent: { session: sessions.get(sessionId) }, messages },
      () => ({ kind: 'enter', messages }))
    return events['llm/stream']({ signal, ...modelSelection, sessionId, loop: true, messages: ['PRIVATE'], tools: ['PRIVATE'], ...options }, () => 'pass')
  }
  return { adapter, send, calls, rpc, handle, scans: () => scans }
}

test('cached discovery, explicit refresh, owner RPC, Codex pass-through', async () => {
  const f = await fixture()
  assert.equal((await f.rpc()).value.email, 'demo@example.test')
  assert.equal(f.scans(), 1)
  await f.rpc('refresh'); assert.equal(f.scans(), 2)
  assert.equal((await f.handle('agy', { action: 'status' })).ok, false)
  assert.equal((await f.rpc('reset', '')).ok, false)
  assert.equal(await f.handle('native'), 'native')
  assert.equal(await f.send({ provider: 'codex' }), 'pass')
})

test('one direct text only, isolated persisted bindings and targeted reset', async () => {
  const store = {}, f = await fixture(store)
  for (const opts of [{ type: 'image' }, { purpose: 'summary' }, { loop: false }, { model: 'unknown' }]) {
    assert.equal((await Array.fromAsync(await f.send(opts))).at(-1).reason.kind, 'error')
  }
  assert.equal(f.calls.length, 0)
  for (const opts of [{}, { model: 'b' }, { sessionId: 't' }]) await Array.fromAsync(await f.send(opts))
  assert.deepEqual(f.calls.map(c => c.conversationId), [undefined, undefined, undefined])
  assert.equal(f.calls[0].prompt, 'hello')
  assert.doesNotMatch(JSON.stringify([store, f.calls]), /PRIVATE/)
  const restarted = await fixture(store)
  await Array.fromAsync(await restarted.send())
  assert.equal(restarted.calls[0].conversationId, 'thread-1')
  assert.equal((await restarted.rpc('reset')).value.bound, false)
  assert.equal((await restarted.rpc('status', 'b')).value.bound, true)
})

test('live stream, busy reset rejection and abort', async () => {
  const f = await fixture(), c = new AbortController()
  const stream = await f.send({ text: 'wait', signal: c.signal })
  await stream.next(); assert.equal((await stream.next()).value.text, 'hi')
  assert.equal((await f.rpc()).value.running, true)
  assert.equal((await f.rpc('reset')).ok, false)
  c.abort()
  assert.equal((await Array.fromAsync(stream)).at(-1).reason.kind, 'aborted')
  assert.equal((await f.rpc()).value.last.outcome, 'aborted')
})

test('plain model accepts DSH default medium but not high', async () => {
  const ids = ['gemini-helium', 'gemini-4-neon']
  const f = await fixture({}, ids.map(id => ({ id, label: id })))
  for (const model of ids) {
    const run = async options => JSON.stringify(await Array.fromAsync(await f.send({ model, reasoningEffort: 'medium', ...options })))
    await run({})
    assert.match(await run({ reasoningEffort: 'high' }), /推理档位/)
    assert.match(await run({ preSignal: new AbortController().signal }), /信号/)
    assert.match(await run({ sessionId: 'missing' }), /主会话/)
    assert.match(await run({ principal: { kind: 'guest' } }), /所有者/)
  }
  assert.deepEqual(f.calls.map(c => [c.model, c.prompt, c.reasoningEffort, c.effort]), ids.map(id => [id, 'hello', undefined, undefined]))
})

test('native efforts, exact hidden routes and visibility persistence', async () => {
  const rows = [['m-high','M (High)'], ['m-low','M (Low)'], ['m-medium','M (High)'],
    ['neon','Orchestrator Neon'], ['carbon','Orchestrator Carbon']].map(([id,label]) => ({ id,label }))
  const store = {}, f = await fixture(store, rows)
  const save = (hidden, kind = 'owner') => f.handle('agy', { action: 'set-visibility', hidden }, null, { principal: { kind } })
  assert.equal((await save(['m'], 'guest')).ok, false)
  assert.equal((await save(['m-low'])).ok, false)
  assert.equal((await save(['m'])).value.models[0].hidden, true)
  assert.deepEqual((await f.adapter.listModels()).map(m => m.id), ['m-medium','neon','carbon'])
  const route = await f.adapter.resolveModel('deck-agy', 'm')
  assert.deepEqual(route.reasoning.efforts.map(e => e.id), ['low','high'])
  for (const reasoningEffort of ['high','low','medium']) await Array.fromAsync(await f.send({ model: 'm', reasoningEffort }))
  await Array.fromAsync(await f.send({ model: 'm-low' }))
  assert.deepEqual(f.calls.map(c => c.model), ['m-high','m-low','m-low'])
  assert.equal(f.calls[1].conversationId, 'thread-1')
  assert.equal((await (await fixture(store, rows)).rpc('refresh')).value.models[0].hidden, true)
  assert.equal((await save([])).value.models[0].hidden, false)
})
