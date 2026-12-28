import fs from 'node:fs'
import path from 'node:path'
import { isDeepStrictEqual } from 'node:util'

const blocked = /secret|password|passwd|credential|token|private|key|id_rsa|auth|config|settings|script|hook|node_modules|vendor|build|dist|agents|claude|gemini|copilot|^env$|^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i
function exact(value, ...keys) {
  return value != null && Object.getPrototypeOf(value) === Object.prototype &&
    Reflect.ownKeys(value).length === keys.length && keys.every(k => Object.hasOwn(value, k))
}

function directory(dir) {
  return fs.lstatSync(dir).isDirectory() && fs.realpathSync.native(dir) === dir
}

function target(root, input) {
  if (typeof input !== 'string' || input.length > 512) return false
  if (input === '.' || input === '') return true
  const parts = input.split(path.sep).join('/').split('/')
  if (parts.length > 12) return false
  let dir = root
  for (const part of parts) {
    if (!/^[a-z0-9_-]+$/i.test(part) || blocked.test(part)) return false
    dir = path.join(dir, part)
    if (!directory(dir)) return false
  }
  return true
}

function listing(kind, a) {
  function validate(name, args) {
    if (name === 'list_project' || (name === 'list_delegation_targets' && exact(args))) return args
  }
  if (kind === 'execute' && exact(a, 'ServerName', 'ToolName', 'Arguments') &&
      a.ServerName === 'deck_project') return validate(a.ToolName, a.Arguments)
  if (kind === 'other' && exact(a, 'serverName', 'toolName', 'arguments') &&
      a.serverName === 'deck_project') return validate(a.toolName, a.arguments)
}

// A snapshot, not an execution sandbox: the workspace must remain stable.
export function safeOperation(call, cwd) {
  try {
    if (!path.isAbsolute(cwd) || cwd.startsWith('//') || cwd.startsWith(String.fromCharCode(92,92))) return
    const root = path.resolve(cwd)
    if (root === path.parse(root).root || !directory(root)) return
    const fields = ['toolCallId','title','kind','status','rawInput','args','name','locations','content','rawOutput','sessionUpdate']
    if (Object.getPrototypeOf(call) !== Object.prototype || !Reflect.ownKeys(call).every(k => fields.includes(k))) return
    if (call.name !== 'call_mcp_tool' || ('title' in call && call.title !== call.name)) return
    const args = listing(call.kind, call.rawInput)
    if (!exact(args) && !exact(args, 'path')) return
    if ('args' in call && (!listing(call.kind, call.args) || !isDeepStrictEqual(call.args, call.rawInput))) return
    if (exact(args) || target(root, args.path)) return 'read'
  } catch { /* malformed or inaccessible: require manual approval */ }
}
