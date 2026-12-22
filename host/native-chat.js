import { NativeError, requireSafe } from './native-rpc.js'
import { run } from './native-turn.js'

export const mainSession = session => session && (!session.header?.origin || session.header.origin === 'rewind')

// Web SessionController marks browser submissions with rpcId and adds principal
// only for non-owners. Never infer the current input by scanning request history.
function ownerInput(message) {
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

// One signal per turn. Replace the claim even on empty tool continuations.
export function interceptChat(scope, isLoop, admit) {
  const claims = new WeakMap()
  scope.on('agent/pre-step', async ({ agent, messages, modelSelection, signal, turn, step }, next) => {
    const decision = await next()
    if (!signal) return decision
    claims.delete(signal)
    if (decision.kind !== 'enter' || step !== 1 || modelSelection?.provider !== 'codex' ||
        !mainSession(agent.session)) return decision
    const message = messages.findLast(m => m.source?.kind === 'user' || m.source?.kind === 'retry')
    if (ownerInput(message) && decision.messages.some(m => ownerInput(m) && m.id === message.id)) {
      claims.set(signal, { session: agent.session, turn, message })
    }
    return decision
  }, { global: true })

  scope.on('llm/stream', (request, next) => {
    const { signal, sessionId, provider, purpose } = request
    const claim = claims.get(signal)
    if (provider !== 'codex' || purpose !== undefined || !claim || claim.session.id !== sessionId ||
        !isLoop(request)) return next()
    return dispatch(claim, signal, next)
  }, { global: true })

  async function* dispatch(claim, signal, next) {
    let job, text = ''
    try {
      job = await admit(claim, signal)
      if (job) {
        for await (const delta of job.deltas()) {
          if (!text) yield { type: 'block-start', index: 0, blockType: 'text' }
          text += delta
          yield { type: 'text-delta', index: 0, text: delta }
        }
        if (text) yield { type: 'block-end', index: 0, block: { type: 'text', text } }
        yield { type: 'finish', reason: { kind: 'stop' } }
        return
      }
    } catch (error) {
      const aborted = signal.aborted || job?.stopping
      const message = error instanceof NativeError ? error.message : '原生请求失败，请检查会话和线程存储。'
      if (text) yield { type: 'block-end', index: 0, block: { type: 'text', text } }
      yield { type: 'finish', reason: { kind: aborted ? 'aborted' : 'error',
        failure: { code: aborted ? 'ABORTED' : 'MODEL_DECK_NATIVE', message } } }
      return
    } finally {
      if (job) { job.stop(); await job.done }
    }
    yield* next()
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
