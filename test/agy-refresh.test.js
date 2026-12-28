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
  result = { available: false, models: [] }
  const [cached] = await Promise.all([refresh(), refresh()])
  assert.equal(calls, 2)
  assert.equal(cached.models.length, 1)
  assert.equal(cached.stale, true)
  result = { ...full, quota: undefined }
  assert.equal((await refresh()).quota, 'old')
  result.email = 'b'
  assert.equal((await refresh()).quota, undefined)
  result = { signedOut: true }
  assert.equal((await refresh()).email, undefined)
})
