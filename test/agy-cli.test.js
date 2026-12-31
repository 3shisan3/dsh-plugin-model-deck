import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import cp from 'node:child_process'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { discoverAgy, runAgyTurn } from '../host/agy-cli.js'

const conversation_id = '11111111-2222-3333-4444-555555555555'
const model = 'test-model', prompt = '测试秘密'
function fake(t, reply, exitCode = 0) {
  t.mock.method(fs, 'realpathSync', x => x)
  t.mock.method(fs, 'lstatSync', () => ({ isFile: () => true }))
  t.mock.method(cp, 'spawn', (file, args, opts) => {
    const child = new EventEmitter()
    child.stdin = new PassThrough()
    child.stdout = new PassThrough()
    child.kill = () => queueMicrotask(() => child.emit('close', 1))
    setImmediate(() => {
      const output = reply(args, opts, String(child.stdin.read() ?? ''))
      if (output === undefined) return
      if (output === null) return child.emit('close', 1)
      child.stdout.write(output.slice(0, 8))
      child.stdout.end(output.slice(8))
      setImmediate(() => child.emit('close', exitCode))
    })
    return child
  })
}

import { registerAgy } from '../host/agy-host.js'

test('only agy status starts discovery and refresh joins it', async t => {
  let adapter, rpc
  fake(t, () => 'unsupported')
  registerAgy({ connection: { rpc: { handle(_, fn) { rpc = fn } } },
    llm: { registerAdapter(_, value) { adapter = value } }, on() {}, effect() {}, emit() {},
  }, { LlmAdapter: class {} }, { discoverAgy }, () => 'native')
  const request = action => rpc('agy', { action }, null, { principal: { kind: 'owner' } })
  assert.equal(await rpc('native', { action: 'status' }), 'native')
  assert.deepEqual(await adapter.listModels('deck-agy'), [])
  assert.equal(cp.spawn.mock.callCount(), 0)
  assert.equal((await request('status')).value.scanning, true)
  assert.equal((await request('refresh')).value.reason, 'unsupported')
  assert.equal(cp.spawn.mock.callCount(), 2)
})

test('missing CLI is unavailable without spawning', async t => {
  t.mock.method(fs, 'realpathSync', () => { throw Error() })
  const spawn = t.mock.method(cp, 'spawn', () => { throw Error() })
  assert.deepEqual(await discoverAgy(), { platform: process.platform, arch: process.arch,
    cliVersion: null, sandbox: '--sandbox', available: false, models: [], reason: 'unavailable' })
  assert.equal(spawn.mock.callCount(), 0)
})

test('discovery excludes account details', async t => {
  const buckets = [{ window: 'weekly', remaining_fraction: 0.75 }]
  fake(t, ([cmd]) => ({ login: 'Signed in as demo@example.test (Test Mode).', '--version': '1.6.4', models: 'test-model\tTest', usage: JSON.stringify({
    status: 'SUCCESS', command: { data: { description: prompt, groups: [{ name: 'Gemini Models', buckets }] } },
  }) })[cmd])
  const parts = []
  const d = await discoverAgy({ onPartial: p => parts.push([cp.spawn.mock.callCount(), p]) })
  assert.deepEqual(parts, [[2, { cliVersion: '1.6.4', email: d.email, signedOut: false }],
    [4, { models: d.models, quota: d.quota }]])
  assert.equal(cp.spawn.mock.callCount(), 5)
  assert.equal(d.email, 'demo@example.test')
  assert.equal(d.models[0].id, model)
  assert.equal(d.quota, 'Gemini weekly 剩余 75%')
  assert.ok(!JSON.stringify(d).includes(prompt))
})

test('abort stops both pending probes without starting more', async t => {
  fake(t, () => undefined)
  const controller = new AbortController()
  const timer = t.mock.method(globalThis, 'setTimeout')
  const pending = discoverAgy({ signal: controller.signal })
  controller.abort()
  assert.deepEqual(timer.mock.calls.slice(0, 2).map(c => c.arguments[1]), [20000, 20000])
  assert.equal((await pending).reason, 'aborted')
  assert.equal(cp.spawn.mock.callCount(), 2)
  for (const { result } of cp.spawn.mock.calls) assert.ok(result.stdout.destroyed)
})

test('unsupported version cancels pending login', { timeout: 2000 }, async t => {
  fake(t, ([cmd]) => cmd === '--version' ? 'invalid' : undefined)
  assert.equal((await discoverAgy()).reason, 'unsupported')
  assert.equal(cp.spawn.mock.callCount(), 2)
  assert.ok(cp.spawn.mock.calls[1].result.stdout.destroyed)
})

test('identity checks bracket parallel models and usage', async t => {
  let logins, initial
  fake(t, ([cmd]) => {
    initial ??= cp.spawn.mock.callCount()
    return cmd === 'login' ? logins.shift() : ({ '--version': '1.2.3', models: 'test-model\tTest', usage: '{}' })[cmd]
  })
  const a = 'Signed in as a@example.test'
  for (const [after, reason] of [['Signed out', null], ['Signed in as b@example.test', 'identity_changed']]) {
    logins = [a, after]
    const result = await discoverAgy()
    assert.equal(initial, 2)
    assert.deepEqual(cp.spawn.mock.calls.map(call => call.arguments[1].join(' ')),
      ['--version', 'login --status', 'models', 'usage --json', 'login --status'])
    if (reason) assert.deepEqual(result.models, [])
    assert.equal(result.reason, reason)
    if (!reason) assert.equal(result.signedOut, true)
    assert.equal(cp.spawn.mock.callCount(), 5)
    cp.spawn.mock.resetCalls()
  }
})

test('discovery retries only an inconclusive identity probe once per side', async t => {
  const a = 'Signed in as a@example.test'
  let statuses, controller
  fake(t, ([cmd]) => {
    if (cmd !== 'login') return ({ '--version': '1.2.3', models: 'test-model\tTest', usage: '{}' })[cmd]
    const status = statuses.shift()
    if (status === 'abort') controller.abort()
    return status ?? null
  })
  for (const [sequence, reason, count] of [
    [[a, null, a], null, 6],
    [['?', a, '?', a], null, 7],
    [[null, '?'], 'identity_unknown', 3],
    [[a, null, null], 'identity_unknown', 6],
    [[a, '?', 'Signed in as b@example.test'], 'identity_changed', 6],
    [[a, 'abort'], 'aborted', 5],
  ]) {
    statuses = sequence
    controller = new AbortController()
    const result = await discoverAgy({ signal: controller.signal })
    assert.equal(result.reason, reason)
    assert.equal(result.models.length, reason ? 0 : 1)
    const calls = cp.spawn.mock.calls.map(call => call.arguments[1][0])
    assert.equal(calls.length, count)
    assert.deepEqual(calls.filter(cmd => cmd === 'models' || cmd === 'usage'), count === 3 ? [] : ['models', 'usage'])
    cp.spawn.mock.resetCalls()
  }
})

function acp(t, scenario) {
  const requests = [], replies = []
  t.mock.method(fs, 'realpathSync', x => x)
  t.mock.method(fs, 'lstatSync', () => ({ isFile: () => true }))
  t.mock.method(cp, 'spawn', (file, args, opts) => {
    assert.deepEqual(args, ['acp', '--stdio', '--sandbox', '--include-default-customizations=false'])
    assert.equal(opts.shell, false)
    const child = Object.assign(new EventEmitter(), { stdin: new PassThrough(), stdout: new PassThrough() })
    child.kill = () => queueMicrotask(() => child.emit('close', 1))
    child.stdin.on('end', () => queueMicrotask(() => child.emit('close', 0)))
    const push = frame => {
      const line = JSON.stringify({ jsonrpc: '2.0', ...frame }) + '\n'
      child.stdout.write(line.slice(0, 5)); child.stdout.write(line.slice(5))
    }
    child.stdin.on('data', buf => setImmediate(() => {
      const msg = JSON.parse(String(buf))
      if (msg.method) requests.push(msg); else replies.push(msg)
      const result = value => push({ id: msg.id, result: value })
      if (scenario.fail && msg.method === scenario.fail) return push({ id: msg.id, error: { code: -1, message: prompt } })
      if (scenario.version && msg.method === 'initialize') return result({ protocolVersion: scenario.version })
      if (msg.method === 'initialize') return result({ protocolVersion: 1, agentCapabilities: { sessionCapabilities: { resume: {} } } })
      if (msg.method === 'session/new' || msg.method === 'session/resume') {
        if (scenario.resumeError) return push({ id: msg.id, error: { code: -1 } })
        return result({ sessionId: scenario.id || conversation_id, models: { availableModels: [{modelId: model}] },
          modes: { availableModes: [{id: 'plan'}, {id:'default'}] } })
      }
      if (msg.method === 'session/set_mode' || msg.method === 'session/set_model') return result({})
      const update = (sessionUpdate, text, sessionId = conversation_id) => push({ method: 'session/update',
        params: { sessionId, update: { sessionUpdate, content: { type: 'text', text } } } })
      const end = () => push({ id: 5, result: { stopReason: 'end_turn' } })
      scenario({ msg, push, update, end, child })
    }))
    return child
  })
  return {requests, replies}
}
const permission = options => ({ method: 'session/request_permission', id: 42, params: { sessionId: conversation_id, options } })
const reject = { kind: 'reject_once', optionId: 'no' }
const allow = { kind: 'allow_once', optionId: 'yes' }
test('progress counts permission and updates once without exposing payloads', async t => {
  const events = []
  acp(t, ({ msg, push, update, end }) => {
    const toolCall = { toolCallId: 'private', rawInput: { prompt } }
    if (msg.method) {
      const p = permission([allow, reject])
      p.params.toolCall = toolCall
      return push(p)
    }
    for (const status of ['in_progress', 'completed', 'completed']) {
      push({ method: 'session/update', params: { sessionId: conversation_id,
        update: { sessionUpdate: 'tool_call_update', ...toolCall, status } } })
    }
    update('agent_message_chunk', 'ok')
    end()
  })
  await runAgyTurn({ model, prompt, cwd: process.cwd(), requestPermission: () => true,
    onProgress: (...args) => events.push(args) })
  assert.deepEqual(events, [['generating', 0], ['tool', 1], ['generating', 1]])
})
for (const decision of [true, false, 'duplicate', 'error']) test(`workspace: ${decision}`, async t => {
  const cwd = process.cwd(), options = [allow, reject]
  const rm = t.mock.method(fs.promises, 'rm', async () => {})
  if (decision === 'duplicate') options.push(allow)
  const {requests, replies} = acp(t, ({msg, push, update, end}) => {
    if (!msg.method) return end()
    push(permission(options))
    update('agent_thought_chunk', 'private')
    update('agent_message_chunk', 'ok')
  })
  const result = await runAgyTurn({ model, prompt, cwd, conversationId: decision === true ? conversation_id : undefined,
    async requestPermission() {
      if (decision === 'error') throw Error()
      return decision !== false
    } })
  assert.equal(result.text, 'ok')
  assert.equal(cp.spawn.mock.calls[0].arguments[2].cwd, cwd)
  assert.equal(requests[1].params.cwd, cwd)
  const [listing] = requests[1].params.mcpServers
  assert.equal(listing.command, process.execPath)
  assert.ok(listing.args[0].endsWith('agy-list.js'))
  assert.equal(listing.args[1], cwd)
  assert.equal(requests[2].params.modeId, 'default')
  assert.equal(replies[0].result.outcome.optionId, decision === true ? 'yes' : 'no')
  assert.equal(rm.mock.callCount(), 0)
})
for (const deny of [true,false]) test(`ACP: refuse and keep reading without replay, reject_once=${deny}`, async t => {
  const {requests, replies} = acp(t, ({msg,push,update,end}) => {
    if (msg.method === 'session/prompt') {
      update('agent_thought_chunk', 'PRIVATE'); update('tool_call', 'PRIVATE')
      push(permission([{kind:'allow_once',optionId:'yes'}, ...(deny ? [reject] : [])]))
    } else { update('agent_message_chunk', '你'); update('agent_message_chunk', '好'); end() }
  })
  const deltas = [], ids = []
  const r = await runAgyTurn({ model, prompt, conversationId: conversation_id, onInit: v => ids.push(v), onDelta: d => deltas.push(d) })
  assert.deepEqual(r, {conversationId: conversation_id, text:'你好'})
  assert.deepEqual(deltas, ['你','好']); assert.deepEqual(ids, [conversation_id])
  assert.deepEqual(requests.map(q=>q.method), ['initialize','session/resume','session/set_mode','session/set_model','session/prompt'])
  assert.equal(requests[1].params.sessionId, conversation_id)
  assert.deepEqual(requests[1].params.mcpServers, [])
  assert.equal(requests[2].params.modeId, 'plan'); assert.equal(requests[3].params.modelId, model)
  assert.equal(requests[4].params.prompt.length, 1); assert.ok(requests[4].params.prompt[0].text.endsWith(prompt))
  assert.deepEqual(replies.map(q=>q.result.outcome), [deny ? {outcome:'selected',optionId:'no'} : {outcome:'cancelled'}])
  assert.equal(cp.spawn.mock.callCount(), 1); assert.equal(fs.existsSync(requests[1].params.cwd), false)
})
test('ACP: no terminal or filesystem access', async t => {
  const {replies} = acp(t, ({msg,push,update,end}) => {
    if (msg.method) return push({method:'fs/read_text_file',id:99,params:{sessionId:conversation_id}})
    update('agent_message_chunk','OK');end()
  })
  await runAgyTurn({model,prompt}); assert.equal(replies[0].error.code,-32601)
})
for (const [name, code, action] of [
  ['malformed', 'protocol_error', ({child}) => child.stdout.write('PRIVATE\n')],
  ['permission denied, empty', 'tool_required', ({msg,push,end}) => msg.method ? push(permission([reject])) : end()],
  ['wrong ID', 'protocol_error', ({update}) => update('agent_message_chunk','PRIVATE','other')],
  ['empty', 'protocol_error', ({end}) => end()],
  ['error', 'generation_failed', ({push}) => push({id:5,error:{code:-1,message:prompt}})],
  ['internal', 'generation_internal', ({push}) => push({id:5,error:{code:13,message:prompt}})],
  ['ID mismatch', 'protocol_error', ({push}) => push({id:4,result:{}})],
  ['cross-thread permission', 'protocol_error', ({push}) => push({...permission([reject]),params:{sessionId:'other'}})],
  ['cancelled', 'generation_failed', ({push}) => push({id:5,result:{stopReason:'cancelled'}})],
]) test(`ACP: ${name}, no retry`, async t => {
  const {requests} = acp(t, action)
  await assert.rejects(runAgyTurn({model,prompt}), {code,message:code})
  assert.equal(requests.filter(q=>q.method==='session/prompt').length,1)
  assert.equal(cp.spawn.mock.callCount(),1)
})
for (const opt of [{resumeError:true},{id:'11111111-2222-3333-4444-666666666666'}]) test('ACP: no fallback when resume fails '+Object.keys(opt)[0], async t => {
  const {requests} = acp(t,Object.assign(()=>assert.fail('prompt sent'),opt))
  await assert.rejects(runAgyTurn({model,prompt,conversationId:conversation_id}),{code:opt.resumeError?'resume_failed':'protocol_error'})
  assert.deepEqual(requests.map(r=>r.method),['initialize','session/resume'])
})
for (const mode of ['parallel', 'hard limit', 'abort', 'close']) test(`approval timer: ${mode}`, async t => {
  let now = 0
  const timers = new Map(), decisions = [], ac = new AbortController()
  t.mock.method(performance, 'now', () => now)
  t.mock.method(globalThis, 'setTimeout', (fn, ms) => {
    const handle = { fn }
    timers.set(handle, now + ms)
    return handle
  })
  t.mock.method(globalThis, 'clearTimeout', handle => timers.delete(handle))
  function advance(ms) {
    now += ms
    for (const [handle, due] of timers) if (due <= now) handle.fn()
  }
  const ready = Promise.withResolvers()
  acp(t, ({ msg, push, child }) => {
    if (!msg.method) return
    advance(25000)
    push(permission([allow, reject]))
    if (mode === 'parallel') push({ ...permission([allow, reject]), id: 43 })
    ready.resolve(child)
  })
  const turn = runAgyTurn({ model, prompt, cwd: process.cwd(), signal: ac.signal,
    requestPermission: () => new Promise(resolve => decisions.push(resolve)) })
  const child = await ready.promise
  assert.deepEqual([...timers.values()], [720000])
  if (mode === 'parallel') {
    advance(140000)
    decisions.shift()(true)
    await Promise.resolve()
    assert.equal(timers.size, 1)
    advance(40000)
    decisions.shift()(false)
    await Promise.resolve()
    assert.deepEqual([...timers.values()], [720000, now + 100000])
    advance(100000)
  } else if (mode === 'abort') ac.abort()
  else if (mode === 'close') child.emit('close', 1)
  else advance(695000)
  await assert.rejects(turn, { code: mode === 'abort' ? 'aborted' : mode === 'close' ? 'cli_error' : 'timeout' })
  decisions.forEach(resolve => resolve(true))
  await Promise.resolve()
  assert.equal(timers.size, 0)
})

for (const [fail, code] of [['initialize','initialize_failed'], ['session/new','session_new_failed'],
  ['session/set_mode','mode_failed'], ['session/set_model','model_failed'], [null,'protocol_version']]) {
  test(`ACP: ${code}`, async t => {
    const { requests } = acp(t, { fail, version: fail ? undefined : 2 })
    await assert.rejects(runAgyTurn({ model, prompt }), { code, message: code })
    assert.equal(requests.at(-1).method, fail || 'initialize')
    assert.equal(cp.spawn.mock.callCount(), 1)
  })
}
test('probe suggestion only for available exact IDs', async t => {
  const { requests } = acp(t, ({ update, end }) => { update('agent_message_chunk', 'ok'); end() })
  for (const delegationTargets of [['codex','PRIVATE','codex'], ['PRIVATE'], 'codex', ['builtin']]) {
    await runAgyTurn({ model, prompt, delegationTargets, history: 'PRIVATE' })
    const text = requests.at(-1).params.prompt[0].text
    assert.equal(requests.at(-5).params.clientInfo.version, JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version)
    assert.doesNotMatch(text, /PRIVATE/)
    assert.match(text, /不得捏造任何 DSH 回执/)
    if (!Array.isArray(delegationTargets) || delegationTargets[0] === 'PRIVATE') assert.doesNotMatch(text, /dsh-probe/)
    else {
      assert.ok(text.includes(`<dsh-probe>{"target":"${delegationTargets[0]}"}</dsh-probe>`))
      assert.match(text, /再次点名确认/)
    }
  }
})
test('abort closes child', async t => {
  const ac = new AbortController()
  acp(t, () => ac.abort())
  await assert.rejects(runAgyTurn({ model, prompt, signal: ac.signal }), { code: 'aborted' })
})

test('rejects command expansion before launch', async () => {
  for (const input of [' /run', 'test\n@file', '$skill', '!cmd']) {
    await assert.rejects(runAgyTurn({ model, prompt: input }), { code: 'invalid_input' })
  }
})
