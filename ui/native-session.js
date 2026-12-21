export const MAX_NATIVE_TEXT = 16000
const types = new Set(['user', 'assistant', 'tool', 'error', 'info'])

function validSnapshot(value, sessionId) {
  return value && (value.sessionId === undefined || value.sessionId === sessionId) &&
    typeof value.bound === 'boolean' && typeof value.running === 'boolean' &&
    (value.stopping === undefined || typeof value.stopping === 'boolean') &&
    Array.isArray(value.events) && value.events.every(event =>
      types.has(event?.type) && typeof event.text === 'string')
}

// One owner per mounted session. Only status can be superseded (e.g. by stop).
// Snapshots replace, never append: a partial message can change or roll off.
export function createNativeSession(sessionId, rpc, publish) {
  let snapshot = null, pending = null, error = null
  let revision = 0, disposed = false, timer
  let reading = false

  async function request(action, text) {
    if (disposed || pending || !sessionId?.trim()) return false
    if (action === 'status' && reading) return false
    if (action === 'send') {
      if (!snapshot || snapshot.running || error || !text?.trim() || text.length > MAX_NATIVE_TEXT) return false
    } else if (action === 'reset') {
      if (!snapshot || snapshot.running || error || !(snapshot.bound || snapshot.events.length)) return false
    } else if (action === 'stop') {
      if (!snapshot?.running || snapshot.stopping) return false
    } else if (action !== 'status') return false

    clearTimeout(timer)
    reading = action === 'status'
    const id = ++revision
    const payload = { sessionId, action }
    if (action === 'send') payload.text = text
    if (action !== 'status' || !snapshot) {
      pending = action
      publish({ snapshot, pending, error: null })
    }

    let result
    try {
      result = await rpc.call('/model-deck', 'native', payload, AbortSignal.timeout(12000))
    } catch {
      // A transport failure doesn't mean the host rejected a send. Never replay it.
    }
    if (disposed || id !== revision) return false
    reading = false
    pending = null
    const accepted = result?.ok === true && validSnapshot(result.value, sessionId)
    if (accepted) {
      snapshot = result.value
      error = null
    } else {
      const reason = result?.ok === false && result.error?.message
      error = typeof reason === 'string' && reason ? reason : true
    }
    if (snapshot?.running) timer = setTimeout(() => request('status'), error ? 1800 : 450)
    publish({ snapshot, pending, error })
    return accepted
  }

  return {
    request,
    dispose() {
      disposed = true
      clearTimeout(timer)
    },
  }
}
