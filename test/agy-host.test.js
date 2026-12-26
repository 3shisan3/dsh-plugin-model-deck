import test from 'node:test'
import assert from 'node:assert/strict'
import { registerAgy } from '../host/agy-host.js'

async function fixture(store = {}) {
  const events = {}, calls = [], sessions = new Map(['s', 't'].map(id => [id, { id }]))
  let handle, scans = 0, turn = 0
  const ctx = {
    sessions, credentials: { readRecord: () => store.value, modifyRecord: async (_, f) => { store.value = await f(store.value) } },
    llm: { registerAdapter(ids) { assert.deepEqual(ids, ['deck-agy']) } },
    connection: { rpc: { handle(path, f) { assert.equal(path, '/model-deck'); handle = f } } },
    on(k, f) { events[k] = f }, effect() {}, emit() {},
  }
  registerAgy(ctx, { LlmAdapter: class {}, isAgentLoopRequest: r => r.loop }, {
    discoverAgy() { scans++; return { available: true, models: ['a','b'].map(id => ({ id, label: id })) } },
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
    const messages = [{ role: 'user', source: { kind: 'user', rpcId: String(++turn) }, content: [{ type, text }] }]
    await events['agent/pre-step']({ signal, step: 1, turn, modelSelection, agent: { session: sessions.get(sessionId) }, messages },
      () => ({ kind: 'enter', messages }))
    return events['llm/stream']({ signal, ...modelSelection, sessionId, loop: true, messages: ['PRIVATE'], tools: ['PRIVATE'], ...options }, () => 'pass')
  }
  return { send, calls, rpc, handle, scans: () => scans }
}

test('cached discovery, explicit refresh, owner RPC, Codex pass-through', async () => {
  const f = await fixture()
  await f.rpc(); assert.equal(f.scans(), 1)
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
