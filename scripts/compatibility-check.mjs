import { accessSync, constants, statSync } from 'node:fs'
import { createRequire } from 'node:module'
import { delimiter, join } from 'node:path'

function onPath(name) {
  const extensions = process.platform === 'win32' ? ['.exe', '.cmd', '.bat'] : ['']
  return (process.env.PATH || '').split(delimiter).filter(Boolean).some(dir => extensions.some(ext => {
    const file = join(dir, name + ext)
    try {
      accessSync(file, constants.X_OK)
      return statSync(file).isFile()
    } catch { return false }
  }))
}

const unavailable = reason => ({ status: 'unavailable', reason })
const detected = { status: 'detected' }
export function check({ platform = process.platform, arch = process.arch, has = onPath, resolve = createRequire(import.meta.url).resolve } = {}) {
  const checks = {}
  try {
    resolve('undici')
    checks.undici = detected
  } catch { checks.undici = unavailable('dependency_missing') }
  for (const name of ['dsh', 'agy', 'codebuddy', 'codex']) {
    checks[name] = has(name) ? detected : unavailable('cli_missing')
  }
  checks.codexNative = platform === 'win32' && arch === 'x64' ? checks.codex : unavailable('unsupported_platform')
  const status = Object.values(checks).some(c => c.status === 'unavailable') ? 'unavailable' : 'detected'
  return { status, platform, arch, node: process.version, checks }
}

if (import.meta.main) console.log(JSON.stringify(check()))
