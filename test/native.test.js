import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { setImmediate as tick } from 'node:timers/promises'
import { resolve } from 'node:path'
import { registerNative } from '../host/native.js'

const owner = { principal: { kind: 'owner' } }
const profile = 'model_deck_readonly'
function fixture(t, mode = '', store = {}) {
  const children = [], calls = []
  let handler, dispose, disposeSession
  const sessions = new Map(['a', 'b'].map(id => [id, { id, cwd: resolve(id) }]))
  const scope = {
    sessions, workingDirectory: { get: session => session.cwd },
    credentials: {
      async readRecord(key) { return store[key] },
      async modifyRecord(key, update) { store[key] = await update(store[key]) },
    },
    connection: { rpc: { handle(channel, fn) { assert.equal(channel, '/model-deck'); handler = fn } } },
    on(name, fn) { assert.equal(name, 'session/disposed'); disposeSession = fn },
    effect(start) { dispose = start() },
  }
  function spawn(cwd) {
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough() })
    children.push(child)
    const threadId = 'thread-' + children.length
    const turnId = 'turn-1'
    const write = obj => child.stdout.write(JSON.stringify(obj) + '\n')
    child.notify = (method, params, id) => write({ id, method, params: { threadId, turnId, ...params } })
    child.complete = (status = 'completed') => child.notify('turn/completed', { turn: { id: turnId, status } })
    child.kill = () => { child.exitCode = 0; child.emit('close') }
    child.stdin.on('finish', child.kill)
    child.stdin.on('data', chunk => {
      const req = JSON.parse(chunk)
      calls.push(req)
      const { id, method, params } = req
      const reply = result => write({ id, result })
      if (method === 'initialize' && mode !== 'stall') reply({ userAgent: 'model-deck/0.179.0 (Windows)', platformOs: 'windows' })
      if (method === 'config/read') reply({ layers: [], config: {
        mcp_servers: mode === 'mcp' ? { external: true } : {}, features: { hooks: false, plugins: false, apps: false },
        windows: { sandbox: 'elevated' }, approval_policy: 'never', sandbox_mode: 'read-only', web_search: 'disabled',
        permissions: { [profile]: { network: { enabled: false }, filesystem: { ':minimal': 'read', ':project_roots': 'read' } } },
      } })
      if (method === 'windowsSandbox/readiness') reply({ status: mode === 'unsafe' ? 'updateRequired' : 'ready' })
      if (method === 'thread/resume' && mode === 'lost') return write({ id, error: { message: 'PRIVATE' } })
      if (method === 'thread/start' || method === 'thread/resume') reply({
        cwd, runtimeWorkspaceRoots: [cwd], thread: { id: params.threadId ?? threadId, status: { type: 'idle' }, ephemeral: false, cwd },
        sandbox: { type: 'readOnly', networkAccess: mode === 'network' }, approvalPolicy: 'never',
        activePermissionProfile: mode === 'profile' ? null : { id: params.permissions },
      })
      if (method === 'mcpServerStatus/list') reply({ data: [], nextCursor: null })
      if (method === 'turn/start') {
        child.notify('item/agentMessage/delta', { itemId: 'msg', delta: 'early' })
        reply({ turn: { id: turnId } })
      }
      if (method === 'turn/interrupt') { reply({}); child.complete('interrupted') }
    })
    return child
  }
  registerNative({ inject: (_, fn) => fn(scope) }, spawn)
  t.after(() => dispose())
  const rpc = (action, sessionId = 'a', extra = {}, peer = owner) => handler('native', { action, sessionId, ...extra }, undefined, peer)
  const send = id => rpc('send', id, { text: 'hello' })
  const status = async id => { await tick(); return (await rpc('status', id)).value }
  return { calls, rpc, send, status, children, store, sessions, dispose, disposeSession }
}

test('native: lazy, owner only; forbid parameters, unknown sessions and oversized requests', async t => {
  const f = fixture(t)
  for (const action of ['status', 'reset', 'stop']) assert.equal((await f.rpc(action)).value.running, false)
  for (const extra of [{ cwd: '/' }, { command: 'test' }, { threadId: 'test' }, { text: 'x'.repeat(16001) }]) {
    assert.equal((await f.rpc('send', 'a', { text: 'test', ...extra })).ok, false)
  }
  assert.equal((await f.rpc('send', 'a', { text: 'test' }, { principal: { kind: 'guest' } })).ok, false)
  assert.equal((await f.send('unknown')).ok, false)
  assert.equal(f.children.length, 0)
})

test('native: live deltas, tool output, thread isolation and serialized admission', async t => {
  const f = fixture(t)
  const [first, duplicate, second] = await Promise.all([f.send(), f.send(), f.send('b')])
  assert.ok(first.value.running && !duplicate.ok && second.value.running)
  assert.equal((await f.rpc('reset')).ok, false)
  assert.equal((await f.status()).events.at(-1).text, 'early')
  const [a, b] = f.children
  a.notify('item/agentMessage/delta', { itemId: 'msg', delta: ' more' })
  a.notify('item/agentMessage/delta', { itemId: 'x', turnId: 'other', delta: 'PRIVATE' })
  a.notify('item/agentMessage/delta', { itemId: 'x', threadId: 'other', delta: 'PRIVATE' })
  assert.equal((await f.status()).events.at(-1).text, 'early more')
  a.notify('item/completed', { item: { type: 'agentMessage', id: 'msg', text: 'final' } })
  const item = { type: 'commandExecution', command: 'dir', id: 'cmd' }
  a.notify('item/started', { item })
  a.notify('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'partial' })
  assert.match((await f.status()).events.at(-1).text, /partial/)
  a.notify('item/completed', { item: { ...item, aggregatedOutput: 'result', status: 'completed', exitCode: 0 } })
  a.complete()
  const value = await f.status()
  assert.equal(value.running, false)
  assert.deepEqual(value.events.map(e => e.text), ['hello', 'final', '$ dir\nresult\n[completed 0]'])
  assert.equal((await f.status('b')).events.length, 2)
  assert.equal((await f.rpc('stop', 'b')).value.stopping, true)
  assert.equal((await f.status('b')).running, false)
  assert.deepEqual(f.calls.find(c => c.method === 'turn/interrupt').params, { threadId: 'thread-2', turnId: 'turn-1' })
  assert.equal(b.exitCode, 0)
})

test('native: persistent binding only, no history replay, fail closed on resume, reset', async t => {
  const f = fixture(t)
  await f.send(); await tick(); f.children[0].complete(); await tick(); await f.dispose()
  assert.doesNotMatch(JSON.stringify(f.store), /hello|early/)
  const g = fixture(t, 'lost', f.store)
  assert.equal((await g.status()).bound, true)
  await g.send()
  const failed = await g.status()
  assert.match(failed.events.at(-1).text, /恢复/)
  assert.doesNotMatch(JSON.stringify(failed), /PRIVATE|thread-1/)
  assert.ok(!g.calls.some(c => c.method === 'thread/start'))
  await g.dispose()
  const h = fixture(t, '', f.store)
  await h.send(); await tick()
  assert.equal(h.calls.find(c => c.method === 'thread/resume').params.threadId, 'thread-1')
  const turn = h.calls.find(c => c.method === 'turn/start').params
  assert.equal(turn.cwd, resolve('a'))
  assert.equal(turn.permissions, profile)
  assert.equal(turn.approvalPolicy, 'never')
  assert.deepEqual(turn.input, [{ type: 'text', text: 'hello', text_elements: [] }])
  h.children[0].complete(); await tick()
  h.sessions.get('a').cwd = resolve('changed')
  assert.equal((await h.send()).ok, false)
  assert.equal((await h.rpc('reset')).value.bound, false)
})

for (const mode of ['network', 'unsafe', 'mcp', 'profile']) test(`native: reject ${mode} before turn`, async t => {
  const f = fixture(t, mode)
  await f.send()
  assert.equal((await f.status()).events.at(-1).type, 'error')
  assert.ok(!f.calls.some(c => c.method === 'turn/start'))
  assert.equal(f.children[0].exitCode, 0)
})

test('native: deny all approvals and unknown methods, bound output, suppress errors', async t => {
  const f = fixture(t)
  await f.send(); await tick()
  const a = f.children[0]
  a.notify('item/commandExecution/requestApproval', {}, 'cmd')
  a.notify('item/fileChange/requestApproval', {}, 'file')
  a.notify('item/permissions/requestApproval', {}, 'perm')
  a.notify('item/tool/call', {}, 'tool')
  assert.deepEqual(f.calls.slice(-4).map(c => c.result ?? c.error.code), [
    { decision: 'decline' }, { decision: 'decline' }, { permissions: {}, scope: 'turn' }, -32601,
  ])
  for (let i = 0; i < 80; i++) a.notify('item/agentMessage/delta', { itemId: 'a' + i, delta: 'x'.repeat(20000) })
  a.notify('error', { error: { message: 'PRIVATE' }, willRetry: false })
  const value = await f.status()
  assert.ok(value.events.length <= 64 && value.events.reduce((n, e) => n + e.text.length, 0) <= 64000)
  assert.equal(value.events.at(-1).type, 'error')
  assert.doesNotMatch(JSON.stringify(value), /PRIVATE/)
})

test('native: stop during initialize and dispose live processes', async t => {
  const f = fixture(t, 'stall')
  await f.send(); await f.rpc('stop')
  assert.equal((await f.status()).running, false)
  await f.send(); await f.send('b')
  f.disposeSession(f.sessions.get('a'))
  await f.dispose()
  assert.ok(f.children.every(c => c.exitCode === 0))
})
