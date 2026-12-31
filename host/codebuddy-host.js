import { NativeError, requireSafe } from './native-rpc.js'

const channel = '/model-deck-codebuddy'
const regions = new Set(['intl', 'cn'])
const states = new Set(['cached', 'missing', 'expired', 'unknown'])
const quotaStates = new Set(['ok', 'expired', 'unavailable', 'mismatch', 'unsupported'])

const failure = message => ({ ok: false, error: { code: 'model-deck/codebuddy', message, details: {} } })

function plain(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function exact(value, ...keys) {
  return plain(value) && Reflect.ownKeys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key))
}

function sanitize(rows) {
  requireSafe(Array.isArray(rows), '无效状态。')
  return rows.map(row => {
    requireSafe(plain(row) && regions.has(row.region) && states.has(row.state) &&
      typeof row.canLaunch === 'boolean', '无效状态。')
    const { region, state, canLaunch, observedAt, model, models } = row
    requireSafe((model === null || typeof model === 'string') && Array.isArray(models) &&
      models.every(item => typeof item === 'string'), '无效模型状态。')
    const clean = { region, state, canLaunch, model, models: [...models] }
    if (observedAt !== undefined) {
      requireSafe(Number.isFinite(observedAt), '无效时间。')
      clean.observedAt = observedAt
    }
    if (quotaStates.has(row.quotaState)) {
      clean.quotaState = row.quotaState
      if (typeof row.account === 'string' && /^[\p{L}\d._-]{0,3}[*•…]+[\p{L}\d._-]{0,4}(?:@[\w.-]+)?$/u.test(row.account)) {
        clean.account = row.account
      }
      if (typeof row.plan === 'string') clean.plan = row.plan
      if (typeof row.unlimited === 'boolean') clean.unlimited = row.unlimited
      for (const key of ['total', 'remaining', 'quotaAt']) {
        if (Number.isFinite(row[key]) && row[key] >= 0) clean[key] = row[key]
      }
    }
    return clean
  })
}

export function registerCodebuddy(ctx, dependency) {
  const load = () => dependency ?? import('./codebuddy.js')

  async function handle(method, payload, signal, peer) {
    try {
      requireSafe(method === 'codebuddyStatus' || method === 'codebuddyIdentity' || method === 'codebuddyLogin' || method === 'codebuddySetModel', '无效请求。')
      requireSafe(peer?.principal?.kind === 'owner', '需要宿主所有者权限。')
      signal?.throwIfAborted()
      const mod = await load()
      if (method === 'codebuddyIdentity') {
        requireSafe(exact(payload, 'region'), '无效请求。')
        const { region } = payload
        requireSafe(regions.has(region), '无效区域。')
        const { name } = await mod.codebuddyIdentity(region)
        signal?.throwIfAborted()
        requireSafe(name === null || typeof name === 'string', '无效账号。')
        return { ok: true, value: { name } }
      }
      if (method !== 'codebuddyStatus') {
        let result
        if (method === 'codebuddyLogin') {
          requireSafe(exact(payload, 'region') && regions.has(payload.region), '无效区域。')
          result = await mod.codebuddyLogin(payload.region)
        } else {
          requireSafe(exact(payload, 'region', 'model', 'expectedModel'), '无效请求。')
          const { region, model, expectedModel } = payload
          requireSafe(regions.has(region) && typeof model === 'string' &&
            (expectedModel === null || typeof expectedModel === 'string'), '无效模型请求。')
          result = await mod.codebuddySetModel(region, model, expectedModel)
        }
        signal?.throwIfAborted()
        requireSafe(plain(result) && typeof result.ok === 'boolean', '无效操作结果。')
        return { ok: true, value: { ok: result.ok } }
      }
      requireSafe(payload === undefined || exact(payload), '无效请求。')
      requireSafe(typeof mod?.codebuddyStatus === 'function', 'CodeBuddy 状态不可用。')
      const result = await mod.codebuddyStatus()
      signal?.throwIfAborted()
      return { ok: true, value: sanitize(result) }
    } catch (e) {
      const message = e instanceof NativeError ? e.message : 'CodeBuddy 操作失败。'
      return failure(message)
    }
  }

  ctx.connection.rpc.handle(channel, handle)
}
