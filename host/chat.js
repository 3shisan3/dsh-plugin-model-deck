// Wire boundary: never forward DSH session metadata, provider error bodies or raw exceptions.
const STREAM_LIMIT = 16 * 1024 * 1024
const EVENT_LIMIT = 1024 * 1024
const MAX_CALLS = 128

class ChatError extends Error {
  constructor(code, message, status) {
    super(message)
    this.failure = { code, message }
    if (status) this.failure.status = status
  }
}

function malformed() {
  throw new ChatError('MALFORMED_RESPONSE', 'Invalid chat completion stream.')
}

function endpoint(baseUrl) {
  const url = URL.parse(baseUrl)
  const host = url?.hostname
  const local = host === 'localhost' || host === '[::1]' || /^127(?:\.\d{1,3}){3}$/.test(host)
  if (!url || (url.protocol !== 'https:' && !(local && url.protocol === 'http:')) ||
      url.username || url.password || /[?#\\\x00-\x20]/.test(baseUrl) ||
      /\/chat\/completions\/*$/i.test(url.pathname)) {
    throw new ChatError('INVALID_CONFIG', 'Invalid chat base URL.')
  }
  return url.href.replace(/\/+$/, '') + '/chat/completions'
}

function toMessage(message, options) {
  const { role, content, source } = message
  const text = []
  const reasoning = []
  const calls = []
  for (const block of content) {
    if (block.type === 'text') text.push(block.text)
    else if (block.type === 'reasoning') reasoning.push(block.text)
    else if (role === 'assistant' && block.type === 'tool-call') {
      calls.push({ id: block.id, type: 'function', function: { name: block.name, arguments: block.arguments } })
    } else {
      // Text-only routes receive already projected attachments and tool updates.
      throw new ChatError('UNSUPPORTED_CONTENT', 'Unsupported chat message block.')
    }
  }
  const value = text.join('\n')
  if (role === 'tool') return { role, content: value, tool_call_id: message.toolCallId }
  if (!calls.length) return { role: role === 'developer' ? 'system' : role, content: value }
  const result = { role, content: value || null, tool_calls: calls }
  // Some reasoning models require this on the next tool round. Never relay it across routes.
  if (reasoning.length && source && source.provider === options.provider && source.model === options.model) {
    result.reasoning_content = reasoning.join('')
  }
  return result
}

function requestBody(options, model) {
  const messages = options.messages.map(message => toMessage(message, options))
  if (options.system) messages.unshift({ role: 'system', content: options.system })
  const tools = options.tools?.map(({ name, description, parameters }) => ({
    type: 'function', function: { name, description, parameters },
  }))
  return JSON.stringify({
    model, messages, stream: true, stream_options: { include_usage: true },
    tools: tools?.length ? tools : undefined, temperature: options.temperature,
    max_tokens: options.maxTokens, stop: options.stop, reasoning_effort: options.reasoningEffort,
  })
}

function count(value) {
  return Number.isSafeInteger(value) && value >= 0
}

function tokenUsage(raw) {
  const { prompt_tokens: prompt, completion_tokens: output, total_tokens: total } = raw
  if (!count(prompt) || !count(output)) return
  const usage = { inputTokens: prompt, outputTokens: output }
  const cached = raw.prompt_tokens_details?.cached_tokens ?? raw.prompt_cache_hit_tokens
  const reasoning = raw.completion_tokens_details?.reasoning_tokens
  if (count(cached) && cached <= prompt) {
    usage.inputTokens -= cached
    usage.cacheReadTokens = cached
  }
  if (count(reasoning) && reasoning <= output) usage.reasoningTokens = reasoning
  if (count(prompt + output) && (total == null || total === prompt + output)) usage.totalTokens = prompt + output
  return usage
}

function checkSize(size, limit) {
  if (size > limit) throw new ChatError('INVALID_RESPONSE', 'Chat stream exceeds the size limit.')
}

// Decode incrementally: a read can end inside a UTF-8 character, CRLF, line or event.
async function* frames(reader, signal) {
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let data = ''
  let line = ''
  let afterCR = false
  while (true) {
    signal?.throwIfAborted()
    const { done, value } = await reader.read()
    signal?.throwIfAborted()
    if (done) {
      // A few compatible servers omit the final SSE separator. Require the full sentinel.
      try { line += decoder.decode() } catch { malformed() }
      if ((!line && data.trim() === '[DONE]') || (!data && /^data:\s*\[DONE\]\s*$/.test(line))) return
      throw new ChatError('STREAM_CLOSED', 'Chat stream ended before [DONE].')
    }
    bytes += value.byteLength
    checkSize(bytes, STREAM_LIMIT)
    let text
    try { text = decoder.decode(value, { stream: true }) } catch { malformed() }
    let start = 0
    for (let i = 0; i < text.length; i++) {
      const char = text[i]
      const skip = afterCR && char === '\n'
      afterCR = char === '\r'
      if (skip) { start = i + 1; continue }
      if (!afterCR && char !== '\n') continue
      line += text.slice(start, i)
      start = i + 1
      checkSize(line.length + data.length, EVENT_LIMIT)
      if (!line && data) {
        const payload = data.trim()
        if (payload === '[DONE]') return
        if (payload) {
          let frame
          try { frame = JSON.parse(payload) } catch { malformed() }
          yield frame
        }
        data = ''
      } else if (line.startsWith('data:')) {
        data += line.slice(5) + '\n'
      } else if (/^event:\s*error\s*$/.test(line)) {
        throw new ChatError('SERVER', 'Chat provider reported an error.')
      }
      line = ''
    }
    line += text.slice(start)
    checkSize(line.length + data.length, EVENT_LIMIT)
  }
}

function validateCalls(calls) {
  const ids = new Set()
  for (const { id, name, arguments: raw } of calls) {
    if (!id.trim() || !name.trim() || ids.has(id)) malformed()
    ids.add(id)
    let args
    try { args = JSON.parse(raw) } catch { /* reject below */ }
    if (!args || typeof args !== 'object' || Array.isArray(args)) {
      throw new ChatError('INVALID_TOOL_ARGUMENTS', 'Expected a JSON object for tool arguments.')
    }
  }
}

function* updateCall(blocks, item) {
  const slot = item?.index
  if (!count(slot) || slot >= MAX_CALLS || (item.type != null && item.type !== 'function')) malformed()
  const { name = '', arguments: args = '' } = item.function ?? {}
  if (typeof name !== 'string' || typeof args !== 'string') malformed()
  if (!blocks.has(slot)) {
    if (typeof item.id !== 'string' || item.id.length > 1024 || !item.id.trim()) malformed()
    const index = blocks.size
    const block = { type: 'tool-call', id: item.id, name: '', arguments: '' }
    blocks.set(slot, { index, block })
    yield { type: 'block-start', index, blockType: block.type }
  }
  const { index, block } = blocks.get(slot)
  if (item.id && item.id !== block.id) malformed()
  if (name && name !== block.name) block.name += name
  checkSize(block.name.length, 1024)
  block.arguments += args
  const event = { type: 'tool-call-delta', index, id: block.id, argumentsDelta: args }
  if (name) event.name = block.name
  yield event
}

async function* translate(reader, signal) {
  // DSH indexes are global and first-seen; provider tool indexes are local to tool_calls.
  const blocks = new Map()
  let finish
  let usage
  for await (const frame of frames(reader, signal)) {
    signal?.throwIfAborted()
    if (frame?.error) throw new ChatError('SERVER', 'Chat provider reported an error.')
    if (frame?.usage) usage = tokenUsage(frame.usage) ?? usage
    if (frame?.usage && frame.choices == null) continue
    if (!Array.isArray(frame?.choices)) malformed()
    if (!frame.choices.length) continue
    const [choice] = frame.choices
    if (finish != null || !choice || (choice.index ?? 0) !== 0 || frame.choices.length !== 1) malformed()
    const delta = choice.delta ?? {}
    if (delta.refusal || choice.finish_reason === 'content_filter') {
      throw new ChatError('CONTENT_REFUSED', 'Chat completion refused.')
    }
    const reasoning = delta.reasoning_content ?? delta.reasoning
    for (const [type, text] of [['reasoning', reasoning], ['text', delta.content]]) {
      if (text == null || text === '') continue
      if (typeof text !== 'string') malformed()
      if (!blocks.has(type)) {
        const index = blocks.size
        blocks.set(type, { index, block: { type, text: '' } })
        yield { type: 'block-start', index, blockType: type }
      }
      const { index, block } = blocks.get(type)
      block.text += text
      yield { type: type + '-delta', index, text }
    }
    if (delta.tool_calls != null) {
      if (!Array.isArray(delta.tool_calls)) malformed()
      for (const item of delta.tool_calls) yield* updateCall(blocks, item)
    }
    finish = choice.finish_reason
  }

  // Commit blocks only after both the provider finish reason and the SSE terminator.
  if (finish == null) throw new ChatError('STREAM_CLOSED', 'Missing chat finish reason.')
  if (!['stop', 'tool_calls', 'length'].includes(finish)) malformed()
  const calls = Array.from(blocks.values(), entry => entry.block).filter(b => b.type === 'tool-call')
  if (finish === 'tool_calls' && !calls.length) malformed()
  if (finish === 'stop' && !blocks.has('text') && !calls.length) {
    throw new ChatError('EMPTY_RESPONSE', 'Chat provider returned no answer.')
  }
  if (finish !== 'length') validateCalls(calls)
  for (const { index, block } of blocks.values()) yield { type: 'block-end', index, block }
  if (usage) yield { type: 'usage', usage }
  return finish === 'length' ? 'max-tokens' : calls.length ? 'tool-calls' : 'stop'
}

function httpError(status) {
  const code = { 401: 'AUTH', 403: 'AUTH', 408: 'TIMEOUT', 429: 'RATE_LIMIT' }[status]
  return new ChatError(code ?? (status >= 500 ? 'SERVER' : `HTTP_${status}`),
    `Chat request failed with HTTP ${status}.`, status)
}

export async function* streamChat(options, { baseUrl, key, model, signal, fetchImpl = globalThis.fetch }) {
  const abort = signal && options.signal ? AbortSignal.any([signal, options.signal]) : signal ?? options.signal
  let reader
  let reason
  const cancel = () => { reader?.cancel().catch(() => {}) }
  try {
    abort?.throwIfAborted()
    const headers = { 'Content-Type': 'application/json', Accept: 'text/event-stream' }
    if (key) headers.Authorization = `Bearer ${key}`
    const response = await fetchImpl(endpoint(baseUrl), {
      method: 'POST', redirect: 'error', credentials: 'omit', signal: abort, headers,
      body: requestBody(options, model),
    })
    reader = response.body?.getReader()
    abort?.throwIfAborted()
    if (!response.ok || response.redirected) throw httpError(response.status)
    if (!reader) throw new ChatError('EMPTY_RESPONSE', 'Missing chat response body.')
    abort?.addEventListener('abort', cancel, { once: true })
    const stream = translate(reader, abort)
    while (true) {
      const { value, done } = await stream.next()
      abort?.throwIfAborted()
      if (done) { reason = { kind: value }; break }
      yield value
    }
  } catch (error) {
    if (abort?.aborted || error?.name === 'AbortError') {
      reason = { kind: 'aborted', failure: { code: 'ABORTED', message: 'Chat request cancelled.' } }
    } else {
      const failure = error instanceof ChatError ? error.failure : { code: 'TRANSPORT', message: 'Chat request failed.' }
      reason = { kind: 'error', failure }
    }
  } finally {
    abort?.removeEventListener('abort', cancel)
    cancel()
    reader?.releaseLock()
  }
  yield { type: 'finish', reason }
}
