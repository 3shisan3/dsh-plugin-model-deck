import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { win32 as path } from 'node:path'
import vm from 'node:vm'

const source = await readFile(new URL('../host/codebuddy.js', import.meta.url), 'utf8')
function fixture(platform = 'win32') {
  const calls = []
  const context = {
    calls, path, process: { env: { LOCALAPPDATA: 'Z:/local' } },
    os: { platform: () => platform, homedir: () => 'Z:/fixture' },
    queries: [],
    queryQuota: async (...args) => { context.queries.push(args); return { quotaState: 'ok' } },
    lstat: async file => {
      calls.push(file)
      return { isFile: () => true, size: file.endsWith('auth.info') ? 1 : 0, mtimeMs: 123 }
    },
    modelStatus: async dir => ({ model: path.basename(dir), writable: dir.endsWith('-intl') }),
    cliStatus: async region => ({ canLaunch: true, models: [region + '-model'] }),
    launchLogin: async region => { calls.push(region); return { ok: true } },
    saveModel: async (...args) => { calls.push(args); return { ok: true } },
  }
  vm.runInNewContext(source.replace(/^import .*$/gm, '').replace(/^export /gm, ''), context)
  return context
}

test('separate markers and configs; read-only region hides choices', async () => {
  const f = fixture()
  assert.deepEqual(structuredClone(await f.codebuddyStatus()), [
    { region: 'intl', state: 'cached', observedAt: 123, quotaState: 'ok', model: '.codebuddy-intl', models: ['intl-model'], canLaunch: true },
    { region: 'cn', state: 'missing', model: '.codebuddy', models: [], canLaunch: true },
  ])
  assert.deepEqual(f.calls, [path.normalize('Z:/fixture/.codebuddy-intl/auth.info'),
    path.normalize('Z:/local/CodeBuddyExtension/Data/Public/auth/Tencent-Cloud.coding-copilot.info')])
  f.lstat = async () => ({ isFile: () => false, size: 4 })
  assert.ok((await f.codebuddyStatus()).every(row => row.state === 'unknown'))
  assert.deepEqual(f.queries, [['intl', f.calls[0]]])
})

test('quota failures preserve cached status and the other region', async () => {
  const f = fixture()
  f.lstat = async () => ({ isFile: () => true, size: 1, mtimeMs: 123 })
  f.queryQuota = async (region, file) => {
    f.queries.push([region, file])
    if (region === 'intl') throw new Error('PRIVATE')
    return { quotaState: 'ok', remaining: 0 }
  }
  const [intl, cn] = await f.codebuddyStatus()
  assert.equal(intl.state, 'cached')
  assert.equal(intl.quotaState, 'unavailable')
  assert.equal(cn.remaining, 0)
  assert.deepEqual(f.queries, [['intl', path.normalize('Z:/fixture/.codebuddy-intl/auth.info')],
    ['cn', path.normalize('Z:/local/CodeBuddyExtension/Data/Public/auth/Tencent-Cloud.coding-copilot.info')]])
})

test('reject invalid regions, inputs and cross-region choices', async () => {
  const f = fixture()
  for (const region of ['CN', '../cn', null, ['intl'], '__proto__']) {
    assert.equal((await f.codebuddyLogin(region)).ok, false)
    assert.equal((await f.codebuddySetModel(region, 'intl-model', null)).ok, false)
  }
  assert.equal((await f.codebuddySetModel('intl', 'cn-model', null)).ok, false)
  assert.equal((await f.codebuddySetModel('intl', 'intl-model', {})).ok, false)
  assert.equal((await f.codebuddyLogin('cn')).ok, true)
  assert.equal((await f.codebuddySetModel('intl', 'intl-model', 'old')).ok, true)
  assert.deepEqual(f.calls, ['cn', [path.normalize('Z:/fixture/.codebuddy-intl'), 'intl-model', 'old', ['intl-model']]])
})

test('non-Windows neither launches nor writes', async () => {
  const f = fixture('linux')
  assert.equal((await f.codebuddyLogin('cn')).ok, false)
  assert.equal((await f.codebuddySetModel('intl', 'intl-model', null)).ok, false)
  assert.deepEqual(structuredClone(await f.codebuddyStatus()), [])
  assert.deepEqual(f.queries, [])
  assert.deepEqual(f.calls, [])
})

test('no trusted region skips markers, configs, quota and saves', async () => {
  const f = fixture()
  f.cliStatus = async region => ({ canLaunch: region === 'cn' ? false : 1, models: ['intl-model'] })
  f.modelStatus = async dir => f.calls.push(dir)
  assert.deepEqual(structuredClone(await f.codebuddyStatus()), [])
  assert.equal((await f.codebuddySetModel('intl', 'intl-model', null)).ok, false)
  assert.deepEqual(f.calls, [])
  assert.deepEqual(f.queries, [])
})

test('only the trusted region is queried even if the other probe fails', async () => {
  for (const trusted of ['intl', 'cn']) {
    const f = fixture()
    f.cliStatus = async region => {
      if (region === trusted) return { canLaunch: true, models: [] }
      if (region === 'intl') throw new Error('probe failed')
      return { canLaunch: false }
    }
    f.lstat = async file => {
      f.calls.push(file)
      return { isFile: () => true, size: 1, mtimeMs: 123 }
    }
    assert.deepEqual(Array.from(await f.codebuddyStatus(), row => row.region), [trusted])
    assert.equal(f.calls.length, 1)
    assert.deepEqual(f.queries, [[trusted, f.calls[0]]])
  }
})
