import cp from 'node:child_process'
import { win32 } from 'node:path'

import { trustedEntry } from './codebuddy-entries.js'

const cache = new Map()
const cmd = 'C:\\Windows\\System32\\cmd.exe'

function options(file) {
  const env = { SystemRoot: 'C:\\Windows', ComSpec: cmd, PATH: 'C:\\Windows\\System32;C:\\Windows\\System32\\WindowsPowerShell\\v1.0;C:\\Windows;' + win32.dirname(process.execPath), PATHEXT: '.EXE;.CMD;.BAT' }
  for (const key of ['USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'TEMP', 'TMP']) {
    if (process.env[key]) env[key] = process.env[key]
  }
  return { cwd: win32.dirname(file), env, windowsHide: true, timeout: 5000, shell: false }
}

function help(file) {
  const args = ['/d', '/v:off', '/c', win32.normalize(file), '--help']
  return new Promise(resolve => {
    cp.execFile(cmd, args, { ...options(file), maxBuffer: 128 * 1024 }, (error, stdout) => resolve(error ? null : stdout))
  })
}

async function probe(entry) {
  const text = await help(entry.file).catch(() => null)
  if (!text?.trim()) return { canLaunch: false, models: [] }
  const ids = text?.match(/^[ \t]*--model[ \t]+<model>.*?Currently supported:[ \t]*\(([^)\r\n]+)\)/m)?.[1]
  const models = ids?.split(',').map(id => id.trim()).filter(id => /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(id))
  return { canLaunch: true, models: [...new Set(models)].slice(0, 256) }
}

export async function cliStatus(region) {
  const entry = await trustedEntry(region)
  if (!entry) return { canLaunch: false, models: [] }
  let item = cache.get(region)
  if (!item || item.file !== entry.file || item.sha256 !== entry.sha256 || item.until <= Date.now()) {
    item = { ...entry, until: Infinity, result: probe(entry) }
    cache.set(region, item)
    item.result.finally(() => { item.until = Date.now() + 30000 })
  }
  const { canLaunch, models } = await item.result
  return { canLaunch, models: [...models] }
}

export async function launchLogin(region) {
  const entry = await trustedEntry(region)
  if (!entry) return { ok: false }
  // Wait only for START. The separate /k console stays open on CLI errors.
  const args = ['/d', '/v:off', '/c', 'start', cmd, '/d', '/v:off', '/k', win32.normalize(entry.file)]
  return new Promise(resolve => {
    const launcher = cp.spawn(cmd, args, { ...options(entry.file), stdio: 'ignore' })
    launcher.once('error', () => resolve({ ok: false }))
    launcher.once('exit', code => resolve({ ok: code === 0 }))
  }).catch(() => ({ ok: false }))
}
