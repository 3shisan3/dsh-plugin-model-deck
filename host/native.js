import { createHash } from 'node:crypto'
import { isAbsolute } from 'node:path'
import { NativeError, requireSafe, launch, preflight } from './native-rpc.js'
import { probe } from './native-turn.js'
import { createReceipts, interceptChat, mainSession, promptText, startJob } from './native-chat.js'

const endpoint = 'native'
const hash = value => createHash('sha256').update(value).digest('hex')
function bindings(record) {
  if (record === undefined) return {}
  const map = record.payload
  requireSafe(record.kind === 'grant' && map && typeof map === 'object' && !Array.isArray(map), '线程记录异常。')
  return { ...map }
}

const key = 'model-deck/native'
const moved = '工作目录已变更，请手动重置绑定。'

// 0.4.0 rows contain only {threadId, directory}. Never opt those users in.
function decode(row) {
  if (row === undefined) return { enabled: false }
  requireSafe(row && typeof row.directory === 'string' && /^[a-f0-9]{64}$/.test(row.directory) &&
    (row.provider === 'codex' && typeof row.enabled === 'boolean' ||
      row.provider === undefined && row.enabled === undefined && row.threadId !== undefined) &&
    (row.threadId === undefined || typeof row.threadId === 'string' && /^[a-z0-9_-]{1,128}$/i.test(row.threadId)),
  '线程记录异常。')
  return { ...row, enabled: row.enabled === true }
}

export function registerNative(ctx, isLoop, spawn = launch, mount, { inspect = preflight, verify = probe } = {}) {
  ctx.inject(['connection', 'sessions', 'workingDirectory'], scope => {
    if (!scope.connection?.rpc?.handle || !scope.sessions || !scope.workingDirectory) return
    const lifetime = new AbortController()
    const jobs = new Map()
    const attempts = new WeakMap()
    const receipts = createReceipts()
    let closed = false, queue = Promise.resolve()
    function serialize(operation) {
      const task = queue.then(operation)
      queue = task.catch(() => {})
      return task
    }

    async function access(session, signal) {
      const id = hash(session.id)
      const cwd = scope.workingDirectory.get(session)
      const state = decode(bindings(await scope.credentials.readRecord(key))[id])
      function check() {
        signal?.throwIfAborted()
        requireSafe(!closed && scope.sessions.get(session.id) === session && scope.workingDirectory.get(session) === cwd,
          '会话或目录已变更。')
      }
      check()
      const directory = typeof cwd === 'string' && isAbsolute(cwd) ? hash(cwd) : undefined
      async function save(enabled, threadId, target = directory) {
        requireSafe(target, '会话缺少工作目录。')
        await scope.credentials.modifyRecord(key, async current => {
          check()
          const map = bindings(current)
          const prior = decode(map[id])
          requireSafe(prior.threadId === state.threadId && prior.enabled === state.enabled && prior.directory === state.directory,
            '原生线程绑定已变更，请刷新。')
          if (threadId) requireSafe(!Object.entries(map).some(([k, v]) => k !== id && v.threadId === threadId),
            '原生线程绑定冲突。')
          if (enabled || threadId) map[id] = { provider: 'codex', enabled, directory: target, ...(threadId && { threadId }) }
          else delete map[id]
          return { kind: 'grant', payload: map }
        })
        Object.assign(state, { enabled, threadId, directory: target })
      }
      return { state, check, save, cwd, directory }
    }

    async function processAction({ sessionId, action, enabled }, signal) {
      const session = scope.sessions.get(sessionId)
      requireSafe(mainSession(session) && session.id === sessionId, '请先打开当前主会话。')
      const { state, save, cwd, directory } = await access(session, signal)
      const running = jobs.has(sessionId)
      if (action === 'status' && state.enabled) {
        requireSafe(typeof isLoop === 'function', '当前 DSH 不支持原生主聊天，请升级。')
      }
      if (action !== 'status') {
        requireSafe(!running, '请先停止当前回合。')
        if (action === 'reset') await save(state.enabled, undefined)
        else {
          if (enabled) {
            requireSafe(typeof isLoop === 'function', '当前 DSH 不支持原生主聊天，请升级。')
            requireSafe(!state.directory || state.directory === directory, moved)
            const info = inspect(cwd)
            requireSafe(directory && info.ready, info.reason)
            await verify(cwd, spawn, AbortSignal.any([lifetime.signal, signal].filter(Boolean)))
          }
          await save(enabled, state.threadId, state.directory ?? directory)
        }
      }
      return { enabled: state.enabled, bound: !!state.threadId, running,
        ...(action === 'status' ? { last: receipts.get(sessionId), preflight: inspect(cwd) } : {}) }
    }

    async function admit({ session, message, turn, verified }, signal) {
      const { state, check, save, cwd, directory } = await access(session, signal)
      if (!state.enabled) return
      requireSafe(verified, '无法验证原生主聊天请求，已停止发送，未切换到订阅账号池。')
      const last = attempts.get(session)
      const ids = last?.ids ?? new Set()
      requireSafe((!last || last.turn < turn) && !ids.has(message.source.rpcId), '已处理此回合，请发送新消息。')
      ids.add(message.source.rpcId)
      if (ids.size > 64) ids.delete(ids.values().next().value)
      attempts.set(session, { turn, ids })
      requireSafe(directory && state.directory === directory, moved)
      requireSafe(!jobs.has(session.id), '当前会话的原生回合仍在运行。')
      requireSafe(jobs.size < 4, '原生会话并发已达上限。')
      const text = promptText(message)
      const bind = threadId => save(true, threadId)
      const job = startJob({ cwd, previous: state.threadId, text, spawn, bind, check }, signal, () => jobs.delete(session.id))
      jobs.set(session.id, job)
      return job
    }

    async function handle(method, payload, signal, peer) {
      try {
        requireSafe(!closed && method === endpoint && peer?.principal?.kind === 'owner', '需要宿主所有者权限。')
        const { sessionId, action, provider, enabled } = payload ?? {}
        requireSafe(typeof sessionId === 'string' && sessionId.length > 0 && sessionId.length <= 256 &&
          provider === 'codex' && ['status', 'set-mode', 'reset', 'preflight'].includes(action) &&
          (action !== 'set-mode' || typeof enabled === 'boolean') && Object.keys(payload).every(k =>
          ['sessionId', 'provider', 'action'].includes(k) || action === 'set-mode' && k === 'enabled'), '无效原生请求。')
        if (action === 'preflight') {
          const session = scope.sessions.get(sessionId)
          requireSafe(mainSession(session) && session.id === sessionId, '请先打开当前主会话。')
          return { ok: true, value: inspect(scope.workingDirectory.get(session)) }
        }
        return { ok: true, value: await serialize(() => processAction(payload, signal)) }
      } catch (e) {
        const message = e instanceof NativeError ? e.message : '原生请求失败，请检查会话和线程存储。'
        return { ok: false, error: { code: 'model-deck/native', message, details: {} } }
      }
    }
    if (typeof isLoop === 'function') {
      interceptChat(scope, isLoop, (claim, signal) => serialize(() => admit(claim, signal)), receipts)
    }
    scope.on('session/disposed', session => {
      jobs.get(session.id)?.stop(true)
      receipts.clear(session.id)
    }, { global: true })
    if (mount) mount(scope, handle)
    else scope.connection.rpc.handle('/model-deck', handle)
    scope.effect(() => async () => {
      closed = true
      lifetime.abort()
      for (const job of jobs.values()) job.stop(true)
      await queue
      await Promise.all([...jobs.values()].map(job => job.done))
    })
  })
}
