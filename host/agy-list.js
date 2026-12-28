import fs from 'node:fs'
import path from 'node:path'
import { createInterface } from 'node:readline'

const base = process.argv[2]
let root
try {
  if (!path.isAbsolute(base) || !fs.lstatSync(path.resolve(base)).isDirectory()) process.exit(2)
  root = fs.realpathSync.native(base)
} catch { process.exit(2) }

const targets = process.argv.slice(3)
const allowed = ['codex', 'builtin', 'codebuddy_intl', 'codebuddy']
const enabled = targets.length > 0 && new Set(targets).size === targets.length && targets.every(id => allowed.includes(id))
const discovery = {
  name: 'list_delegation_targets', description: 'List selectable DSH target IDs only. Not tested; does not delegate.',
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
}
const tool = {
  name: 'list_project', description: 'List immediate project file and folder names. Omit path for root. Folders end in /.',
  annotations: { readOnlyHint: true, openWorldHint: false },
  inputSchema: { type: 'object', additionalProperties: false, properties: {
    path: { type: 'string', description: 'Project-relative directory using /, e.g. fixtures', maxLength: 512 },
  } },
}
const excluded = /^(node_modules|bower_components|vendor|venv|__pycache__|site-packages|target|dist|build|coverage)$/i
const sensitive = /secret|password|passwd|credential|token|private|api[-_]?key|id_(rsa|ecdsa|ed25519|dsa)|(?:^|[.])(env|pem|key|pfx|p12|jks|keystore|kdbx|ppk|npmrc|netrc)(?:[.]|$)/i
function visible(name) {
  return name && !/^[. ]|[. ]$|[~:\/\p{Cc}\p{Cf}]/u.test(name) && !name.includes(String.fromCharCode(92)) && !excluded.test(name) && !sensitive.test(name)
}

function list(args = {}) {
  if (!args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).some(k => k !== 'path')) throw Error()
  const { path: input = '.' } = args
  if (typeof input !== 'string' || input.length > 512) throw Error()
  const parts = input === '.' || !input ? [] : (input.endsWith('/') ? input.slice(0,-1) : input).split('/')
  if (parts.length > 12 || !parts.every(visible)) throw Error()
  let dir = root
  for (const part of parts) {
    dir = path.join(dir, part)
    if (!fs.lstatSync(dir).isDirectory() || fs.realpathSync.native(dir) !== dir) throw Error()
  }
  if (fs.realpathSync.native(dir) !== dir) throw Error()
  const handle = fs.opendirSync(dir), names = []
  try {
    if (fs.realpathSync.native(dir) !== dir) throw Error()
    for (let i = 0; i < 1024 && names.length < 200; i++) {
      const item = handle.readSync()
      if (!item) break
      if (!visible(item.name) || item.isSymbolicLink()) continue
      if (item.isDirectory()) names.push(item.name + '/')
      else if (item.isFile()) names.push(item.name)
    }
  } finally { handle.closeSync() }
  return JSON.stringify(names.sort())
}

const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05']
function respond({ method, params }) {
  switch (method) {
    case 'initialize': return { result: {
      protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
      capabilities: { tools: {} }, serverInfo: { name: 'project-list', version: '1.0.0' },
    } }
    case 'ping': return { result: {} }
    case 'tools/list': return { result: { tools: enabled ? [tool, discovery] : [tool] } }
    case 'tools/call':
      if (enabled && params?.name === discovery.name) {
        const { arguments: args = {} } = params
        if (Object.keys(params).some(k => k !== 'name' && k !== 'arguments') ||
            !args || Object.getPrototypeOf(args) !== Object.prototype || Object.keys(args).length) {
          return { error: { code: -32602, message: 'No arguments allowed' } }
        }
        const text = JSON.stringify({ targets, tested: false })
        return { result: { content: [{ type: 'text', text }] } }
      }
      if (params?.name !== tool.name) return { error: { code: -32602, message: 'Unknown tool' } }
      try { return { result: { content: [{ type: 'text', text: list(params.arguments) }] } } }
      catch { return { result: { isError: true, content: [{ type: 'text', text: 'Directory unavailable' }] } } }
    default: return { error: { code: -32601, message: 'Unknown method' } }
  }
}

for await (const line of createInterface({ input: process.stdin })) {
  let msg
  try { msg = JSON.parse(line) } catch {
    console.log(JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }))
    continue
  }
  if (msg?.jsonrpc !== '2.0' || msg.id == null || typeof msg.method !== 'string') continue
  console.log(JSON.stringify({ jsonrpc: '2.0', id: msg.id, ...respond(msg) }))
}
