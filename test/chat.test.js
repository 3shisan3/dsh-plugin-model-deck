import test from 'node:test'
import assert from 'node:assert/strict'
import { streamChat } from '../host/chat.js'

const route = { baseUrl: 'https://example.invalid/api/v1/', model: 'org/group/model:latest' }
const options = { provider: 'deck', model: 'local-id', messages: [] }
const data = frame => 'data: ' + JSON.stringify(frame) + '\n\n'
const chunk = (delta, finish_reason = null) => data({ choices: [{ index: 0, delta, finish_reason }] })
const done = 'data: [DONE]\n\n'
const answer = chunk({ content: 'yes' }, 'stop') + done
const text = text => ({ type: 'text', text })
const call = (index, id, name, args) => ({ index, id, type: 'function', function: { name, arguments: args } })

async function collect(body, request = options, overrides = {}) {
  const fetchImpl = () => new Response(body)
  const events = []
  for await (const event of streamChat(request, { ...route, fetchImpl, ...overrides })) events.push(event)
  assert.equal(events.filter(e => e.type === 'finish').length, 1)
  assert.equal(events.at(-1).type, 'finish')
  return events
}

test('projects DSH options to a minimal wire request and preserves the original model ID', async () => {
  const tool = { name: 'lookup', description: 'Find', parameters: { type: 'object' } }
  const request = { ...options, system: 'first', temperature: 0, maxTokens: 42, stop: ['end'],
    sessionId: 'private', tools: [{ ...tool, deferLoading: true }], messages: [
      { role: 'system', content: [text('next')] },
      { role: 'developer', content: [text('context')] },
      { role: 'user', content: [text('a'), text('b')] },
    ] }
  let url, init
  const fetchImpl = (target, config) => { url = target; init = config; return new Response(answer) }
  const events = await collect(null, request, { key: 'fixture', fetchImpl })
  assert.equal(events.at(-1).reason.kind, 'stop')
  assert.equal(url, 'https://example.invalid/api/v1/chat/completions')
  assert.equal(init.method, 'POST')
  assert.equal(init.redirect, 'error')
  assert.equal(init.headers.Authorization, 'Bearer fixture')
  assert.deepEqual(JSON.parse(init.body), {
    model: route.model, stream: true, stream_options: { include_usage: true },
    temperature: 0, max_tokens: 42, stop: ['end'], tools: [{ type: 'function', function: tool }],
    messages: [{ role: 'system', content: 'first' }, { role: 'system', content: 'next' },
      { role: 'system', content: 'context' }, { role: 'user', content: 'a\nb' }],
  })
})

test('handles split UTF-8, CRLF, multiline SSE and disjoint token counts', async () => {
  const source = ': keepalive\n\n' + chunk({ reasoning_content: '想' }) + chunk({ content: '好' }) +
    chunk({ content: '🙂' }, 'stop') + data({ choices: [], usage: { prompt_tokens: 11, completion_tokens: 5,
      prompt_tokens_details: { cached_tokens: 7 }, completion_tokens_details: { reasoning_tokens: 2 } } }) + done
  const bytes = new TextEncoder().encode(source.replace('data: {', 'data: {\ndata: ').replaceAll('\n', '\r\n'))
  const body = new ReadableStream({ start(c) {
    for (const byte of bytes) c.enqueue(Uint8Array.of(byte))
    c.close()
  } })
  assert.deepEqual(await collect(body), [
    { type: 'block-start', index: 0, blockType: 'reasoning' },
    { type: 'reasoning-delta', index: 0, text: '想' },
    { type: 'block-start', index: 1, blockType: 'text' },
    { type: 'text-delta', index: 1, text: '好' },
    { type: 'text-delta', index: 1, text: '🙂' },
    { type: 'block-end', index: 0, block: { type: 'reasoning', text: '想' } },
    { type: 'block-end', index: 1, block: text('好🙂') },
    { type: 'usage', usage: { inputTokens: 4, cacheReadTokens: 7, outputTokens: 5, reasoningTokens: 2, totalTokens: 16 } },
    { type: 'finish', reason: { kind: 'stop' } },
  ])
})

test('interleaved tool calls yield raw arguments and replay with matching tool results', async () => {
  const body = chunk({ reasoning: 'plan' }) + chunk({ tool_calls: [
    call(0, 'a', 'look', '{"n":'), call(1, 'b', 'list', '{'),
  ] }) + chunk({ tool_calls: [call(1, undefined, undefined, '}'), call(0, undefined, 'up', ' 1}')] }, 'tool_calls') + done
  const events = await collect(body)
  assert.equal(events.at(-1).reason.kind, 'tool-calls')
  assert.deepEqual(events.filter(e => e.type === 'tool-call-delta').map(e => [e.index, e.id, e.argumentsDelta]),
    [[1, 'a', '{"n":'], [2, 'b', '{'], [2, 'b', '}'], [1, 'a', ' 1}']])
  const content = events.filter(e => e.type === 'block-end').map(e => e.block)
  const assistant = { role: 'assistant', content, source: { provider: options.provider, model: options.model } }
  const messages = [assistant, ...['a', 'b'].map(toolCallId => ({ role: 'tool', toolCallId, content: [text('ok')] }))]
  let wire
  const fetchImpl = (_, init) => { wire = JSON.parse(init.body).messages; return new Response(answer) }
  await collect(null, { ...options, messages }, { fetchImpl })
  assert.deepEqual(wire, [
    { role: 'assistant', content: null, reasoning_content: 'plan', tool_calls: [
      { id: 'a', type: 'function', function: { name: 'lookup', arguments: '{"n": 1}' } },
      { id: 'b', type: 'function', function: { name: 'list', arguments: '{}' } },
    ] },
    { role: 'tool', tool_call_id: 'a', content: 'ok' }, { role: 'tool', tool_call_id: 'b', content: 'ok' },
  ])
  await collect(null, { ...options, model: 'other', messages }, { fetchImpl })
  assert.equal(wire[0].reasoning_content, undefined)
})

test('accepts a complete final marker at EOF but not a partial marker', async () => {
  const content = chunk({ content: 'ok' }, 'stop')
  for (const suffix of ['', '\n']) {
    const events = await collect(content + 'data: [DONE]' + suffix)
    assert.equal(events.at(-1).reason.kind, 'stop')
  }
  const truncated = await collect(content + 'data: [DONE')
  assert.equal(truncated.at(-1).reason.failure.code, 'STREAM_CLOSED')
})

test('requires a finish reason and terminator before closing blocks', async () => {
  for (const body of [chunk({ content: 'partial' }) + done, chunk({ content: 'partial' }, 'stop'), '',
    chunk({ tool_calls: [call(0, 'a', 'run', '{}')] }, 'tool_calls')]) {
    const events = await collect(body)
    assert.equal(events.at(-1).reason.failure.code, 'STREAM_CLOSED')
    assert.ok(!events.some(e => e.type === 'block-end'))
  }
})

test('rejects invalid or ambiguous calls, differentiates length limits', async () => {
  for (const calls of [[], [call(0, 'a', 'run', '[')], [call(0, 'a', 'run', 'null')],
    [call(0, 'a', 'run', '{}'), call(1, 'a', 'run', '{}')], [call(0, '', 'run', '{}')]]) {
    const events = await collect(chunk({ tool_calls: calls }, 'tool_calls') + done)
    assert.equal(events.at(-1).reason.kind, 'error')
    assert.ok(!events.some(e => e.type === 'block-end'))
  }
  const events = await collect(chunk({ tool_calls: [call(0, 'a', 'run', '{')] }, 'length') + done)
  assert.equal(events.at(-1).reason.kind, 'max-tokens')
})

test('allows cleartext only on loopback and rejects credentials and redirects', async () => {
  let requests = 0
  const fetchImpl = () => { requests++; return new Response(answer) }
  for (const baseUrl of ['http://example.invalid', 'http://127.0.0.1.invalid/v1', 'https://user@example.invalid',
    'file:///v1', 'https://example.invalid/v1/chat/completions', 'https://example.invalid/?query']) {
    const events = await collect(null, options, { baseUrl, fetchImpl })
    assert.equal(events.at(-1).reason.failure.code, 'INVALID_CONFIG')
  }
  assert.equal(requests, 0)
  for (const baseUrl of ['http://127.0.0.1/v1', 'http://[::1]/api', 'http://localhost:1234']) {
    const events = await collect(null, options, { baseUrl, fetchImpl })
    assert.equal(events.at(-1).reason.kind, 'stop')
  }
  assert.equal(requests, 3)
  const events = await collect(null, options, { fetchImpl: () => Response.redirect('https://example.invalid', 307) })
  assert.equal(events.at(-1).reason.failure.status, 307)
})

test('transport, HTTP, SSE and parsing failures never expose raw diagnostics', async () => {
  for (const fetchImpl of [() => { throw new Error('sensitive') },
    () => new Response('sensitive', { status: 401, statusText: 'sensitive' }),
    () => new Response(data({ error: { message: 'sensitive' } })),
    () => new Response('data: sensitive\n\n'),
    () => new Response(new ReadableStream({ start(c) { c.error(new Error('sensitive')) } }))]) {
    const events = await collect(null, options, { fetchImpl })
    assert.equal(events.at(-1).reason.kind, 'error')
    assert.doesNotMatch(JSON.stringify(events), /sensitive/)
  }
})

test('cancels before dispatch, during pending reads and on early consumer exit', async () => {
  let fetched = false
  const events = await collect(null, { ...options, signal: AbortSignal.abort('sensitive') }, {
    fetchImpl() { fetched = true },
  })
  assert.equal(fetched, false)
  assert.equal(events[0].reason.kind, 'aborted')
  for (const earlyExit of [false, true]) {
    const control = new AbortController()
    let cancelled = false
    const body = new ReadableStream({
      start(c) { c.enqueue(new TextEncoder().encode(chunk({ content: 'partial' }))) },
      cancel() { cancelled = true },
    })
    const stream = streamChat({ ...options, signal: new AbortController().signal }, {
      ...route, signal: control.signal, fetchImpl: () => new Response(body),
    })
    assert.equal((await stream.next()).value.type, 'block-start')
    assert.equal((await stream.next()).value.type, 'text-delta')
    if (earlyExit) await stream.return()
    else {
      const pending = stream.next()
      setImmediate(() => control.abort('sensitive'))
      const { value } = await pending
      assert.equal(value.reason.kind, 'aborted')
      assert.doesNotMatch(JSON.stringify(value), /sensitive/)
    }
    assert.ok(cancelled)
    assert.equal(body.locked, false)
  }
})

test('bounds both individual SSE events and overall response bytes', async () => {
  for (const body of ['data: ' + 'x'.repeat(1024 * 1024), new Uint8Array(16 * 1024 * 1024 + 1)]) {
    const events = await collect(body)
    assert.equal(events.at(-1).reason.failure.code, 'INVALID_RESPONSE')
  }
})
