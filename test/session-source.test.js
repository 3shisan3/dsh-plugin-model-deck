import test from 'node:test'
import assert from 'node:assert/strict'
import { panelLocale } from '../ui/panel-locale.js'
import { scopedRouting } from '../ui/routing.js'
import {
  fetchSessionSource, findSessionRule, quotaHint, routeProviderOf,
  sessionSourceState, sessionSourceValue,
} from '../ui/session-source.js'

const t = (key, params) => {
  const value = panelLocale.zh[key]
  assert.ok(value !== undefined, `missing key ${key}`)
  return params ? value.replaceAll(/\{(\w+)\}/g, (_, name) => String(params[name])) : value
}

const raw = {
  accounts: [
    { provider: 'codex', id: 'a', label: 'Codex A', pooled: true, windows: [{ label: '5h', remaining: 90 }] },
    { provider: 'codex', id: 'b', label: 'Codex B', pooled: true, windows: [] },
    { provider: 'codex', id: 'c', label: 'Codex C', pooled: false, windows: [] },
    { provider: 'claude', id: 'c1', label: 'Claude 1', pooled: true, windows: [] },
  ],
  pools: [
    { provider: 'codex', model: 'gpt-5', count: 2, accountIds: ['a', 'b'] },
    { provider: 'codex', model: 'mini', count: 1, accountIds: ['c'] },
    { provider: 'claude', model: 'claude-1', count: 1, accountIds: ['c1'] },
  ],
  rules: [],
}
const codex = { provider: 'codex', model: 'gpt-5' }
const claude = { provider: 'claude', model: 'claude-1' }

test('source state is visible only when the current model has a pool, a session rule or Codex native', () => {
  const data = scopedRouting(raw, 's')
  const visible = sessionSourceState({ data, sessionId: 's', model: codex, native: { enabled: false } })
  assert.equal(visible.visible, true)
  assert.equal(visible.selection, 'auto')
  assert.deepEqual(visible.accounts.map(account => account.id), ['a', 'b'], 'only current model pool members')
  assert.equal(sessionSourceValue(visible, t), '自动账号池')
  assert.equal(visible.nativeAvailable, true)

  assert.equal(sessionSourceState({ data, sessionId: 's', model: { provider: 'custom', model: 'x' }, native: null }).visible, false)
  assert.equal(sessionSourceState({ data, sessionId: 's', model: { provider: 'claude', model: 'other' }, native: null }).visible, false)
  assert.equal(sessionSourceState({ data, sessionId: 's', model: { provider: 'claude', model: 'claude-1' }, native: null }).visible, true)
  assert.equal(sessionSourceState({ data, sessionId: 's', model: { provider: 'claude', model: 'other' }, native: { enabled: true } }).visible, false,
    'Codex native does not add a row to unrelated provider models')

  const native = sessionSourceState({ data, sessionId: 's', model: { provider: 'codex', model: 'unsupported' }, native: { enabled: true } })
  assert.equal(native.visible, true, 'native source keeps the row even without a pool')
  assert.equal(native.selection, 'native')
  assert.equal(native.nativeAvailable, true)
  assert.equal(sessionSourceValue(native, t), '本机 Codex 原生')
  assert.equal(sessionSourceState({ data, sessionId: 's', model: { provider: 'claude', model: 'claude-1' }, native: { enabled: true } }).selection, 'auto')

  const emptyPool = scopedRouting({ ...raw, pools: [{ provider: 'codex', model: 'gpt-5', count: 0, accountIds: [] }] }, 's')
  const emptyCodex = sessionSourceState({ data: emptyPool, sessionId: 's', model: codex, native: { enabled: false } })
  assert.equal(emptyCodex.visible, true, 'Codex stays available so the native source can be enabled for the first time')
  assert.equal(emptyCodex.nativeAvailable, true)
  assert.equal(emptyCodex.selection, 'auto')
  assert.equal(sessionSourceState({ data: emptyPool, sessionId: 's', model: { provider: 'custom', model: 'gpt-5' }, native: null }).visible, false)
})

test('source state locks to pool accounts, marks stale locks, and keeps native exclusive', () => {
  const ruled = scopedRouting({ ...raw, rules: [{ provider: 'codex', scope: 'session', value: 's', accountId: 'b' }] }, 's')
  const locked = sessionSourceState({ data: ruled, sessionId: 's', model: codex, native: { enabled: false } })
  assert.equal(locked.selection, 'locked')
  assert.equal(locked.lockedAccountId, 'b')
  assert.equal(locked.lockedStale, false)
  assert.equal(sessionSourceValue(locked, t), 'Codex B')
  assert.equal(findSessionRule(ruled, 's', 'codex').accountId, 'b')
  assert.equal(findSessionRule(ruled, 'other', 'codex'), null)
  assert.equal(routeProviderOf('deck-codex'), 'codex')

  // Rule for a disabled/non-pool model account is flagged as stale and still visible so it can be fixed.
  const staleData = scopedRouting({ ...raw, rules: [{ provider: 'codex', scope: 'session', value: 's', accountId: 'c' }] }, 's')
  const stale = sessionSourceState({ data: staleData, sessionId: 's', model: codex, native: { enabled: false } })
  assert.equal(stale.visible, true)
  assert.equal(stale.selection, 'stale')
  assert.equal(stale.lockedStale, true)
  assert.ok(stale.accounts.every(account => account.id !== 'c'), 'disabled/non-pool account is not an option')

  const missingData = scopedRouting({ ...raw, pools: [{ provider: 'codex', model: 'gpt-5', count: 1, accountIds: ['b'] }],
    rules: [{ provider: 'codex', scope: 'session', value: 's', accountId: 'a' }] }, 's')
  const missing = sessionSourceState({ data: missingData, sessionId: 's', model: codex, native: { enabled: false } })
  assert.equal(missing.lockedStale, true)
  assert.equal(sessionSourceValue(missing, t), 'Codex A', 'known label is still shown with the warning in the pane')

  // Legacy workspace/task rules never select a source.
  const legacy = scopedRouting({ ...raw, rules: [
    { provider: 'codex', scope: 'workspace', value: '/work', accountId: 'b' },
    { provider: 'codex', scope: 'task', value: 'review', accountId: 'b' },
  ] }, 's')
  assert.equal(sessionSourceState({ data: legacy, sessionId: 's', model: codex, native: { enabled: false } }).selection, 'auto')

  // Native wins over a leftover session lock and is only available for exact codex.
  const both = sessionSourceState({ data: ruled, sessionId: 's', model: codex, native: { enabled: true } })
  assert.equal(both.selection, 'native')
  assert.equal(sessionSourceState({ data: ruled, sessionId: 's', model: { provider: 'deck-codex', model: 'gpt-5' }, native: { enabled: true } }).nativeAvailable, false)
})

test('quota hints stay compact and ignore unknown values', () => {
  assert.equal(quotaHint({ windows: [{ label: '5h', remaining: 90 }, { label: '7d', remaining: 50 }] }), '5h 90%')
  assert.equal(quotaHint({ windows: [{ label: '5h', remaining: null }] }), null)
  assert.equal(quotaHint({}), null)
})

test('fetchSessionSource reads routing and native status for Codex only and validates both', async () => {
  const calls = []
  const rpc = { async call(...args) {
    calls.push(args)
    if (args[0] === '/api') return { ok: true, value: raw }
    if (args[0] === '/model-deck' && args[2]?.action === 'status') {
      return { ok: true, value: { enabled: false, bound: true, running: false, last: null } }
    }
    throw new Error('unexpected')
  } }
  const controller = new AbortController()
  const result = await fetchSessionSource({ rpc, sessionId: 's', provider: 'codex', signal: controller.signal })
  assert.equal(result.data.pools[0].accountIds.length, 2)
  assert.equal(result.native.bound, true)
  assert.equal(result.native.preflight, undefined)
  assert.deepEqual(calls.map(call => [call[0], call[1]]), [['/api', 'model-deck/routing'], ['/model-deck', 'native']])
  assert.ok(calls.every(call => call[3] === controller.signal))

  calls.length = 0
  const claudeResult = await fetchSessionSource({ rpc, sessionId: 's', provider: 'claude' })
  assert.equal(claudeResult.native, null)
  assert.deepEqual(calls.map(call => [call[0], call[1]]), [['/api', 'model-deck/routing']])

  await assert.rejects(fetchSessionSource({
    rpc: { call: async (channel, method) => channel === '/api' ? { ok: false } : { ok: true, value: {} } },
    sessionId: 's', provider: 'codex',
  }))
  await assert.rejects(fetchSessionSource({
    rpc: { call: async (channel) => channel === '/api' ? { ok: true, value: raw } : { ok: false } },
    sessionId: 's', provider: 'codex',
  }))
  for (const ready of [false, true]) {
    const preflight = { ready, sandbox: 'unknown' }
    const snapshot = await fetchSessionSource({ sessionId: 's', provider: 'codex', rpc: {
      call: async (channel, method, payload) => {
        if (channel === '/api') return { ok: true, value: raw }
        assert.equal(payload.action, 'status')
        return { ok: true, value: { ...result.native, preflight } }
      },
    } })
    assert.deepEqual(snapshot.native.preflight, preflight)
  }
  await assert.rejects(fetchSessionSource({ rpc: null, sessionId: 's', provider: 'codex' }))
})
