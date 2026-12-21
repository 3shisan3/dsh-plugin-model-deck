import { createHash } from 'node:crypto'
import { isAbsolute } from 'node:path'
import { NativeError, requireSafe, launch } from './native-rpc.js'
import { append, run } from './native-turn.js'

const endpoint = 'native'
const hash = value => createHash('sha256').update(value).digest('hex')
function bindings(record) {
  if (record === undefined) return {}
  const map = record.payload
  requireSafe(record.kind === 'grant' && map && typeof map === 'object' && !Array.isArray(map), '线程记录异常。')
  return { ...map }
}

function snapshot(sessionId, state) {
  const events = []
  let remaining = 64000
  for (let i = state.events.length - 1; i >= 0; i--) {
    const { type, text } = state.events[i]
    remaining -= text.length
    if (remaining < 0) break
    events.unshift({ type, text })
  }
  return { sessionId, running: !!state.job, stopping: !!state.job?.stopping, bound: !!state.threadId, events }
}

export function registerNative(ctx, spawn = launch) {
  ctx.inject(['connection', 'sessions', 'workingDirectory'], scope => {
    if (!scope.connection?.rpc?.handle || !scope.sessions || !scope.workingDirectory) return
    const states = new Map()
    let closed = false, queue = Promise.resolve()
    const key = 'model-deck/native'
    async function processAction({ sessionId, action, text }, signal) {
      const session = scope.sessions.get(sessionId)
      requireSafe(session && session.id === sessionId, '请先打开当前会话。')
      const cwd = scope.workingDirectory.get(session)
      requireSafe(typeof cwd === 'string' && isAbsolute(cwd), '会话缺少工作目录。')
      function check() {
        requireSafe(!closed && scope.sessions.get(sessionId) === session && scope.workingDirectory.get(session) === cwd,
          '会话或目录已变更。')
      }
      const id = hash(sessionId)
      const directory = hash(cwd)
      let state = states.get(sessionId)
      if (!state) {
        const stored = bindings(await scope.credentials.readRecord(key))[id]
        if (stored !== undefined) requireSafe(typeof stored?.threadId === 'string' && /^[a-z0-9_-]{1,128}$/i.test(stored.threadId), '线程记录异常。')
        state = { cwd, directory: stored ? stored.directory : directory, threadId: stored?.threadId, events: [] }
      }
      check()
      signal?.throwIfAborted()
      states.set(sessionId, state)
      async function bind(threadId) {
        await scope.credentials.modifyRecord(key, async current => {
          check()
          const map = bindings(current)
          if (threadId) {
            requireSafe(!map[id] && !Object.values(map).some(entry => entry.threadId === threadId), '原生线程绑定冲突。')
            map[id] = { threadId, directory }
          } else {
            requireSafe(map[id]?.threadId === state.threadId, '原生线程绑定已变更，请重新打开会话。')
            delete map[id]
          }
          return { kind: 'grant', payload: map }
        })
        state.threadId = threadId
      }
      if (action === 'stop') state.job?.stop()
      if (action === 'reset') {
        requireSafe(!state.job, '请先停止当前回合。')
        if (state.threadId) await bind(undefined)
        state.events.length = 0
        state.directory = directory
        state.cwd = cwd
      }
      if (action === 'send') {
        requireSafe(!state.job, '当前会话的原生回合仍在运行。')
        requireSafe(state.directory === directory, '工作目录已变更，请手动重置绑定。')
        requireSafe([...states.values()].filter(s => s.job).length < 4, '原生会话并发已达上限。')
        append(state.events, 'user', text)
        const job = state.job = {}
        job.done = run({ job, state, text, spawn, bind, check })
          .catch(() => append(state.events, 'error', '原生回合异常。'))
          .finally(() => { state.job = null })
      }
      return snapshot(sessionId, state)
    }
    async function handle(method, payload, signal, peer) {
      try {
        requireSafe(!closed && method === endpoint && peer?.principal?.kind === 'owner', '需要宿主所有者权限。')
        const { sessionId, action, text } = payload ?? {}
        requireSafe(typeof sessionId === 'string' && sessionId.length > 0 && sessionId.length <= 256 &&
          ['status', 'send', 'stop', 'reset'].includes(action) && Object.keys(payload).every(k =>
            k === 'sessionId' || k === 'action' || (action === 'send' && k === 'text')), '无效原生请求。')
        if (action === 'send') requireSafe(typeof text === 'string' && text.trim() && text.length <= 16000, '请输入 1–16000 字符。')
        // Serialize admission and reset, not turns: separate sessions can stream concurrently.
        const task = queue.then(() => processAction(payload, signal))
        queue = task.catch(() => {})
        return { ok: true, value: await task }
      } catch (e) {
        const message = e instanceof NativeError ? e.message : '原生请求失败，请检查会话和线程存储。'
        return { ok: false, error: { code: 'model-deck/native', message, details: {} } }
      }
    }
    scope.on('session/disposed', session => {
      const state = states.get(session.id)
      state?.job?.stop(true)
      states.delete(session.id)
    }, { global: true })
    scope.connection.rpc.handle('/model-deck', handle)
    scope.effect(() => async () => {
      closed = true
      for (const state of states.values()) state.job?.stop(true)
      await queue
      await Promise.all([...states.values()].map(state => state.job?.done))
      states.clear()
    })
  })
}
