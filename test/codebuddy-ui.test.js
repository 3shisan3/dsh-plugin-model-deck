import test from 'node:test'
import assert from 'node:assert/strict'
import { regionRows, openTerminal, queryStatus, queryIdentity, saveModel } from '../ui/codebuddy-status.js'

test('save only offered models with original expected value', async () => {
  const calls = []
  const rpc = { call(...args) { calls.push(args); return { ok: true, value: { ok: true } } } }
  const [row] = regionRows([{ region: 'intl', model: null, models: ['demo'] }], true)
  assert.equal(await saveModel(rpc, row, 'other'), false)
  assert.equal(await saveModel(rpc, row, 'demo'), true)
  assert.deepEqual(calls, [['/model-deck-codebuddy', 'codebuddySetModel', { region: 'intl', model: 'demo', expectedModel: null }]])
})

test('international first, localized online credits and launch capability', () => {
  const rows = [{ region: 'cn', state: 'expired' },
    { region: 'intl', state: 'cached', quotaState: 'ok', remaining: 0, total: 10, canLaunch: true }]
  const [intl, cn] = regionRows(rows, true)
  assert.equal(intl.details, 'Cached · Credits remaining 0 · Total credits 10')
  assert.equal(intl.enabled, true)
  assert.equal(cn.enabled, false)
  assert.match(regionRows(rows, false)[1].details, /请重新登录/)
  assert.deepEqual(regionRows([], false), [])
})

test('local account, unlimited plan and millisecond update time', () => {
  const fixture = { region: 'intl', account: 'd***', quotaState: 'ok', plan: 'Demo', unlimited: true, remaining: 0, quotaAt: 1000 }
  for (const en of [true, false]) {
    const [{ details, title }] = regionRows([fixture], en)
    assert.equal(title, 'd***')
    assert.ok(!details.includes(title))
    assert.ok(details.includes(en ? 'Plan: Demo · Unlimited credits · Credits updated:' : '套餐: Demo · 积分不限量 · 积分更新时间:'))
    assert.ok(details.endsWith(new Date(1000).toLocaleString(en ? 'en' : 'zh')))
  }
})

test('identity is region-specific, uncached and ignores late replies', async () => {
  const calls = []
  const name = 'Fixture'.repeat(60)
  const rpc = { call(...args) { calls.push(args); return { ok: true, value: { name } } } }
  const first = new AbortController()
  const late = queryIdentity(rpc, 'cn', first.signal)
  first.abort()
  assert.equal(await late, null)
  const { signal } = new AbortController()
  assert.equal(await queryIdentity(rpc, 'cn', signal), name)
  assert.deepEqual(calls, [first.signal, signal].map(s => ['/model-deck-codebuddy', 'codebuddyIdentity', { region: 'cn' }, s]))
})

test('identity failures retain masked fallback', async () => {
  const { signal } = new AbortController()
  for (const reply of [{ ok: false, value: { name: 'Fixture' } }, ...[null, 1, '  '].map(name => ({ ok: true, value: { name } }))]) {
    assert.equal(await queryIdentity({ call: () => reply }, 'intl', signal), null)
  }
  assert.equal(await queryIdentity({ call() { throw Error('fixture') } }, 'intl', signal), null)
})

test('missing and failed queries hide stale online data', () => {
  for (const quotaState of [undefined, 'expired', 'unavailable', 'mismatch', 'unsupported']) {
    const [{ details }] = regionRows([{ region: 'intl', quotaState, remaining: 0, total: 0, plan: 'Demo', quotaAt: 1000 }], true)
    assert.doesNotMatch(details, /0|Demo|updated/)
    if (quotaState === 'expired') assert.match(details, /Sign in again/)
  }
})

test('independent RPC with region object', async () => {
  const calls = []
  const rpc = { call(...args) { calls.push(args); return { ok: true, value: calls.length === 1 ? [] : { ok: true } } } }
  const { signal } = new AbortController()
  assert.deepEqual(await queryStatus(rpc, signal), [])
  assert.equal(await openTerminal(rpc, 'cn'), true)
  assert.deepEqual(calls, [['/model-deck-codebuddy', 'codebuddyStatus', {}, signal],
    ['/model-deck-codebuddy', 'codebuddyLogin', { region: 'cn' }]])
})

test('RPC failures are distinct from empty records or launch success', async () => {
  const rpc = { async call() { throw Error('fixture') } }
  assert.equal(await queryStatus(rpc), null)
  assert.equal(await openTerminal(rpc, 'intl'), false)
})

test('reject failed and incomplete envelopes', async () => {
  for (const reply of [{ ok: true }, { ok: true, value: { ok: false } }, { ok: false, error: 'fixture' }]) {
    const rpc = { call: () => reply }
    assert.equal(await queryStatus(rpc), null)
    assert.equal(await openTerminal(rpc, 'cn'), false)
    assert.equal(await saveModel(rpc, { region: 'cn', model: null, models: ['demo'] }, 'demo'), false)
  }
})

test('read-only current model and login record timestamp', () => {
  const [row] = regionRows([{ region: 'intl', model: 'demo', models: [], observedAt: 1000 }], false)
  assert.match(row.details, /当前模型: demo · 登录记录更新时间:/)
})

test('retry another model after failed save retains expected model', async () => {
  const row = { region: 'cn', model: 'base', models: ['a', 'b'] }
  const calls = []
  const rpc = { call(_, method, args) { calls.push(args); return { ok: true, value: { ok: args.model === 'b' } } } }
  assert.equal(await saveModel(rpc, row, 'a'), false)
  assert.equal(await saveModel(rpc, row, 'b'), true)
  assert.deepEqual(calls.map(x => x.expectedModel), ['base', 'base'])
})

test('only returned regions, no initial failure placeholder', () => {
  assert.deepEqual(regionRows(null, true), [])
  assert.deepEqual(regionRows([{ region: 'cn' }], false).map(r => r.region), ['cn'])
})
test('bounded remaining bar only for verified finite balances', () => {
  const row = extra => regionRows([{ region: 'cn', quotaState: 'ok', total: 8, remaining: 2, ...extra }], true)[0]
  assert.equal(row().percent, 25)
  assert.equal(row().connected, true)
  assert.equal(row({ remaining: 10 }).percent, 100)
  for (const extra of [{ total: 0 }, { unlimited: true }, { state: 'expired' }, { quotaState: 'mismatch' }]) assert.equal(row(extra).percent, null)
})
