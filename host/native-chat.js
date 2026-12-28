import { NativeError, requireSafe } from './native-rpc.js'
import { run } from './native-turn.js'

export const mainSession = session => session && (!session.header?.origin || session.header.origin === 'rewind')

// Web SessionController marks browser submissions with rpcId and adds principal
// only for non-owners. Never infer the current input by scanning request history.
export function ownerInput(message) {
  const source = message?.source
  return message?.role === 'user' && source?.kind === 'user' && source.principal === undefined &&
    typeof source.rpcId === 'string' && source.rpcId.length > 0
}

export function promptText(message) {
  requireSafe(Array.isArray(message.content) && message.content.every(block =>
    block.type === 'text' && typeof block.text === 'string'), '原生模式仅支持纯文本。')
  const text = message.content.map(block => block.text).join('')
  requireSafe(text.trim() && text.length <= 16000, '请输入 1–16000 字符。')
  return text
}

const text = (value, max) => typeof value === 'string'
  ? value.replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max)
  : ''

// Per-session, memory-only receipts of the last main-chat request. Newer
// requests own the session receipt until they finish; a session clear bumps
// the token so late completions cannot repopulate it.
export function createReceipts() {
  const entries = new Map()
  let sequence = 0
  return {
    begin(sessionId, base) {
      const token = ++sequence
      function update({ outcome, errorReason }) {
        if (typeof sessionId !== 'string' || !sessionId) return false
        const current = entries.get(sessionId)
        if (current && token < current.token) return false
        const reason = text(errorReason, 120)
        entries.set(sessionId, {
          token,
          receipt: {
            kind: base.kind, provider: text(base.provider, 80), model: text(base.model, 120),
            outcome, at: Date.now(), ...(reason ? { errorReason: reason } : {}),
          },
        })
        return true
      }
      update({ outcome: 'running' })
      return { update }
    },
    get(sessionId) {
      const entry = entries.get(sessionId)
      return entry?.receipt ? { ...entry.receipt } : null
    },
    clear(sessionId) {
      entries.set(sessionId, { token: ++sequence, receipt: null })
    },
  }
}

function safeDshReason(reason) {
  const code = reason?.failure?.code
  return typeof code === 'string' && /^[A-Za-z0-9_.:-]{1,48}$/.test(code) ? code : undefined
}

// One signal per turn. Replace the claim even on empty tool continuations.
export function interceptChat(scope, isLoop, admit, receipts = createReceipts()) {
  const claims = new WeakMap()
  // A second key can only block fallback, never authorize a native turn.
  const ownerTurns = new WeakMap()
  const isMainSessionId = sessionId => {
    if (typeof sessionId !== 'string' || !sessionId) return false
    try {
      const session = scope.sessions?.get?.(sessionId)
      return !!session && mainSession(session)
    } catch {
      return false
    }
  }
  scope.on('agent/pre-step', async ({ agent, messages, modelSelection, signal, turn, step }, next) => {
    const decision = await next()
    ownerTurns.delete(agent.session)
    claims.delete(signal)
    if (decision.kind !== 'enter' || step !== 1 || modelSelection?.provider !== 'codex' ||
        !mainSession(agent.session)) return decision
    const message = messages.findLast(m => m.source?.kind === 'user' || m.source?.kind === 'retry')
    if (ownerInput(message)) {
      ownerTurns.set(agent.session, turn)
      if (signal && decision.messages.some(m => ownerInput(m) && m.id === message.id &&
          m.source.rpcId === message.source.rpcId)) {
        claims.set(signal, { session: agent.session, turn, message })
      }
    }
    return decision
  }, { global: true })

  scope.on('llm/stream', (request, next) => {
    const { signal, sessionId, provider, purpose } = request
    const claim = claims.get(signal)
    if (provider === 'codex' && purpose === undefined && isMainSessionId(sessionId)) {
      const session = scope.sessions.get(sessionId)
      if (claim || ownerTurns.has(session)) {
        const verified = claim?.session === session && ownerTurns.get(session) === claim.turn && isLoop(request) === true
        return dispatch({ ...claim, session, verified }, signal, next, request, receipts)
      }
    }
    if (purpose === undefined && isLoop(request) && isMainSessionId(sessionId)) {
      return observeDsh(request, next, receipts)
    }
    return next()
  }, { global: true })

  async function* dispatch(claim, signal, next, request, receipts) {
    let job, text = '', run, settled = false
    const base = { kind: 'native', provider: request.provider, model: request.model }
    try {
      job = await admit(claim, signal)
      if (job) {
        run = receipts.begin(claim.session.id, base)
        for await (const delta of job.deltas()) {
          if (!text) yield { type: 'block-start', index: 0, blockType: 'text' }
          text += delta
          yield { type: 'text-delta', index: 0, text: delta }
        }
        if (text) yield { type: 'block-end', index: 0, block: { type: 'text', text } }
        run.update({ outcome: 'ok' })
        settled = true
        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      }
    } catch (error) {
      const aborted = signal?.aborted || job?.stopping
      const message = error instanceof NativeError ? error.message : '原生请求失败，请检查会话和线程存储。'
      run ??= receipts.begin(claim.session.id, base)
      if (!settled) {
        settled = true
        run?.update({ outcome: aborted ? 'aborted' : 'error',
          ...(aborted ? {} : { errorReason: error instanceof NativeError ? error.message : message }) })
      }
      if (text) yield { type: 'block-end', index: 0, block: { type: 'text', text } }
      yield { type: 'finish', reason: { kind: aborted ? 'aborted' : 'error',
        failure: { code: aborted ? 'ABORTED' : 'MODEL_DECK_NATIVE', message } } }
      return
    } finally {
      if (job) {
        job.stop(); await job.done
        if (run && !settled) run.update({ outcome: 'aborted' })
      }
    }
    yield* observeDsh(request, next, receipts)
  }

  // Pass through a normal DSH stream untouched, recording only its terminal chunk.
  function observeDsh(request, next, receipts) {
    const { sessionId, provider, model, signal } = request
    const run = receipts.begin(sessionId, { kind: 'dsh', provider, model })
    return (async function* () {
      let settled = false
      let source
      try {
        source = next()
      } catch (error) {
        settled = true
        run.update({ outcome: signal?.aborted ? 'aborted' : 'error', errorReason: safeDshReason(error) })
        throw error
      }
      try {
        for await (const chunk of source) {
          if (!settled && chunk?.type === 'finish') {
            settled = true
            const kind = chunk.reason?.kind
            const outcome = kind === 'error' ? 'error' : kind === 'aborted' ? 'aborted' : 'ok'
            run.update({ outcome, ...(outcome === 'ok' ? {} : { errorReason: safeDshReason(chunk.reason) }) })
          }
          yield chunk
        }
        if (!settled) {
          settled = true
          run.update({ outcome: signal?.aborted ? 'aborted' : 'ok' })
        }
      } catch (error) {
        if (!settled) {
          settled = true
          run.update({ outcome: signal?.aborted ? 'aborted' : 'error', errorReason: safeDshReason(error) })
        }
        throw error
      } finally {
        if (!settled) {
          settled = true
          run.update({ outcome: 'aborted' })
        }
      }
    })()
  }
}

// Bound pending output by coalescing deltas; cancellation also works while the
// consumer is waiting for the first chunk or has stopped iterating.
export function startJob(options, signal, cleanup) {
  let pending = '', finished = false, error, wake
  function emit(delta) { pending += delta; wake?.() }
  const job = {
    async *deltas() {
      while (!finished || pending) {
        if (!pending) await new Promise(resolve => { wake = resolve })
        const delta = pending
        pending = ''
        if (delta && !job.stopping) yield delta
      }
      if (error) throw error
    },
  }
  const abort = () => job.stop()
  job.done = run({ ...options, job, emit }).catch(e => { error = e }).finally(() => {
    signal.removeEventListener('abort', abort)
    cleanup()
    finished = true
    wake?.()
  })
  signal.addEventListener('abort', abort, { once: true })
  return job
}
