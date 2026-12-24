const RECEIPT_KINDS = new Set(['native', 'dsh'])
const RECEIPT_OUTCOMES = new Set(['running', 'ok', 'error', 'aborted'])

export function isValidNativeReceipt(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    RECEIPT_KINDS.has(value.kind) &&
    typeof value.provider === 'string' &&
    typeof value.model === 'string' &&
    RECEIPT_OUTCOMES.has(value.outcome) &&
    typeof value.at === 'number' && Number.isFinite(value.at) &&
    (value.errorReason === undefined ||
      typeof value.errorReason === 'string' && value.errorReason.length <= 120)
}

export function normalizeNativeSnapshot(value, sessionId) {
  if (!value || typeof value !== 'object' ||
    (value.sessionId !== undefined && value.sessionId !== sessionId) ||
    !['enabled', 'bound', 'running'].every(key => typeof value[key] === 'boolean')) {
    throw new Error('Invalid native response')
  }
  const hasLast = Object.hasOwn(value, 'last')
  if (hasLast && value.last !== null && !isValidNativeReceipt(value.last)) {
    throw new Error('Invalid native response')
  }
  return {
    enabled: value.enabled, bound: value.bound, running: value.running,
    ...(hasLast ? { last: value.last ?? null } : {}),
  }
}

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
      if (result?.ok !== true) throw new Error('Invalid native response')
      snapshot = normalizeNativeSnapshot(result.value, sessionId)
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
