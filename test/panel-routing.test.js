import test from 'node:test'
import assert from 'node:assert/strict'
import { localTime, mainSession, percent, poolFor, providerPlan, routingClient, scopedRouting } from '../ui/routing.js'
import { panelLocale } from '../ui/panel-locale.js'
import { apiLocale } from '../ui/api-locale.js'

const rule = (scope, value, accountId) => ({ provider: 'codex', scope, value, accountId })
const data = {
  accounts: [{ provider: 'codex', id: 'a', pooled: false }, { provider: 'codex', id: 'b', pooled: true }],
  cwd: 'D:/work', task: 'review', taskSource: 'user',
  last: { provider: 'codex', accountId: 'a', model: 'one', at: 1700000000000 },
  pools: [{ provider: 'codex', model: 'one', count: 1 }, { provider: 'codex', model: 'two', count: 2 }],
  rules: [rule('task', 'review', 'b'), rule('session', 'other', 'a'), rule('workspace', 'D:/work', 'b')],
}

test('DSH mainView selects the viewed child, never its parent, newest or an ambiguous session', () => {
  const child = { id: 'child', parentId: 'other', origin: 'subagent', retainedBy: { mainView: 1 } }
  const other = { id: 'other', retainedBy: { sidebar: 1 } }
  assert.equal(mainSession({ byId: { other, child } }), 'child')
  assert.equal(mainSession({ byId: { other } }), null)
  assert.equal(mainSession({ byId: { other: { ...other, retainedBy: { mainView: 1 } }, child } }), null)
})

test('without a session, discard global last, targets and rules; no writes', async () => {
  const calls = []
  const api = routingClient({ async call(...args) { calls.push(args); return { ok: true, value: data } } })
  const snapshot = await api.load()
  assert.equal(snapshot.last, null)
  assert.deepEqual(snapshot.targets, { session: null, workspace: null, task: null })
  assert.deepEqual(snapshot.rules, [])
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
  assert.equal((await api.load()).last.accountId, 'a')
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

test('priority is session > cwd > explicit task; excludes unpooled accounts and guessed tasks', () => {
  const view = scopedRouting(data, 'child')
  const plan = providerPlan(view, 'codex')
  assert.equal(plan.priority.scope, 'workspace')
  assert.deepEqual(plan.options.map(a => a.id), ['b'])
  assert.equal(providerPlan(scopedRouting(data, 'other'), 'codex').priority.scope, 'session')
  const noCwd = { ...data, cwd: null, taskSource: 'agent' }
  assert.equal(providerPlan(scopedRouting(noCwd, 'child'), 'codex').priority.scope, 'task')
  assert.equal(scopedRouting({ ...noCwd, taskSource: null }, 'child').rules.length, 0)
})

test('changing provider then session scopes both the account choices and the pinned rule', () => {
  const snapshot = {
    ...data,
    accounts: [...data.accounts, { provider: 'claude', id: 'c', pooled: true }],
    rules: [{ ...rule('session', 'A', 'c'), provider: 'claude' }, rule('session', 'B', 'b')],
  }
  const a = scopedRouting(snapshot, 'A'), b = scopedRouting(snapshot, 'B')
  assert.equal(providerPlan(a, 'codex').priority, undefined)
  assert.equal(providerPlan(a, 'claude').priority.accountId, 'c')
  assert.deepEqual(providerPlan(a, 'claude').options.map(o => o.id), ['c'])
  assert.equal(providerPlan(b, 'claude').priority, undefined)
  assert.deepEqual(providerPlan(b, 'codex').options.map(o => o.id), ['b'])
  assert.equal(providerPlan(b, 'codex').priority.accountId, 'b')
})

test('match exact provider and model, including legacy alias; not provider totals', () => {
  assert.equal(poolFor(data.pools, data.last).count, 1)
  assert.equal(poolFor(data.pools, { provider: 'deck-codex', model: 'two' }).count, 2)
  assert.equal(poolFor(data.pools, { provider: 'claude', model: 'two' }), undefined)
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
