import { queryStatus, openTerminal, saveModel } from '../ui/codebuddy-status.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { registerCodebuddy } from '../host/codebuddy-host.js'

function fixture(overrides = {}) {
  let channel, handler
  const calls = []
  const ctx = { connection: { rpc: { handle(path, fn) { channel = path; handler = fn } } } }
  const mod = {
    async codebuddyStatus() {
      calls.push(['status'])
      return [
        { region: 'intl', state: 'cached', account: 'demo@example.test', plan: 'Pro', remaining: 12, total: 20, model: 'a', models: ['a', 'b'], observedAt: 1700000000000, canLaunch: true, secret: 'PRIVATE' },
        { region: 'cn', state: 'missing', canLaunch: false, model: null, models: ['b'] },
      ]
    },
    async codebuddyLogin(region) {
      calls.push(['login', region])
      return { ok: true }
    },
    async codebuddySetModel(...args) {
      calls.push(['save', ...args])
      return { ok: true, secret: 'PRIVATE' }
    },
    ...overrides,
  }
  const owner = { principal: { kind: 'owner' } }
  registerCodebuddy(ctx, mod)
  const call = (method, payload, peer = owner, signal) => handler(method, payload, signal, peer)
  return { channel: () => channel, call, calls }
}

test('identity is owner only and separate from masked status', async () => {
  const seen = []
  const f = fixture({ codebuddyIdentity(region) { seen.push(region); return { name: 'Demo', secret: true } } })
  const method = 'codebuddyIdentity'
  const payload = { region: 'cn' }
  assert.equal((await f.call(method, payload, { principal: { kind: 'guest' } })).ok, false)
  for (const bad of [{}, { region: 'CN' }, { ...payload, extra: true }]) {
    assert.equal((await f.call(method, bad)).ok, false)
  }
  assert.doesNotMatch(JSON.stringify(await f.call('codebuddyStatus')), /Demo/)
  assert.deepEqual(seen, [])
  assert.deepEqual(await f.call(method, payload), { ok: true, value: { name: 'Demo' } })
  assert.deepEqual(seen, ['cn'])
})

test('registers on an independent CodeBuddy channel and strips private fields', async () => {
  const f = fixture()
  assert.equal(f.channel(), '/model-deck-codebuddy')
  const status = await f.call('codebuddyStatus')
  assert.deepEqual(status, {
    ok: true,
    value: [
      { region: 'intl', state: 'cached', model: 'a', models: ['a', 'b'], observedAt: 1700000000000, canLaunch: true },
      { region: 'cn', state: 'missing', canLaunch: false, model: null, models: ['b'] },
    ],
  })
  assert.deepEqual(await f.call('codebuddyLogin', { region: 'intl' }), { ok: true, value: { ok: true } })
  assert.deepEqual(await f.call('codebuddyLogin', { region: 'cn' }), { ok: true, value: { ok: true } })
  assert.deepEqual(f.calls, [['status'], ['login', 'intl'], ['login', 'cn']])
})

test('quota requires a known state and only exposes safe fields', async () => {
  const row = { region: 'cn', state: 'cached', canLaunch: false, model: null, models: [] }
  const quota = { quotaState: 'ok', account: 'd***o@example.test', plan: 'Pro', total: 10, remaining: 0, unlimited: false, quotaAt: 1700000000000 }
  const f = fixture({ codebuddyStatus: async () => [
    { ...row, ...quota, token: 'PRIVATE' },
    { ...row, ...quota, quotaState: 'invalid' },
    { ...row, quotaState: 'expired', account: 'demo@example.test', total: -1, remaining: Infinity, quotaAt: NaN, plan: {}, unlimited: 1 },
  ] })
  assert.deepEqual(await f.call('codebuddyStatus', {}), { ok: true, value: [
    { ...row, ...quota }, row, { ...row, quotaState: 'expired' },
  ] })
})

test('login only accepts exact region strings', async () => {
  const f = fixture()
  for (const payload of [undefined, {}, { region: 'global' }, { region: 'INTL' }, { region: ' cn' }, { region: 1 },
    { region: 'intl', extra: true }, 'intl', ['intl']]) {
    const result = await f.call('codebuddyLogin', payload)
    assert.equal(result.ok, false)
  }
  assert.equal(f.calls.length, 0)
})

test('status rejects unexpected payload and unknown methods', async () => {
  const f = fixture()
  for (const payload of [{ region: 'intl' }, 'x', 1, []]) {
    assert.equal((await f.call('codebuddyStatus', payload)).ok, false)
  }
  assert.equal((await f.call('other')).ok, false)
  assert.equal((await f.call('native')).ok, false)
  assert.equal(f.calls.length, 0)
})

test('non-owner is rejected without invoking module', async () => {
  const f = fixture()
  assert.equal((await f.call('codebuddyStatus', undefined, { principal: { kind: 'guest' } })).ok, false)
  assert.equal((await f.call('codebuddyLogin', { region: 'cn' }, null)).ok, false)
  assert.equal(f.calls.length, 0)
})

test('module exceptions and malformed results never leak raw detail', async () => {
  const f = fixture({
    async codebuddyStatus() { throw new Error('PRIVATE_TOKEN_123') },
    async codebuddyLogin() { throw new Error('PRIVATE_TOKEN_456') },
  })
  for (const result of [await f.call('codebuddyStatus'), await f.call('codebuddyLogin', { region: 'intl' })]) {
    assert.equal(result.ok, false)
    assert.doesNotMatch(JSON.stringify(result), /PRIVATE_TOKEN/)
  }
  const malformed = fixture({ async codebuddyStatus() { return [{ region: 'intl', state: 'cached', canLaunch: true, account: 'x', extra: 'PRIVATE' }] } })
  const rows = await malformed.call('codebuddyStatus')
  assert.equal(rows.ok, false)
  const bad = fixture({ async codebuddyLogin() { return { ok: 'yes' } } })
  assert.equal((await bad.call('codebuddyLogin', { region: 'intl' })).ok, false)
  const badStatus = fixture({ async codebuddyStatus() { return { ok: true } } })
  assert.equal((await badStatus.call('codebuddyStatus')).ok, false)
})

test('login propagates ok false from the module', async () => {
  const f = fixture({ async codebuddyLogin() { return { ok: false } } })
  assert.deepEqual(await f.call('codebuddyLogin', { region: 'cn' }), { ok: true, value: { ok: false } })
})

test('real UI helpers unwrap host replies on the same channel', async () => {
  const f = fixture()
  const rpc = { call(path, method, payload, signal) {
    assert.equal(path, f.channel())
    return f.call(method, payload, undefined, signal)
  } }
  const [intl, cn] = await queryStatus(rpc)
  assert.equal(await openTerminal(rpc, 'intl'), true)
  assert.equal(await saveModel(rpc, intl, 'b'), true)
  assert.equal(await saveModel(rpc, cn, 'b'), true)
  assert.deepEqual(f.calls, [['status'], ['login', 'intl'], ['save', 'intl', 'b', 'a'], ['save', 'cn', 'b', null]])
})

test('save requires exact fields and owner, preserving nested boolean', async () => {
  const f = fixture()
  const input = { region: 'cn', model: 'b', expectedModel: null }
  for (const payload of [{ region: 'cn', model: 'b' }, { ...input, extra: true }, { ...input, model: 1 },
    { ...input, expectedModel: false }, { ...input, region: 'us' }, Object.create(input)]) {
    assert.equal((await f.call('codebuddySetModel', payload)).ok, false)
  }
  assert.equal((await f.call('codebuddySetModel', input, null)).ok, false)
  assert.equal(f.calls.length, 0)
  assert.deepEqual(await f.call('codebuddySetModel', input), { ok: true, value: { ok: true } })
  const stale = fixture({ codebuddySetModel: () => ({ ok: false }) })
  assert.deepEqual(await stale.call('codebuddySetModel', input), { ok: true, value: { ok: false } })
})
