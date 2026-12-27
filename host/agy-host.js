import { createHash } from 'node:crypto'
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

export function registerAgy(ctx, llm, cli, native) {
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
        const rows = result.models.filter(m => valid(m?.id) && valid(m.label)).map(({ id, label }) => ({ id, label }))
        const grouped = groupModels(rows)
        const { models } = grouped
        routes = grouped.routes
        catalog = { available: result.available === true && models.length > 0, models }
        for (const field of ['version', 'quota', 'login', 'email', 'reason']) {
          if (typeof result[field] === 'string') catalog[field] = result[field]
        }
      } catch { catalog = { available: false, models: [], reason: 'Antigravity CLI 发现失败。' } }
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
    if (!signal || step !== 1 || modelSelection?.provider !== provider || decision.kind !== 'enter' ||
        !mainSession(agent.session)) return decision
    const inputs = messages.filter(m => ['user', 'retry'].includes(m.source?.kind))
    const [input] = inputs
    if (inputs.length === 1 && ownerInput(input) && decision.messages.some(m => ownerInput(m) &&
        m.id === input.id && m.source.rpcId === input.source.rpcId)) {
      claims.set(signal, { session: agent.session, input, model: modelSelection.model, turn })
    }
    return decision
  }, { global: true })

  ctx.on('llm/stream', (request, next) => {
    if (request.provider !== provider) return next()
    const claim = claims.get(request.signal)
    if (request.purpose === undefined && llm.isAgentLoopRequest?.(request)) {
      claims.delete(request.signal)
      return dispatch(request, claim)
    }
    return new Agy().stream()
  }, { global: true })

  async function* dispatch({ model, sessionId, signal, reasoningEffort }, claim) {
    const target = exactModel(listed(model), reasoningEffort)
    if (!claim || claim.model !== model || !target || !valid(sessionId) || claim.session.id !== sessionId ||
        ctx.sessions.get(sessionId) !== claim.session) return yield failure(denied)
    const { session, input, turn } = claim
    const id = slot(sessionId, model), prior = attempts.get(session)
    if (prior && (turn <= prior.turn || prior.rpcId === input.source.rpcId)) return yield failure(denied)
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
      requireSafe(ctx.sessions.get(sessionId) === session && exactModel(listed(model), reasoningEffort) === target, denied)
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
        const message = combined.aborted ? '请求已中止。' : error instanceof NativeError ? error.message :
          'Antigravity 请求失败。' + (typeof error.code === 'string' && /^[A-Z0-9_-]{1,48}$/.test(error.code) ? error.code : '')
        record(combined.aborted ? 'aborted' : 'error', message)
        terminal = failure(message, combined.aborted)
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
