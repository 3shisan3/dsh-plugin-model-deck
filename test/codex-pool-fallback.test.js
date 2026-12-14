import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { Socket } from 'node:net'
import test from 'node:test'

// Use the same DSH contract as codex-quota-cooldown.test.js, never an installed profile.
const dshLlmStub = `
export const QUOTA_EXCEEDED_CODE = 'QUOTA'
export const CONTEXT_WINDOW_EXCEEDED_CODE = 'CONTEXT_WINDOW_EXCEEDED'
export const EMPTY_RESPONSE_CODE = 'EMPTY_RESPONSE'
export const ReasoningEffortId = value => value
export const attributionHeaders = () => ({})
export const resolveRetryPolicy = policy => policy
export const errorChain = err => (err instanceof Error ? err.message : String(err))
export function isContextWindowExceededError(detail) {
  return /context[\\s_-](?:length|window)[\\s_-](?:exceed|overflow)/i.test(String(detail ?? ''))
}
export function isQuotaExceededError(detail) {
  const s = String(detail ?? '')
  return /\\binsufficient[\\s_-]+(?:quota|balance|credits?)\\b/i.test(s)
    || /\\b(?:quota|usage[\\s_-]+limit)[\\s_-]+(?:exceeded|exhausted|reached)\\b/i.test(s)
    || /\\bexceed(?:ed|s)?[\\s_-]+(?:(?:your|the)[\\s_-]+)?(?:current[\\s_-]+)?quota\\b/i.test(s)
    || /\\b(?:balance|credits?)[\\s_-]+(?:exhausted|depleted)\\b/i.test(s)
    || /\\bout[\\s_-]+of[\\s_-]+(?:credits?|budget)\\b/i.test(s)
}
export class LlmError extends Error {
  constructor(message, code, options = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined)
    this.name = 'LlmError'
    this.code = code
    this.failure = {
      message,
      code,
      ...(options.status === undefined ? {} : { status: options.status }),
      ...(options.providerRetryAfterMs === undefined ? {} : { providerRetryAfterMs: options.providerRetryAfterMs }),
      ...(options.requestId === undefined ? {} : { requestId: options.requestId }),
    }
  }
  static fromFailure(failure, options = {}) {
    return new LlmError(failure.message, failure.code, { ...failure, ...options })
  }
}
export class LlmAdapter {}
`

const schemasteryStub = `
const chain = () => new Proxy(function () {}, {
  get: (_, prop) => (prop === 'then' ? undefined : (..._args) => chain()),
  apply: () => chain(),
})
export default chain()
`

// All vendor I/O is virtual, including legacy imports, catalogs and usage history.
const memoryFs = `
export function readFileSync(path) {
  const value = globalThis.__poolFiles.get(path)
  if (value === undefined) throw Object.assign(new Error('missing fixture'), { code: 'ENOENT' })
  return JSON.stringify(value)
}
export const readFile = async path => readFileSync(path)
export const existsSync = path => globalThis.__poolFiles.has(path)
export const readdir = async () => []
export const stat = async () => { throw Object.assign(new Error('not found'), { code: 'ENOENT' }) }
const noop = () => {}
export { noop as mkdir, noop as mkdirSync, noop as writeFile, noop as writeFileSync, noop as chmod,
  noop as chmodSync, noop as appendFile, noop as rename, noop as rm }
`
const stubs = new Map([
  ['node:fs', memoryFs],
  ['node:fs/promises', memoryFs],
  ['node:os', "export const homedir = () => '/offline'"],
  ['node:child_process', "export const execFileSync = () => { throw new Error('offline') }"],
  ['@deepseek-ai/dsh-home-paths', "export const dshHomePath = (...parts) => parts.join('/')"],
  ['@deepseek-ai/dsh-llm', dshLlmStub],
  ['@deepseek-ai/schemastery', schemasteryStub],
  ['@deepseek-ai/dsh-attachment', 'export const AttachmentId = v => v'],
  ['@deepseek-ai/dsh-web', 'export class WebError extends Error {}'],
  ['@deepseek-ai/dsh-tools', 'export const defineTool = def => def'],
  ['undici', 'export class ProxyAgent {} export const fetch = (...args) => globalThis.fetch(...args)'],
])
const hooks = registerHooks({
  resolve(id, ctx, next) {
    if (!stubs.has(id)) return next(id, ctx)
    return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stubs.get(id)) }
  },
})
const originalFetch = globalThis.fetch
const originalConnect = Socket.prototype.connect
Socket.prototype.connect = () => { throw new Error('Network forbidden in offline tests') }
globalThis.fetch = async () => { throw new Error('No active fixture') }
globalThis.__poolFiles = new Map()
test.after(() => {
  hooks.deregister()
  delete globalThis.__poolFiles
  globalThis.fetch = originalFetch
  Socket.prototype.connect = originalConnect
})

const { installSubscriptions } = await import('../host/subscriptions.js')
const MODEL = 'gpt-5.4'
const delta = text => ({ type: 'response.output_text.delta', output_index: 0, item_id: 'msg', content_index: 0, delta: text })
const fail = code => ({ type: 'response.failed', response: { error: { code, message: code } } })
function sse(...events) {
  return new Response(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''), {
    headers: { 'content-type': 'text/event-stream' },
  })
}
const quota429 = () => Response.json({ error: { type: 'usage_limit_reached', resets_in_seconds: 18000 } }, { status: 429 })

async function fixture(t, { a = 10, b = 96, credits = false, first, accounts = {} } = {}) {
  const session = accountId => ({ accountId, accessToken: 'fake-' + accountId, refreshToken: 'fake', expiresAt: Date.now() + 86400000 })
  globalThis.__poolFiles = new Map([
    ['plugins/subscriptions/auth.json', { codex: { default: 'a', accounts: { a: session('a'), b: session('b') } } }],
    ['plugins/subscriptions/provider-settings.json', { providers: { codex: { accounts } }, toolHistory: [] }],
  ])
  const attempts = []
  const usage = []
  const reset = Math.floor(Date.now() / 1000) + 18000
  globalThis.fetch = async (url, init) => {
    const path = new URL(url).pathname
    const id = new Headers(init?.headers).get('chatgpt-account-id')
    if (path.endsWith('/latest')) return Response.json({ version: '0.153.4' })
    if (path.endsWith('/codex/models')) return Response.json({
      models: [{ slug: MODEL, display_name: 'GPT-5.4', visibility: 'list', priority: 1, context_window: 272000 }],
    })
    if (path.endsWith('/wham/usage')) {
      usage.push(id)
      const paid = id === 'a' && credits
      return Response.json({
        plan_type: 'pro',
        rate_limit: { primary_window: { used_percent: id === 'a' ? a : b, limit_window_seconds: 18000, reset_at: reset } },
        credits: { has_credits: paid, unlimited: false, balance: paid ? '5' : '0' },
      })
    }
    if (path.endsWith('/codex/responses')) {
      attempts.push(id)
      if (id === 'a' && first) return first()
      return sse(delta(id), { type: 'response.completed', response: { status: 'completed', output: [] } })
    }
    throw new Error('Unexpected offline request: ' + path)
  }

  const adapters = new Map()
  const disposers = []
  t.after(async () => { for (const dispose of disposers.reverse()) await dispose() })
  const ctx = {
    logger: { warn() {}, info() {}, error() {} },
    emit() {},
    effect(fn) { const dispose = fn(); if (typeof dispose === 'function') disposers.push(dispose) },
    get: name => ctx[name],
    inject(deps, fn) { if (deps.includes('connection')) fn(ctx) },
    credentials: { async readRecord() {} },
    connection: { fetch: { register: () => () => {} } },
    llm: {
      registerAdapter(ids, adapter) {
        for (const id of ids) adapters.set(id, adapter)
        return { replace() {} }
      },
      listProviders: () => [...adapters.keys()].map(id => ({ id })),
    },
  }
  // No injected apply or pool configuration: run the same host route as the picker.
  await installSubscriptions(ctx)
  const route = adapters.get('codex')
  assert.ok(route, 'host registered codex')
  const models = await route.listModels('codex')
  assert.ok(models.some(m => m.id === MODEL))
  const text = []
  async function run(model = MODEL) {
    const messages = [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }]
    for await (const chunk of route.stream({ provider: 'codex', model, messages, sessionId: 'offline' })) {
      if (chunk.type === 'text-delta') text.push(chunk.text)
    }
    return text.join('')
  }
  return { run, attempts, usage, models, text }
}

test('default Codex pool skips exhausted a before inference, even when b is nearly full', async t => {
  const { run, attempts, usage } = await fixture(t, { a: 100 })
  assert.equal(await run(), 'b')
  assert.deepEqual([...new Set(usage)].sort(), ['a', 'b'])
  assert.deepEqual(attempts, ['b'])
})

test('quota-aware ranking prefers healthy b over a at 95%, before exhaustion', async t => {
  const { run, attempts } = await fixture(t, { a: 95, b: 10 })
  assert.equal(await run(), 'b')
  assert.deepEqual(attempts, ['b'])
})

test('quota 429 before output retries b on the same call', async t => {
  const { run, attempts } = await fixture(t, { first: quota429 })
  assert.equal(await run(), 'b')
  assert.deepEqual(attempts, ['a', 'b'])
})

test('all exhausted without credits stops before any inference', async t => {
  const { run, attempts } = await fixture(t, { a: 100, b: 100 })
  await assert.rejects(run(), { code: 'QUOTA' })
  assert.deepEqual(attempts, [])
})

test('remaining credits keep a eligible when both subscriptions are exhausted', async t => {
  const { run, attempts } = await fixture(t, { a: 100, b: 100, credits: true })
  assert.equal(await run(), 'a')
  assert.deepEqual(attempts, ['a'])
})

test('a model excluded from b by account policy cannot fall back to b', async t => {
  const { run, attempts } = await fixture(t, { a: 100, accounts: { b: { poolModels: [] } } })
  await assert.rejects(run(), { code: 'QUOTA' })
  assert.deepEqual(attempts, [])
})

test('independent picker entry stays pinned to a on quota 429', async t => {
  const { run, models, attempts } = await fixture(t, { first: quota429, accounts: { a: { independentEntry: true } } })
  const pinned = models.find(m => m.id === '~account:a:' + MODEL)
  assert.ok(pinned)
  await assert.rejects(run(pinned.id), { code: 'RATE_LIMIT' })
  assert.deepEqual(attempts, ['a'])
})

test('context overflow before output is not a switchable account error', async t => {
  const { run, attempts } = await fixture(t, { first: () => sse(fail('context_window_exceeded')) })
  await assert.rejects(run(), { code: 'CONTEXT_WINDOW_EXCEEDED' })
  assert.deepEqual(attempts, ['a'])
})

test('quota failure before the first text retries b', async t => {
  const { run, attempts } = await fixture(t, { first: () => sse(fail('insufficient_quota')) })
  assert.equal(await run(), 'b')
  assert.deepEqual(attempts, ['a', 'b'])
})

test('quota failure after text does not replay the stream on b', async t => {
  const { run, attempts, text } = await fixture(t, { first: () => sse(delta('partial'), fail('insufficient_quota')) })
  await assert.rejects(run(), { code: 'QUOTA' })
  assert.deepEqual(text, ['partial'])
  assert.deepEqual(attempts, ['a'])
})
