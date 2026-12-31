import test from 'node:test'
import assert from 'node:assert/strict'
import { registerAgy } from '../host/agy-host.js'

test('refresh coalesces, preserves stale data and isolates identities', async () => {
  const full = { available: true, models: [{ id: 'test-model', label: 'Test' }], email: 'a', quota: 'old' }
  let rpc, result = full, calls = 0
  registerAgy({ connection: { rpc: { handle(_, fn) { rpc = fn } } }, llm: { registerAdapter() {} },
    on() {}, effect() {}, emit() {} }, { LlmAdapter: class {} }, { async discoverAgy() { calls++; return result } })
  const refresh = async () => (await rpc('agy', { action: 'refresh' }, undefined, { principal: { kind: 'owner' } })).value
  await refresh()
  let release
  result = new Promise(resolve => { release = resolve })
  const pending = refresh()
  const snapshot = await rpc('agy', { action: 'status' }, undefined, { principal: { kind: 'owner' } })
  assert.equal(snapshot.value.scanning, true)
  assert.equal(snapshot.value.models.length, 1)
  release(full)
  await pending
  result = { available: false, models: [] }
  const [cached] = await Promise.all([refresh(), refresh()])
  assert.equal(calls, 3)
  assert.equal(cached.models.length, 1)
  assert.equal(cached.stale, true)
  result = { ...full, quota: undefined }
  assert.equal((await refresh()).quota, 'old')
  result.email = 'b'
  assert.equal((await refresh()).quota, undefined)
  result = { signedOut: true }
  assert.equal((await refresh()).email, undefined)
})

test('cold status previews stale data but identity change discards it', async () => {
  let rpc, calls = 0
  const start = Promise.withResolvers(), end = Promise.withResolvers()
  registerAgy({ connection: { rpc: { handle(_, fn) { rpc = fn } } }, llm: { registerAdapter() {} },
    on() {}, effect() {}, emit() {} }, { LlmAdapter: class {} }, {
    discoverAgy({ onPartial }) { calls++; start.resolve(onPartial); return end.promise },
  })
  const get = async (action = 'status') => (await rpc('agy', { action }, null, { principal: { kind: 'owner' } })).value
  assert.equal((await get()).scanning, true)
  const report = await start.promise
  report({ cliVersion: '1.2.3', email: 'a@example.test', signedOut: false })
  assert.equal((await get()).email, 'a@example.test')
  report({ models: [{ id: 'demo', label: 'Demo' }], quota: 'half' })
  const p = await get()
  assert.deepEqual([p.scanning, p.stale, p.models.length, p.quota, p.cliVersion], [true, true, 0, undefined, '1.2.3'])
  assert.deepEqual(p.oarModels, [])
  const done = get('refresh')
  end.resolve({ identityChanged: true, reason: 'identity_changed', email: 'b@example.test', models: [] })
  const final = await done
  assert.equal(final.quota, undefined)
  assert.deepEqual(final.models, [])
  assert.equal(calls, 1)
})

test('unknown identity clears confirmed data; empty status retries after 30 seconds', async t => {
  let now = 100, calls = 0, rpc
  t.mock.method(Date, 'now', () => now)
  registerAgy({ connection: { rpc: { handle(_, fn) { rpc = fn } } }, llm: { registerAdapter() {} },
    on() {}, effect() {}, emit() {} }, { LlmAdapter: class {} }, { async discoverAgy() { calls++; return calls === 1 ? { available:true, email:'a', quota:'old', models:[{id:'a', label:'A'}] } : { reason:'identity_unknown', observed:'a' } } })
  const call = action => rpc('agy', { action, ...(action === 'set-visibility' && { hidden: [] }) }, null, { principal:{kind:'owner'} })
  await call('refresh')
  const { value } = await call('refresh')
  assert.deepEqual([value.reason, value.identityChanged, value.models, value.oarModels, value.email, value.quota], ['identity_unknown', true, [], [], undefined, undefined])
  assert.equal((await call('set-visibility')).ok, false)
  now += 29999
  assert.equal((await call('status')).value.scanning, false)
  now++
  assert.equal((await call('status')).value.scanning, true)
  await call('enable')
  assert.equal(calls, 3)
})
