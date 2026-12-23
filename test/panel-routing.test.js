import test from 'node:test'
import assert from 'node:assert/strict'
import { localTime, mainSession, percent, poolFor, providerNames, routingClient, scopedRouting } from '../ui/routing.js'
import { panelLocale } from '../ui/panel-locale.js'
import { apiLocale } from '../ui/api-locale.js'

const rule = (scope, value, accountId) => ({ provider: 'codex', scope, value, accountId })
const data = {
  accounts: [{ provider: 'codex', id: 'a', pooled: false }, { provider: 'codex', id: 'b', pooled: true }],
  cwd: 'D:/work', task: 'review', taskSource: 'user',
  last: { provider: 'codex', accountId: 'a', model: 'one', at: 1700000000000 },
  pools: [
    { provider: 'codex', model: 'one', count: 1, accountIds: ['b'] },
    { provider: 'codex', model: 'two', count: 2, accountIds: ['a', 'b', 'a'] },
  ],
  rules: [rule('task', 'review', 'b'), rule('session', 'other', 'a'), rule('workspace', 'D:/work', 'b')],
}

test('DSH mainView selects the viewed child, never its parent, newest or an ambiguous session', () => {
  const child = { id: 'child', parentId: 'other', origin: 'subagent', retainedBy: { mainView: 1 } }
  const other = { id: 'other', retainedBy: { sidebar: 1 } }
  assert.equal(mainSession({ byId: { other, child } }), 'child')
  assert.equal(mainSession({ byId: { other } }), null)
  assert.equal(mainSession({ byId: { other: { ...other, retainedBy: { mainView: 1 } }, child } }), null)
})

test('scopedRouting keeps only this session rule and exposes normalized pool accountIds', () => {
  const view = scopedRouting({ ...data, rules: [...data.rules, rule('session', 'child', 'b')] }, 'child')
  assert.deepEqual(view.rules, [rule('session', 'child', 'b')])
  assert.deepEqual(view.pools, [
    { provider: 'codex', model: 'one', count: 1, accountIds: ['b'] },
    { provider: 'codex', model: 'two', count: 2, accountIds: ['a', 'b'] },
  ])
  const withoutSession = scopedRouting({ ...data, rules: [...data.rules, rule('session', 'child', 'b')] }, null)
  assert.deepEqual(withoutSession.rules, [])
  // Legacy workspace/task rules are never returned as active session rules.
  assert.deepEqual(scopedRouting(data, 'child').rules, [])
  const legacyPools = scopedRouting({ ...data, pools: [{ provider: 'codex', model: 'old', count: 1 }] }, 'child')
  assert.deepEqual(legacyPools.pools, [{ provider: 'codex', model: 'old', count: 1, accountIds: [] }])
})

test('without a session, discard rules; no writes', async () => {
  const calls = []
  const api = routingClient({ async call(...args) { calls.push(args); return { ok: true, value: data } } })
  const snapshot = await api.load()
  assert.deepEqual(snapshot.rules, [])
  assert.deepEqual(snapshot.pools[0], { provider: 'codex', model: 'one', count: 1, accountIds: ['b'] })
  await assert.rejects(api.setTask('review'))
  await assert.rejects(api.setRoute(data.rules[0]))
  assert.deepEqual(calls, [['/api', 'model-deck/routing', {}]])
})

test('RPC sends scoped reads and flat route, automatic and task updates', async () => {
  const calls = []
  const api = routingClient({ async call(...args) {
    calls.push(args)
    return { ok: true, value: args[1] === 'model-deck/routing' ? data : { ok: true } }
  } }, 'child')
  const next = rule('session', 'child', 'b')
  await api.setRoute(next)
  await api.load()
  await api.setRoute({ ...next, accountId: '' })
  await api.setTask(' review ')
  await api.setTask('')
  assert.deepEqual(calls, [
    ['/api', 'model-deck/set-route', next], ['/api', 'model-deck/routing', { sessionId: 'child' }],
    ['/api', 'model-deck/set-route', { ...next, accountId: '' }],
    ['/api', 'model-deck/set-task', { sessionId: 'child', task: 'review' }],
    ['/api', 'model-deck/set-task', { sessionId: 'child', task: '' }],
  ])
})

test('match exact provider and model, including legacy alias; not provider totals', () => {
  assert.equal(poolFor(data.pools, data.last).count, 1)
  assert.equal(poolFor(data.pools, { provider: 'deck-codex', model: 'two' }).count, 2)
  assert.equal(poolFor(data.pools, { provider: 'claude', model: 'two' }), undefined)
  assert.equal(providerNames.get('codex'), 'Codex')
})

test('identical labels on separate accounts remain distinguishable', () => {
  const accounts = data.accounts.map(a => ({ ...a, label: 'Work' }))
  const view = scopedRouting({ ...data, accounts }, 'child')
  assert.notEqual(view.accounts[0].label, view.accounts[1].label)
})

test('reject malformed snapshots, failed transport and refused writes', async () => {
  for (const result of [{ ok: true, value: {} }, { ok: false, error: { message: 'unavailable' } }]) {
    const api = routingClient({ call: async () => result }, 'child')
    await assert.rejects(api.load())
    await assert.rejects(api.setTask('review'))
  }
})

test('unknown usage is not zero; resets use local time; dictionary keys match', () => {
  for (const v of [null, undefined, -1, 101, NaN]) assert.equal(percent(v), null)
  assert.equal(percent(0), '0%')
  assert.equal(percent(34.56), '34.56%')
  assert.equal(localTime(null, 'en'), null)
  assert.equal(localTime(data.last.at, 'en'), new Date(data.last.at).toLocaleString('en', { dateStyle: 'short', timeStyle: 'short' }))
  assert.deepEqual(Object.keys(panelLocale.en).sort(), Object.keys(panelLocale.zh).sort())
  assert.deepEqual(Object.keys(apiLocale.en).sort(), Object.keys(apiLocale.zh).sort())
})
