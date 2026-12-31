
const states = ['ready', 'missing', 'disabled', 'unsupported', 'ambiguous', 'unavailable']
const fields = ['model', 'effort', 'expectedModel', 'expectedEffort']
const text = s => typeof s === 'string' && s.length <= 256 && !!s.trim()
const nullable = s => s === null || text(s)
const fail = code => ({ ok: false, error: { code, message: 'OAR request failed.', details: {} } })

function success({ state, model, effort, efforts }) {
  if (!states.includes(state) || !nullable(model) || !nullable(effort) ||
      !Array.isArray(efforts) || !efforts.every(text)) return fail('failed')
  return { ok: true, value: { state, model, effort, efforts: [...efforts] } }
}

// A new host refresh replaces the generation, including any lazily loaded help.

export function invalidateOar(shared) { shared.snapshot = {} }
export function publishOar(shared, result, efforts) {
  invalidateOar(shared)
  if (!result.email || !result.quota || !result.cliVersion || result.stale || result.reason ||
      result.signedOut || result.identityChanged || !result.available || !result.models?.length) return
  shared.snapshot = { result, efforts, expires: Date.now() + 60000 }
}

export function registerOar(ctx, store, cli, shared = {}) {
  ctx.effect?.(() => () => invalidateOar(shared))
  ctx.connection.rpc.handle('/model-deck-oar', async (method, payload, signal, peer) => {
    if (peer?.principal?.kind !== 'owner') return fail('unavailable')
    try {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return fail('invalid')
      const keys = Object.keys(payload)
      const status = method === 'status' && !keys.length
      if (!status && (method !== 'save' || keys.length !== fields.length || !text(payload.model) ||
          !fields.every(k => Object.hasOwn(payload, k) && nullable(payload[k])))) return fail('invalid')
      const input = { ...payload }
      const generation = shared.snapshot
      const source = cli ?? await import('./agy-cli.js')


      const entry = generation?.expires > Date.now() ? generation : undefined
      const efforts = entry?.efforts ?? await source.discoverAgyEfforts({ signal })
      if (signal?.aborted) return fail('unavailable')
      if (entry) entry.efforts ??= efforts
      if (status) {
        return success(await (store ?? await import('./agy-oar.js')).oarStatus(ctx, efforts))
      }
      if (input.effort !== null && !efforts.includes(input.effort)) return fail('invalid')
      let result = entry?.result
      if (!result) {
        result = await source.discoverAgy({ signal })
        if (signal?.aborted) return fail('unavailable')
        // Old requests may finish, but cannot overwrite a newer host generation.
        if (shared.snapshot === generation) publishOar(shared, result, efforts)
      } else {
        let email
        try { email = await source.agyIdentity({ signal }) } catch { /* fail closed */ }
        if (email !== result.email) {
          if (shared.snapshot === generation) invalidateOar(shared)
          return fail('unavailable')
        }
      }
      if (result.available !== true || result.signedOut || result.stale || result.reason ||
          result.identityChanged || signal?.aborted) return fail('unavailable')
      const rows = (result.models ?? []).filter(m => text(m?.id) && text(m.label))
      if (!rows.length) return fail('unavailable')
      if (!rows.some(m => m.id === input.model)) return fail('invalid')
      return success(await (store ?? await import('./agy-oar.js')).saveOar(ctx, input, efforts))
    } catch (error) {
      return fail(['invalid', 'conflict', 'unavailable'].includes(error?.code) ? error.code : 'failed')
    }
  })
}
