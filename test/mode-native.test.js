import test from 'node:test'
import assert from 'node:assert/strict'
import { createNativeSession, MAX_NATIVE_TEXT } from '../ui/native-session.js'

const ok = patch => ({ ok: true, value: { bound: false, running: false, events: [], ...patch } })

function setup(t, ...responses) {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const calls = [], states = []
  const rpc = { call(channel, endpoint, payload) {
    calls.push([channel, endpoint, payload])
    const next = responses.shift()
    if (next instanceof Error) throw next
    return next
  } }
  const session = createNativeSession('a', rpc, state => states.push(state))
  t.after(session.dispose)
  return { ...session, calls, states, last: () => states.at(-1),
    async advance(ms = 500) {
      t.mock.timers.tick(ms)
      await Promise.resolve()
    },
  }
}

test('opening or resuming only reads status; send is explicit, validated and single-flight', async t => {
  const ack = Promise.withResolvers()
  const { request, calls, advance } = setup(t, ok({ bound: true }), ack.promise)
  assert.equal(await request('send', 'before status'), false)
  await request('status')
  await advance(3000)
  for (const text of [' ', 'x'.repeat(MAX_NATIVE_TEXT + 1)]) assert.equal(await request('send', text), false)
  const sent = request('send', 'hello')
  assert.equal(await request('send', 'duplicate'), false)
  assert.equal(await request('reset'), false)
  ack.resolve(ok({ running: true }))
  assert.equal(await sent, true)
  assert.deepEqual(calls, [
    ['/model-deck', 'native', { sessionId: 'a', action: 'status' }],
    ['/model-deck', 'native', { sessionId: 'a', action: 'send', text: 'hello' }],
  ])
})

test('poll replaces partial events, backs off after transport failure and ends at idle', async t => {
  const partial = { type: 'assistant', text: 'hel' }
  const complete = [{ type: 'assistant', text: 'hello' }, { type: 'tool', text: 'done' }]
  const { request, last, advance, calls } = setup(t, ok({ running: true, events: [partial] }),
    new Error('offline'), ok({ events: complete }))
  await request('status')
  await advance()
  assert.ok(last().error)
  assert.deepEqual(last().snapshot.events, [partial])
  await advance(2000)
  assert.deepEqual(last().snapshot.events, complete)
  assert.equal(last().error, null)
  await advance(5000)
  assert.deepEqual(calls.map(c => c[2].action), ['status', 'status', 'status'])
})

test('stop supersedes a stale poll, waits for actual idle before unlink and never replays', async t => {
  const slow = Promise.withResolvers()
  const running = { bound: true, running: true }
  const { request, last, advance, calls } = setup(t, ok(running), slow.promise,
    ok({ ...running, stopping: true }), ok({ bound: true }), ok())
  await request('status')
  await advance()
  assert.equal(await request('stop'), true)
  slow.resolve(ok(running))
  await advance(1)
  assert.equal(last().snapshot.stopping, true)
  assert.equal(await request('stop'), false)
  assert.equal(await request('reset'), false)
  await advance()
  assert.equal(await request('reset'), true)
  assert.equal(last().snapshot.bound, false)
  assert.deepEqual(calls.map(c => c[2].action), ['status', 'status', 'stop', 'status', 'reset'])
})

test('session mismatch, invalid events and unmounted responses cannot publish text', async t => {
  const slow = Promise.withResolvers()
  const events = [{ type: 'user', text: 'private' }]
  const { request, states, dispose, calls, advance } = setup(t, ok({ sessionId: 'b', events }),
    ok({ sessionId: 'a', events: [{ type: 'user', text: {} }] }), slow.promise)
  assert.equal(await request('status'), false)
  assert.equal(await request('status'), false)
  const pending = request('status')
  dispose()
  slow.resolve(ok({ sessionId: 'a', running: true, events }))
  assert.equal(await pending, false)
  await advance(5000)
  assert.equal(calls.length, 3)
  assert.ok(states.every(state => state.snapshot === null))
})

test('failed sends keep the draft unacknowledged; status refresh, not resend, is required', async t => {
  const failure = { ok: false, error: { message: 'CLI unavailable' } }
  const { request, calls, last, advance } = setup(t, ok(), failure, ok(), new Error('timeout'))
  await request('status')
  assert.equal(await request('send', 'x'), false)
  assert.equal(last().error, failure.error.message)
  assert.equal(await request('send', 'x'), false)
  await request('status')
  assert.equal(await request('send', 'x'), false)
  await advance(5000)
  assert.equal(last().error, true)
  assert.equal(calls.length, 4)
})

test('failed stop remains actionable and failed unlink never clears the last known history', async t => {
  const rejected = { ok: false, error: { message: 'busy' } }
  const events = [{ type: 'info', text: 'linked' }]
  const { request, last, advance, calls } = setup(t, ok({ bound: true, running: true, events }),
    rejected, ok({ bound: true, events }), rejected)
  await request('status')
  assert.equal(await request('stop'), false)
  assert.equal(last().snapshot.running, true)
  assert.equal(await request('stop'), true)
  assert.equal(await request('reset'), false)
  assert.equal(last().snapshot.bound, true)
  assert.deepEqual(last().snapshot.events, events)
  assert.equal(last().error, 'busy')
  await advance(3000)
  assert.equal(calls.length, 4)
})
