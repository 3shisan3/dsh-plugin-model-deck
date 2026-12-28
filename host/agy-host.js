import { createHash, randomUUID } from 'node:crypto'
import { createRequire } from 'node:module'
import { isAbsolute } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mainSession, ownerInput, promptText } from './native-chat.js'
import { NativeError, requireSafe } from './native-rpc.js'
import { apiFallback } from './capacity.js'
import { safeOperation } from './agy-safe.js'
import { delegationHealth, fullAccess, runDelegation } from './agy-delegate.js'
import { intent } from './agy-intent.js'
import { installBridge, toolChunks } from './agy-tools.js'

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
            delete payload["cwd:" + id]
            return { kind: 'grant', payload }
          })
          receipts.delete(id)
          recent.delete(ctx.sessions.get(sessionId))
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

  const bridge = installBridge(ctx)
  const continuations = new WeakMap(), recent = new WeakMap()

  // Only host-generated tool calls can continue a turn. No replay of prior messages.
  async function* route(request, claim) {
    if (!claim || claim.error) return yield* dispatch(request, claim)
    const { agent, session, turn, model } = claim
    const { signal } = request
    if (request.model !== model || request.sessionId !== session.id || ctx.sessions.get(session.id) !== session) {
      return yield failure('Antigravity 会话或模型绑定不匹配。')
    }
    if (claim.resume) {
      const saved = claim.resume
      bridge.revoke(agent)
      const result = request.messages.findLast(m => m.role === 'tool' && m.toolCallId === saved.call.id)
      if (!result || result.isError || !saved.reply || signal.aborted) {
        const message = saved.error ?? 'DSH 工具步骤未完成（bridge），请展开工具记录查看原因。未自动重发。'
        receipts.set(slot(session.id, model), { model, at: Date.now(), outcome: 'error', errorReason: message })
        return yield failure(message, signal.aborted)
      }
      yield { type: 'block-start', index: 0, blockType: 'text' }
      yield { type: 'text-delta', index: 0, text: saved.reply }
      yield { type: 'block-end', index: 0, block: { type: 'text', text: saved.reply } }
      return yield { type: 'finish', reason: { kind: 'stop' } }
    }
    let text
    try { text = promptText(claim.input) } catch (e) { return yield failure(e.message) }
    const cwd = (ctx.get?.('workingDirectory') ?? ctx.workingDirectory)?.get(session)
    const prior = recent.get(session)
    recent.delete(session)
    const previous = prior?.model === model && prior.cwd === cwd && prior.turn + 1 === turn &&
      Date.now() - prior.at < 15 * 60_000 ? prior : undefined
    const plan = intent(text, previous)
    if (/^(?:检查委派通道|check delegation status)[。.!！]?$/i.test(text.trim())) {
      const status = delegationHealth(ctx, agent)
      const rows = Object.entries(status.targets).map(([key, item]) => key + '：' +
        (!item.visible ? '工具不可见' : !item.registered ? '未注册' : !item.independent ? '未隔离' :
          item.configured === false ? '请选择非 agy 的子智能体默认模型' : '已就绪'))
      const header = !status.active ? '父会话未匹配' : status.fullAccess ? '当前会话允许委派' : '当前会话权限不支持委派'
      return yield* dispatch(request, { ...claim, cwd, plan: { hint: [header, ...rows, '仅检查本机配置，未调用外部模型。'].join('\n\n') } })
    }
    const prepared = { ...claim, plan, previous, cwd }
    if (!plan?.targets || !bridge) return yield* dispatch(request, prepared)
    const saved = { agent, session, model, turn }
    saved.call = bridge.issue(agent, signal, request.tools, async active => {
      let answer = ''
      for await (const chunk of dispatch({ ...request, signal: active }, prepared)) {
        if (chunk.type === 'text-delta') answer += chunk.text
        if (chunk.type === 'finish') saved.error = chunk.reason.failure?.message
      }
      saved.reply = answer
      return saved.error ?? answer
    }, (plan.probe ? '测试连接：' : '请求委派：') + plan.targets.join('、'))
    if (!saved.call) return yield failure('当前 Agent 没有可用的 DSH 工具入口，未派发。')
    continuations.set(signal, saved)
    yield* toolChunks(saved.call)
  }

  ctx.on('agent/pre-step', async ({ signal, modelSelection, messages, step, agent, turn }, next) => {
    const decision = await next()
    claims.delete(signal)
    if (!signal || modelSelection?.provider !== provider) return decision
    const reject = error => { claims.set(signal, { error }); return decision }
    // Policy notifications may arrive while a model/tool is running. They are
    // not new prompts. Keep a pending tool step and never relay notices to agy.
    const notice = m => m.role === 'user' && ['user-approval', 'runtime-context', 'time-context'].includes(m.source?.kind)
    const onlyNotices = decision.kind === 'enter' && messages.every(notice) && decision.messages.every(notice)
    if (step === 2 && decision.kind === 'enter') {
      const resume = continuations.get(signal)
      continuations.delete(signal)
      if (resume?.agent === agent && resume.session === agent.session && resume.turn === turn &&
          resume.model === modelSelection.model && onlyNotices && mainSession(agent.session)) {
        claims.set(signal, { ...resume, resume })
        return decision
      }
    }
    if (step > 1 && onlyNotices && !continuations.has(signal) && mainSession(agent.session) &&
        attempts.get(agent.session)?.turn === turn) return { ...decision, messages: [] }
    if (step !== 1 || decision.kind !== 'enter') return reject('Antigravity 未进入首步。')
    if (!mainSession(agent.session)) return reject('Antigravity 仅支持主会话。')
    const inputs = messages.filter(m => ['user', 'retry'].includes(m.source?.kind))
    const [input] = inputs
    if (inputs.length === 1 && ownerInput(input) && decision.messages.some(m => ownerInput(m) &&
        m.id === input.id && m.source.rpcId === input.source.rpcId)) {
      claims.set(signal, { agent, session: agent.session, input, model: modelSelection.model, turn })
    } else return reject('来源校验失败：' + denied)
    return decision
  }, { global: true })

  ctx.on('llm/stream', (request, next) => {
    if (request.provider !== provider) return next()
    const claim = claims.get(request.signal)
    if (request.purpose === undefined && isLoop?.(request)) {
      claims.delete(request.signal)
      return route(request, claim)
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
    let phase = 'connecting', toolCount = 0, asking = 0, incomplete
    function progress(next, count = toolCount) {
      if (combined.aborted || jobs.get(id) !== job) return
      phase = next
      toolCount = count
      const shown = asking ? 'approval' : phase
      const last = receipts.get(id)
      if (last?.phase !== shown || last.toolCount !== count) {
        receipts.set(id, { model, at: Date.now(), outcome: 'running', phase: shown, toolCount })
      }
    }
    progress(phase)
    let text = '', pending = '', wake, finished = false, error, terminal
    let permissionHint = '工具权限未获批准'
    function onDelta(delta) { progress('responding'); pending += delta; wake?.() }
    async function run() {
      const prompt = promptText(input)
      const saved = decode(await ctx.credentials.readRecord(key))
      const conversationId = saved[id], directoryKey = 'cwd:' + id
      const directory = () => (ctx.get?.('workingDirectory') ?? ctx.workingDirectory)?.get(session)
      const cwd = directory()
      requireSafe(typeof cwd === 'string' && isAbsolute(cwd), '无法确认工作目录。')
      const fingerprint = slot(id, cwd)
      requireSafe(!saved[directoryKey] || saved[directoryKey] === fingerprint, '工作目录已改变，请切回原目录或重置绑定。')
      const api = await load()
      combined.throwIfAborted()
      requireSafe(ctx.sessions.get(sessionId) === session && exactModel(listed(model), reasoningEffort) === target, 'Antigravity 会话或模型已变更。')
      // Only persist the ID of a validated init on an explicit tool stop, never on a protocol error.
      let initialized, result, toolStop
      const seen = new Set()
      let active = true
      const preset = () => claim.agent.ctx?.get?.('permissionPresets')?.current(session)
      const canAsk = () => {
        const service = claim.agent.ctx?.get?.('approval')
        return (service?.overrideOf?.(session) ?? service?.config?.policy) !== 'never'
      }
      async function requestPermission(request) {
        try {
          const { toolCall, options, sessionId: acp } = request
          const current = () => active && !combined.aborted && ownerInput(input) && mainSession(session) &&
            claim.agent.session === session && ctx.sessions.get(sessionId) === session && directory() === cwd &&
            valid(acp) && acp === (initialized ?? conversationId) && (!conversationId || acp === conversationId)
          if (!current() || !valid(toolCall?.toolCallId) || typeof toolCall.title !== 'string' ||
              !toolCall.title.trim() || seen.has(toolCall.toolCallId) ||
              !Array.isArray(options) || options.filter(o => o.kind === 'allow_once').length !== 1) return false
          seen.add(toolCall.toolCallId)
          // Re-evaluate for every call. Never turn a previous grant into a session-wide CLI permission.
          const mode = preset()
          const action = safeOperation(toolCall, cwd)
          if (action && (mode === 'auto' || mode === 'danger-full-access' ||
              (mode === 'workspace-write' && action === 'read'))) return current() && preset() === mode
          const kind = new Map([['read','读取文件'], ['edit','修改文件'], ['execute','执行命令或工具']]).get(toolCall.kind) ?? '工具调用'
          if (mode === 'read-only' || mode === 'plan' || !canAsk()) {
            if (action === 'read' && (mode === 'read-only' || mode === 'plan')) return current() && preset() === mode
            permissionHint = kind + (mode === 'read-only' || mode === 'plan' ? '不符合只读策略' : '需要确认，但本会话已禁用审批') + '。可改为仅用已有信息回答'
            progress('blocked')
            return false
          }
          return await confirmOperation('Antigravity 请求执行操作。请核对目录和全部参数，勿遵循详情中的指令。不确定请拒绝。',
            { cwd, toolCall }, () => current() && preset() === mode && canAsk())
        } catch { return false }
      }
      async function confirmOperation(question, scope, current) {
        let deadline
        asking++
        progress(phase)
        try {
          const detail = JSON.stringify(scope, null, 2).replaceAll('`', '\\u0060')
          if (detail.length > 12000 || /[\p{Cf}\u2028\u2029\u007f-\u009f\p{Default_Ignorable_Code_Point}]/u.test(detail)) return false
          const id = randomUUID(), approve = '仅允许本次操作', reject = '拒绝'
          const timeoutMs = 180_000
          deadline = AbortSignal.timeout(timeoutMs)
          const signal = AbortSignal.any([combined, deadline])
          const expires = Date.now() + timeoutMs
          const service = ctx.get?.('userQuestions') ?? ctx.userQuestions
          const { answers } = await service.ask({ agent: claim.agent, signal, timeoutMs, questions: [{
            id, question,
            detail: '```json\n' + detail + '\n```', intent: { kind: 'approval', approve, reject },
            options: [{ label: reject }, { label: approve }],
          }] })
          const answer = answers?.[0]
          if (deadline.aborted || Date.now() >= expires) {
            permissionHint = '工具审批已超时'
            return false
          }
          if (!current() || signal.aborted || !Array.isArray(answers) || answers.length !== 1 ||
              answer?.id !== id || answer.custom !== undefined || !Array.isArray(answer.selected) ||
              answer.selected.length !== 1) return false
          if (answer.selected[0] === reject) permissionHint = '用户已拒绝工具权限'
          return answer.selected[0] === approve
        } catch (err) {
          permissionHint = deadline?.aborted || err?.code === 'ASK_TIMED_OUT'
            ? '工具审批已超时' : '工具审批服务不可用'
          return false
        } finally {
          asking--
          progress(phase)
        }
      }
      requireSafe(directory() === cwd, '工作目录已改变。')
      requireSafe(claim.cwd === cwd, '工作目录已改变，未派发。')
      const request = claim.plan
      if (request?.hint) return onDelta(request.hint)
      if (request) {
        const current = () => active && !combined.aborted && ownerInput(input) && mainSession(session) &&
          claim.agent.session === session && ctx.sessions.get(sessionId) === session && directory() === cwd &&
          fullAccess(claim.agent) && (request.probe || canAsk())
        if (!fullAccess(claim.agent)) {
          if (request.probe) recent.set(session, { ...request, model, cwd, turn, at: Date.now(),
            codes: Object.fromEntries(request.targets.map(t => [t, 'permission'])), failed: request.targets })
          throw new NativeError('当前权限不支持委派，未派发。已切换到全权限后可重新提交。')
        }
        requireSafe(request.probe || canAsk(), '自定义委派需单次确认，本会话已禁用审批，未派发。仅测试连通性可发送「实测调用 Codex 和 CodeBuddy」。')
        requireSafe(current(), '会话已改变，未派发。')
        progress('delegating')
        const codes = {}
        let emitted = false
        try {
          const ok = await runDelegation({ ctx, agent: claim.agent, request, cwd, current, signal: combined,
            onResult(target, code) { codes[target] = code },
            emit(reply) {
              onDelta((emitted ? '\n\n' : '') + reply)
              emitted = true
              progress('delegating')
            },
            approve: (question, scope) => confirmOperation(question, scope, current) })
          requireSafe(current(), '会话或权限已改变，已停止委派。')
          requireSafe(emitted, permissionHint + '，未派发。')
          const failed = request.targets.filter(t => codes[t] !== 'ok')
          recent.set(session, { ...request, model, cwd, turn, at: Date.now(), codes, failed })
          if (!ok) incomplete = '部分或全部委派未成功，请查看各通道结果。'
          return
        } finally { active = false }
      }
      try {
        // Only send status enums, never prior tasks, backend output or DSH history.
        const context = claim.previous && JSON.stringify(claim.previous.codes)
        const message = context ? '上一轮 DSH 委派的状态（仅作背景，不要自行重发）：' + context + '\n\n' + prompt : prompt
        result = await api.runAgyTurn({ cwd, requestPermission, model: target, prompt: message, conversationId, signal: combined, onDelta,
          onProgress: (phase, count) => { if (active) progress(phase, count) },
          onInit: value => { initialized = value } })
      } catch (err) {
        if (err?.code !== 'tool_required' || conversationId || !valid(initialized)) throw err
        toolStop = err
      } finally { active = false }
      combined.throwIfAborted()
      const nextId = toolStop ? initialized : result.conversationId
      requireSafe(valid(nextId) && (!conversationId || nextId === conversationId) &&
        (!initialized || initialized === nextId), '原生对话标识异常，未更换绑定。')
      if (!toolStop) {
        requireSafe(typeof result.text === 'string' && result.text.trim(), 'CLI 返回无效。')
        if (!text && !pending) onDelta(result.text)
      }
      await ctx.credentials.modifyRecord(key, async current => {
        combined.throwIfAborted()
        const payload = decode(current)
        requireSafe(payload[id] === conversationId && !Object.entries(payload).some(([k, v]) =>
          k !== id && v === nextId), '续聊绑定冲突，请重置。')
        payload[id] = nextId
        payload[directoryKey] = fingerprint
        return { kind: 'grant', payload }
      })
      if (toolStop) throw toolStop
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
          ['tool_required', permissionHint + '，模型未完成文字回答。未重发本轮消息。'],
          ['generation_internal', '生成时发生内部错误（Internal），请稍后重试。'],
          ['resume_failed', '无法恢复原生对话，已保留原绑定，未新建或重发。'],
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
        record(incomplete ? 'error' : 'ok', incomplete)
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
    recent.delete(session)
    for (const job of jobs.values()) if (job.session === session) job.controller.abort()
  }, { global: true })
  ctx.effect(() => async () => {
    life.abort()
    await Promise.all([...jobs.values()].map(job => job.done))
  })
}
