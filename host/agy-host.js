import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mainSession, ownerInput, promptText } from './native-chat.js'
import { NativeError, requireSafe } from './native-rpc.js'
import { apiFallback } from './capacity.js'

import { groupModels, exactModel } from './agy-models.js'

const provider = 'deck-agy'
const key = 'model-deck/agy'
const valid = s => typeof s === 'string' && !!s.trim() && s.length <= 256
const slot = (session, model) => createHash('sha256').update(JSON.stringify([session, model])).digest('hex')
const denied = 'Antigravity 仅支持主会话中由所有者直接提交的单条纯文本，不支持自动任务或重试。'
const failure = (message, aborted = false) => ({ type: 'finish', reason: {
  kind: aborted ? 'aborted' : 'error', failure: { code: aborted ? 'ABORTED' : 'MODEL_DECK_AGY', message },
} })

function decode(record) {
  if (record === undefined) return {}
  requireSafe(record?.kind === 'grant' && record.payload && typeof record.payload === 'object' &&
    !Array.isArray(record.payload) && Object.values(record.payload).every(valid), '续聊记录异常。')
  return { ...record.payload }
}

// The loop marks requests in its own module-local WeakSet. Profile plugins
// may have a different peer copy; never infer loop membership from fields.
export function loopCheck(ctx, llm) {
  const anchor = ctx.get?.('profileContext')?.installAnchor
  if (typeof anchor === 'string' && isAbsolute(anchor)) {
    try {
      const fromHost = createRequire(anchor)
      const entry = pathToFileURL(fromHost.resolve('@deepseek-ai/dsh-llm')).href
      // Source-mode Web loads TS even when Node resolution points at dist.
      // Only consult the exact launcher package, never unrelated cache entries.
      if (entry.endsWith('/lib/index.js')) {
        try {
          const source = new URL('../src/index.ts', entry).href
          const job = ctx.loader?.internal?.loadCache?.get(source)
          const check = job?.module?.getNamespace()?.isAgentLoopRequest
          if (typeof check === 'function') return check
        } catch { /* no source loader in packaged DSH */ }
      }
      const host = fromHost('@deepseek-ai/dsh-llm')
      if (typeof host.isAgentLoopRequest === 'function') return host.isAgentLoopRequest
    } catch { /* shared peer in standalone hosts */ }
  }
  return llm.isAgentLoopRequest
}

export function registerAgy(ctx, llm, cli, native) {
  const isLoop = loopCheck(ctx, llm)
  const load = () => cli ?? import('./agy-cli.js')
  const life = new AbortController()
  const jobs = new Map(), receipts = new Map(), resetting = new Set()
  const claims = new WeakMap(), attempts = new WeakMap()
  let catalog = { available: false, models: [] }, scan
  const visibility = 'model-deck/agy-visibility'
  let hidden = new Set(), routes = new Map()
  const listed = id => catalog.available ? routes.get(id) : undefined
  class Agy extends llm.LlmAdapter {
    providerInfo() { return { id: provider, name: 'Antigravity CLI' } }
    async listModels() {
      if (!catalog.models.length) await scan
      return catalog.available ? catalog.models.filter(m => !hidden.has(m.id)).map(({ id, label }) => ({
        provider, id, name: label, reasoning: listed(id).reasoning, inputModalities: ['text'], contextWindow: apiFallback,
      })) : []
    }
    async resolveModel(route, id) {
      await scan
      const row = listed(id)
      if (!row || route !== provider) throw new llm.LlmError('Antigravity 模型不可用，请刷新。', 'MODEL_NOT_FOUND')
      return { provider, id, name: row.label, reasoning: row.reasoning, inputModalities: ['text'], context: { contextWindow: apiFallback } }
    }
    async *stream() { yield failure(denied) }
  }

  function refresh() {
    return scan ??= Promise.resolve().then(async () => {
      try {
        const result = await (await load()).discoverAgy({ signal: life.signal })
        const identity = result.email || result.observed
        const clear = result.signedOut || result.identityChanged || (identity && identity !== catalog.email)
        const previous = clear ? { available: false, models: [] } : catalog
        const rows = (result.models ?? []).filter(m => valid(m?.id) && valid(m.label))
        const grouped = groupModels(rows)
        const fresh = !result.signedOut && result.available === true && grouped.models.length > 0
        if (fresh) routes = grouped.routes
        else if (clear) routes = new Map()
        catalog = fresh ? { available: true, models: grouped.models } : { ...previous }
        if (result.signedOut) catalog.reason = '未登录'
        else {
          for (const field of ['version', 'email', 'login', 'quota']) {
            const value = !result.email && field !== 'version' ? previous[field] : result[field] || previous[field]
            if (typeof value === 'string') catalog[field] = value
          }
          catalog.stale = !fresh || !result.email || !result.quota
          if (!fresh) catalog.reason = result.reason || '发现失败'
        }
      } catch { catalog = { ...catalog, stale: true, reason: 'Antigravity CLI 发现失败。' } }
      if (!life.signal.aborted) ctx.emit('llm/models-updated', provider)
    }).finally(() => { scan = undefined })
  }

  async function handle(method, payload, signal, peer) {
    if (method === 'native' && native) return native(method, payload, signal, peer)
    try {
      const { action, sessionId, model } = payload ?? {}
      requireSafe(peer?.principal?.kind === 'owner' && method === 'agy', '需要宿主所有者权限。')
      requireSafe(['status', 'refresh', 'reset', 'set-visibility'].includes(action) &&
        (sessionId === undefined || valid(sessionId)) && (model === undefined || valid(model)) &&
        Object.keys(payload).every(k => (action === 'set-visibility' && k === 'hidden') || ['action', 'sessionId', 'model'].includes(k)), '无效请求。')
      signal?.throwIfAborted()
      await (action === 'refresh' ? refresh() : scan)
      life.signal.throwIfAborted()
      if (action === 'set-visibility') {
        const ids = payload.hidden
        const known = new Set(catalog.models.map(m => m.id))
        requireSafe(Array.isArray(ids) && ids.length <= known.size && new Set(ids).size === ids.length &&
          ids.every(id => known.has(id)), '无效隐藏列表。')
        const next = [...ids]
        await ctx.credentials.modifyRecord(visibility, async () => {
          signal?.throwIfAborted()
          life.signal.throwIfAborted()
          return { kind: 'grant', payload: { hidden: next } }
        })
        hidden = new Set(next)
        ctx.emit('llm/models-updated', provider)
      }
      const id = sessionId && model && slot(sessionId, model)
      if (action === 'reset') {
        requireSafe(id && mainSession(ctx.sessions.get(sessionId)), '请指定主会话和模型。')
        requireSafe(!jobs.has(id) && !resetting.has(id), '请先停止当前回合。')
        resetting.add(id)
        try {
          await ctx.credentials.modifyRecord(key, async record => {
            signal?.throwIfAborted()
            const payload = decode(record)
            delete payload[id]
            return { kind: 'grant', payload }
          })
          receipts.delete(id)
        } finally { resetting.delete(id) }
      }
      const bound = !!id && !!decode(await ctx.credentials.readRecord(key))[id]
      const last = receipts.get(id)
      const models = catalog.models.map(m => ({ ...m, hidden: hidden.has(m.id) }))
      return { ok: true, value: { ...catalog, models, bound, running: jobs.has(id), ...(last && { last }) } }
    } catch (e) {
      const message = e instanceof NativeError ? e.message : 'Antigravity 状态操作失败。'
      return { ok: false, error: { code: 'model-deck/agy', message, details: {} } }
    }
  }
  ctx.connection.rpc.handle('/model-deck', handle)
  try { ctx.llm.registerAdapter([provider], new Agy()) } catch {
    catalog.reason = 'Antigravity 模型通道注册失败，请检查同名提供方。'
    scan = Promise.resolve()
    return
  }
  // Never launch a locally installed CLI in an offline node:test host fixture.
  if (cli || !process.env.NODE_TEST_CONTEXT) {
    scan = Promise.resolve().then(async () => {
      try {
        const saved = (await ctx.credentials.readRecord(visibility))?.payload?.hidden
        if (Array.isArray(saved)) hidden = new Set(saved.filter(valid))
      } catch { /* Visibility preferences must not disable discovery. */ }
      scan = undefined
      return refresh()
    })
  }

  ctx.on('agent/pre-step', async ({ signal, modelSelection, messages, step, agent, turn }, next) => {
    const decision = await next()
    claims.delete(signal)
    if (!signal || modelSelection?.provider !== provider) return decision
    const reject = error => { claims.set(signal, { error }); return decision }
    if (step !== 1 || decision.kind !== 'enter') return reject('Antigravity 未进入首步。')
    if (!mainSession(agent.session)) return reject('Antigravity 仅支持主会话。')
    const inputs = messages.filter(m => ['user', 'retry'].includes(m.source?.kind))
    const [input] = inputs
    if (inputs.length === 1 && ownerInput(input) && decision.messages.some(m => ownerInput(m) &&
        m.id === input.id && m.source.rpcId === input.source.rpcId)) {
      claims.set(signal, { session: agent.session, input, model: modelSelection.model, turn })
    } else return reject('来源校验失败：' + denied)
    return decision
  }, { global: true })

  ctx.on('llm/stream', (request, next) => {
    if (request.provider !== provider) return next()
    const claim = claims.get(request.signal)
    if (request.purpose === undefined && isLoop?.(request)) {
      claims.delete(request.signal)
      return dispatch(request, claim)
    }
    return (async function* () {
      yield failure(request.purpose !== undefined ? 'Antigravity 不支持后台用途请求。' : 'Antigravity 无法验证宿主主循环请求。')
    })()
  }, { global: true })

  async function* dispatch({ model, sessionId, signal, reasoningEffort }, claim) {
    const target = exactModel(listed(model), reasoningEffort)
    if (!claim) return yield failure('Antigravity 信号未匹配预检或预检已消费。')
    if (claim.error) return yield failure(claim.error)
    if (claim.model !== model) return yield failure('Antigravity 预检模型不匹配。')
    if (!valid(sessionId) || claim.session.id !== sessionId ||
        ctx.sessions.get(sessionId) !== claim.session) return yield failure('Antigravity 会话绑定不匹配。')
    if (!target) return yield failure('Antigravity 模型不可用或不支持该推理档位。')
    const { session, input, turn } = claim
    const id = slot(sessionId, model), prior = attempts.get(session)
    if (prior && (turn <= prior.turn || prior.rpcId === input.source.rpcId)) return yield failure('Antigravity 禁止复用轮次或提交。')
    if (jobs.has(id) || resetting.has(id) || jobs.size >= 4) return yield failure('通道忙，请稍后重试。')
    attempts.set(session, { turn, rpcId: input.source.rpcId })
    const controller = new AbortController()
    const combined = AbortSignal.any([controller.signal, signal, life.signal])
    const job = { session, controller }
    jobs.set(id, job)
    const record = (outcome, errorReason) => receipts.set(id, { model, at: Date.now(), outcome,
      ...(errorReason && { errorReason }) })
    record('running')
    let text = '', pending = '', wake, finished = false, error, terminal
    function onDelta(delta) { pending += delta; wake?.() }
    async function run() {
      const prompt = promptText(input)
      const conversationId = decode(await ctx.credentials.readRecord(key))[id]
      const api = await load()
      combined.throwIfAborted()
      requireSafe(ctx.sessions.get(sessionId) === session && exactModel(listed(model), reasoningEffort) === target, 'Antigravity 会话或模型已变更。')
      const result = await api.runAgyTurn({ model: target, prompt, conversationId, signal: combined, onDelta })
      combined.throwIfAborted()
      requireSafe(valid(result.conversationId) && typeof result.text === 'string' && result.text.trim(), 'CLI 返回无效。')
      if (!text && !pending) onDelta(result.text)
      await ctx.credentials.modifyRecord(key, async current => {
        combined.throwIfAborted()
        const payload = decode(current)
        requireSafe(payload[id] === conversationId && !Object.entries(payload).some(([k, v]) =>
          k !== id && v === result.conversationId), '续聊绑定冲突，请重置。')
        payload[id] = result.conversationId
        return { kind: 'grant', payload }
      })
    }
    job.done = run().catch(e => { error = e }).finally(() => { finished = true; wake?.() })
    try {
      while (!finished || pending) {
        if (!pending) await new Promise(resolve => { wake = resolve })
        const delta = pending
        pending = ''
        if (!delta || combined.aborted) continue
        if (!text) yield { type: 'block-start', index: 0, blockType: 'text' }
        text += delta
        yield { type: 'text-delta', index: 0, text: delta }
      }
      if (text) yield { type: 'block-end', index: 0, block: { type: 'text', text } }
      if (combined.aborted || error) {
        const aborted = combined.aborted || error.code === 'aborted'
        const hints = new Map([
          ['timeout', '请求超时，请缩短任务后重试。'],
          ['unavailable', 'CLI 不可用，请检查程序路径和执行权限。'],
          ['unsupported', 'CLI 版本不受支持，请检查版本。'],
          ['no_models', '未找到可用模型，请刷新模型列表。'],
          ['invalid_input', '输入无效，请缩短内容并移除命令前缀。'],
          ['io_error', 'CLI 读写失败，请检查进程是否意外退出。'],
          ['tool_required', '当前聊天只支持文字回复，模型尝试调用工具。请补充说明需要回答的问题。'],
          ['generation_internal', '生成时发生内部错误（Internal），请稍后重试。'],
          ['generation_failed', '生成失败，CLI 未返回成功结果。'],
          ['protocol_error', '未能解析或验证 CLI 返回的响应。'],
          ['output_limit', '输出超过限制，请分段请求。'],
          ['cli_error', 'CLI 异常退出，请检查网络和登录状态。'],
        ])
        const message = aborted ? '请求已中止。' : error instanceof NativeError ? error.message :
          'Antigravity ' + (hints.get(error.code) ?? '请求失败。')
        record(aborted ? 'aborted' : 'error', message)
        terminal = failure(message, aborted)
      } else {
        record('ok')
        terminal = { type: 'finish', reason: { kind: 'stop' } }
      }
    } finally {
      controller.abort()
      await job.done
      if (!terminal) record('aborted')
      jobs.delete(id)
    }
    yield terminal
  }
  ctx.on('session/disposed', session => {
    for (const job of jobs.values()) if (job.session === session) job.controller.abort()
  }, { global: true })
  ctx.effect(() => async () => {
    life.abort()
    await Promise.all([...jobs.values()].map(job => job.done))
  })
}
