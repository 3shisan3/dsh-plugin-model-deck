import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const routes = new Map([
  ['builtin', ['spawn', 'subagent']],
  ['codex', ['codex', 'subagent_codex']],
  ['codebuddy_intl', ['codebuddy_intl', 'codebuddy_intl']],
  ['codebuddy', ['acp-codebuddy', 'codebuddy']],
])

export function fullAccess(agent) {
  const mode = agent.ctx.get('permissionPresets')?.current(agent.session)
  if (mode === 'danger-full-access') return true
  if (mode !== 'custom') return false
  const sandbox = agent.ctx.get('sandboxPolicy')?.overrideOf?.(agent.session) ?? agent.ctx.get('shell')?.sandboxMode
  return sandbox === 'danger-full-access'
}

function visible(tools, agent, name) {
  if (tools.get(name, agent)) return true
  // DSH 0.3 PTC exposes only run_code at the root. Its scoped source still
  // applies agent restrictions. Fail closed if that compatibility seam is absent.
  return tools.get('run_code', agent) && tools.registrations?.get?.(name, agent)
}

// Optional Cordis services: property access requires a declared injection.
function lookup(agent, ctx, key, method) {
  const scoped = agent.ctx.get(key)
  if (typeof scoped?.[method] === 'function') return scoped
  return typeof ctx.get === 'function' ? ctx.get(key) : ctx[key]
}

function childRoute(agent, ctx) {
  const selection = lookup(agent, ctx, 'subagentModelSelection', 'defaultRoute')
  const route = selection?.defaultRoute?.()
  if (!route?.provider || !route.model || route.provider === 'deck-agy') return
  return { provider: route.provider, model: route.model }
}

// Read only the invoking agent’s scoped capabilities. No prompt, files or network.
export function delegationHealth(ctx, agent) {
  if (!agent) return { active: false }
  const service = lookup(agent, ctx, 'subagents', 'getProvider')
  const tools = lookup(agent, ctx, 'tools', 'get')
  const agents = lookup(agent, ctx, 'agents', 'get')
  const targets = {}
  for (const [target, [provider, tool]] of routes) {
    const backend = service?.getProvider(provider)
    targets[target] = { visible: !!tools && !!visible(tools, agent, tool), registered: backend?.name === provider,
      independent: backend?.inheritsParentContext === false,
      ...(target === 'builtin' && { configured: !!childRoute(agent, ctx) }) }
  }
  return { active: agents?.get(agent.id) === agent, fullAccess: fullAccess(agent), ptc: !!tools?.get('run_code', agent), targets }
}

const known = new Set(['UNAUTHORIZED', 'NO_PROVIDER', 'PROVIDER_CHANGED', 'INVALID_CWD',
  'EXEC_HOST_CWD_UNSUPPORTED', 'MODEL_NOT_FOUND', 'INVALID_MODEL', 'MODEL_UNAVAILABLE',
  'DEPTH_EXCEEDED', 'ACTIVATION_LIMIT_REACHED', 'CANCELLED', 'UNSUPPORTED_CAPABILITY',
  'WORKING_DIRECTORY_UNAVAILABLE', 'DRAINING', 'ENOENT', 'EACCES', 'ETIMEDOUT'])

function reply(output) {
  let text = ''
  for (const block of output) {
    if (block?.type !== 'text' || typeof block.text !== 'string') continue
    text += (text ? '\n' : '') + block.text.slice(0, 8193 - text.length)
    if (text.length > 8192) break
  }
  const clean = text.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, '')
    .replace(/-----BEGIN [^\n]*PRIVATE KEY-----[\s\S]*/gi, '[redacted]')
    .replace(/(?:authorization|cookie|api[-_ ]?key|token|password|secret|bearer|sk-|gh[pousr]_|github_pat_|https?:\/\/|[a-z]:[\\/]|\/(?:home|Users)\/).*/gi, '[redacted]')
  return text.length > 8192 ? clean.slice(0, 8191) + '…' : clean.slice(0, 8192)
}

// Caller owns approval, external authorization and deduplication.
export async function delegateTask({ ctx, agent, signal, target, prompt, cwd }) {
  let stage = 'request'
  let cancel
  try {
    signal.throwIfAborted()
    const [provider, tool] = routes.get(target) ?? []
    if (!provider || typeof prompt !== 'string' || !prompt.trim()) throw new Error()
    stage = 'permission'
    if (!fullAccess(agent)) throw new Error()
    stage = 'tools'
    const tools = lookup(agent, ctx, 'tools', 'get')
    if (!tools) throw new Error()
    stage = 'visibility'
    if (!visible(tools, agent, tool)) throw new Error()
    stage = 'subagents'
    const service = lookup(agent, ctx, 'subagents', 'getProvider')
    if (!service) throw new Error()
    stage = 'provider'
    const backend = service.getProvider(provider)
    if (backend?.name !== provider || backend.inheritsParentContext !== false) throw new Error()
    stage = 'model'
    const agentOptions = target === 'builtin' ? childRoute(agent, ctx) : undefined
    if (target === 'builtin' && !agentOptions) throw new Error()
    stage = 'start'
    const cancelled = new Promise((_, reject) => {
      cancel = () => reject(new Error())
      signal.addEventListener('abort', cancel, { once: true })
    })
    const starting = Promise.resolve(service.startActivation({
      provider, parent: agent, signal, label: target, delivery: 'caller',
      ...(agentOptions && { agentOptions }),
      ...(cwd && { cwd }), prompt: [{ type: 'text', text: prompt }],
    }))
    let activation
    try {
      activation = await Promise.race([starting, cancelled])
    } catch (error) {
      // A provider may finish starting after cancellation.
      starting.then(late => {
        Promise.resolve(late.result).catch(() => {})
        return late.dispose()
      }).catch(() => {})
      throw error
    }
    let text
    try {
      stage = 'result'
      const result = await Promise.race([activation.result, cancelled])
      if (result?.stopReason !== 'completed') {
        const reason = result?.stopReason
        stage = ['aborted', 'error', 'max-tokens', 'refusal'].includes(reason) ? 'stop_' + reason : 'stop_unknown'
        throw new Error()
      }
      stage = 'output'
      text = reply(result.output)
      if (!text.trim()) throw new Error()
    } finally {
      if (text?.trim()) stage = 'dispose'
      await Promise.race([activation.dispose(), cancelled])
    }
    signal.throwIfAborted()
    return text
  } catch (error) {
    const code = signal?.aborted ? signal.reason?.name === 'TimeoutError' ? 'timeout' : 'cancelled'
      : known.has(error?.code) ? stage + '_' + error.code : stage
    throw Object.assign(new Error(signal?.aborted ? 'Delegation cancelled' : 'Delegation failed'), { code })
  } finally {
    if (cancel) signal.removeEventListener('abort', cancel)
  }
}

const names = { builtin: 'DSH 子智能体', codex: 'Codex', codebuddy_intl: 'CodeBuddy 国际版', codebuddy: 'CodeBuddy 国内版' }

const reasons = {
  model: '请在 DSH 子智能体设置中选择非 agy 的默认模型',
  directory: '无法准备临时目录', permission: '当前会话不允许委派', tools: '未挂载工具服务',
  visibility: '当前 Agent 看不到该通道工具', subagents: '未挂载委派服务', provider: '未找到独立后端',
  start: '宿主启动子任务失败', result: '等待子任务结果失败', output: '未返回可用文本',
  stop: '后端未正常完成', timeout: '等待后端超时', cancelled: '已取消',
  dispose: '释放子任务失败', cleanup: '清理临时目录失败',
}

// Only the current owner message can request dispatch. Never interpret model output or history.
export function delegationRequest(text) {
  if (/^test codex and codebuddy[.!]?$/i.test(text.trim())) text = '实测调用 Codex 和 CodeBuddy'
  // Only a complete, affirmative connectivity command authorizes a fixed probe.
  const match = /^(?:请)?(?:帮我)?(?:分别|同时|并行)?(实测调用|调用|委派给|让|使用)\s*(?:本机)?(codex|codebuddy(?:国际版|国内版|_intl)?)(?:\s*(?:和|与|、|及|,|，|\+)\s*(codex|codebuddy(?:国际版|国内版|_intl)?))?(?:\s*[:：]\s*([\s\S]+)|[。！!])?$/iu.exec(text.trim())
  if (!match) return
  const targets = new Set(match.slice(2, 4).filter(Boolean).map(x => x.toLowerCase() === 'codex' ? 'codex' :
    x.endsWith('国内版') ? 'codebuddy' : 'codebuddy_intl'))
  const probe = match[1] === '实测调用' && !match[4]
  return { targets: [...targets], probe, prompt: match[4]?.trim() || '只回复 OK，不使用工具或访问项目。' }
}

export async function runDelegation({ ctx, agent, request, cwd, current, signal, approve, emit, onResult }) {
  const labels = request.targets.map(k => names[k])
  const title = '将以下任务发给 ' + labels.join('、') + '。外部服务可能消耗额度，子任务可使用当前目录及已有工具权限。'
  const detail = { destinations: labels, task: request.prompt, directory: cwd }
  if (!request.probe && !await approve(title, detail)) return false
  const deadline = AbortSignal.any([signal, AbortSignal.timeout(300_000)])
  async function run(target) {
    if (!current()) return false
    let dir, text
    let code = 'directory'
    try {
      if (request.probe && !deadline.aborted) dir = mkdtempSync(join(tmpdir(), 'deck-probe-'))
      text = await delegateTask({ ctx, agent, target, prompt: request.prompt, cwd: dir ?? cwd, signal: deadline })
      code = !request.probe || /^OK[.!。！]?$/i.test(text.trim()) ? 'ok' : 'unexpected'
    } catch (error) {
      if (error.message === 'Delegation failed' || error.message === 'Delegation cancelled') code = error.code
    } finally {
      try { if (dir) rmSync(dir, { recursive: true, force: true, maxRetries: 2 }) } catch { code = 'cleanup' }
    }
    if (!current()) return false
    try { Promise.resolve(onResult?.(target, code)).catch(() => {}) } catch {}
    const ok = code === 'ok'
    emit(names[target] + '：' + (ok ? request.probe ? 'OK' : '\n' + text
      : code === 'unexpected' ? '收到回复，但不是预期的 OK。'
      : (reasons[code.split('_')[0]] ?? '委派未完成') + '（' + code + '）。'))
    return ok
  }
  // Probes have distinct empty working directories. Never race project writes.
  if (request.probe) return (await Promise.all(request.targets.map(run))).every(Boolean)
  const results = []
  for (const target of request.targets) results.push(await run(target))
  return results.every(Boolean)
}
