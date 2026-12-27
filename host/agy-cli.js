import childProcess from 'node:child_process'
import fs from 'node:fs'
import { join } from 'node:path'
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

async function invoke(args, signal, input = '', consume) {
  if (signal?.aborted) throw failure('aborted')
  let cwd, reason = 'unavailable'
  try {
    const file = executable()
    cwd = fs.mkdtempSync(join(tmpdir(), 'deck-agy-'))
    const env = {}
    for (const key of ['HOME', 'USERPROFILE', 'APPDATA', 'LOCALAPPDATA', 'SystemRoot', 'TEMP', 'TMP', 'LANG']) {
      if (process.env[key]) env[key] = process.env[key]
    }
    return await new Promise((resolve, reject) => {
      const child = childProcess.spawn(file, args, { cwd, shell: false, windowsHide: true, env, stdio: ['pipe', 'pipe', 'ignore'] })
      let buffer = '', size = 0, stopped = false
      function stop(code) {
        if (stopped) return
        stopped = true
        reason = code
        child.kill('SIGKILL')
        child.stdout.destroy()
        child.stdin.destroy()
      }
      const abort = () => stop('aborted')
      const timer = setTimeout(() => stop('timeout'), consume ? 125000 : 12000)
      signal?.addEventListener('abort', abort, { once: true })
      child.on('error', () => stop('unavailable'))
      child.stdin.on('error', () => stop('io_error'))
      child.stdout.on('error', () => stop('io_error'))
      child.stdout.setEncoding('utf8').on('data', chunk => {
        if (stopped) return
        size += Buffer.byteLength(chunk)
        if (size > 8 * 1024 * 1024) return stop('output_limit')
        buffer += chunk
        if (!consume) return
        const lines = buffer.split('\n')
        buffer = lines.pop()
        try {
          for (const line of lines) if (!stopped && line.trim()) consume(JSON.parse(line))
        } catch { stop('protocol_error') }
      })
      child.once('close', code => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', abort)
        if (stopped) return reject()
        if (code !== 0) { reason = 'cli_error'; return reject() }
        try {
          if (consume && buffer.trim()) consume(JSON.parse(buffer))
          resolve(buffer.trim())
        } catch { reason = 'protocol_error'; reject() }
      })
      child.stdin.end(input)
    })
  } catch { throw failure(reason) } finally {
    if (cwd) await fs.promises.rm(cwd, { recursive: true, force: true, maxRetries: 3 }).catch(() => {})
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

export async function discoverAgy({ signal } = {}) {
  try {
    const version = await invoke(['--version'], signal)
    if (!/^\d+\.\d+\.\d+$/.test(version)) throw failure('unsupported')
    const rows = await invoke(['models'], signal)
    const models = []
    for (const line of rows.split(/\r?\n/)) {
      const [id, label] = line.split('\t')
      if (modelId.test(id) && label && /^[\w .()+-]{1,120}$/.test(label)) models.push({ id, label })
    }
    if (!models.length) throw failure('no_models')
    const usage = await invoke(['usage', '--json'], signal).then(raw => usageSummary(JSON.parse(raw))).catch(() => ({}))
    if (signal?.aborted) throw failure('aborted')
    const status = await invoke(['login', '--status'], signal).catch(() => '')
    const email = /^Signed in as ([\w.+%-]+@[\w.-]+\.[a-z]{2,})(?: \([^@\r\n]*\))?\.?$/i.exec(status)?.[1]
    return { available: true, version, models, ...usage, ...(email && { email }) }
  } catch (error) {
    return { available: false, models: [], reason: error.code }
  }
}

export async function runAgyTurn({ model, prompt, conversationId, signal, onDelta }) {
  if (typeof model !== 'string' || !modelId.test(model) ||
      (conversationId !== undefined && (typeof conversationId !== 'string' || !uuid.test(conversationId))) ||
      typeof prompt !== 'string' || !prompt.trim() || Buffer.byteLength(prompt) > 1048576 ||
      /\x00|(?:^|\s)[/@$!]/u.test(prompt)) throw failure('invalid_input')
  // 1.6.4 disables plan when slash expansion is disabled. Plan is not a sandbox.
  const args = ['--mode', 'plan', '--model', model, '--input-format', 'stream-json',
    '--output-format', 'stream-json', '--print-timeout', '120s']
  if (conversationId) args.push('--conversation', conversationId)
  const input = JSON.stringify({ event: 'user', message: { content: prompt } }) + '\n'
  let id, text = '', done = false
  function emit(delta) {
    if (typeof delta !== 'string') throw failure('protocol_error')
    text += delta
    if (delta) onDelta?.(delta)
  }
  await invoke(args, signal, input, ({ event, conversation_id, init, step_update: step, result }) => {
    if (done) throw failure('protocol_error')
    if (event === 'init' && !id && uuid.test(conversation_id) && init?.model === model &&
        (!conversationId || conversationId === conversation_id)) {
      id = conversation_id
    } else if (event === 'step_update' && id && step.conversation_id === id) {
      if (step.step_type === 'agent_response') emit(step.text_delta ?? '')
    } else if (event === 'result' && id && result.conversation_id === id && result.status === 'SUCCESS' &&
               typeof result.response === 'string' && result.response.startsWith(text)) {
      emit(result.response.slice(text.length))
      done = true
    } else throw failure('protocol_error')
  })
  if (signal?.aborted) throw failure('aborted')
  if (!done || !text.trim()) throw failure('protocol_error')
  return { conversationId: id, text }
}
