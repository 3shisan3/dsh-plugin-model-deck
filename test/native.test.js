import test from 'node:test'
import assert from 'node:assert/strict'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { setImmediate as tick } from 'node:timers/promises'
import { resolve } from 'node:path'
import { createRequire, registerHooks } from 'node:module'
import { pathToFileURL } from 'node:url'
import { registerNative } from '../host/native.js'

const owner = { principal: { kind: 'owner' } }
const profile = 'model_deck_readonly'
const preflight = { ready: true, sandbox: 'unchecked' }
const mockProbe = { inspect: () => preflight, verify: async () => {} }
function fixture(t, mode = '', store = {}, mount, options = mockProbe) {
  const children = [], calls = []
  let handler, dispose, turn = 0
  const hooks = {}
  const sessions = new Map(['a', 'b'].map(id => [id, { id, cwd: resolve(id) }]))
  const scope = {
    sessions, workingDirectory: { get: session => session.cwd },
    credentials: {
      async readRecord(key) { return store[key] },
      async modifyRecord(key, update) { store[key] = await update(store[key]) },
    },
    connection: { rpc: { handle(channel, fn) { assert.equal(channel, '/model-deck'); handler = fn } } },
    on(name, fn) { hooks[name] = fn },
    effect(start) { dispose = start() },
  }
  function spawn(cwd) {
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough() })
    children.push(child)
    let threadId = 'thread-' + children.length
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
      if (method === 'initialize' && mode !== 'stall') reply({ userAgent: mode === 'protocol' ? 'unknown' : 'model-deck/0.179.0 (Windows)', platformOs: 'windows' })
      if (method === 'config/read') reply({ layers: [], config: {
        mcp_servers: mode === 'mcp' ? { external: true } : {}, features: { hooks: false, plugins: false, apps: false },
        windows: { sandbox: 'elevated' }, approval_policy: 'never', sandbox_mode: 'read-only', web_search: 'disabled',
        permissions: { [profile]: { network: { enabled: false }, filesystem: { ':minimal': 'read', ':project_roots': 'read' } } },
      } })
      if (method === 'windowsSandbox/readiness') reply({ status: mode === 'unsafe' ? 'updateRequired' : 'ready' })
      if (method === 'thread/resume' && mode === 'lost') return write({ id, error: { message: 'PRIVATE' } })
      if (method === 'thread/resume') threadId = params.threadId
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
  if (mount) mount(scope, spawn)
  else {
    registerNative({ inject: (_, fn) => fn(scope) }, request => request.loop, spawn, undefined, options)
    t.after(() => dispose())
  }
  const rpc = (action, sessionId = 'a', extra = {}, peer = owner) => handler('native',
    { action, sessionId, provider: 'codex', ...extra }, undefined, peer)
  const enable = (sessionId, enabled = true) => rpc('set-mode', sessionId, { enabled })
  const status = async id => (await rpc('status', id)).value
  async function chat({ sessionId = 'a', text = 'hello', controller = new AbortController(), step = 1,
    source = {}, request = {}, number = ++turn, chunks = [], next = () => ['pool'] } = {}) {
    const signal = controller.signal
    const message = { id: 'msg-' + number, role: 'user', content: [{ type: 'text', text }],
      source: { kind: 'user', rpcId: 'rpc-' + number, ...source } }
    const messages = [message]
    const agent = { session: sessions.get(sessionId) }
    await hooks['agent/pre-step']({ agent, signal, turn: number, step, messages, modelSelection: { provider: 'codex' } },
      async () => ({ kind: 'enter', messages }))
    const stream = hooks['llm/stream']({ loop: true, sessionId, signal, provider: 'codex', messages, ...request }, next)
    for await (const chunk of stream) chunks.push(chunk)
    return chunks
  }
  return { calls, rpc, chat, enable, status, children, store, sessions, dispose, disposeSession: hooks['session/disposed'] }
}

test('native: owner and provider required, old endpoints removed, no arbitrary inputs', async t => {
  const f = fixture(t)
  assert.deepEqual(await f.status(), { running: false, enabled: false, bound: false, last: null, preflight })
  for (const extra of [{ cwd: '/' }, { command: 'test' }, { threadId: 'test' }, { text: 'x' }, { provider: 'grok' }, { enabled: 1 }]) {
    assert.equal((await f.rpc('set-mode', 'a', { enabled: true, ...extra })).ok, false)
  }
  assert.equal((await f.rpc('set-mode', 'a', { enabled: true }, { principal: { kind: 'guest' } })).ok, false)
  assert.equal((await f.rpc('send', 'a', { text: 'hello' })).ok, false)
  assert.equal((await f.rpc('stop')).ok, false)
  assert.equal((await f.enable('unknown')).ok, false)
  assert.deepEqual(await f.chat(), ['pool'])
  await f.enable()
  assert.equal((await f.chat({ text: 'x'.repeat(16001) })).at(-1).reason.kind, 'error')
  assert.equal(f.children.length, 0)
})

test('native: preflight is side-effect free and does not start a process', async t => {
  const f = fixture(t)
  const result = await f.rpc('preflight')
  assert.equal(result.ok, true)
  assert.equal(result.value.ready, true)
  assert.equal(f.children.length, 0)
  assert.equal((await f.status()).enabled, false)
})

test('native: an unverified owner turn must not send history to the pool when enabled', async t => {
  const f = fixture(t)
  assert.deepEqual(await f.chat({ request: { loop: false } }), ['pool'])
  await f.enable()
  const chunks = await f.chat({ request: { loop: false }, next: () => assert.fail('pool reached') })
  assert.equal(chunks.at(-1).reason.failure.code, 'MODEL_DECK_NATIVE')
  assert.match(chunks.at(-1).reason.failure.message, /未切换/)
  assert.equal(f.children.length, 0)
})

test('native: changed signal blocks history fallback only in native mode', async t => {
  const f = fixture(t)
  const request = { signal: new AbortController().signal }
  assert.deepEqual(await f.chat({ request }), ['pool'])
  await f.enable()
  const result = await f.chat({ request, next: () => assert.fail('unexpected pool fallback') })
  assert.equal(result.at(-1).reason.failure.code, 'MODEL_DECK_NATIVE')
  assert.equal(f.children.length, 0)
})

test('native: two identical submissions with new IDs resume; delayed RPC replay is blocked', async t => {
  const f = fixture(t)
  await f.enable()
  for (const rpcId of ['A','B']) {
    const turn = f.chat({ text: 'same', source: { rpcId } })
    await tick()
    f.children.at(-1).complete()
    assert.equal((await turn).at(-1).reason.kind, 'stop')
  }
  const replay = await f.chat({ source: { rpcId: 'A' }, next: () => assert.fail('unexpected pool fallback') })
  assert.equal(replay.at(-1).reason.failure.code, 'MODEL_DECK_NATIVE')
  assert.equal(f.calls.filter(c => c.method === 'thread/start').length, 1)
  assert.equal(f.calls.filter(c => c.method === 'thread/resume').length, 1)
  assert.equal(f.calls.filter(c => c.method === 'turn/start').length, 2)
})

test('native: exclude non-owner, retry, timer, subagent, tools, other providers and auxiliary requests', async t => {
  const f = fixture(t)
  await f.enable()
  for (const opts of [{ source: { principal: { kind: 'guest' } } }, { source: { rpcId: undefined } },
    { source: { kind: 'retry' } }, { source: { kind: 'schedule' } }, { step: 2 }, { sessionId: 'b' },
    { request: { provider: 'deck-codex' } }, { request: { provider: 'grok' } },
    { request: { purpose: 'title' } }, { request: { purpose: 'compaction' } }]) {
    assert.deepEqual(await f.chat(opts), ['pool'])
  }
  f.sessions.get('a').header = { origin: 'subagent' }
  assert.equal((await f.enable()).ok, false)
  assert.deepEqual(await f.chat(), ['pool'])
  assert.equal(f.children.length, 0)
})

test('native: stream, isolate sessions, serialize admission, reject replay and interrupt', async t => {
  const f = fixture(t)
  await f.enable(); await f.enable('b')
  const chunks = [], controller = new AbortController()
  const first = f.chat({ chunks }), duplicate = f.chat({ number: 1 }), second = f.chat({ sessionId: 'b', controller })
  await tick()
  assert.equal((await duplicate).at(-1).reason.kind, 'error')
  assert.equal((await f.status()).running, true)
  assert.equal((await f.rpc('reset')).ok, false)
  assert.equal((await f.enable('a', false)).ok, false)
  assert.equal(chunks.at(-1).text, 'early')
  const [a, b] = f.children
  a.notify('item/agentMessage/delta', { itemId: 'msg', delta: ' more' })
  a.notify('item/agentMessage/delta', { itemId: 'x', turnId: 'other', delta: 'PRIVATE' })
  a.notify('item/agentMessage/delta', { itemId: 'x', threadId: 'other', delta: 'PRIVATE' })
  a.notify('item/completed', { item: { type: 'agentMessage', id: 'msg', text: 'early more!' } })
  a.notify('item/commandExecution/outputDelta', { itemId: 'cmd', delta: 'PRIVATE' })
  a.complete()
  assert.equal((await first).at(-1).reason.kind, 'stop')
  assert.equal(chunks.at(-2).block.text, 'early more!')
  assert.doesNotMatch(JSON.stringify(chunks), /PRIVATE/)
  assert.equal((await f.status()).running, false)
  assert.equal((await f.status('b')).running, true)
  controller.abort()
  assert.equal((await second).at(-1).reason.kind, 'aborted')
  assert.deepEqual(f.calls.find(c => c.method === 'turn/interrupt').params, { threadId: 'thread-2', turnId: 'turn-1' })
  assert.equal(b.exitCode, 0)
})

test('native: persistent choice, legacy binding opt-in, no fallback, reset after cwd change', async t => {
  const f = fixture(t)
  await f.enable()
  const result = f.chat(); await tick(); f.children[0].complete(); await result; await f.dispose()
  assert.doesNotMatch(JSON.stringify(f.store), /hello|early/)
  const g = fixture(t, 'lost', f.store)
  assert.deepEqual(await g.status(), { enabled: true, bound: true, running: false, last: null, preflight })
  const failed = await g.chat()
  assert.match(failed.at(-1).reason.failure.message, /恢复/)
  assert.doesNotMatch(JSON.stringify(failed), /PRIVATE|thread-1/)
  assert.ok(!g.calls.some(c => c.method === 'thread/start'))
  await g.dispose()
  const row = Object.values(f.store['model-deck/native'].payload)[0]
  delete row.enabled; delete row.provider
  const h = fixture(t, '', f.store)
  assert.deepEqual(await h.chat(), ['pool'])
  await h.enable()
  const resumed = h.chat(); await tick()
  assert.equal(h.calls.find(c => c.method === 'thread/resume').params.threadId, 'thread-1')
  const turn = h.calls.find(c => c.method === 'turn/start').params
  assert.equal(turn.cwd, resolve('a'))
  assert.equal(turn.permissions, profile)
  assert.equal(turn.approvalPolicy, 'never')
  assert.deepEqual(turn.input, [{ type: 'text', text: 'hello', text_elements: [] }])
  h.children[0].complete(); await resumed
  h.sessions.get('a').cwd = resolve('changed')
  assert.match((await h.chat()).at(-1).reason.failure.message, /目录/)
  assert.deepEqual((await h.rpc('reset')).value, { enabled: true, bound: false, running: false })
})

for (const mode of ['network', 'unsafe', 'mcp', 'profile']) test(`native: reject ${mode} before turn`, async t => {
  const f = fixture(t, mode)
  await f.enable()
  assert.equal((await f.chat()).at(-1).reason.kind, 'error')
  assert.ok(!f.calls.some(c => c.method === 'turn/start'))
  assert.equal(f.children[0].exitCode, 0)
})

test('native: deny all approvals and unknown methods, bound output, suppress errors', async t => {
  const f = fixture(t)
  await f.enable()
  const result = f.chat(); await tick()
  const a = f.children[0]
  a.notify('item/commandExecution/requestApproval', {}, 'cmd')
  a.notify('item/fileChange/requestApproval', {}, 'file')
  a.notify('item/permissions/requestApproval', {}, 'perm')
  a.notify('item/tool/call', {}, 'tool')
  assert.deepEqual(f.calls.slice(-4).map(c => c.result ?? c.error.code), [
    { decision: 'decline' }, { decision: 'decline' }, { permissions: {}, scope: 'turn' }, -32601,
  ])
  for (let i = 0; i < 80; i++) a.notify('item/agentMessage/delta', { itemId: 'a' + i, delta: 'x'.repeat(20000) })
  const value = await result
  assert.equal(value.at(-1).reason.kind, 'error')
  assert.doesNotMatch(JSON.stringify(value), /PRIVATE/)
})

test('native: stop during initialize and dispose live processes', async t => {
  const f = fixture(t, 'stall')
  await f.enable(); await f.enable('b')
  const controller = new AbortController()
  const first = f.chat({ controller }); await tick(); controller.abort()
  assert.equal((await first).at(-1).reason.kind, 'aborted')
  const more = Promise.all([f.chat(), f.chat({ sessionId: 'b' })]); await tick()
  f.disposeSession(f.sessions.get('a'))
  await f.dispose(); await more
  assert.ok(f.children.every(c => c.exitCode === 0))
})

test('native: status exposes memory-only last receipts for native and DSH, pass-through streams', async t => {
  const f = fixture(t)
  await f.enable()
  const running = f.chat({ text: 'TOP SECRET PROMPT', request: { provider: 'codex', model: 'gpt-test' } })
  await tick()
  let last = (await f.status()).last
  assert.deepEqual({ kind: last.kind, provider: last.provider, model: last.model, outcome: last.outcome },
    { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'running' })
  assert.equal(typeof last.at, 'number')
  f.children[0].complete()
  await running
  last = (await f.status()).last
  assert.equal(last.outcome, 'ok')
  assert.doesNotMatch(JSON.stringify(last), /TOP SECRET/)
  assert.doesNotMatch(JSON.stringify(f.store), /gpt-test/)

  await f.enable('a', false)
  const pool = await f.chat({ text: 'POOL SECRET', request: { provider: 'codex', model: 'pool-model' } })
  assert.deepEqual(pool, ['pool'])
  last = (await f.status()).last
  assert.deepEqual({ kind: last.kind, provider: last.provider, model: last.model, outcome: last.outcome },
    { kind: 'dsh', provider: 'codex', model: 'pool-model', outcome: 'ok' })
  assert.doesNotMatch(JSON.stringify(last), /SECRET/)

  const claude = await f.chat({ request: { provider: 'claude', model: 'claude-x' } })
  assert.deepEqual(claude, ['pool'])
  last = (await f.status()).last
  assert.deepEqual({ kind: last.kind, provider: last.provider, model: last.model, outcome: last.outcome },
    { kind: 'dsh', provider: 'claude', model: 'claude-x', outcome: 'ok' })

  const errorChunks = [
    { type: 'block-start', index: 0, blockType: 'text' },
    { type: 'text-delta', index: 0, text: 'same' },
    { type: 'finish', reason: { kind: 'error', failure: { code: 'BOOM', message: 'PRIVATE DETAIL' } } },
  ]
  const streamed = await f.chat({
    request: { provider: 'claude', model: 'claude-x' },
    next: async function* () { for (const chunk of errorChunks) yield chunk },
  })
  assert.deepEqual(streamed, errorChunks)
  last = (await f.status()).last
  assert.equal(last.kind, 'dsh')
  assert.equal(last.outcome, 'error')
  assert.equal(last.errorReason, 'BOOM')
  assert.doesNotMatch(JSON.stringify(last), /PRIVATE DETAIL|same/)

  const aborted = await f.chat({
    request: { provider: 'claude', model: 'claude-x' },
    next: async function* () {
      yield { type: 'finish', reason: { kind: 'aborted', failure: { code: 'ABORTED', message: 'PRIVATE' } } }
    },
  })
  assert.equal(aborted.at(-1).reason.kind, 'aborted')
  last = (await f.status()).last
  assert.equal(last.kind, 'dsh')
  assert.equal(last.outcome, 'aborted')
  assert.doesNotMatch(JSON.stringify(last), /PRIVATE/)

  const controller = new AbortController()
  controller.abort()
  await assert.rejects(f.chat({
    controller, request: { provider: 'claude', model: 'claude-x' },
    next: async function* () { throw new Error('PRIVATE THROW') },
  }), /PRIVATE THROW/)
  last = (await f.status()).last
  assert.equal(last.kind, 'dsh')
  assert.equal(last.outcome, 'aborted')
  assert.doesNotMatch(JSON.stringify(last), /PRIVATE THROW/)
})

test('native: receipt errors/aborts and session isolation, auxiliary calls, restart and clear', async t => {
  const f = fixture(t)
  await f.enable(); await f.enable('b')
  await f.chat({ text: 'x'.repeat(16001), request: { provider: 'codex', model: 'gpt-test' } })
  let last = (await f.status()).last
  assert.equal(last.kind, 'native')
  assert.equal(last.outcome, 'error')
  assert.ok(typeof last.errorReason === 'string' && last.errorReason.length <= 120)

  const first = f.chat({ text: 'A SECRET', request: { provider: 'codex', model: 'gpt-test' } })
  await tick()
  const child = f.children.at(-1)
  child.complete()
  await first
  assert.equal((await f.status()).last.outcome, 'ok')
  assert.equal((await f.status('b')).last, null)

  // Title/auxiliary, non-loop and subagent calls never touch any receipt.
  await f.chat({ sessionId: 'b', request: { provider: 'claude', model: 'title', purpose: 'title' } })
  await f.chat({ sessionId: 'b', request: { provider: 'claude', model: 'one-shot', loop: false } })
  f.sessions.get('b').header = { origin: 'subagent' }
  await f.chat({ sessionId: 'b', request: { provider: 'claude', model: 'child' } })
  assert.equal((await f.rpc('status', 'b')).ok, false)
  assert.equal((await f.status('a')).last.outcome, 'ok')

  delete f.sessions.get('b').header
  assert.equal((await f.status('b')).last, null)
  await f.chat({ sessionId: 'b', request: { provider: 'claude', model: 'b-model' } })
  assert.deepEqual({ kind: (await f.status('b')).last.kind, provider: (await f.status('b')).last.provider },
    { kind: 'dsh', provider: 'claude' })
  assert.deepEqual({ kind: (await f.status('a')).last.kind, model: (await f.status('a')).last.model },
    { kind: 'native', model: 'gpt-test' })

  f.disposeSession(f.sessions.get('a'))
  assert.equal((await f.status('a')).last, null)
  assert.equal((await f.status('b')).last.kind, 'dsh')
})

test('native: aborted native turn records aborted, not ok', async t => {
  const f = fixture(t, 'stall')
  await f.enable()
  const controller = new AbortController()
  const first = f.chat({ controller, request: { provider: 'codex', model: 'gpt-test' } })
  await tick()
  controller.abort()
  assert.equal((await first).at(-1).reason.kind, 'aborted')
  const last = (await f.status()).last
  assert.equal(last.kind, 'native')
  assert.equal(last.outcome, 'aborted')
})

const cli = process.env.DSH_ROOT && resolve(process.env.DSH_ROOT, 'apps/cli')
test('DSH: real agent pre-step → prepared llm/stream → two native turns, toggle and resume', {
  skip: !cli && 'Set DSH_ROOT to a built DSH checkout',
}, async t => {
  const req = createRequire(resolve(cli, 'package.json'))
  const modules = new Map(['cordis', 'dsh-llm', 'dsh-agent'].map(name => {
    const id = '@deepseek-ai/' + name
    return [id, pathToFileURL(req.resolve(id)).href]
  }))
  const hooks = registerHooks({ resolve(id, ctx, next) {
    return modules.has(id) ? { shortCircuit: true, url: modules.get(id) } : next(id, ctx)
  } })
  t.after(() => hooks.deregister())
  t.mock.method(globalThis, 'fetch', () => assert.fail('network forbidden'))
  const { Context } = await import('@deepseek-ai/cordis')
  const { LlmAdapter, LlmRuntime, isAgentLoopRequest, markAgentLoopRequest, createUserMessage } = await import('@deepseek-ai/dsh-llm')
  const { agentEvents } = await import('@deepseek-ai/dsh-agent')
  const ctx = new Context()
  await ctx.plugin(LlmRuntime)
  t.after(() => ctx.fiber.dispose())
  let pooled = 0
  class Pool extends LlmAdapter {
    providerInfo(id) { return { id, name: id } }
    async *stream() { pooled++; yield { type: 'finish', reason: { kind: 'stop' } } }
  }
  ctx.llm.registerAdapter(['codex'], new Pool())
  const f = fixture(t, '', {}, (scope, spawn) => {
    for (const name of ['sessions', 'credentials', 'connection', 'workingDirectory']) {
      ctx.reflect.provide(name, scope[name])
    }
    registerNative(ctx, isAgentLoopRequest, spawn, undefined, mockProbe)
  })
  await tick()
  const agent = { session: f.sessions.get('a') }
  const modelSelection = { provider: 'codex', model: 'fixture' }
  async function request(turn, text) {
    const signal = new AbortController().signal
    const input = createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user', rpcId: 'id-' + turn } })
    const reminder = createUserMessage({ content: [{ type: 'text', text: 'PRIVATE CONTEXT' }], source: { kind: 'runtime-context' } })
    const messages = [input, reminder]
    await agentEvents(ctx, agent).waterfall('agent/pre-step', { modelSelection, turn, step: 1, signal, messages },
      async () => ({ kind: 'enter', messages }))
    const call = await ctx.llm.prepareCall(modelSelection, signal)
    const history = ['system', 'user', 'assistant', 'tool'].map(role => ({ role, source: { kind: role === 'assistant' ? 'model' : role },
      content: [{ type: 'text', text: 'PRIVATE' }] }))
    const options = markAgentLoopRequest(Object.freeze({ ...call.config, signal, sessionId: 'a', messages: [...history, ...messages] }))
    const chunks = []
    for await (const chunk of call.stream(options)) chunks.push(chunk)
    return chunks
  }
  assert.equal((await f.enable()).value.enabled, true)
  for (const [turn, text] of [[1, 'first'], [2, 'second'], [4, 'again']]) {
    if (turn === 4) {
      assert.deepEqual((await f.enable('a', false)).value, { enabled: false, bound: true, running: false })
      const result = await request(3, 'pool')
      assert.equal(result.at(-1).reason.kind, 'stop', JSON.stringify(result))
      assert.equal(pooled, 1)
      await f.enable()
    }
    const answer = request(turn, text)
    await tick()
    const child = f.children.at(-1)
    assert.ok(child && child.exitCode == null, 'native route entered')
    child.complete()
    const chunks = await answer
    assert.deepEqual(chunks.map(c => c.type), ['block-start', 'text-delta', 'block-end', 'finish'])
    assert.equal(chunks.at(-1).reason.kind, 'stop')
  }
  assert.equal(pooled, 1)
  assert.equal(f.calls.filter(c => c.method === 'thread/start').length, 1)
  assert.deepEqual(f.calls.filter(c => c.method === 'thread/resume').map(c => c.params.threadId), ['thread-1', 'thread-1'])
  assert.deepEqual(f.calls.filter(c => c.method === 'turn/start').map(c => c.params.input),
    ['first', 'second', 'again'].map(text => [{ type: 'text', text, text_elements: [] }]))
  assert.doesNotMatch(JSON.stringify(f.calls), /PRIVATE/)
})
test('native: invalid probe requests and failed enable never write', async t => {
  for (const mode of ['missing', 'unsafe', 'mcp', 'protocol']) {
    const f = fixture(t, mode, {}, undefined, { inspect: () => ({ ready: mode !== 'missing' }) })
    assert.equal((await f.rpc('preflight', 'a', { enabled: true })).ok, false)
    assert.equal((await f.enable('a')).ok, false)
    assert.deepEqual(f.store, {})
    assert.ok(!f.calls.some(x => /^(thread|turn)/.test(x.method)))
    await f.chat()
    assert.equal((await f.status()).last.kind, 'dsh')
  }
})
