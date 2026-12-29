import { fileURLToPath } from 'node:url'

// One ACP process per turn. Never retry session/prompt or replace a missing session.
export function createAgyProtocol({ model, prompt, conversationId, onInit, onDelta, onProgress, cwd: workspace, requestPermission, targets = [] }, cwd, send, finish) {
  const modeId = workspace ? 'default' : 'plan'
  const seen = new Set()
  let sequence = 0, phase, sessionId, text = '', denied = false, requests = 0
  function call(method, params) {
    phase = method
    send({ jsonrpc: '2.0', id: ++sequence, method, params })
  }
  const calls = new Map()
  let toolCount = 0
  function progress(state) {
    try { onProgress?.(state, toolCount) } catch {}
  }
  function track(id, done = false) {
    if (!onProgress || typeof id !== 'string' || !id || id.length > 512) return
    if (calls.has(id)) {
      if (calls.get(id) || !done) return
    } else {
      if (calls.size >= 512) calls.delete(calls.keys().next().value)
      toolCount++
    }
    calls.set(id, done)
    progress(done && !Array.from(calls.values()).includes(false) ? 'generating' : 'tool')
  }
  function incoming({ method, params, id }) {
    if (params?.sessionId !== undefined && params.sessionId !== sessionId) return 'protocol_error'
    if (id !== undefined) {
      if ((!Number.isSafeInteger(id) && typeof id !== 'string') || ++requests > 32) return 'protocol_error'
      if (seen.has(id)) return 'protocol_error'
      seen.add(id)
      const reply = { jsonrpc: '2.0', id }
      if (method === 'session/request_permission') {
        if (phase !== 'session/prompt' || params?.sessionId !== sessionId) return 'protocol_error'
        const key = params.toolCall?.toolCallId || `permission:${requests}`
        track(key)
        const options = Array.isArray(params.options) ? params.options : []
        const unique = id => typeof id === 'string' && id.trim() && options.filter(o => o?.optionId === id).length === 1
        const reject = options.find(o => o?.kind === 'reject_once' && unique(o.optionId))?.optionId
        const allows = options.filter(o => o?.kind === 'allow_once')
        const allow = allows[0]?.optionId
        function answer(ok) {
          if (phase !== 'session/prompt') return
          if (ok !== true) track(key, true)
          if (ok !== true) denied = true
          const optionId = ok === true ? allow : reject
          const outcome = optionId ? { outcome: 'selected', optionId } : { outcome: 'cancelled' }
          send({ ...reply, result: { outcome } })
        }
        if (!workspace || !requestPermission || allows.length !== 1 || !unique(allow)) return answer(false)
        // Keep consuming updates while the host asks for confirmation.
        try {
          Promise.resolve(requestPermission({ toolCall: params.toolCall, options, sessionId })).then(answer, () => answer(false))
        } catch { answer(false) }
      } else {
        // No filesystem, terminal, auth, or other client capabilities are granted.
        send({ ...reply, error: { code: -32601, message: 'Unsupported client method' } })
      }
      return
    }
    if (method !== 'session/update' || phase !== 'session/prompt') return
    if (params?.sessionId !== sessionId) return 'protocol_error'
    const u = params.update
    if (u?.sessionUpdate === 'tool_call' || u?.sessionUpdate === 'tool_call_update') {
      track(u.toolCallId, ['completed', 'failed', 'cancelled'].includes(u.status))
    }
    if (u?.sessionUpdate === 'current_mode_update' && u.currentModeId !== modeId) return 'protocol_error'
    if (u?.sessionUpdate !== 'agent_message_chunk' || u.content?.type !== 'text') return
    if (typeof u.content.text !== 'string') return 'protocol_error'
    text += u.content.text
    if (u.content.text) onDelta?.(u.content.text)
  }
  function consume(frame) {
    if (!frame || frame.jsonrpc !== '2.0' || phase === 'done') return 'protocol_error'
    if (typeof frame.method === 'string') return incoming(frame)
    if (frame.id !== sequence) return 'protocol_error'
    if ('error' in frame) {
      if ('result' in frame || !Number.isInteger(frame.error?.code)) return 'protocol_error'
      if (phase === 'initialize') return 'initialize_failed'
      if (phase === 'session/new') return 'session_new_failed'
      if (phase === 'session/resume') return 'resume_failed'
      if (phase === 'session/set_mode') return 'mode_failed'
      if (phase === 'session/set_model') return 'model_failed'
      if (denied && !text.trim()) return 'tool_required'
      const { code, message } = frame.error
      return code === 13 || code === -32603 || /^internal(?:$|:| error)/i.test(String(message))
        ? 'generation_internal' : 'generation_failed'
    }
    const r = frame.result
    if (!r || typeof r !== 'object' || Array.isArray(r)) return 'protocol_error'
    switch (phase) {
      case 'initialize': {
        if (!Number.isInteger(r.protocolVersion)) return 'protocol_error'
        if (r.protocolVersion !== 1) return 'protocol_version'
        const mcpServers = workspace ? [{ name: 'deck_project', command: process.execPath,
          args: [fileURLToPath(new URL('./agy-list.js', import.meta.url)), cwd, ...targets], env: [] }] : []
        const options = { cwd, mcpServers }
        if (!conversationId) return call('session/new', options)
        if (!r.agentCapabilities?.sessionCapabilities?.resume) return 'resume_failed'
        return call('session/resume', { ...options, sessionId: conversationId })
      }
      case 'session/new':
      case 'session/resume':
        sessionId = r.sessionId
        if (typeof sessionId !== 'string' || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(sessionId) ||
            (conversationId && sessionId !== conversationId)) return 'protocol_error'
        if (!r.models?.availableModels?.some(m => m.modelId === model)) return 'model_failed'
        if (!r.modes?.availableModes?.some(m => m.id === modeId)) return 'mode_failed'
        return call('session/set_mode', { sessionId, modeId })
      case 'session/set_mode':
        return call('session/set_model', { sessionId, modelId: model })
      case 'session/set_model':
        onInit?.(sessionId)
        progress('generating')
        return call('session/prompt', { sessionId, prompt: [{ type: 'text', text: prompt }] })
      case 'session/prompt':
        if (r.stopReason !== 'end_turn') return denied ? 'tool_required' : 'generation_failed'
        if (!text.trim()) return denied ? 'tool_required' : 'protocol_error'
        phase = 'done'
        finish({ conversationId: sessionId, text })
        return
      default: return 'protocol_error'
    }
  }
  call('initialize', { protocolVersion: 1, clientCapabilities: {}, clientInfo: { name: 'model-deck', version: '0.7.0' } })
  return consume
}
