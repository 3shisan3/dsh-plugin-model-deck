import { createAgyProtocol } from './agy-acp.js'
import childProcess from 'node:child_process'
import fs from 'node:fs'
import { join, isAbsolute } from 'node:path'
import { homedir, tmpdir } from 'node:os'

const modelId = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const failure = code => Object.assign(new Error(code), { code })

// Never resolve PATH, project wrappers or a user-supplied command.
function executable() {
  const file = process.platform === 'win32'
    ? join(homedir(), 'AppData/Local/agy/bin/agy.exe')
    : join(homedir(), '.local/bin/agy')
  if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile()) throw failure('unavailable')
  return file
}

async function invoke(args, signal, turn) {
  if (signal?.aborted) throw failure('aborted')
  let temporary, reason = 'unavailable'
  try {
    const file = executable()
    const cwd = turn?.cwd ?? (temporary = fs.mkdtempSync(join(tmpdir(), 'deck-agy-')))
    const env = {}
    for (const key of ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'TEMP', 'TMP', 'LANG']) {
      if (process.env[key]) env[key] = process.env[key]
    }
    return await new Promise((resolve, reject) => {
      const help = args[0] === '--help'
      const child = childProcess.spawn(file, args, { cwd, shell: false, windowsHide: true, env, stdio: ['pipe', 'pipe', help ? 'pipe' : 'ignore'] })
      let diagnostic = ''
      let buffer = '', size = 0, stopped = false, result, consume
      function stop(code) {
        if (stopped) return
        stopped = true
        clearTimers()
        reason = code
        child.kill('SIGKILL')
        child.stdout.destroy()
        child.stderr?.destroy()
        child.stdin.destroy()
      }
      const abort = () => stop('aborted')
      const timeout = () => stop('timeout')
      let remaining = turn ? 125000 : 20000
      let timer = setTimeout(timeout, remaining), hardTimer
      function clearTimers() {
        clearTimeout(timer)
        clearTimeout(hardTimer)
      }
      if (turn?.cwd && turn.requestPermission) {
        hardTimer = setTimeout(timeout, 12 * 60_000)
        let started = performance.now(), pending = 0
        const ask = turn.requestPermission
        turn.requestPermission = async request => {
          // Overlapping approvals share one pause.
          if (pending++ === 0) {
            clearTimeout(timer)
            remaining -= performance.now() - started
            if (remaining <= 0) return timeout()
          }
          try { return await ask(request) } finally {
            if (--pending === 0 && !stopped) {
              started = performance.now()
              timer = setTimeout(timeout, Math.ceil(remaining))
            }
          }
        }
      }
      signal?.addEventListener('abort', abort, { once: true })
      child.on('error', () => stop('unavailable'))
      child.stdin.on('error', () => stop('io_error'))
      child.stdout.on('error', () => stop('io_error'))
      if (help) child.stderr.on('error', () => stop('io_error')).setEncoding('utf8').on('data', chunk => {
        size += Buffer.byteLength(chunk)
        if (size > 8 * 1024 * 1024) return stop('output_limit')
        diagnostic += chunk
      })
      child.stdout.setEncoding('utf8').on('data', chunk => {
        if (stopped || result) return
        size += Buffer.byteLength(chunk)
        if (size > 8 * 1024 * 1024) return stop('output_limit')
        buffer += chunk
        if (!turn) return
        const lines = buffer.split('\n')
        buffer = lines.pop()
        try {
          for (const line of lines) {
            if (stopped || result) break
            if (!line.trim()) continue
            const issue = consume(JSON.parse(line))
            if (issue) return stop(issue)
          }
        } catch { stop('protocol_error') }
      })
      child.once('close', code => {
        clearTimers()
        signal?.removeEventListener('abort', abort)
        if (stopped) return reject()
        stopped = true
        if (code !== 0) { reason = 'cli_error'; return reject() }
        if (turn && !result) { reason = 'protocol_error'; return reject() }
        resolve(turn ? result : help ? `${buffer}\n${diagnostic}` : buffer.trim())
      })
      if (!turn) return child.stdin.end()
      const send = frame => {
        if (stopped || result || !child.stdin.writable) return
        try { child.stdin.write(JSON.stringify(frame) + '\n') } catch { stop('io_error') }
      }
      consume = createAgyProtocol(turn, cwd, send, value => {
        result = value
        child.stdin.end()
      })
    })
  } catch { throw failure(reason) } finally {
    if (temporary) await fs.promises.rm(temporary, { recursive: true, force: true, maxRetries: 3 }).catch(() => {})
  }
}

function usageSummary(data) {
  const lines = []
  if (data.status !== 'SUCCESS') return {}
  for (const group of data.command.data.groups) {
    const label = group.name === 'Gemini Models' ? 'Gemini' : group.name === 'Claude and GPT models' ? 'Claude/GPT' : null
    if (!label) continue
    for (const { window, remaining_fraction: left, reset_time: reset } of group.buckets) {
      if (!/^(weekly|5h)$/.test(window) || !Number.isFinite(left) || left < 0 || left > 1) continue
      const suffix = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(reset) ? ` · 重置 ${reset}` : ''
      lines.push(`${label} ${window} 剩余 ${+(100 * left).toFixed(2)}%${suffix}`)
    }
  }
  return lines.length ? { login: '已登录', quota: lines.join('\n') } : {}
}

export function parseAgyEfforts(help) {
  const options = /(?:^|\s)--effort[ \t][^()\r\n]*(?:\r?\n[ \t]+(?![- \t])[^()\r\n]*)?\(([^()\r\n]+)\)/m.exec(help)
  const choices = options?.[1].split('|').map(s => s.trim()) ?? []
  return ['none', 'low', 'medium', 'high', 'xhigh', 'max'].filter(e => choices.includes(e))
}

export async function discoverAgyEfforts({ signal } = {}) {
  try { return parseAgyEfforts(await invoke(['--help'], signal)) } catch { return [] }
}

export async function agyIdentity({ signal } = {}) {
  const status = await invoke(['login', '--status'], signal).catch(() => '')
  const email = /^Signed in as ([\w.+%-]+@[\w.-]+\.[a-z]{2,})(?: \([^@\r\n]*\))?\.?$/i.exec(status)?.[1]
  return email || (/^(?:not (?:signed|logged) in|signed out|logged out)\.?$/i.test(status) ? false : undefined)
}

export async function discoverAgy({ signal, onPartial } = {}) {
  const report = value => {
    try { Promise.resolve(onPartial?.(value)).catch(() => {}) } catch {}
  }
  const capability = { platform: process.platform, arch: process.arch, sandbox: '--sandbox', cliVersion: null, reason: null }
  try {
    const cancelLogin = new AbortController()
    const versionProbe = invoke(['--version'], signal)
    const login = agyIdentity({ signal: signal ? AbortSignal.any([signal, cancelLogin.signal]) : cancelLogin.signal })
    try {
      const version = await versionProbe
      if (!/^\d+\.\d+\.\d+$/.test(version)) throw failure('unsupported')
      capability.cliVersion = version
    } catch (error) {
      cancelLogin.abort()
      throw error
    }
    const version = capability.cliVersion
    const confirm = async first => {
      const identity = await first
      if (signal?.aborted) throw failure('aborted')
      return identity ?? agyIdentity({ signal })
    }
    const before = await confirm(login)
    if (signal?.aborted) throw failure('aborted')
    report({ cliVersion: version, email: before || undefined, signedOut: before === false })
    if (before === undefined) return { ...capability, reason: 'identity_unknown', available: false, models: [] }
    const [list, summary] = await Promise.allSettled([
      invoke(['models'], signal),
      invoke(['usage', '--json'], signal).then(raw => usageSummary(JSON.parse(raw))),
    ])
    const rows = list.value ?? ''
    const models = []
    for (const line of rows.split(/\r?\n/)) {
      const [id, label] = line.split('\t')
      if (modelId.test(id) && label && /^[\w .()+-]{1,120}$/.test(label)) models.push({ id, label })
    }
    const usage = summary.value ?? {}
    if (signal?.aborted) throw failure('aborted')
    report({ models: models.map(m => ({ ...m })), quota: usage.quota })
    const email = before === false ? await agyIdentity({ signal }) : await confirm(agyIdentity({ signal }))
    if (signal?.aborted) throw failure('aborted')
    const result = { ...capability, cliVersion: version, version, available: !!models.length, models, ...(!models.length && { reason: 'no_models' }) }
    if (email === false) return { ...result, signedOut: true }
    if (before === false || (before && email && before !== email)) return { ...capability, reason: 'identity_changed', available: false, models: [], identityChanged: true, ...(email && { email }) }
    if (!before || !email) return { ...capability, reason: 'identity_unknown', available: false, models: [], observed: before || email }
    return email ? { ...result, email, ...usage } : result
  } catch (error) {
    return { ...capability, available: false, models: [], reason: error.code }
  }
}

export async function runAgyTurn({ model, prompt, conversationId, signal, onDelta, onProgress, onInit, cwd, requestPermission, delegationTargets }) {
  if (cwd !== undefined && (typeof cwd !== 'string' || !isAbsolute(cwd) || cwd.includes('\0'))) throw failure('invalid_input')
  if (typeof model !== 'string' || !modelId.test(model) ||
      (conversationId !== undefined && (typeof conversationId !== 'string' || !uuid.test(conversationId))) ||
      typeof prompt !== 'string' || !prompt.trim() || Buffer.byteLength(prompt) > 1048576 ||
      /\x00|(?:^|\s)[/@$!]/u.test(prompt)) throw failure('invalid_input')
  const targets = ['codex', 'builtin', 'codebuddy_intl', 'codebuddy']
    .filter(id => Array.isArray(delegationTargets) && delegationTargets.includes(id))
  const hint = targets.length ? `DSH 可建议的目标仅限：${targets.join('、')}。如需建议单个固定探测，整条回复只能是唯一完整结构 <dsh-probe>{"target":"${targets[0]}"}</dsh-probe>，仅可替换目标，不附加正文、历史或其他字段。这只是建议，用户必须再次点名确认，不得自行执行。` : ''
  const content = hint + '不得捏造任何 DSH 回执。\n' + (cwd
    ? '在本轮完成工作并返回结果。不要把仅启动的后台任务当作完成，也不要承诺稍后自动回复；无法等待时说明限制。按需使用工具，只有需要查找目录或文件名时才用 list_project。直接提交工具请求，由宿主按当前会话权限决定是否需要确认，不要重复口头询问。被拒绝后不得重试或绕过，请尝试用已有信息回答或说明限制。\n\n' + prompt
    : '只读文字对话。不要调用工具、执行命令或读取工作区。若权限被拒绝，请用现有信息继续回答或说明缺少什么。\n\n' + prompt)
  return invoke(['acp', '--stdio', '--sandbox', '--include-default-customizations=false'], signal,
    { model, prompt: content, conversationId, onDelta, onProgress, onInit, cwd, requestPermission, targets: cwd ? targets : [] })
}
