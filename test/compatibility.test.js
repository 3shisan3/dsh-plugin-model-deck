import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { check } from '../scripts/compatibility-check.mjs'

test('empty PATH returns JSON without requiring CLI tools', () => {
  const script = fileURLToPath(new URL('../scripts/compatibility-check.mjs', import.meta.url))
  const result = JSON.parse(execFileSync(process.execPath, [script], { env: { PATH: '' } }))
  assert.equal(result.status, 'unavailable')
  for (const id of ['dsh', 'agy', 'codebuddy', 'codex']) {
    assert.deepEqual(result.checks[id], { status: 'unavailable', reason: 'cli_missing' })
  }
})

test('Codex native requires Windows x64 even with CLI present', () => {
  for (const [platform, arch] of [['linux', 'x64'], ['darwin', 'arm64'], ['win32', 'arm64']]) {
    const { checks } = check({ platform, arch, has: () => true })
    assert.deepEqual(checks.codexNative, { status: 'unavailable', reason: 'unsupported_platform' })
  }
})

test('missing dependency does not abort CLI diagnostics', () => {
  const result = check({ platform: 'win32', arch: 'x64', has: () => true, resolve() { throw Error() } })
  assert.deepEqual(result.checks.undici, { status: 'unavailable', reason: 'dependency_missing' })
  assert.equal(result.checks.codexNative.status, 'detected')
  assert.equal(result.status, 'unavailable')
})
