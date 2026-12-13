import assert from 'node:assert/strict'
import test from 'node:test'
import { streamCodex } from '../host/codex-turn.js'

const text = text => ({ type: 'text', text })
const input = { model: 'model-id', messages: [{ role: 'user', content: [text('问题')] }] }
const event = (method, params) => ({ method, params: { threadId: 't', turnId: 'u', ...params } })
const delta = (delta, itemId = 'a') => event('item/agentMessage/delta', { delta, itemId })
const agent = (text, id = 'a') => ({ type: 'agentMessage', id, text })
const final = item => event('item/completed', { item })
const done = (status = 'completed', items = []) => ({
  method: 'turn/completed', params: { threadId: 't', turn: { id: 'u', status, items } },
})
const tool = { name: 'shell', description: 'DSH tool', parameters: { type: 'object' } }
const request = params => ({ ...event('item/tool/call', { callId: 'c', arguments: {}, ...params }), id: 0 })

function fake(events, thread = {}) {
  return {
    cwd: 'isolated', events, calls: [], closed: 0,
    async call(method, params) {
      this.calls.push({ method, params })
      if (method === 'thread/start') return { thread: { id: 't' }, ...thread }
      if (method === 'turn/start') return { turn: { id: 'u' } }
      throw new Error('unexpected method')
    },
    async close() { this.closed++ },
  }
}

async function run(rpc, options = input, signal) {
  const chunks = []
  for await (const chunk of streamCodex(options, { open: async () => rpc, signal })) chunks.push(chunk)
  assert.equal(rpc.closed, 1)
  assert.equal(chunks.filter(c => c.type === 'finish').length, 1)
  assert.equal(chunks.at(-1).type, 'finish')
  return { chunks, reason: chunks.at(-1).reason, blocks: chunks.filter(c => c.type === 'block-end').map(c => c.block) }
}

test('isolates a fresh thread and maps only visible text, calls and results', async () => {
  const rpc = fake([final(agent('答')), done()])
  const { reason } = await run(rpc, {
    ...input, reasoningEffort: 'high', system: 'first',
    messages: [
      { role: 'system', content: [text('second')] }, { role: 'developer', content: [text('third')] },
      ...input.messages,
      { role: 'assistant', content: [text('checking'), { type: 'reasoning', text: 'private' },
        { type: 'tool-call', id: 'old', name: 'lookup', arguments: '{}' }] },
      { role: 'tool', toolCallId: 'old', isError: true, content: [text('untrusted'), { type: 'file', attachment: 'private' }] },
    ],
  })
  assert.equal(reason.kind, 'stop')
  assert.deepEqual(rpc.calls.map(c => c.method), ['thread/start', 'turn/start'])
  const [thread, turn] = rpc.calls.map(c => c.params)
  for (const params of [thread, turn]) {
    assert.equal(params.model, input.model)
    assert.equal(params.cwd, rpc.cwd)
    assert.equal(params.approvalPolicy, 'never')
    assert.deepEqual(params.environments, [])
  }
  assert.equal(thread.ephemeral, true)
  assert.equal(thread.sandbox, 'read-only')
  assert.deepEqual(thread.config.mcp_servers, {})
  assert.equal(thread.config.features.shell_tool, false)
  assert.equal(thread.config.features.unified_exec, false)
  assert.equal(thread.dynamicTools, undefined)
  assert.match(thread.baseInstructions, /first.*second.*third/s)
  assert.doesNotMatch(thread.baseInstructions, /untrusted/)
  assert.equal(turn.threadId, 't')
  assert.equal(turn.effort, 'high')
  assert.equal(turn.sandboxPolicy.type, 'readOnly')
  assert.equal(turn.sandboxPolicy.networkAccess, false)
  assert.deepEqual(turn.sandboxPolicy.access.readableRoots, [rpc.cwd])
  assert.doesNotMatch(JSON.stringify(rpc.calls), /private/)
  const records = turn.input[0].text.split('\n').map(line => JSON.parse(line))
  assert.deepEqual(records.map(r => r.role), ['user', 'assistant', 'tool'])
  assert.equal(records[1].content[1].name, 'lookup')
  assert.equal(records[2].toolCallId, 'old')
  assert.equal(records[2].isError, true)
})

test('streams only the matching answer, deduplicating repeated final snapshots', async () => {
  const rpc = fake([
    event('item/agentMessage/delta', { threadId: 'other', itemId: 'a', delta: 'skip' }),
    event('error', { turnId: 'other' }), event('error', { willRetry: true }),
    event('item/started', { item: { ...agent('', 'x'), phase: 'commentary' } }), delta('skip', 'x'),
    delta('你'), delta('好'), final(agent('你好！')), delta('skip'), final(agent('你好！')),
    done('completed', [agent('你好！'), agent('end', 'b')]),
  ])
  const { chunks, blocks, reason } = await run(rpc)
  assert.deepEqual(chunks.filter(c => c.type === 'text-delta').map(c => c.text), ['你', '好', '！', 'end'])
  assert.deepEqual(blocks, [text('你好！'), text('end')])
  assert.deepEqual(reason, { kind: 'stop' })
})

test('block-end is authoritative; delta-only items are flushed', async () => {
  const { blocks, reason } = await run(fake([delta('draft'), final(agent('answer')), delta('second', 'b'), done()]))
  assert.deepEqual(blocks, [text('answer'), text('second')])
  assert.equal(reason.kind, 'stop')
})

test('hands off the first registered dynamic call to DSH without execution or continuation', async () => {
  const rpc = fake((async function* () {
    const spec = rpc.calls[0].params.dynamicTools[0]
    yield delta('prefix')
    yield request({ tool: spec.name, arguments: { a: 1 } })
    yield delta('never')
  })())
  const { reason, blocks, chunks } = await run(rpc, { ...input, tools: [tool] })
  const spec = rpc.calls[0].params.dynamicTools[0]
  assert.notEqual(spec.name, tool.name)
  assert.deepEqual(spec.inputSchema, tool.parameters)
  assert.deepEqual(blocks, [text('prefix'), { type: 'tool-call', name: 'shell', id: 'c', arguments: '{"a":1}' }])
  assert.equal(chunks.find(c => c.type === 'tool-call-delta').index, 1)
  assert.equal(reason.kind, 'tool-calls')
  assert.equal(rpc.calls.length, 2)
})

test('invalid dynamic declarations can fall back to text without relaxing isolation', async () => {
  const rpc = fake([final(agent('ok')), done()])
  const call = rpc.call.bind(rpc)
  rpc.call = async (method, params) => {
    const result = await call(method, params)
    if (params.dynamicTools) throw Object.assign(new Error(), { code: -32602 })
    return result
  }
  const { reason } = await run(rpc, { ...input, tools: [tool] })
  const { dynamicTools, ...expected } = rpc.calls[0].params
  assert.equal(dynamicTools.length, 1)
  assert.deepEqual(rpc.calls[1].params, expected)
  assert.equal(reason.kind, 'stop')
})

for (const [label, events, code] of [
  ['empty', [done()], 'EMPTY_RESPONSE'],
  ['truncated', [delta('unfinished')], 'STREAM_CLOSED'],
  ['failed', [delta('partial'), done('failed')], 'SERVER'],
  ['interrupted', [done('interrupted')], 'ABORTED'],
  ['error', [event('error', { error: { message: 'private' }, willRetry: false })], 'SERVER'],
  ['unknown tool', [request({ tool: 'unknown' })], 'INVALID_TOOL_ARGUMENTS'],
  ['command', [event('item/started', { item: { type: 'commandExecution' } })], 'INVALID_RESPONSE'],
  ['MCP', [final({ type: 'mcpToolCall' })], 'INVALID_RESPONSE'],
]) {
  test(`fails closed: ${label}`, async () => {
    const { reason, chunks } = await run(fake(events))
    assert.equal(reason.kind, code === 'ABORTED' ? 'aborted' : 'error')
    assert.equal(reason.failure.code, code)
    assert.doesNotMatch(JSON.stringify(chunks), /private/)
  })
}

test('refuses a policy downgrade before sending user input', async () => {
  const rpc = fake([], { sandbox: { type: 'workspaceWrite' } })
  const { reason } = await run(rpc)
  assert.equal(reason.failure.code, 'INVALID_CONFIG')
  assert.equal(rpc.calls.length, 1)
})

test('RPC errors are sanitized, cleanup cannot suppress finish', async () => {
  const rpc = fake([])
  rpc.call = async () => { throw new Error('private') }
  rpc.close = async () => { rpc.closed++; throw new Error('private') }
  const { reason } = await run(rpc)
  assert.equal(reason.failure.code, 'TRANSPORT')
  assert.doesNotMatch(reason.failure.message, /private/)
})

test('cancel before opening, while streaming, and on early consumer return', async () => {
  let opened = false
  const before = streamCodex(input, { signal: AbortSignal.abort(), open() { opened = true } })
  assert.equal((await before.next()).value.reason.kind, 'aborted')
  assert.equal(opened, false)
  const controller = new AbortController()
  const rpc = fake((async function* () { yield delta('partial'); controller.abort(); yield done() })())
  const { reason, blocks } = await run(rpc, input, controller.signal)
  assert.equal(reason.kind, 'aborted')
  assert.deepEqual(blocks, [text('partial')])
  const early = fake([delta('x'), done()])
  const stream = streamCodex(input, { open: async () => early })
  assert.equal((await stream.next()).value.type, 'block-start')
  await stream.return()
  assert.equal(early.closed, 1)
})
