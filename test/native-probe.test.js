import test from 'node:test'
import assert from 'node:assert/strict'
import { preflight } from '../host/native-rpc.js'

test('missing environment does not expose paths', () => {
  const result = preflight('PRIVATE')
  assert.equal(result.ready, false)
  assert.equal(result.sandbox, 'unchecked')
  assert.ok(result.code && result.platform && result.arch)
  assert.doesNotMatch(JSON.stringify(result), /PRIVATE|[\\/]/)
})
