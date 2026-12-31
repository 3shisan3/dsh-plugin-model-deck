import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { registerAgy } from '../host/agy-host.js'

test('PTC never: one-shot bridge, scoped retries and status-only follow-up', async t => {
  // Keep probe directories virtual as well as providers.
  t.mock.method(fs, 'mkdtempSync', prefix => prefix + 'virtual')
  t.mock.method(fs, 'rmSync', () => {})
  syncBuiltinESMExports()
  t.after(() => { t.mock.restoreAll(); syncBuiltinESMExports() })
  const session = { id: 's' }, events = {}, starts = [], prompts = [], store = {}
  let bridge, rpc, turn = 0
  const ctx = {
    sessions: new Map([['s', session]]), workingDirectory: { get: () => process.cwd() },
    credentials: { readRecord: k => store[k], modifyRecord: async (k, f) => { store[k] = await f(store[k]) } },
    llm: { registerAdapter() {} }, connection: { rpc: { handle(_, f) { rpc = f } } },
    on(key, f) { events[key] = f }, effect() {}, emit() {},
    permissionPresets: { current: () => 'danger-full-access' }, approval: { overrideOf: () => 'never' },
    tools: {
      register(def) { bridge = def }, get: name => name === 'run_code',
      registrations: { get: name => ['subagent_codex', 'codebuddy_intl', 'subagent'].includes(name) },
    },
    subagentModelSelection: { defaultRoute: () => ({ provider: 'test', model: 'child' }) },
    subagents: {
      getProvider: name => ({ name, inheritsParentContext: false }),
      startActivation({ provider, agentOptions, prompt }) {
        if (provider === 'spawn') {
          assert.deepEqual(agentOptions, { provider: 'test', model: 'child' })
          assert.equal(prompt[0].text, '只回复 OK，不使用工具或访问项目。')
        }
        starts.push(provider)
        if (turn === 1 && provider === 'codex') throw Object.assign(Error('PRIVATE'), { code: 'ENOENT' })
        const result = turn < 3 && provider === 'codebuddy_intl' ? { stopReason: 'error' }
          : { stopReason: 'completed', output: [{ type: 'text', text: 'OK' }] }
        return { result: Promise.resolve(result), async dispose() {} }
      },
    },
  }
  registerAgy(ctx, { LlmAdapter: class {}, isAgentLoopRequest: r => r.loop }, {
    discoverAgy: () => ({ available: true, email: 'demo@example.test', models: [{ id: 'a', label: 'a' }] }),
    async runAgyTurn({ prompt, onDelta, delegationTargets }) {
      assert.ok(delegationTargets.includes('codex'))
      if (prompt === 'extra') {
        const text = '<dsh-probe>{"target":"codex","extra":1}</dsh-probe>'
        onDelta(text)
        return { conversationId: 'thread', text }
      }
      if (prompt.endsWith('suggest')) {
        const text = '<dsh-probe>{"target":"codex"}</dsh-probe>'
        for (const c of text) onDelta(c)
        return { conversationId: 'thread', text }
      }
      prompts.push(prompt)
      onDelta('status')
      return { conversationId: 'thread', text: 'status' }
    },
  }, () => 'native')
  await rpc('agy', { action: 'status', sessionId: 's', model: 'a' }, null, { principal: { kind: 'owner' } })
  const agent = { session, ctx: { get: key => ctx[key] } }
  ctx.agents = new Map([[agent.id, agent]])
  const modelSelection = { provider: 'deck-agy', model: 'a' }
  async function send(text, expected) {
    const signal = new AbortController().signal
    const user = { role: 'user', source: { kind: 'user', rpcId: String(++turn) }, content: [{ type: 'text', text }] }
    async function stream(step, history) {
      const messages = step === 1 ? history : [{ role: 'user', source: { kind: 'user-approval' } }]
      await events['agent/pre-step']({ signal, step, turn, agent, modelSelection, messages }, () => ({ kind: 'enter', messages }))
      return Array.fromAsync(await events['llm/stream']({ ...modelSelection, signal, sessionId: 's', loop: true, messages: history,
        tools: [{ name: 'run_code' }] }, () => assert.fail('unexpected fallback')))
    }
    const before = starts.length
    const first = await stream(1, [user])
    assert.equal(starts.length, before)
    if (!expected) {
      assert.equal(first.at(-1).reason.kind, 'stop')
      const messages = ['user-approval', 'runtime-context'].map(kind => ({ role: 'user', source: { kind } }))
      const decision = await events['agent/pre-step']({ signal, step: 2, turn, agent, modelSelection, messages },
        () => ({ kind: 'enter', messages }))
      assert.deepEqual(decision.messages, [])
      return first.find(c => c.block).block.text
    }
    assert.equal(first.at(-1).reason.kind, 'tool-calls', JSON.stringify(first))
    const call = first.find(c => c.type === 'block-end').block
    assert.equal(call.name, 'run_code')
    assert.equal(JSON.parse(call.arguments).code, 'inspect(await tools.model_deck_delegate({}))')
    assert.equal(bridge.name, 'model_deck_delegate')
    const exec = { agent, rootCallId: call.id, signal }
    await assert.rejects(bridge.execute({}, { ...exec, agent: { ...agent } }))
    await assert.rejects(bridge.execute({}, { ...exec, rootCallId: 'other' }))
    const reply = await bridge.execute({}, exec)
    await assert.rejects(bridge.execute({}, exec))
    assert.deepEqual(starts.slice(before).sort(), expected.slice().sort(), reply)
    const second = await stream(2, [{ role: 'tool', toolCallId: call.id, content: bridge.output.render({}, reply) }])
    assert.equal(second.at(-1).reason.kind, 'stop', JSON.stringify(second))
    assert.deepEqual(second.filter(c => c.block).map(c => c.block), [{ type: 'text', text: reply }])
    assert.equal(starts.length, before + expected.length)
    assert.deepEqual(prompts, [])
    assert.doesNotMatch(reply, /PRIVATE/)
    return reply
  }
  const both = ['codex', 'codebuddy_intl']
  const first = await send('实测调用 codex 和 codebuddy', both)
  assert.match(first, /start_ENOENT/)
  assert.match(first, /stop_error/)
  assert.match(await send('再次尝试', both), /stop_error/)
  await send('只重试失败的', ['codebuddy_intl'])
  assert.match(await send('测试能否调用本地codex', ['codex']), /Codex：OK/)
  assert.match(await send('再试试', ['codex']), /Codex：OK/)
  assert.match(await send('测试能否调用本地codebuddy', ['codebuddy_intl']), /CodeBuddy 国际版：OK/)
  assert.match(await send('测试调用子智能体协作看看', ['spawn']), /DSH 子智能体：OK/)
  assert.match(await send('再尝试看看', ['spawn']), /DSH 子智能体：OK/)
  await send('测试下你能调哪些子智能体')
  await send('试试外部cli')
  await send('Codex', ['codex'])
  const suggestion = await send('suggest')
  assert.match(suggestion, /确认/)
  assert.doesNotMatch(suggestion, /dsh-probe/)
  await send('Codex', ['codex'])
  await send('测试调用子智能体协作看看', ['spawn'])
  assert.match(await send('状态如何？'), /无 DSH 委派回执/)
  assert.match(await send('extra'), /extra/)
  assert.match(await send('Codex'), /未派发/)
  assert.equal(prompts.length, 1)
  assert.match(prompts[0], /"builtin":"ok"/)
  assert.doesNotMatch(prompts[0], /PRIVATE|codex|再次尝试|只重试失败的|OK|stop_error/)
})
