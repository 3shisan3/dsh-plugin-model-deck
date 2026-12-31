import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { randomUUID } from 'node:crypto'

const valid = id => typeof id === "string" && /^[a-zA-Z0-9][a-zA-Z0-9_.:-]{0,127}$/.test(id) && !id.includes("..")
const version = s => [s.dev, s.ino, s.size, s.ctimeNs, s.mtimeNs, s.nlink].join(":")
function check(condition) { if (!condition) throw new Error("Unsafe settings") }

// JSON.parse validates syntax. Locate only the top-level value so other bytes,
// including large integers and whitespace, never pass through JSON.stringify.
function parse(text) {
  const obj = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text)
  check(obj && typeof obj === "object" && !Array.isArray(obj))
  const model = Object.hasOwn(obj, "model") ? obj.model : null
  check(model === null || valid(model))
  let depth = 0, span
  for (const token of text.matchAll(/"(?:[^"\\]|\\.)*"|[{}\[\]]/g)) {
    const [word] = token
    if (word === "{" || word === "[") depth++
    else if (word === "}" || word === "]") depth--
    else if (depth === 1 && JSON.parse(word) === "model") {
      const offset = token.index + word.length
      const value = /^\s*:\s*(null|"(?:[^"\\]|\\.)*")/.exec(text.slice(offset))
      if (!value) continue
      check(!span)
      const end = offset + value[0].length
      span = [end - value[1].length, end]
    }
  }
  check(Boolean(span) === Object.hasOwn(obj, "model"))
  const [start, end] = span ?? [text.lastIndexOf("}"), text.lastIndexOf("}")]
  const prefix = span ? "" : (Object.keys(obj).length ? "," : "") + '"model":'
  return { model, update: id => text.slice(0, start) + prefix + JSON.stringify(id) + text.slice(end) }
}

async function snapshot(dir) {
  check(path.isAbsolute(dir) && !dir.split(/[\\/]/).includes(".."))
  if (process.platform === "win32") check(/^[a-z]:[\\/][^:]+$/i.test(dir))
  dir = path.resolve(dir)
  check(dir !== path.parse(dir).root && path.relative(dir, await fs.realpath(dir)) === "")
  const parent = await fs.lstat(dir, { bigint: true })
  check(parent.isDirectory())
  const file = path.join(dir, "settings.json")
  const stat = await fs.lstat(file, { bigint: true })
  check(stat.isFile() && stat.nlink === 1n && stat.size <= 1048576n)
  const handle = await fs.open(file, fs.constants.O_RDONLY | (fs.constants.O_NOFOLLOW ?? 0))
  try {
    check(version(stat) === version(await handle.stat({ bigint: true })))
    const bytes = await handle.readFile()
    check(version(stat) === version(await fs.lstat(file, { bigint: true })))
    const text = new TextDecoder("utf8", { fatal: true, ignoreBOM: true }).decode(bytes)
    const writable = !!(stat.mode & 0o222n) && await Promise.all([dir, file].map(p => fs.access(p, fs.constants.W_OK))).then(() => true, () => false)
    return { ...parse(text), writable, file, text, stamp: `${parent.dev}:${parent.ino}:${version(stat)}` }
  } finally { await handle.close() }
}

export async function modelStatus(dir) {
  try {
    const { model, writable } = await snapshot(dir)
    return { model, writable }
  } catch { return { model: null, writable: false } }
}

// Keep settings off argv/environment. Apply the destination ACL before writing data.
const replaceScript = [
  '$ErrorActionPreference = "Stop"',
  '$p = $env:DECK_FILE; $tmp = $env:DECK_TEMP',
  '$hash = [Security.Cryptography.SHA256]::Create()',
  '$s = [IO.File]::Open($tmp, "CreateNew", "Write", "None")',
  'try {',
  '  try {',
  '    $acl = [IO.File]::GetAccessControl($p)',
  '    $acl.SetAccessRuleProtection($true, $true)',
  '    [IO.File]::SetAccessControl($tmp, $acl)',
  '    [Console]::OpenStandardInput().CopyTo($s); $s.Flush($true)',
  '  } finally { $s.Dispose() }',
  '  if ([Convert]::ToBase64String($hash.ComputeHash([IO.File]::ReadAllBytes($tmp))) -cne $env:DECK_OUTPUT) { exit 1 }',
  '  if ([IO.File]::GetAttributes($p) -band [IO.FileAttributes]::ReparsePoint) { exit 1 }',
  '  if ([Convert]::ToBase64String($hash.ComputeHash([IO.File]::ReadAllBytes($p))) -cne $env:DECK_HASH) { exit 1 }',
  '  [IO.File]::Replace($tmp, $p, [NullString]::Value)',
  '} finally { [IO.File]::Delete($tmp) }',
].join("\n")

function replaceWindows({ file, text }, temp, output) {
  const SystemRoot = process.env.SystemRoot
  const exe = path.join(SystemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe")
  const env = { SystemRoot, DECK_FILE: file, DECK_TEMP: temp,
    DECK_OUTPUT: createHash("sha256").update(output).digest("base64"),
    DECK_HASH: createHash("sha256").update(text).digest("base64") }
  return new Promise((resolve, reject) => {
    const child = spawn(exe, ["-NoProfile", "-NonInteractive", "-Command", replaceScript], {
      env, windowsHide: true, timeout: 10000, stdio: ["pipe", "ignore", "ignore"],
    })
    child.on("error", reject)
    child.on("close", code => code === 0 ? resolve() : reject(new Error("Replace failed")))
    child.stdin.on("error", () => child.kill())
    child.stdin.end(output)
  })
}

let queue = Promise.resolve()
export async function saveModel(dir, model, expectedModel, models) {
  const task = queue.then(() => commit(dir, model, expectedModel, models))
  queue = task.then(() => undefined)
  return task
}

async function commit(dir, model, expectedModel, models) {
  let temp
  try {
    check(valid(model) && Array.isArray(models) && models.includes(model))
    const before = await snapshot(dir)
    check(before.writable && before.model === expectedModel)
    const output = before.update(model)
    check(Buffer.byteLength(output) <= 1048576 && parse(output).model === model)
    const candidate = before.file + `.${randomUUID()}.tmp`
    if (process.platform === "win32") {
      await replaceWindows(before, candidate, output)
    } else {
      const handle = await fs.open(candidate, "wx", 0o600)
      temp = candidate
      try { await handle.writeFile(output); await handle.sync() } finally { await handle.close() }
      const now = await snapshot(dir)
      check(now.writable && now.stamp === before.stamp && now.text === before.text)
      await fs.rename(temp, before.file)
      temp = undefined
    }
    return { ok: (await snapshot(dir)).text === output }
  } catch { return { ok: false } } finally {
    if (temp) await fs.unlink(temp).catch(() => {})
  }
}
