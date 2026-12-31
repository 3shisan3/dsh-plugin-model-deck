import { parseAgyEfforts } from '../host/agy-cli.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { invalidateOar, publishOar, registerOar } from '../host/agy-oar-rpc.js'
import { registerAgy } from '../host/agy-host.js'

const strict = target => new Proxy(target, { get(obj, key) {
  assert.notEqual(key, 'root')
  return obj[key]
} })

const input = { model: 'fake', effort: null, expectedModel: 'old', expectedEffort: null }
const value = { state: 'ready', model: 'fake', effort: null, efforts: ['low'] }
const catalog = { available: true, models: [{ id: 'fake', label: 'Fake', hidden: true }] }
const failure = code => ({ ok: false, error: { code, message: 'OAR request failed.', details: {} } })
function fixture(store = {}, result = catalog, shared = {}) {
  let handler
  const calls = []
  const ctx = strict({ configEditor: {}, connection: { rpc: { handle(path, fn) {
    assert.equal(path, '/model-deck-oar')
    handler = fn
  } } } })
  registerOar(ctx, {
    oarStatus() { calls.push('status'); return { ...value, raw: 'secret' } },
    async saveOar(scope, data) { calls.push([scope.configEditor, data]); return value },
    ...store
  }, { agyIdentity: () => fresh.email, discoverAgyEfforts: () => ['low'], discoverAgy() { calls.push('scan'); return result } }, shared)
  const rpc = (method, data, kind = 'owner') => handler(method, data, undefined, { principal: { kind } })
  return { rpc, calls, ctx, shared }
}

test('native snapshot expires and rejects account changes', async t => {
  let handler, now = 0, scans = 0, checks = 0, help = 0
  let email = 'owner@example.test'
  t.mock.method(Date, 'now', () => now)
  registerOar({ connection: { rpc: { handle(_, fn) { handler = fn } } } },
    { saveOar: () => value, oarStatus: () => value }, {
      discoverAgy() { scans++; return { ...catalog, email, quota: 'ok', cliVersion: '1.2.3' } },
      agyIdentity() { checks++; return email },
      discoverAgyEfforts() { help++; return ['low'] }
    })
  const rpc = (method = 'save', data = input) => handler(method, data, null, { principal: { kind: 'owner' } })
  assert.ok((await rpc()).ok)
  await rpc('status', {})
  assert.ok((await rpc()).ok)
  assert.deepEqual([scans, checks, help], [1, 1, 1])
  now = 60000
  await rpc()
  assert.equal(scans, 2)
  email = 'other@example.test'
  assert.deepEqual(await rpc(), failure('unavailable'))
  await rpc()
  assert.equal(scans, 3)
})

test('only advertised effort choices are accepted', async () => {
  assert.deepEqual(parseAgyEfforts('--effort string\n    Reasoning (none|low|future|max)'), ['none', 'low', 'max'])
  assert.deepEqual(parseAgyEfforts('--other (high|max)'), [])
  assert.deepEqual(await fixture().rpc('save', { ...input, effort: 'high' }), failure('invalid'))
})

test('owner and exact arguments required before any access', async () => {
  const { rpc, calls } = fixture()
  for (const [method, data] of [['status', {}], ['save', input]])
    assert.deepEqual(await rpc(method, data, 'guest'), failure('unavailable'))
  for (const data of [null, [], { extra: true }]) assert.deepEqual(await rpc('status', data), failure('invalid'))
  for (const data of [{}, { ...input, extra: 1 }, { ...input, effort: false }, { ...input, expectedModel: [] }])
    assert.deepEqual(await rpc('save', data), failure('invalid'))
  assert.deepEqual(calls, [])
})

test('status is redacted and hidden model saves without main session', async () => {
  const { rpc, calls, ctx } = fixture()
  assert.deepEqual(await rpc('status', {}), { ok: true, value })
  assert.deepEqual(await rpc('save', input), { ok: true, value })
  assert.deepEqual(calls, ['status', 'scan', [ctx.configEditor, input]])
})

test('reject unknown models and unavailable discovery before writing', async () => {
  const { rpc, calls } = fixture()
  assert.deepEqual(await rpc('save', { ...input, model: 'other' }), failure('invalid'))
  assert.deepEqual(calls, ['scan'])
  assert.deepEqual(await fixture({}, { ...catalog, signedOut: true }).rpc('save', input), failure('unavailable'))
})

test('OAR saves exact native variants and rejects synthetic main chat groups', async () => {
  const { rpc } = fixture({}, { available: true, models: [{ id: 'fake-high', label: 'Fake (High)' }] })
  assert.deepEqual(await rpc('save', input), failure('invalid'))
  assert.equal((await rpc('save', { ...input, model: 'fake-high' })).ok, true)
})

test('never send error details or unknown codes', async () => {
  for (const code of ['conflict', 'private']) {
    const { rpc } = fixture({ async saveOar() { throw Object.assign(new Error('secret'), { code }) } })
    assert.deepEqual(await rpc('save', input), failure(code === 'private' ? 'failed' : code))
  }
})

const fresh = { ...catalog, email: 'fake@example.test', quota: 'ok', cliVersion: '1' }

test('host snapshot shares efforts and native rows for exactly 60s across host scopes', async t => {
  let now = 0, help = 0, scans = 0, checks = 0, handler
  t.mock.method(Date, 'now', () => now)
  const host = {}
  registerOar({ connection: { rpc: { handle(_, fn) { handler = fn } } } },
    { oarStatus: () => value, saveOar: () => value }, {
      discoverAgyEfforts() { help++; return ['low'] },
      discoverAgy() { scans++; return fresh },
      agyIdentity() { checks++; return fresh.email }
    }, host)
  const status = () => handler('status', {}, null, { principal: { kind: 'owner' } })
  publishOar(host, fresh)
  await status()
  now = 59999
  await status()
  assert.ok((await handler('save', input, null, { principal: { kind: 'owner' } })).ok)
  assert.deepEqual([help, scans, checks], [1, 0, 1])
  now++
  await status()
  assert.deepEqual([help, scans], [2, 0])
  publishOar(host, { ...fresh, cliVersion: '2' })
  await status()
  assert.deepEqual([help, scans], [3, 0])
  for (const change of [{ identityChanged: true }, { signedOut: true }, { stale: true }, { reason: 'failed' }]) {
    publishOar(host, { ...fresh, ...change })
    await status()
  }
  invalidateOar(host)
  await status()
  assert.deepEqual([help, scans], [8, 0])
})

test('refresh during concurrent discovery does not cancel or resurrect stale entries', async () => {
  const { rpc, calls, shared } = fixture({}, fresh)
  const pending = [rpc('status', {}), rpc('save', input)]
  invalidateOar(shared)
  for (const response of await Promise.all(pending)) assert.ok(response.ok)
  assert.ok((await rpc('status', {})).ok)
  assert.ok((await rpc('save', input)).ok)
  assert.equal(calls.filter(call => call === 'scan').length, 2)
})

test('strict scopes share refresh only within one instance', async () => {
  const shared = {}, local = fixture({}, fresh, shared), other = fixture({}, fresh)
  let handler, dispose
  registerAgy(strict({ connection: { rpc: { handle(_, fn) { handler = fn } } },
    llm: { registerAdapter() {} }, on() {}, emit() {}, effect(fn) { dispose = fn() }
  }), { LlmAdapter: class {} }, { discoverAgy: () => fresh }, undefined, shared)
  const call = action => handler('agy', { action }, null, { principal: { kind: 'owner' } })
  assert.ok((await call('refresh')).ok)
  assert.ok((await call('status')).ok)
  for (const scope of [local, other]) assert.ok((await scope.rpc('save', input)).ok)
  assert.equal(local.calls.includes('scan'), false)
  assert.equal(other.calls.includes('scan'), true)
  await dispose()
  await local.rpc('save', input)
  assert.ok(local.calls.includes('scan'))
})
