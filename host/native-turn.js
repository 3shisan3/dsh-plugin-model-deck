import { normalize } from 'node:path'
import { NativeError, permissions, requireSafe, transport } from './native-rpc.js'

const same = (a, b) => typeof a === 'string' && normalize(a).toLowerCase() === normalize(b).toLowerCase()
const validId = value => typeof value === 'string' && /^[a-z0-9_-]{1,128}$/i.test(value)
const resumeError = '恢复原生线程失败。请检查 Codex 登录和线程状态，或手动重置绑定。'

async function handshake(rpc, cwd) {
  const hello = await rpc.call('initialize', {
    clientInfo: { name: 'model-deck', version: '0.4.0' }, capabilities: { experimentalApi: true },
  })
  requireSafe(hello.platformOs === 'windows' && hello.userAgent?.startsWith('model-deck/0.179.0 '),
    '仅验证过 Windows Codex 0.179.0，拒绝未知沙箱协议。')
  rpc.initialized()
  const { config, layers } = await rpc.call('config/read', { cwd, includeLayers: true })
  // An empty table override merges with, rather than clears, user MCP servers.
  requireSafe(Array.isArray(layers) && !layers.some(layer => layer.name.type === 'project' && !layer.disabledReason) &&
    config.mcp_servers && !Object.keys(config.mcp_servers).length && config.features?.apps === false &&
    config.features.plugins === false && config.features.hooks === false && config.web_search === 'disabled',
  '原生只读模式不允许项目配置、外部 MCP、插件或钩子。')
  const profile = config.permissions?.[permissions]
  const fs = profile?.filesystem
  requireSafe(config.approval_policy === 'never' && config.sandbox_mode === 'read-only' &&
    profile?.network?.enabled === false && Object.entries(profile.network).every(([key, value]) => key === 'enabled' || value == null) &&
    !profile.extends && !profile.workspace_roots && !profile.credentials &&
    fs?.[':minimal'] === 'read' && fs[':project_roots'] === 'read' &&
    Object.keys(fs).every(key => [':minimal', ':project_roots', 'glob_scan_max_depth'].includes(key)))
  // elevated denotes an already provisioned Windows sandbox, NOT tool elevation.
  // Codex's unelevated restricted token cannot enforce split filesystem reads.
  const ready = await rpc.call('windowsSandbox/readiness')
  requireSafe(config.windows?.sandbox === 'elevated' && ready.status === 'ready',
    '需要已配置并就绪的 Codex Windows elevated 沙箱；不会自动安装、提权或降级。')
}

async function thread(rpc, cwd, previous) {
  const options = { cwd, runtimeWorkspaceRoots: [cwd], permissions, approvalPolicy: 'never', useSearchMcp: false }
  const result = previous
    ? await rpc.call('thread/resume', { ...options, threadId: previous, excludeTurns: true })
      .catch(() => { throw new NativeError(resumeError) })
    : await rpc.call('thread/start', { ...options, ephemeral: false })
  const { thread, activePermissionProfile, sandbox, runtimeWorkspaceRoots } = result
  requireSafe(validId(thread?.id) && (!previous || thread.id === previous), resumeError)
  requireSafe(thread.ephemeral === false && thread.status?.type === 'idle' && same(result.cwd, cwd) &&
    same(thread.cwd, cwd) && runtimeWorkspaceRoots?.length === 1 && same(runtimeWorkspaceRoots[0], cwd) &&
    result.approvalPolicy === 'never' && activePermissionProfile?.id === permissions && !activePermissionProfile.extends &&
    sandbox?.type === 'readOnly' && sandbox.networkAccess === false)
  const status = await rpc.call('mcpServerStatus/list', { threadId: thread.id })
  requireSafe(Array.isArray(status.data) && !status.data.length && status.nextCursor === null, '拒绝外部 MCP 服务。')
  return thread.id
}

const clip = text => text.length > 16000 ? '…' + text.slice(-15999) : text
export function append(events, type, text) {
  const event = { type, text: clip(text) }
  events.push(event)
  if (events.length > 64) events.shift()
  return event
}

function stream(events, fail) {
  const items = new Map()
  function update(id, type, value, final = false) {
    if (!validId(id) || typeof value !== 'string') return
    if (!items.has(id)) {
      if (items.size >= 128) return fail('原生事件数量超限。')
      items.set(id, { event: append(events, type, '') })
    }
    const item = items.get(id)
    if (item.final || item.event.type !== type) return
    item.event.text = clip(final ? value : item.event.text + value)
    item.final = final
  }
  function consume(item, done) {
    if (item?.type === 'agentMessage' && done) update(item.id, 'assistant', item.text, true)
    if (item?.type === 'commandExecution') {
      const prior = items.get(item.id)
      if (!prior) update(item.id, 'tool', `$ ${item.command}\n`)
      if (done) {
        const output = item.aggregatedOutput == null ? items.get(item.id)?.event.text : `$ ${item.command}\n${item.aggregatedOutput}`
        update(item.id, 'tool', `${output}\n[${item.status} ${item.exitCode ?? '-'}]`, true)
      }
    }
    if (['fileChange', 'mcpToolCall', 'dynamicToolCall', 'collabAgentToolCall', 'subAgentActivity',
      'webSearch', 'imageView', 'imageGeneration', 'hookPrompt'].includes(item?.type)) fail('拒绝非只读或额外工具。')
  }
  return (method, p, finish) => {
    if (method === 'item/agentMessage/delta') update(p.itemId, 'assistant', p.delta)
    if (method === 'item/commandExecution/outputDelta') update(p.itemId, 'tool', p.delta)
    if (method === 'item/started' || method === 'item/completed') consume(p.item, method === 'item/completed')
    if (method === 'error' && !p.willRetry) fail('Codex 回合失败，请检查本机登录和网络。')
    if (method === 'turn/completed') {
      for (const item of p.turn.items ?? []) consume(item, true)
      if (p.turn.status === 'interrupted') append(events, 'info', '原生回合已中断。')
      else if (p.turn.status !== 'completed' || p.turn.error) return fail('Codex 回合失败。')
      finish()
    }
  }
}

export async function run({ job, state, text, spawn, bind, check }) {
  const { cwd, events } = state
  let rpc, threadId, turnId, error, finished, timer, grace, starting = false
  const controller = new AbortController()
  const early = []
  let complete
  const done = new Promise(resolve => { complete = resolve })
  function finish() { finished = true; complete() }
  function fail(message) {
    if (finished) return
    error = message
    finish()
    controller.abort()
  }
  const apply = stream(events, fail)
  function notify(method, p) {
    if (finished || job.stopping && method !== 'turn/completed' && method !== 'closed') return
    if (method === 'closed') return fail('Codex 连接意外断开。')
    if (method === 'denied') return append(events, 'info', '已拒绝审批或外部工具请求。')
    if (!threadId || p?.threadId !== threadId) return
    if (starting) {
      if (early.length >= 64) return fail('原生回合启动事件过多。')
      early.push([method, p])
      return
    }
    if (!turnId || (method === 'turn/completed' ? p.turn?.id : p.turnId) !== turnId) return
    if (job.stopping) finish()
    else apply(method, p, finish)
  }
  job.stop = (force = false) => {
    if (job.stopping || finished) return
    job.stopping = true
    if (force || !turnId) return fail('已停止。')
    grace = setTimeout(() => fail('已停止。'), 2500)
    rpc.call('turn/interrupt', { threadId, turnId }).catch(() => fail('已停止。'))
  }
  try {
    timer = setTimeout(() => fail('Codex 启动超时。'), 30000)
    rpc = transport(spawn(cwd), notify, controller.signal)
    await handshake(rpc, cwd)
    threadId = await thread(rpc, cwd, state.threadId)
    check()
    if (!state.threadId) await bind(threadId)
    controller.signal.throwIfAborted()
    check()
    starting = true
    const result = await rpc.call('turn/start', { threadId, cwd, permissions, runtimeWorkspaceRoots: [cwd],
      approvalPolicy: 'never', input: [{ type: 'text', text, text_elements: [] }] })
    turnId = result.turn?.id
    requireSafe(validId(turnId), 'Codex 未返回回合标识。')
    clearTimeout(timer)
    timer = setTimeout(() => fail('Codex 回合超时。'), 600000)
    starting = false
    for (const args of early) notify(...args)
    early.length = 0
    await done
  } catch (e) {
    error ??= e instanceof NativeError ? e.message : 'Codex 请求失败，请检查本机安装、登录和沙箱。'
  } finally {
    finished = true
    clearTimeout(timer)
    clearTimeout(grace)
    await rpc?.close()
    if (job.stopping) append(events, 'info', '已停止。')
    else if (error) append(events, 'error', error)
  }
}
