import { spawn } from 'node:child_process'
import { realpathSync, statSync, readFileSync } from 'node:fs'
import { dirname, join, normalize, relative, isAbsolute, sep } from 'node:path'

export class NativeError extends Error {}
export function requireSafe(condition, message = 'Codex 未确认只读隔离，已拒绝运行。') {
  if (!condition) throw new NativeError(message)
}

// Verified against the experimental v2 schema emitted by codex-cli 0.179.0.
export const permissions = 'model_deck_readonly'
const disabled = [
  'apps', 'hooks', 'plugins', 'browser_use', 'browser_use_external', 'computer_use',
  'code_mode', 'multi_agent', 'multi_agent_v2', 'memories', 'request_permissions_tool',
  'remote_plugin', 'view_image', 'image_generation', 'goals', 'shell_snapshot',
  'unified_exec', 'skill_mcp_dependency_install', 'workspace_dependencies', 'tool_suggest',
  'sleep_tool', 'mcp_connection_sharing',
]
const settings = [
  'approval_policy="never"', 'sandbox_mode="read-only"', 'mcp_servers={}', 'web_search="disabled"',
  'notify=[]', 'shell_environment_policy.inherit="none"', 'allow_login_shell=false',
  `permissions.${permissions}.filesystem={ ":project_roots" = "read", ":minimal" = "read" }`,
  `permissions.${permissions}.network.enabled=false`, 'check_for_update_on_startup=false',
  ...disabled.map(key => `features.${key}=false`),
]

function outside(root, path) {
  const rel = relative(root, path)
  return isAbsolute(rel) || rel === '..' || rel.startsWith('..' + sep)
}

export const cliVersion = '0.179.0'
const local = path => typeof path === 'string' && /^[a-z]:[\\/]/i.test(path)
function resolveInstall(cwd) {
  const { APPDATA, SystemRoot, USERPROFILE, ProgramFiles } = process.env
  requireSafe(process.platform === 'win32' && process.arch === 'x64', '仅支持 Windows x64。')
  requireSafe([APPDATA, SystemRoot, USERPROFILE, cwd].every(local), '缺少本机环境或工作目录。')
  function exact(path, directory = false) {
    const real = realpathSync.native(path)
    const stat = statSync(real)
    requireSafe(local(real) && normalize(path).toLowerCase() === real.toLowerCase() &&
      (directory ? stat.isDirectory() : stat.isFile() && stat.size > 0))
    return real
  }
  const root = exact(cwd, true)
  const system = exact(join(SystemRoot, 'System32'), true)
  const shell = exact(join(system, 'WindowsPowerShell/v1.0'), true)
  const home = exact(process.env.CODEX_HOME || join(USERPROFILE, '.codex'), true)
  requireSafe([system, shell, home].every(path => outside(root, path)) && outside(home, root), '工作区与系统或数据目录重叠。')
  const prefixes = [join(APPDATA, 'npm'), dirname(process.execPath)]
  if (local(ProgramFiles)) prefixes.push(join(ProgramFiles, 'nodejs'))
  for (const prefix of new Set(prefixes)) {
    try {
      const pkg = join(prefix, 'node_modules/@openai/codex')
      const vendor = join(pkg, 'node_modules/@openai/codex-win32-x64')
      if (!outside(root, pkg) || !outside(pkg, root)) continue
      const metadata = dir => JSON.parse(readFileSync(exact(join(dir, 'package.json')), 'utf8'))
      const main = metadata(pkg), binary = metadata(vendor)
      if (main.name !== '@openai/codex' || main.version !== cliVersion || binary.name !== main.name ||
        binary.version !== cliVersion + '-win32-x64' ||
        main.optionalDependencies?.['@openai/codex-win32-x64'] !== 'npm:@openai/codex@' + binary.version) continue
      const exe = exact(join(vendor, 'vendor/x86_64-pc-windows-msvc/bin/codex.exe'))
      return { exe, system, shell }
    } catch { /* Only fixed global npm layouts are candidates. */ }
  }
  throw new NativeError('未找到可信的官方 npm Codex 0.179.0 安装。')
}

export function launch(cwd) {
  const { exe, system, shell } = resolveInstall(cwd)
  // Never search process.cwd(), workspace PATH, npm shims or shell associations.
  const env = { PATH: [system, shell].join(';'), NoDefaultCurrentDirectoryInExePath: '1' }
  for (const key of ['SystemRoot', 'WINDIR', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP', 'CODEX_HOME', 'USERNAME', 'USERDOMAIN', 'ProgramData', 'ProgramFiles']) {
    if (process.env[key]) env[key] = process.env[key]
  }
  return spawn(exe, ['app-server', '--stdio', ...settings.flatMap(value => ['-c', value])], {
    env, cwd: dirname(exe), shell: false, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'],
  })
}

// Side-effect-free capability probe; it never starts Codex or reads config.
export function preflight(cwd) {
  const base = { platform: process.platform === 'win32' ? 'windows' : process.platform, arch: process.arch, sandbox: 'unchecked' }
  try {
    resolveInstall(cwd)
    return { ...base, ready: true, cliVersion }
  } catch (error) {
    return { ...base, ready: false, code: 'native_unavailable',
      reason: error instanceof NativeError ? error.message : '本机目录或 Codex 环境不可用。' }
  }
}

function deny(id, method) {
  if (['item/commandExecution/requestApproval', 'item/fileChange/requestApproval'].includes(method)) {
    return { id, result: { decision: 'decline' } }
  }
  if (method === 'item/permissions/requestApproval') return { id, result: { permissions: {}, scope: 'turn' } }
  return { id, error: { code: -32601, message: 'Not permitted' } }
}

// One subprocess per send. Keep the Thread, not a long-lived authenticated process.
export function transport(child, notify, signal) {
  const pending = new Map()
  let next = 1, closed = false, buffer = ''
  const ended = new Promise(resolve => child.once('close', resolve))
  const stop = () => {
    if (closed) return
    closed = true
    for (const waiter of pending.values()) waiter.reject(new Error())
    pending.clear()
    child.stdin.destroy()
    if (child.exitCode == null) child.kill()
    notify('closed')
  }
  signal.addEventListener('abort', stop, { once: true })
  child.on('error', stop).on('close', stop)
  child.stdin.on('error', stop)
  child.stdout.on('error', stop).setEncoding('utf8')
  function send(msg) {
    if (closed || child.stdin.writableLength > 262144) throw new Error()
    child.stdin.write(JSON.stringify(msg) + '\n')
  }
  function receive({ id, method, params, result, error }) {
    if (method) {
      if (id == null) return notify(method, params)
      send(deny(id, method))
      return notify('denied', params)
    }
    const waiter = pending.get(id)
    if (!waiter) return
    pending.delete(id)
    if (error || result == null) waiter.reject(new Error())
    else waiter.resolve(result)
  }
  child.stdout.on('data', chunk => {
    try {
      buffer += chunk
      if (buffer.length > 4 * 1024 * 1024) return stop()
      const lines = buffer.split('\n')
      buffer = lines.pop()
      for (const line of lines) {
        if (closed) break
        if (line.trim()) receive(JSON.parse(line))
      }
    } catch { stop() }
  })
  return {
    call(method, params) {
      return new Promise((resolve, reject) => {
        const id = next++
        pending.set(id, { resolve, reject })
        send({ method, params, id })
      })
    },
    initialized() { send({ method: 'initialized', params: {} }) },
    async close() {
      signal.removeEventListener('abort', stop)
      if (!closed) child.stdin.end()
      const timer = setTimeout(stop, 1200)
      try { await ended } finally { clearTimeout(timer) }
    },
  }
}
