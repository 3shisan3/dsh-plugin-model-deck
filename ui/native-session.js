// A controller belongs to exactly one mounted DSH session, never to a model or an account.
export function createNativeSession(sessionId, rpc, publish) {
  let snapshot = null, pending = null, disposed = false

  async function request(action, enabled) {
    if (!sessionId || disposed || pending) return false
    if (action !== 'status') {
      if (!snapshot || snapshot.running) return false
      if (action === 'set-mode') {
        if (typeof enabled !== 'boolean' || enabled === snapshot.enabled) return false
      } else if (action !== 'reset' || !snapshot.bound) return false
    }
    const payload = { sessionId, provider: 'codex', action }
    if (action === 'set-mode') payload.enabled = enabled
    pending = new AbortController()
    publish({ snapshot, pending: action })
    try {
      const result = await rpc.call('/model-deck', 'native', payload, pending.signal)
      if (disposed) return false
      const value = result?.value
      if (result?.ok !== true || !value || (value.sessionId !== undefined && value.sessionId !== sessionId) ||
        !['enabled', 'bound', 'running'].every(key => typeof value[key] === 'boolean')) {
        throw new Error('Invalid native response')
      }
      const { enabled: active, bound, running } = value
      snapshot = { enabled: active, bound, running }
      publish({ snapshot })
      return true
    } catch {
      // A failed write may already have reached the host. Read before writing again.
      snapshot = null
      if (!disposed) publish({ snapshot, error: true })
      return false
    } finally {
      pending = null
    }
  }

  return { request, dispose() { disposed = true; pending?.abort() } }
}
