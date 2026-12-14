import assert from 'node:assert/strict'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire, registerHooks } from 'node:module'
import { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const originalConnect = Socket.prototype.connect
const originalFetch = globalThis.fetch
let tempHome = ''

Socket.prototype.connect = () => {
  throw new Error('Network forbidden in offline tests')
}

globalThis.fetch = async (...args) => {
  if (typeof globalThis.__mockDeckFetch === 'function') return globalThis.__mockDeckFetch(...args)
  throw new Error('Unexpected fetch in offline test: ' + String(args[0]))
}

test.after(() => {
  Socket.prototype.connect = originalConnect
  globalThis.fetch = originalFetch
})

const dshRoot = process.env.DSH_ROOT
const req = createRequire(import.meta.url)

function resolveDshModule(id) {
  if (!dshRoot) return undefined
  try {
    return pathToFileURL(req.resolve(id, { paths: [join(dshRoot, 'apps/cli')] })).href
  } catch {
    return undefined
  }
}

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

const homePathsStub = `
import { join } from 'node:path'
export function dshHomePath(...segments) {
  if (!globalThis.__testDshHome) throw new Error('test DSH home not initialized')
  return join(globalThis.__testDshHome, ...segments)
}
`

const undiciStub = `
export class ProxyAgent { async close() {} }
export const fetch = (...args) => globalThis.fetch(...args)
`

const simpleStubs = new Map([
  ['@deepseek-ai/dsh-llm', resolveDshModule('@deepseek-ai/dsh-llm') ?? 'data:text/javascript,' + encodeURIComponent(dshLlmStub)],
  ['@deepseek-ai/dsh-home-paths', 'data:text/javascript,' + encodeURIComponent(homePathsStub)],
  ['@deepseek-ai/schemastery', resolveDshModule('@deepseek-ai/schemastery') ?? 'data:text/javascript,' + encodeURIComponent(schemasteryStub)],
  ['@deepseek-ai/dsh-attachment', 'data:text/javascript,' + encodeURIComponent('export const AttachmentId = v => v')],
  ['@deepseek-ai/dsh-web', 'data:text/javascript,' + encodeURIComponent('export class WebError extends Error { constructor(m, c) { super(m); this.code = c } }')],
  ['@deepseek-ai/dsh-tools', 'data:text/javascript,' + encodeURIComponent('export const defineTool = def => def')],
  ['undici', 'data:text/javascript,' + encodeURIComponent(undiciStub)],
])

registerHooks({
  resolve(id, ctx, next) {
    if (simpleStubs.has(id)) return { shortCircuit: true, url: simpleStubs.get(id) }
    return next(id, ctx)
  },
})

const { LlmError, QUOTA_EXCEEDED_CODE } = await import('@deepseek-ai/dsh-llm')
const {
  PoolHealthRegistry,
  accountKey,
  classifyPoolFailure,
  memberKey,
  reconcileQuotaCooldown,
} = await import('../vendor/subscriptions/lib/providers/pool-health.js')
const { PoolUsageTracker, USAGE_TTL_MS } = await import('../vendor/subscriptions/lib/providers/pool-usage.js')
const { PoolAdapter } = await import('../vendor/subscriptions/lib/providers/pool.js')
const { ACCOUNT_SUSPENDED_CODE } = await import('../vendor/subscriptions/lib/providers/common.js')
const { installSubscriptions } = await import('../host/subscriptions.js')
const vendorIndex = await import('../vendor/subscriptions/lib/index.js')

const HOUR_MS = 60 * 60_000
const MODEL = 'gpt-5.4'
const ACCOUNT = 'acct-primary'

function makePool({ streamAccount, fetchUsage, health = new PoolHealthRegistry(), accounts = [ACCOUNT] }) {
  const usage = new PoolUsageTracker(
    (provider, account) => (provider === 'codex' ? () => fetchUsage(account) : undefined),
    USAGE_TTL_MS,
    event => reconcileQuotaCooldown(health, event),
  )
  const codexAdapter = {
    resolveOwnModel: async (provider, model) => ({ provider, id: model, name: model }),
    streamAccount,
  }
  const pool = new PoolAdapter({
    adapters: { codex: codexAdapter },
    health,
    usage,
    strategy: 'quota_aware',
    switchMargin: 2,
    defaultAccount: async () => accounts[0],
    families: async () => new Map([
      [`codex/${MODEL}`, { members: accounts.map(account => ({ provider: 'codex', account, model: MODEL })) }],
    ]),
    tiers: {},
    onWarn: () => {},
  })
  return { pool, health, usage }
}

async function collectText(stream) {
  let out = ''
  for await (const chunk of stream) {
    if (chunk.type === 'text-delta') out += chunk.text
  }
  return out
}

function textStream(text) {
  return (async function* () {
    yield { type: 'text-delta', text }
    yield { type: 'finish', reason: { kind: 'stop' } }
  })()
}

test('external manual quota reset clears stale Codex quota cooldown on direct retry and non-forced refresh', async () => {
  const resetAt = Date.now() + 5 * HOUR_MS
  let exhausted = true
  let failOnce = true
  const { pool, health, usage } = makePool({
    fetchUsage: async () => ({
      supported: true,
      windows: [{ kind: 'session', usedPercent: exhausted ? 100 : 0, resetsAt: exhausted ? resetAt : resetAt + HOUR_MS }],
    }),
    streamAccount: async function* () {
      if (failOnce) {
        failOnce = false
        throw new LlmError(
          'codex API error (HTTP 429): {"error":{"type":"usage_limit_reached","resets_in_seconds":18000}}',
          'RATE_LIMIT',
          { status: 429, providerRetryAfterMs: 5 * HOUR_MS },
        )
      }
      yield* textStream('recovered')
    },
  })

  // Seed initial non-exhausted snapshot so first stream attempt fires and hits 429.
  exhausted = false
  await usage.snapshotFor('codex', ACCOUNT)
  exhausted = true

  await assert.rejects(
    collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })),
    err => err instanceof LlmError && err.code === 'RATE_LIMIT',
  )
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // Still exhausted: retry probes usage once, sees 100%, keeps cooldown.
  await assert.rejects(
    collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })),
    err => err instanceof LlmError && err.code === 'RATE_LIMIT',
  )
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // User resets externally, then forced refresh gets 0% -> clears stale quota cooldown.
  exhausted = false
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), true)
  assert.equal(await collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })), 'recovered')

  // Repeat 429, then reset externally WITHOUT opening Settings -> direct retry recovers automatically.
  failOnce = true
  await assert.rejects(
    collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })),
    err => err instanceof LlmError && err.code === 'RATE_LIMIT',
  )
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)
  assert.equal(await collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })), 'recovered')
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), true)
})

test('purchased Codex credits clear stale quota cooldown even while window stays 100%', async () => {
  const resetAt = Date.now() + 24 * HOUR_MS
  let credits = { hasCredits: false, unlimited: false, balance: '0' }
  let failOnce = true
  const { pool, health, usage } = makePool({
    fetchUsage: async () => ({
      supported: true,
      windows: [{ kind: 'weekly', usedPercent: 100, resetsAt: resetAt }],
      credits,
    }),
    streamAccount: async function* () {
      if (failOnce) {
        failOnce = false
        throw new LlmError('codex API error (HTTP 429): usage_limit_reached', 'RATE_LIMIT', {
          status: 429,
          providerRetryAfterMs: 24 * HOUR_MS,
        })
      }
      yield* textStream('credit-ok')
    },
  })

  // Cold-start 429 parks account with quota flag.
  health.markUnavailable(accountKey('codex', ACCOUNT), 24 * HOUR_MS, 'RATE_LIMIT', Date.now(), { quota: true })
  await assert.rejects(
    collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })),
    err => err instanceof LlmError && err.code === 'RATE_LIMIT',
  )

  // User adds Codex credits; forced usage refresh unblocks the account even while window is 100%.
  credits = { hasCredits: true, unlimited: false, balance: '12.5' }
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), true)
  failOnce = false
  assert.equal(await collectText(pool.stream({ provider: 'codex', model: MODEL, messages: [] })), 'credit-ok')
})

test('failed usage fetch, stale in-flight snapshot, and lagging 99% window never clear cooldown', async () => {
  const now = Date.now()
  const resetAt = now + 5 * HOUR_MS
  const health = new PoolHealthRegistry()
  let resolveInflight
  let mode = 'inflight'
  const usage = new PoolUsageTracker(
    () => async () => {
      if (mode === 'inflight') {
        return new Promise(resolve => { resolveInflight = resolve })
      }
      if (mode === 'fail') throw new Error('wham/usage 500')
      if (mode === 'lag') return { supported: true, windows: [{ kind: 'session', usedPercent: 99, resetsAt: resetAt }] }
      return { supported: true, windows: [{ kind: 'session', usedPercent: 0, resetsAt: resetAt + HOUR_MS }] }
    },
    USAGE_TTL_MS,
    event => reconcileQuotaCooldown(health, event),
  )

  // 1. In-flight fetch started BEFORE 429 resolves AFTER 429 with 20%: must NOT clear cooldown.
  const inflightPromise = usage.snapshotFor('codex', ACCOUNT)
  const gen = usage.expire('codex', ACCOUNT)
  health.markUnavailable(accountKey('codex', ACCOUNT), 5 * HOUR_MS, 'RATE_LIMIT', now, { quota: true, generation: gen })
  resolveInflight({ supported: true, windows: [{ kind: 'session', usedPercent: 20, resetsAt: resetAt }] })
  await inflightPromise
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // 2. Usage fetch fails (falls back to stale lastSnapshot 20%): must NOT clear cooldown.
  mode = 'fail'
  const fallback = await usage.displaySnapshotFor('codex', ACCOUNT, true)
  assert.equal(fallback.refreshFailed, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // 3. Drop failure cache, then fresh fetch returns lagging 99% on same resetAt: must NOT clear cooldown.
  usage.invalidate('codex', ACCOUNT)
  mode = 'lag'
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // 4. Genuine reset to 0% with new resetAt clears cooldown.
  mode = 'reset'
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), true)
})

test('burst RPM 429 and non-quota limits (AUTH, SUSPENDED, SERVER, TIMEOUT, HTTP_404) are never mis-cleared', async () => {
  const now = Date.now()
  const resetAt = now + 5 * HOUR_MS
  const health = new PoolHealthRegistry()
  let snapshot = { supported: true, windows: [{ kind: 'session', usedPercent: 20, resetsAt: resetAt }] }
  const usage = new PoolUsageTracker(
    () => async () => snapshot,
    USAGE_TTL_MS,
    event => reconcileQuotaCooldown(health, event),
  )

  // Seed 20% usage before a burst RPM 429 (no quota wording).
  await usage.snapshotFor('codex', ACCOUNT)
  const burstError = new LlmError('codex API error (HTTP 429): {"error":{"type":"rate_limit_exceeded"}}', 'RATE_LIMIT', {
    status: 429,
    providerRetryAfterMs: 30_000,
  })
  const burstClass = classifyPoolFailure(burstError, 'codex')
  assert.equal(burstClass.quota, undefined)
  const gen = usage.expire('codex', ACCOUNT)
  health.markUnavailable(accountKey('codex', ACCOUNT), burstClass.cooldownMs, burstClass.reason, now, { generation: gen })

  // Fresh usage still 20% with same resetAt -> burst 429 MUST stay intact.
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false)

  // Even a real reset on a generic 429 DOES clear when window drops/moves.
  snapshot = { supported: true, windows: [{ kind: 'session', usedPercent: 0, resetsAt: resetAt + HOUR_MS }] }
  await usage.snapshotFor('codex', ACCOUNT, true)
  assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), true)

  // Non-quota limits MUST survive both fresh usage snapshots and clearQuota().
  for (const [scope, code] of [
    ['account', 'AUTH'],
    ['account', ACCOUNT_SUSPENDED_CODE],
    ['member', 'SERVER'],
    ['member', 'TIMEOUT'],
    ['member', 'HTTP_402'],
    ['member', 'HTTP_404'],
  ]) {
    health.clear('codex', ACCOUNT)
    const key = scope === 'account' ? accountKey('codex', ACCOUNT) : memberKey('codex', ACCOUNT, MODEL)
    health.markUnavailable(key, 60_000, code, now)
    assert.equal(health.hasQuotaCooldown('codex', ACCOUNT, MODEL), false)
    await usage.snapshotFor('codex', ACCOUNT, true)
    health.clearQuota('codex', ACCOUNT)
    assert.equal(health.isMemberAvailable('codex', ACCOUNT, MODEL), false, `${code} must not be cleared`)
  }
})

test('multi-account isolation: resetting one Codex account does not clear another exhausted account', async () => {
  const health = new PoolHealthRegistry()
  const resetAt = Date.now() + 5 * HOUR_MS
  const state = { a: 100, b: 100 }
  const usage = new PoolUsageTracker(
    (_p, acc) => async () => ({ supported: true, windows: [{ kind: 'session', usedPercent: state[acc], resetsAt: resetAt }] }),
    USAGE_TTL_MS,
    event => reconcileQuotaCooldown(health, event),
  )
  health.markUnavailable(accountKey('codex', 'a'), 5 * HOUR_MS, QUOTA_EXCEEDED_CODE)
  health.markUnavailable(accountKey('codex', 'b'), 5 * HOUR_MS, QUOTA_EXCEEDED_CODE)

  state.a = 0
  await usage.snapshotFor('codex', 'a', true)
  assert.equal(health.isMemberAvailable('codex', 'a', MODEL), true)
  assert.equal(health.isMemberAvailable('codex', 'b', MODEL), false)
})

test('end-to-end embedded deck-codex: consumeReset, failed reset + forced usage, external reset, and non-quota protection', async () => {
  tempHome = await mkdtemp(join(tmpdir(), 'deck-codex-cooldown-'))
  globalThis.__testDshHome = tempHome
  const disposers = []
  try {
    // Seed an isolated offline Codex account in tempHome only (never touches real credentials).
    const subDir = join(tempHome, 'plugins', 'subscriptions')
    await mkdir(subDir, { recursive: true })
    await writeFile(join(subDir, 'auth.json'), JSON.stringify({
      codex: {
        default: 'offline-acc',
        accounts: {
          'offline-acc': {
            accessToken: 'offline-access-token',
            refreshToken: 'offline-refresh-token',
            expiresAt: Date.now() + 24 * HOUR_MS,
            accountId: 'offline-acc',
            emailAddress: 'offline@example.invalid',
          },
        },
      },
    }))

    // Minimal host Context implementing llm + credentials + connection fetch routes.
    const adapters = new Map()
    const routes = new Map()
    const credRecords = new Map()
    const ctx = {
      logger: { warn: () => {}, info: () => {}, error: () => {} },
      emit: () => {},
      effect(fn) {
        const cleanup = fn()
        if (typeof cleanup === 'function') disposers.push(cleanup)
      },
      get: name => (name === 'connection' ? ctx.connection : name === 'llm' ? ctx.llm : undefined),
      inject(deps, fn) {
        if (deps.includes('connection')) fn(ctx)
      },
      credentials: {
        readRecord: async key => structuredClone(credRecords.get(key)),
        modifyRecord: async (key, fn) => credRecords.set(key, await fn(structuredClone(credRecords.get(key)))),
      },
      connection: {
        fetch: {
          register(route) {
            routes.set(route.path, route)
            return () => routes.delete(route.path)
          },
        },
      },
      llm: {
        registerAdapter(ids, adapter) {
          for (const id of ids) adapters.set(id, adapter)
          return {
            replace(nextIds) {
              for (const id of nextIds) adapters.set(id, adapter)
            },
          }
        },
        listProviders: () => [...adapters.keys()].map(id => ({ id })),
        registration: id => ({ adapter: adapters.get(id) }),
      },
    }

    let weeklyUsed = 100
    let sessionUsed = 100
    let resetAtSec = Math.floor((Date.now() + 5 * HOUR_MS) / 1000)
    let consumeMode = 'ok'
    let responsesMode = 'quota-429'

    function sseOk(text) {
      const events = [
        { type: 'response.output_text.delta', output_index: 0, item_id: 'msg_1', content_index: 0, delta: text },
        { type: 'response.completed', output_index: 0, response: { status: 'completed', output: [] } },
      ]
      const body = events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join('')
      return new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } })
    }

    globalThis.__mockDeckFetch = async (url, init) => {
      const href = String(url)
      if (href.startsWith('https://chatgpt.com/backend-api/codex/models')) {
        return Response.json({
          models: [{ slug: MODEL, display_name: 'GPT-5.4', visibility: 'list', priority: 1, context_window: 272000 }],
        })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/usage') {
        return Response.json({
          plan_type: 'pro',
          rate_limit: {
            primary_window: { used_percent: sessionUsed, limit_window_seconds: 18000, reset_at: resetAtSec },
            secondary_window: { used_percent: weeklyUsed, limit_window_seconds: 604800, reset_at: resetAtSec + 86400 },
          },
          credits: { has_credits: false, unlimited: false, balance: '0' },
        })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/rate-limit-reset-credits') {
        return Response.json({
          credits: [{ id: 'credit-1', status: 'available', reset_type: 'codex_rate_limits', expires_at: new Date(Date.now() + 86400_000).toISOString() }],
        })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/rate-limit-reset-credits/consume') {
        assert.equal(init?.method, 'POST')
        if (consumeMode === 'fail') return new Response('server error', { status: 500 })
        sessionUsed = 0
        weeklyUsed = 0
        resetAtSec += 3600
        return Response.json({ code: 'reset' })
      }
      if (href === 'https://chatgpt.com/backend-api/codex/responses') {
        if (responsesMode === 'quota-429') {
          return new Response(JSON.stringify({ error: { type: 'usage_limit_reached', resets_in_seconds: 18000 } }), {
            status: 429,
            headers: { 'content-type': 'application/json' },
          })
        }
        if (responsesMode === 'server-503') {
          return new Response('overloaded', { status: 503, headers: { 'retry-after': '300' } })
        }
        return sseOk('deck-codex-ok')
      }
      throw new Error('Unexpected URL in offline test: ' + href)
    }

    await installSubscriptions(ctx, (scoped, cfg) => vendorIndex.apply(scoped, { ...cfg, codexClientVersion: '0.153.4' }))
    const deckCodex = adapters.get('deck-codex')
    assert.ok(deckCodex, 'deck-codex route registered')

    async function callRpc(endpoint, payload) {
      const route = routes.get(`/api/subscriptions-auth.${endpoint}`)
      assert.ok(route, `RPC route ${endpoint} exists`)
      const reqObj = new Request(`http://localhost/api/subscriptions-auth.${endpoint}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'r1', method: `subscriptions-auth.${endpoint}`, payload }),
      })
      const res = await route.fetch(reqObj)
      return (await res.json()).result
    }

    async function runDeckCodex() {
      const chunks = []
      for await (const chunk of deckCodex.stream({
        provider: 'deck-codex',
        model: MODEL,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
        sessionId: 'sess-1',
      })) {
        chunks.push(chunk)
      }
      return chunks.filter(c => c.type === 'text-delta').map(c => c.text).join('')
    }

    // Populate model catalog and read canonical account key (same as Settings UI).
    assert.deepEqual(await deckCodex.listModels('deck-codex'), [])
    assert.ok((await adapters.get('codex').listModels('codex')).some(m => m.id === MODEL))
    const statusRes = await callRpc('status', {})
    const acct = statusRes.value.providers.codex.accounts[0].key

    // 1. Seed initial 85% usage, then deck-codex hits 429 usage_limit_reached (5h cooldown).
    sessionUsed = 85
    weeklyUsed = 85
    await callRpc('usage', { provider: 'codex', account: acct, force: true })
    sessionUsed = 100
    weeklyUsed = 100
    responsesMode = 'quota-429'
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'RATE_LIMIT')

    // 2. Failed consumeReset + forced usage refresh while STILL 100% exhausted MUST NOT clear the old cooldown.
    const failedPrep = await callRpc('prepareReset', { account: acct })
    assert.equal(failedPrep.ok, true)
    consumeMode = 'fail'
    const failedConsume = await callRpc('consumeReset', { account: acct, ticket: failedPrep.value.ticket })
    assert.equal(failedConsume.ok, false)
    const stillExhausted = await callRpc('usage', { provider: 'codex', account: acct, force: true })
    assert.equal(stillExhausted.ok, true)
    responsesMode = 'ok' // Even if server would answer, stale cooldown must hold while usage says 100%!
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'RATE_LIMIT')

    // 3. After uncertain consumeReset failed on account-1, simulate external reset & forced usage -> recovers!
    sessionUsed = 0
    weeklyUsed = 0
    resetAtSec += 3600
    const recoveredUsage = await callRpc('usage', { provider: 'codex', account: acct, force: true })
    assert.equal(recoveredUsage.ok, true)
    assert.equal(await runDeckCodex(), 'deck-codex-ok')

    // 4. Hit 429 again, then reset EXTERNALLY -> direct deck-codex retry clears stale cooldown and succeeds.
    responsesMode = 'quota-429'
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'RATE_LIMIT')
    sessionUsed = 0
    weeklyUsed = 0
    resetAtSec += 7200
    responsesMode = 'ok'
    assert.equal(await runDeckCodex(), 'deck-codex-ok')

    // 5. Member-level SERVER 503 overload cooldown MUST NOT be cleared by forced usage refresh (0% usage).
    responsesMode = 'server-503'
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'SERVER')
    responsesMode = 'ok'
    await callRpc('usage', { provider: 'codex', account: acct, force: true })
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'SERVER')
  } finally {
    delete globalThis.__mockDeckFetch
    delete globalThis.__testDshHome
    for (const dispose of disposers) {
      try { await dispose() } catch {}
    }
    if (tempHome) await rm(tempHome, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 })
  }
})

test('end-to-end embedded deck-codex: confirmed consumeReset clears quota cooldown without follow-up usage call', async () => {
  const home = await mkdtemp(join(tmpdir(), 'deck-codex-redeem-'))
  globalThis.__testDshHome = home
  const disposers = []
  try {
    const subDir = join(home, 'plugins', 'subscriptions')
    await mkdir(subDir, { recursive: true })
    await writeFile(join(subDir, 'auth.json'), JSON.stringify({
      codex: {
        default: 'offline-acc',
        accounts: {
          'offline-acc': {
            accessToken: 'offline-access-token',
            refreshToken: 'offline-refresh-token',
            expiresAt: Date.now() + 24 * HOUR_MS,
            accountId: 'offline-acc',
            emailAddress: 'offline@example.invalid',
          },
        },
      },
    }))
    const adapters = new Map()
    const routes = new Map()
    const credRecords = new Map()
    const ctx = {
      logger: { warn: () => {}, info: () => {}, error: () => {} },
      emit: () => {},
      effect(fn) {
        const cleanup = fn()
        if (typeof cleanup === 'function') disposers.push(cleanup)
      },
      get: name => (name === 'connection' ? ctx.connection : name === 'llm' ? ctx.llm : undefined),
      inject(deps, fn) {
        if (deps.includes('connection')) fn(ctx)
      },
      credentials: {
        readRecord: async key => structuredClone(credRecords.get(key)),
        modifyRecord: async (key, fn) => credRecords.set(key, await fn(structuredClone(credRecords.get(key)))),
      },
      connection: {
        fetch: {
          register(route) {
            routes.set(route.path, route)
            return () => routes.delete(route.path)
          },
        },
      },
      llm: {
        registerAdapter(ids, adapter) {
          for (const id of ids) adapters.set(id, adapter)
          return { replace(nextIds) { for (const id of nextIds) adapters.set(id, adapter) } }
        },
        listProviders: () => [...adapters.keys()].map(id => ({ id })),
        registration: id => ({ adapter: adapters.get(id) }),
      },
    }

    let weeklyUsed = 90
    let sessionUsed = 90
    let resetAtSec = Math.floor((Date.now() + 5 * HOUR_MS) / 1000)
    let responsesMode = 'quota-429'

    globalThis.__mockDeckFetch = async (url) => {
      const href = String(url)
      if (href.startsWith('https://chatgpt.com/backend-api/codex/models')) {
        return Response.json({ models: [{ slug: MODEL, display_name: 'GPT-5.4', visibility: 'list', priority: 1, context_window: 272000 }] })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/usage') {
        return Response.json({
          plan_type: 'pro',
          rate_limit: {
            primary_window: { used_percent: sessionUsed, limit_window_seconds: 18000, reset_at: resetAtSec },
            secondary_window: { used_percent: weeklyUsed, limit_window_seconds: 604800, reset_at: resetAtSec + 86400 },
          },
          credits: { has_credits: false, unlimited: false, balance: '0' },
        })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/rate-limit-reset-credits') {
        return Response.json({
          credits: [{ id: 'credit-2', status: 'available', reset_type: 'codex_rate_limits', expires_at: new Date(Date.now() + 86400_000).toISOString() }],
        })
      }
      if (href === 'https://chatgpt.com/backend-api/wham/rate-limit-reset-credits/consume') {
        sessionUsed = 0
        weeklyUsed = 0
        resetAtSec += 3600
        return Response.json({ code: 'reset' })
      }
      if (href === 'https://chatgpt.com/backend-api/codex/responses') {
        if (responsesMode === 'quota-429') {
          return new Response(JSON.stringify({ error: { type: 'usage_limit_reached', resets_in_seconds: 18000 } }), { status: 429 })
        }
        const events = [
          { type: 'response.output_text.delta', output_index: 0, item_id: 'msg_2', content_index: 0, delta: 'redeemed-ok' },
          { type: 'response.completed', output_index: 0, response: { status: 'completed', output: [] } },
        ]
        return new Response(events.map(e => 'data: ' + JSON.stringify(e) + '\n\n').join(''), {
          status: 200,
          headers: { 'content-type': 'text/event-stream' },
        })
      }
      throw new Error('Unexpected URL: ' + href)
    }

    await installSubscriptions(ctx, (scoped, cfg) => vendorIndex.apply(scoped, { ...cfg, codexClientVersion: '0.153.4' }))
    const deckCodex = adapters.get('deck-codex')
    assert.deepEqual(await deckCodex.listModels('deck-codex'), [])
    assert.ok((await adapters.get('codex').listModels('codex')).some(m => m.id === MODEL))

    async function callRpc(endpoint, payload) {
      const route = routes.get(`/api/subscriptions-auth.${endpoint}`)
      const res = await route.fetch(new Request(`http://localhost/api/subscriptions-auth.${endpoint}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'r2', method: `subscriptions-auth.${endpoint}`, payload }),
      }))
      return (await res.json()).result
    }

    async function runDeckCodex() {
      const chunks = []
      for await (const chunk of deckCodex.stream({
        provider: 'deck-codex',
        model: MODEL,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
        sessionId: 'sess-2',
      })) chunks.push(chunk)
      return chunks.filter(c => c.type === 'text-delta').map(c => c.text).join('')
    }

    const acct = (await callRpc('status', {})).value.providers.codex.accounts[0].key
    await assert.rejects(runDeckCodex(), err => err instanceof LlmError && err.code === 'RATE_LIMIT')
    const prep = await callRpc('prepareReset', { account: acct })
    assert.equal(prep.ok, true)
    const consumed = await callRpc('consumeReset', { account: acct, ticket: prep.value.ticket })
    assert.equal(consumed.ok, true)
    responsesMode = 'ok'
    assert.equal(await runDeckCodex(), 'redeemed-ok')
  } finally {
    delete globalThis.__mockDeckFetch
    delete globalThis.__testDshHome
    for (const dispose of disposers) {
      try { await dispose() } catch {}
    }
    await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 })
  }
})
