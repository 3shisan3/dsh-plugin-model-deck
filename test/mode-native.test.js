import test from 'node:test'
import assert from 'node:assert/strict'
import { createNativeSession } from '../ui/native-session.js'

const ok = patch => ({ ok: true, value: { enabled: false, bound: false, running: false, ...patch } })

function setup(...results) {
  const calls = [], states = []
  const rpc = { async call(channel, method, payload, signal) {
    calls.push({ channel, method, payload, signal })
    return results.shift()
  } }
  const session = createNativeSession('a', rpc, state => states.push(state))
  return { ...session, calls, states, last: () => states.at(-1) }
}

test('only explicit Codex mode and unlink writes; no chat transport, polling or double clicks', async () => {
  const ack = Promise.withResolvers()
  const { request, calls, last } = setup(ok({ bound: true }), ack.promise, ok({ enabled: true }))
  assert.equal(await request('set-mode', true), false)
  await request('status')
  for (const action of ['send', 'stop', 'other']) assert.equal(await request(action), false)
  const write = request('set-mode', true)
  assert.equal(await request('set-mode', true), false)
  assert.equal(await request('reset'), false)
  ack.resolve(ok({ enabled: true, bound: true }))
  assert.equal(await write, true)
  assert.equal(await request('reset'), true)
  assert.deepEqual(last().snapshot, ok({ enabled: true }).value)
  assert.equal(await request('reset'), false)
  assert.deepEqual(calls.map(c => c.payload), [
    { sessionId: 'a', provider: 'codex', action: 'status' },
    { sessionId: 'a', provider: 'codex', action: 'set-mode', enabled: true },
    { sessionId: 'a', provider: 'codex', action: 'reset' },
  ])
  assert.ok(calls.every(c => c.channel === '/model-deck' && c.method === 'native' && c.signal instanceof AbortSignal))
})

test('status accepts a valid last receipt and rejects malformed ones', async () => {
  const last = { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'ok', at: 1 }
  const { request, last: state } = setup(ok({ enabled: true, last }))
  assert.equal(await request('status'), true)
  assert.deepEqual(state().snapshot, ok({ enabled: true, last }).value)
  const bad = setup(ok({ last: { ...last, outcome: 'weird' } }), ok({ last: 'nope' }))
  assert.equal(await bad.request('status'), false)
  assert.equal(bad.last().error, true)
  assert.equal(await bad.request('status'), false)
})

test('blocked while running, missing session or uncertain write; only a confirmed read restores writes', async () => {
  const empty = createNativeSession(null, {}, assert.fail)
  assert.equal(await empty.request('status'), false)
  const { request, calls, last } = setup(ok({ running: true, bound: true }), ok(), { ok: false },
    ok({ sessionId: 'other' }), ok({ enabled: 'false' }), ok())
  await request('status')
  assert.equal(await request('reset'), false)
  assert.equal(await request('set-mode', true), false)
  await request('status')
  assert.equal(await request('set-mode', true), false)
  assert.equal(last().error, true)
  assert.equal(await request('set-mode', true), false)
  assert.equal(await request('status'), false)
  assert.equal(await request('status'), false)
  assert.equal(await request('status'), true)
  assert.equal(calls.length, 6)
})

test('switching session aborts in-flight reads and ignores late replies', async () => {
  const late = Promise.withResolvers()
  const { request, dispose, calls, states } = setup(late.promise)
  const read = request('status')
  dispose()
  assert.ok(calls[0].signal.aborted)
  late.resolve(ok({ enabled: true }))
  assert.equal(await read, false)
  assert.equal(states.length, 1)
})
