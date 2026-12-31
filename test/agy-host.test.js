import test from 'node:test'
import assert from 'node:assert/strict'
import { registerAgy, loopCheck } from '../host/agy-host.js'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

test('profile uses the launcher request registry, never a second peer registry', { skip: !process.env.DSH_ROOT }, () => {
  const installAnchor = join(process.env.DSH_ROOT, 'apps/cli/package.json')
  const host = createRequire(installAnchor)('@deepseek-ai/dsh-llm')
  const loop = createRequire(join(process.env.DSH_ROOT, 'packages/core/agent-loop/package.json'))('@deepseek-ai/dsh-llm')
  const check = loopCheck({ get: key => key === 'profileContext' && { installAnchor } }, { isAgentLoopRequest: () => false })
  const req = loop.markAgentLoopRequest(Object.freeze({}))
  assert.equal(check, host.isAgentLoopRequest)
  assert.equal(check(req), true)
  assert.equal(check({ ...req }), false)
})

test('source Web uses the active host registry even when lib is resolvable', { skip: !process.env.DSH_ROOT }, () => {
  const installAnchor = join(process.env.DSH_ROOT, 'apps/cli/package.json')
  const fromHost = createRequire(installAnchor)
  const url = new URL('../src/index.ts', pathToFileURL(fromHost.resolve('@deepseek-ai/dsh-llm'))).href
  const req = Object.freeze({})
  const checked = new WeakSet([req])
  const loadCache = new Map([[url, { module: { getNamespace: () => ({ isAgentLoopRequest: r => checked.has(r) }) } }]])
  const ctx = { get: () => ({ installAnchor }), loader: { internal: { loadCache } } }
  const check = loopCheck(ctx, { isAgentLoopRequest: () => true })
  assert.equal(check(req), true)
  assert.equal(check({ ...req }), false)
  assert.equal(check(fromHost('@deepseek-ai/dsh-llm').markAgentLoopRequest({})), false)
})

async function fixture(store = {}, rows) {
  const events = {}, calls = [], sessions = new Map(['s', 't'].map(id => [id, { id }]))
  let adapter, handle, scans = 0, turn = 0
  const ctx = {
    workingDirectory: { get: () => process.cwd() },
    sessions, credentials: { readRecord: k => store[k], modifyRecord: async (k, f) => { store[k] = await f(store[k]) } },
    llm: { registerAdapter(ids, a) { adapter = a; assert.deepEqual(ids, ['deck-agy']) } },
    connection: { rpc: { handle(path, f) { assert.equal(path, '/model-deck'); handle = f } } },
    on(k, f) { events[k] = f }, effect() {}, emit() {},
  }
  registerAgy(ctx, { LlmAdapter: class {}, isAgentLoopRequest: r => r.loop }, {
    discoverAgy() { scans++; return { available: true, email: 'demo@example.test', models: rows ?? ['a','b'].map(id => ({ id, label: id })) } },
    async runAgyTurn(options) {
      calls.push(options)
      const { prompt, signal, onDelta, conversationId } = options
      if (['tool_required', 'protocol_error'].includes(prompt)) {
        options.onInit?.(conversationId ?? 'thread-stopped')
        throw Object.assign(new Error('PRIVATE'), { code: prompt })
      }
      if (ctx.probe) await ctx.probe(options)
      onDelta('hi')
      if (prompt === 'wait') await new Promise((_, reject) => signal.addEventListener('abort', () => reject(Error('PRIVATE'))))
      return { conversationId: conversationId ?? 'thread-' + calls.length, text: 'hi' }
    },
  }, () => 'native')
  const rpc = (action = 'status', model = 'a') => handle('agy', { action, sessionId: 's', model }, null, { principal: { kind: 'owner' } })
  assert.equal(scans, 0)
  assert.deepEqual(await adapter.listModels(), [])
  assert.equal(scans, 0)
  assert.equal((await rpc()).value.scanning, true)
  await rpc('enable')
  async function send({ model = 'a', sessionId = 's', text = 'hello', type = 'text', signal = new AbortController().signal, ...options } = {}) {
    const modelSelection = { provider: 'deck-agy', model }
    const messages = [{ role: 'user', source: { kind: 'user', principal: options.principal, rpcId: String(++turn) }, content: [{ type, text }] }]
    const agent = { session: sessions.get(sessionId), ctx: { get: key => key === 'permissionPresets'
      ? {current: ctx.preset ?? (() => 'danger-full-access')} : key === 'approval' ? {overrideOf: ctx.policy} : undefined } }
    await events['agent/pre-step']({ signal: options.preSignal ?? signal, step: 1, turn, modelSelection, agent, messages },
      () => ({ kind: 'enter', messages }))
    return events['llm/stream']({ signal, ...modelSelection, sessionId, loop: true, messages: ['PRIVATE'], tools: ['PRIVATE'], ...options }, () => 'pass')
  }
  return { ctx, adapter, send, calls, rpc, handle, scans: () => scans }
}

test('optional delegation service failure leaves chat available', async () => {
  const f = await fixture()
  f.ctx.subagents = { getProvider() { throw Error('PRIVATE') } }
  assert.equal((await Array.fromAsync(await f.send())).at(-1).reason.kind, 'stop')
  assert.deepEqual(f.calls[0].delegationTargets, [])
})

test('cached discovery, explicit refresh, owner RPC, Codex pass-through', async () => {
  const f = await fixture()
  assert.equal((await f.rpc()).value.email, 'demo@example.test')
  assert.equal(f.scans(), 1)
  await f.rpc('refresh'); assert.equal(f.scans(), 2)
  assert.equal((await f.handle('agy', { action: 'status' })).ok, false)
  assert.equal((await f.rpc('reset', '')).ok, false)
  assert.equal(await f.handle('native'), 'native')
  assert.equal(await f.send({ provider: 'codex' }), 'pass')
})

test('one direct text only, isolated persisted bindings and targeted reset', async () => {
  const store = {}, f = await fixture(store)
  for (const opts of [{ type: 'image' }, { purpose: 'summary' }, { loop: false }, { model: 'unknown' }]) {
    assert.equal((await Array.fromAsync(await f.send(opts))).at(-1).reason.kind, 'error')
  }
  assert.equal(f.calls.length, 0)
  for (const opts of [{}, { model: 'b' }, { sessionId: 't' }]) await Array.fromAsync(await f.send(opts))
  assert.deepEqual(f.calls.map(c => c.conversationId), [undefined, undefined, undefined])
  assert.equal(f.calls[0].prompt, 'hello')
  assert.doesNotMatch(JSON.stringify([store, f.calls]), /PRIVATE/)
  const restarted = await fixture(store)
  await Array.fromAsync(await restarted.send())
  assert.equal(restarted.calls[0].conversationId, 'thread-1')
  assert.equal((await restarted.rpc('reset')).value.bound, false)
  assert.equal((await restarted.rpc('status', 'b')).value.bound, true)
})

test('tool stop preserves the initial thread but protocol failures never create one', async () => {
  const store = {}, f = await fixture(store)
  const stop = await Array.fromAsync(await f.send({ text: 'tool_required' }))
  assert.equal(stop.at(-1).reason.kind, 'error')
  assert.equal(f.calls.length, 1)
  const again = await fixture(store)
  for (const text of ['follow-up', 'tool_required', 'next']) await Array.fromAsync(await again.send({ text }))
  assert.deepEqual(again.calls.map(c => [c.prompt, c.conversationId]),
    ['follow-up', 'tool_required', 'next'].map(t => [t, 'thread-stopped']))
  await Array.fromAsync(await again.send({ model: 'b', text: 'protocol_error' }))
  assert.equal((await again.rpc('status', 'b')).value.bound, false)
})

test('live stream, busy reset rejection and abort', async () => {
  const f = await fixture(), c = new AbortController()
  const stream = await f.send({ text: 'wait', signal: c.signal })
  await stream.next(); assert.equal((await stream.next()).value.text, 'hi')
  assert.equal((await f.rpc()).value.running, true)
  assert.equal((await f.rpc('reset')).ok, false)
  c.abort()
  assert.equal((await Array.fromAsync(stream)).at(-1).reason.kind, 'aborted')
  assert.equal((await f.rpc()).value.last.outcome, 'aborted')
})

test('plain model accepts DSH default medium but not high', async () => {
  const ids = ['gemini-helium', 'gemini-4-neon']
  const f = await fixture({}, ids.map(id => ({ id, label: id })))
  for (const model of ids) {
    const run = async options => JSON.stringify(await Array.fromAsync(await f.send({ model, reasoningEffort: 'medium', ...options })))
    await run({})
    assert.match(await run({ reasoningEffort: 'high' }), /推理档位/)
    assert.match(await run({ preSignal: new AbortController().signal }), /信号/)
    assert.match(await run({ sessionId: 'missing' }), /主会话/)
    assert.match(await run({ principal: { kind: 'guest' } }), /所有者/)
  }
  assert.deepEqual(f.calls.map(c => [c.model, c.prompt, c.reasoningEffort, c.effort]), ids.map(id => [id, 'hello', undefined, undefined]))
})

test('native efforts, exact hidden routes and visibility persistence', async () => {
  const rows = [['m-high','M (High)'], ['m-low','M (Low)'], ['m-medium','M (High)'],
    ['neon','Orchestrator Neon'], ['carbon','Orchestrator Carbon']].map(([id,label]) => ({ id,label }))
  const store = {}, f = await fixture(store, rows)
  const save = (hidden, kind = 'owner') => f.handle('agy', { action: 'set-visibility', hidden }, null, { principal: { kind } })
  assert.equal((await save(['m'], 'guest')).ok, false)
  assert.equal((await save(['m-low'])).ok, false)
  assert.equal((await save(['m'])).value.models[0].hidden, true)
  assert.deepEqual((await f.adapter.listModels()).map(m => m.id), ['m-medium','neon','carbon'])
  const route = await f.adapter.resolveModel('deck-agy', 'm')
  assert.deepEqual(route.reasoning.efforts.map(e => e.id), ['low','high'])
  for (const reasoningEffort of ['high','low','medium']) await Array.fromAsync(await f.send({ model: 'm', reasoningEffort }))
  await Array.fromAsync(await f.send({ model: 'm-low' }))
  assert.deepEqual(f.calls.map(c => c.model), ['m-high','m-low','m-low'])
  assert.equal(f.calls[1].conversationId, 'thread-1')
  assert.equal((await (await fixture(store, rows)).rpc('refresh')).value.models[0].hidden, true)
  assert.equal((await save([])).value.models[0].hidden, false)
})

test('long Shell approval shows the full command and fails closed', async () => {
  const f = await fixture()
  const details = [], results = []
  const title = 'Shell '.padEnd(257, 'x')
  const command = 'echo ```' + 'a'.repeat(3000) + ' END'
  f.ctx.userQuestions = { ask({ questions: [q] }) {
    details.push(q.detail)
    return { answers: [{ id: q.id, selected: [details.length === 1 ? q.intent.approve : q.intent.reject] }] }
  } }
  f.ctx.probe = async ({ onInit, requestPermission }) => {
    onInit('thread-1')
    for (const [toolCallId, input] of [['a', command], ['b', command], ['c', 'x'.repeat(12000)],
      ['d', '`'.repeat(2100)], ['e', 'x\u202e'], ['i'.repeat(257), command]]) {
      results.push(await requestPermission({ sessionId: 'thread-1', options: [{ kind: 'allow_once' }],
        toolCall: { toolCallId, title, rawInput: { command: input } } }))
    }
  }
  await Array.fromAsync(await f.send({}))
  assert.deepEqual(results, [true, false, false, false, false, false])
  assert.equal(details.length, 2)
  const json = details[0].slice(8, -4)
  assert.doesNotMatch(json, /`/)
  assert.deepEqual(JSON.parse(json).toolCall, { toolCallId: 'a', title, rawInput: { command } })
})

test('approval failures stay closed and report distinct causes without replay', async () => {
  for (const hint of ['用户已拒绝', '审批已超时', '审批服务不可用']) {
    const f = await fixture()
    let wait, allowed
    f.ctx.userQuestions = { ask({ questions: [q], timeoutMs }) {
      wait = timeoutMs
      if (hint === '审批已超时') throw Object.assign(new Error(), { code: 'ASK_TIMED_OUT' })
      if (hint === '审批服务不可用') throw new Error()
      return { answers: [{ id: q.id, selected: [q.intent.reject] }] }
    } }
    f.ctx.probe = async ({ onInit, requestPermission }) => {
      onInit('thread-1')
    const req = { sessionId: 'thread-1', toolCall: { toolCallId: 'x', title: 'echo test' }, options: [{ kind: 'allow_once' }] }
      allowed = await requestPermission(req)
      throw Object.assign(new Error(), { code: 'tool_required' })
    }
    const end = (await Array.fromAsync(await f.send())).at(-1)
    assert.equal(wait, 180_000)
    assert.equal(allowed, false)
    assert.match(JSON.stringify(end.reason), new RegExp(hint))
    assert.equal(f.calls.length, 1)
  }
})

test('live preset: auto lists without prompting, risky actions ask, changes take effect immediately', async () => {
  const f = await fixture(), results = [], asked = []
  let mode = 'auto', policy = 'ask'
  f.ctx.preset = () => mode
  f.ctx.policy = () => policy
  f.ctx.userQuestions = { ask({questions:[q]}) {
    asked.push(mode)
    if (mode === 'custom') mode = 'read-only'
    return {answers:[{id:q.id,selected:[q.intent.approve]}]}
  } }
  f.ctx.probe = async ({onInit,requestPermission}) => {
    onInit('thread-1')
    const list = { ServerName: 'deck_project', ToolName: 'list_project', Arguments: {} }
    const req = (id, rawInput=list, sessionId='thread-1') => requestPermission({sessionId, options:[{kind:'allow_once'}],
      toolCall:{toolCallId:id,title:'call_mcp_tool',name:'call_mcp_tool',kind:'execute',rawInput,args:rawInput}})
    results.push(await req('a'),await req('a'),await req('b'),await req('c',list,'other'))
    results.push(await req('d',{CommandLine:'pwd'}),await req('e',{CommandLine:'pwd; remove-item foo'}))
    mode = 'custom'; results.push(await req('f'))
    results.push(await req('g',{CommandLine:'remove-item foo'}))
    mode = 'auto'; policy = 'never'; results.push(await req('h',{CommandLine:'remove-item foo'}))
  }
  await Array.fromAsync(await f.send())
  assert.deepEqual(results,[true,false,true,false,true,true,false,false,false])
  assert.deepEqual(asked,['auto','auto','custom'])
})

test('owner delegation asks once, returns two results, never sends to agy or attaches history', async () => {
  const f = await fixture(), started = [], questions = []
  f.ctx.tools = { get: key => ['codebuddy_intl','subagent_codex'].includes(key) }
  f.ctx.subagents = { getProvider: name => ({ name, inheritsParentContext: false }), async startActivation(spec) {
    started.push(spec)
    return { result: Promise.resolve({ stopReason: 'completed', output: [{ type: 'text', text: spec.provider + '-reply' }] }), async dispose() {} }
  } }
  f.ctx.userQuestions = { ask({questions:[q]}) { questions.push(q);return {answers:[{id:q.id,selected:[q.intent.approve]}]} } }
  const chunks = await Array.fromAsync(await f.send({text:'调用 Codex 和 CodeBuddy：只回复 OK'}))
  assert.equal(questions.length,1)
  assert.deepEqual(started.map(s=>s.provider),['codex','codebuddy_intl'])
  for (const s of started) { assert.equal(s.delivery,'caller'); assert.deepEqual(s.prompt,[{type:'text',text:'只回复 OK'}]) }
  assert.equal(f.calls.length,0)
  assert.match(JSON.stringify(chunks), /codebuddy_intl-reply/)
  await Array.fromAsync(await f.send({text:'比较一下 Codex 和 CodeBuddy'}))
  assert.equal(f.calls.length,1)
})
test('explicit delegation without approval does not spawn or fall back', async () => {
  const f = await fixture()
  f.ctx.userQuestions = { ask({questions:[q]}) { return {answers:[{id:q.id,selected:[q.intent.reject]}]} } }
  const chunks = await Array.fromAsync(await f.send({text:'调用 Codex：不要访问文件'}))
  assert.match(JSON.stringify(chunks),/未派发/)
  assert.equal(f.calls.length,0)
})

test('owner connectivity probe under never uses scoped PTC tools, isolates both providers and suppresses raw output', async () => {
  const { existsSync, readdirSync } = await import('node:fs')
  const f = await fixture(), started = []
  let asks = 0
  f.ctx.policy = () => 'never'
  f.ctx.userQuestions = { ask() { asks++ } }
  f.ctx.tools = { get: name => name === 'run_code', registrations: {
    get: (name, agent) => agent.session.id === 's' && ['subagent_codex','codebuddy_intl'].includes(name),
  } }
  f.ctx.subagents = { getProvider: name => ({ name, inheritsParentContext: false }), async startActivation(spec) {
    started.push(spec)
    assert.deepEqual(readdirSync(spec.cwd), [])
    const text = spec.provider === 'codex' ? 'OK' : 'PRIVATE'
    return { result: Promise.resolve({ stopReason: 'completed', output: [{ type: 'text', text }] }), async dispose() {} }
  } }
  const chunks = await Array.fromAsync(await f.send({ text: '实测调用 codex 和 codebuddy' }))
  assert.deepEqual(started.map(s => s.provider), ['codex', 'codebuddy_intl'])
  assert.notEqual(started[0].cwd, started[1].cwd)
  for (const s of started) {
    assert.deepEqual(s.prompt, [{ type:'text', text:'只回复 OK，不使用工具或访问项目。' }])
    assert.equal(existsSync(s.cwd), false)
  }
  assert.match(JSON.stringify(chunks), /Codex：OK/)
  assert.match(JSON.stringify(chunks), /不是预期/)
  assert.doesNotMatch(JSON.stringify(chunks), /PRIVATE/)
  assert.equal((await f.rpc()).value.last.outcome, 'error')
  for (const text of ['实测调用 Codex：私人内容', '调用 CodeBuddy：私人内容']) {
    const reply = await Array.fromAsync(await f.send({ text }))
    assert.match(JSON.stringify(reply), /禁用审批/)
  }
  f.ctx.preset = () => 'read-only'
  await Array.fromAsync(await f.send({ text: '实测调用 codex 和 codebuddy' }))
  assert.equal(asks, 0)
  assert.equal(started.length, 2)
  assert.equal(f.calls.length, 0)
  const retry = await Array.fromAsync(await f.send({ text: '再试试' }))
  assert.match(JSON.stringify(retry), /当前权限不支持委派/)
  assert.equal(f.calls.length, 0)
  for (const text of ['不要实测调用 Codex', '实测调用 Codex 和 CodeBuddy 是什么意思？']) {
    await Array.fromAsync(await f.send({ text }))
  }
  assert.equal(started.length, 2)
  assert.equal(f.calls.length, 2)
})

test('live tool count and actionable never denial, without CLI details', async () => {
  const f = await fixture()
  f.ctx.policy = () => 'never'
  let snapshot
  f.ctx.probe = async o => {
    o.onInit('thread-test')
    o.onProgress('tool', 2)
    snapshot = (await f.rpc()).value.last
    await o.requestPermission({ sessionId: 'thread-test', options: [{ kind: 'allow_once' }],
      toolCall: { toolCallId: 'one', kind: 'execute', title: 'PRIVATE', rawInput: { CommandLine: 'PRIVATE' } } })
    throw Object.assign(new Error(), { code: 'tool_required' })
  }
  const chunks = await Array.fromAsync(await f.send())
  assert.equal(snapshot.phase, 'tool')
  assert.equal(snapshot.toolCount, 2)
  assert.match(JSON.stringify(chunks), /执行命令或工具.*禁用审批/)
  assert.doesNotMatch(JSON.stringify(chunks), /PRIVATE/)
  assert.equal((await f.rpc()).value.last.phase, undefined)
})

test('host cwd and single blocking approval are bound to the live session', async () => {
  const f = await fixture()
  const results = []
  f.ctx.userQuestions = { ask({ questions: [q] }) {
    assert.match(q.detail, /echo test/)
    return { answers: [{ id: q.id, selected: [q.intent.approve] }] }
  } }
  f.ctx.probe = async ({ onInit, requestPermission }) => {
    onInit('thread-1')
    const req = { sessionId: 'thread-1', toolCall: { toolCallId: 'x', title: 'echo test' }, options: [{ kind: 'allow_once' }] }
    results.push(await requestPermission({ ...req, sessionId: 'other' }), await requestPermission(req), await requestPermission(req))
    delete f.ctx.userQuestions
    results.push(await requestPermission({ ...req, toolCall: { ...req.toolCall, toolCallId: 'y' } }))
  }
  await Array.fromAsync(await f.send({ cwd: '/fake' }))
  assert.equal(f.calls[0].cwd, process.cwd())
  assert.deepEqual(results, [false, true, false, false])
  f.ctx.workingDirectory.get = () => join(process.cwd(), 'other')
  assert.equal((await Array.fromAsync(await f.send())).at(-1).reason.kind, 'error')
  assert.equal(f.calls.length, 1)
})

test('independent main switch migrates legacy off and survives edits', async () => {
  const rows = ['a','b'].map(id => ({ id, label:id }))
  const store = { 'model-deck/agy-visibility': { payload: { hidden:['a','b'] } } }
  const f = await fixture(store, rows)
  const state = (await f.rpc()).value
  assert.equal(state.mainEnabled, false)
  assert.equal(state.legacyOff, true)
  assert.ok(state.models.every(m => !m.hidden))
  const save = changes => f.handle('agy', { action:'set-visibility', hidden:['b'], ...changes }, null, { principal:{ kind:'owner' } })
  assert.equal((await save({ mainEnabled:'true' })).ok, false)
  assert.equal((await save({})).value.mainEnabled, false)
  assert.deepEqual(await (await fixture(store, rows)).adapter.listModels(), [])
  assert.ok((await save({ mainEnabled:true })).ok)
  assert.deepEqual((await f.adapter.listModels()).map(m => m.id), ['a'])
  assert.ok((await save({ mainEnabled:false })).value.models[1].hidden)
  assert.deepEqual(await f.adapter.listModels(), [])
})

test('confirmed selection 4/8 -> 3/8 -> 4/8 survives reentry without discovery', async () => {
  const ids = [...'abcdefgh']
  const store = { 'model-deck/agy-visibility': { payload: { hidden: ids.slice(4), mainEnabled:false } } }
  const f = await fixture(store, ids.map(id => ({ id, label:id })))
  for (const [step, n] of [4, 3, 4].entries()) {
    const result = step === 0 ? await f.rpc() :
      await f.handle('agy', { action:'set-visibility', hidden:ids.slice(n) }, null, {principal:{kind:'owner'}})
    for (const { value } of [result, await f.rpc()]) {
      assert.equal(value.models.filter(m => !m.hidden).length, n)
      assert.equal(value.oarModels.length, 8)
      assert.equal(value.mainEnabled, false)
    }
    assert.equal(f.scans(), 1)
  }
})
