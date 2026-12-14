import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import { createRequire, registerHooks } from 'node:module'
import { Socket } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { pathToFileURL } from 'node:url'

const originalConnect = Socket.prototype.connect
const originalFetch = globalThis.fetch
const fetchUrls = []

Socket.prototype.connect = () => {
  throw new Error('Network forbidden in offline tests')
}

globalThis.fetch = async (...args) => {
  fetchUrls.push(String(args[0]))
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
export const isContextWindowExceededError = () => false
export const isQuotaExceededError = () => false
export class LlmError extends Error {
  constructor(message, code, options = {}) {
    super(message, options.cause ? { cause: options.cause } : undefined)
    this.name = 'LlmError'
    this.code = code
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

const { installSubscriptions } = await import('../host/subscriptions.js')
const vendorIndex = await import('../vendor/subscriptions/lib/index.js')
const { SubscriptionsAuthController, codexWorkspaceHint, codexWorkspaces, codexAccountDiagnostic } = vendorIndex

const ALLOWED_CODES = new Set(['ready', 'not-default', 'plan-free', 'auth-expired', 'unknown'])
const HOUR_MS = 60 * 60_000

function fakeJwt(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url')
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${header}.${body}.sig`
}

function expectedHint(accountId) {
  return createHash('sha256').update(accountId).digest('hex').slice(0, 8)
}

async function withOfflineHost(authStore, fn) {
  const home = await mkdtemp(join(tmpdir(), 'deck-codex-ws-host-'))
  globalThis.__testDshHome = home
  const disposers = []
  try {
    const subDir = join(home, 'plugins', 'subscriptions')
    await mkdir(subDir, { recursive: true })
    await writeFile(join(subDir, 'auth.json'), JSON.stringify(authStore))

    const adapters = new Map()
    const routes = new Map()
    const credRecords = new Map()
    const ctx = {
      logger: { warn: () => {}, info: () => {}, error: () => {} },
      emit: () => {},
      effect(effectFn) {
        const cleanup = effectFn()
        if (typeof cleanup === 'function') disposers.push(cleanup)
      },
      get: name => (name === 'connection' ? ctx.connection : name === 'llm' ? ctx.llm : undefined),
      inject(deps, cb) {
        if (deps.includes('connection')) cb(ctx)
      },
      credentials: {
        readRecord: async key => structuredClone(credRecords.get(key)),
        modifyRecord: async (key, update) => credRecords.set(key, await update(structuredClone(credRecords.get(key)))),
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
      },
    }

    await installSubscriptions(ctx, (scoped, cfg) => vendorIndex.apply(scoped, {
      ...cfg,
      codexClientVersion: '0.153.4',
      models: {
        codex: [{ id: 'gpt-5.4', name: 'GPT-5.4' }],
        claude: [{ id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' }],
      },
    }))

    async function callRpc(endpoint, payload = {}) {
      const route = routes.get(`/api/subscriptions-auth.${endpoint}`)
      assert.ok(route, `RPC route ${endpoint} exists`)
      const reqObj = new Request(`http://localhost/api/subscriptions-auth.${endpoint}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ type: 'client-request', rpcId: 'r-ws', method: `subscriptions-auth.${endpoint}`, payload }),
      })
      const res = await route.fetch(reqObj)
      return (await res.json()).result
    }

    return await fn({ callRpc })
  } finally {
    delete globalThis.__testDshHome
    for (const dispose of disposers) {
      try { await dispose() } catch {}
    }
    await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 })
  }
}

test('codexWorkspaceHint returns irreversible 8-hex-char SHA-256 prefix without leaking raw accountId', () => {
  const wsA = '11111111-2222-3333-4444-555555555555'
  const wsB = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'

  const hintA = codexWorkspaceHint({ accountId: wsA })
  const hintB = codexWorkspaceHint({ accountId: wsB })

  assert.equal(hintA, expectedHint(wsA))
  assert.equal(hintB, expectedHint(wsB))
  assert.match(hintA, /^[0-9a-f]{8}$/)
  assert.match(hintB, /^[0-9a-f]{8}$/)
  assert.notEqual(hintA, hintB)
  assert.notEqual(hintA, wsA)
  assert.equal(wsA.includes(hintA), false)

  // Falls back to idToken claim when accountId is omitted on the session object.
  const fromToken = codexWorkspaceHint({
    idToken: fakeJwt({ 'https://api.openai.com/auth': { chatgpt_account_id: wsA } }),
  })
  assert.equal(fromToken, hintA)

  // Missing or blank accountId yields undefined (optional field omitted).
  assert.equal(codexWorkspaceHint({}), undefined)
  assert.equal(codexWorkspaceHint({ accountId: '   ' }), undefined)
})

test('codexAccountDiagnostic derives stable local codes across all five variants', () => {
  const now = 1_700_000_000_000
  const base = {
    accountId: 'ws-plus-1',
    expiresAt: now + HOUR_MS,
    planType: 'plus',
  }

  // ready: default, locally unexpired, workspace id + non-free plan known
  assert.deepEqual(codexAccountDiagnostic(base, true, now), { code: 'ready' })
  assert.deepEqual(codexAccountDiagnostic({ ...base, planType: 'pro' }, true, now), { code: 'ready' })

  // not-default: valid non-default account (paid, free, or missing plan)
  assert.deepEqual(codexAccountDiagnostic(base, false, now), { code: 'not-default' })
  assert.deepEqual(codexAccountDiagnostic({ ...base, planType: 'free' }, false, now), { code: 'not-default' })
  assert.deepEqual(codexAccountDiagnostic({ accountId: 'ws-no-plan', expiresAt: now + HOUR_MS }, false, now), { code: 'not-default' })

  // plan-free: default account whose provider-reported plan is free (case-insensitive or via idToken)
  assert.deepEqual(codexAccountDiagnostic({ ...base, planType: 'free' }, true, now), { code: 'plan-free' })
  assert.deepEqual(codexAccountDiagnostic({ ...base, planType: ' FREE ' }, true, now), { code: 'plan-free' })
  assert.deepEqual(
    codexAccountDiagnostic(
      {
        accountId: 'ws-free-jwt',
        expiresAt: now + HOUR_MS,
        idToken: fakeJwt({ 'https://api.openai.com/auth': { chatgpt_plan_type: 'free' } }),
      },
      true,
      now,
    ),
    { code: 'plan-free' },
  )

  // auth-expired: expiresAt <= now takes precedence over not-default and plan-free
  assert.deepEqual(codexAccountDiagnostic({ ...base, expiresAt: now }, true, now), { code: 'auth-expired' })
  assert.deepEqual(codexAccountDiagnostic({ ...base, expiresAt: now - 1, planType: 'free' }, false, now), { code: 'auth-expired' })

  // unknown: insufficient local information (missing expiry, missing accountId, or missing plan on default)
  assert.deepEqual(codexAccountDiagnostic({ ...base, expiresAt: Number.NaN }, true, now), { code: 'unknown' })
  assert.deepEqual(codexAccountDiagnostic({ accountId: 'ws-1', planType: 'plus' }, true, now), { code: 'unknown' })
  assert.deepEqual(codexAccountDiagnostic({ expiresAt: now + HOUR_MS, planType: 'plus' }, true, now), { code: 'unknown' })
  assert.deepEqual(codexAccountDiagnostic({ accountId: 'ws-1', expiresAt: now + HOUR_MS }, true, now), { code: 'unknown' })
  assert.deepEqual(codexAccountDiagnostic({ accountId: 'ws-1', expiresAt: now + HOUR_MS, planType: '   ' }, true, now), { code: 'unknown' })
})

test('SubscriptionsAuthController.status("codex") derives workspaceHint and diagnostic with zero fetch calls', async () => {
  const home = await mkdtemp(join(tmpdir(), 'deck-codex-ws-ctrl-'))
  globalThis.__testDshHome = home
  const before = fetchUrls.length
  try {
    const subDir = join(home, 'plugins', 'subscriptions')
    await mkdir(subDir, { recursive: true })
    const wsPlus = '44444444-5555-6666-7777-888888888888'
    const wsFree = '99999999-aaaa-bbbb-cccc-dddddddddddd'
    const keyPlus = JSON.stringify([wsPlus, 'user', 'u-1'])
    const keyFree = JSON.stringify([wsFree, 'user', 'u-1'])
    const expiresAt = Date.now() + 6 * HOUR_MS
    await writeFile(join(subDir, 'auth.json'), JSON.stringify({
      codex: {
        default: keyPlus,
        accounts: {
          [keyPlus]: {
            accessToken: 'offline-at-1',
            refreshToken: 'offline-rt-1',
            expiresAt,
            accountId: wsPlus,
            emailAddress: 'same@example.invalid',
            planType: 'plus',
          },
          [keyFree]: {
            accessToken: 'offline-at-2',
            refreshToken: 'offline-rt-2',
            expiresAt,
            accountId: wsFree,
            emailAddress: 'same@example.invalid',
            planType: 'free',
          },
        },
      },
    }))

    const idleFlows = { isBusy: () => false, pending: () => undefined }
    const controller = new SubscriptionsAuthController(idleFlows, idleFlows, () => {}, () => undefined)
    const status = await controller.status('codex')

    assert.equal(fetchUrls.length, before, 'controller.status("codex") must make zero fetch calls')
    assert.equal(status.accounts.length, 2)
    assert.equal(status.accounts[0].workspaceHint, expectedHint(wsPlus))
    assert.deepEqual(status.accounts[0].diagnostic, { code: 'ready' })
    assert.equal(status.accounts[1].workspaceHint, expectedHint(wsFree))
    assert.deepEqual(status.accounts[1].diagnostic, { code: 'not-default' })
  } finally {
    delete globalThis.__testDshHome
    await rm(home, { recursive: true, force: true, maxRetries: 5, retryDelay: 20 })
  }
})

test('status RPC exposes workspaceHint and diagnostic for same-email Codex workspaces with zero Codex network and preserves default logic', async () => {
  const email = 'shared@example.invalid'
  const plusAccountId = '11111111-aaaa-4bbb-8ccc-111111111111'
  const freeAccountId = '22222222-dddd-4eee-8fff-222222222222'
  const plusKey = JSON.stringify([plusAccountId, 'user', 'user-shared'])
  const freeKey = JSON.stringify([freeAccountId, 'user', 'user-shared'])
  const expiresAt = Date.now() + 12 * HOUR_MS
  const startFetchIndex = fetchUrls.length

  await withOfflineHost(
    {
      codex: {
        default: plusKey,
        accounts: {
          [plusKey]: {
            accessToken: 'offline-at-plus',
            refreshToken: 'offline-rt-plus',
            expiresAt,
            accountId: plusAccountId,
            emailAddress: email,
            planType: 'plus',
          },
          [freeKey]: {
            accessToken: 'offline-at-free',
            refreshToken: 'offline-rt-free',
            expiresAt,
            accountId: freeAccountId,
            emailAddress: email,
            planType: 'free',
          },
        },
      },
      claude: {
        default: 'claude@example.invalid',
        accounts: {
          'claude@example.invalid': {
            accessToken: 'offline-claude-at',
            refreshToken: 'offline-claude-rt',
            expiresAt,
            emailAddress: 'claude@example.invalid',
            subscriptionType: 'pro',
          },
        },
      },
    },
    async ({ callRpc }) => {
      const status = await callRpc('status')
      assert.equal(status.ok, true)

      const codex = status.value.providers.codex
      assert.equal(codex.busy, false)
      assert.equal(codex.accounts.length, 2)

      // Default account stays first (plus); existing fields preserved.
      const [first, second] = codex.accounts
      assert.equal(first.key, plusKey)
      assert.equal(first.isDefault, true)
      assert.equal(first.expiresAt, expiresAt)
      assert.equal(first.account, email)
      assert.equal(first.plan, 'plus')
      assert.equal(first.workspaceHint, expectedHint(plusAccountId))
      assert.deepEqual(first.diagnostic, { code: 'ready' })

      assert.equal(second.key, freeKey)
      assert.equal(second.isDefault, false)
      assert.equal(second.expiresAt, expiresAt)
      assert.equal(second.account, email)
      assert.equal(second.plan, 'free')
      assert.equal(second.workspaceHint, expectedHint(freeAccountId))
      assert.deepEqual(second.diagnostic, { code: 'not-default' })

      // Same email gets distinct hints; raw accountId never leaks into workspaceHint/account/diagnostic.
      assert.notEqual(first.workspaceHint, second.workspaceHint)
      for (const acct of codex.accounts) {
        assert.match(acct.workspaceHint, /^[0-9a-f]{8}$/)
        assert.equal(ALLOWED_CODES.has(acct.diagnostic.code), true)
        assert.deepEqual(Object.keys(acct.diagnostic), ['code'])
        assert.equal(acct.workspaceHint.includes(plusAccountId), false)
        assert.equal(acct.workspaceHint.includes(freeAccountId), false)
        assert.equal(acct.account.includes(plusAccountId), false)
        assert.equal(acct.account.includes(freeAccountId), false)
      }

      // workspaceHint is display-only and must NOT resolve as an account key for routing/setDefault.
      const badSwitch = await callRpc('setDefault', { provider: 'codex', account: second.workspaceHint })
      assert.equal(badSwitch.ok, false)

      // Switching default via canonical key flips default order and updates diagnostics locally.
      const switched = await callRpc('setDefault', { provider: 'codex', account: freeKey })
      assert.equal(switched.ok, true, JSON.stringify(switched))
      const afterSwitch = await callRpc('status')
      assert.equal(afterSwitch.ok, true)
      const [newDefault, oldDefault] = afterSwitch.value.providers.codex.accounts
      assert.equal(newDefault.key, freeKey)
      assert.equal(newDefault.isDefault, true)
      assert.deepEqual(newDefault.diagnostic, { code: 'plan-free' })
      assert.equal(oldDefault.key, plusKey)
      assert.equal(oldDefault.isDefault, false)
      assert.deepEqual(oldDefault.diagnostic, { code: 'not-default' })

      // Non-codex providers are untouched (no Codex workspaceHint / workspaces / diagnostic added).
      const claudeAccounts = status.value.providers.claude.accounts
      assert.equal(claudeAccounts.length, 1)
      assert.equal('workspaceHint' in claudeAccounts[0], false)
      assert.equal('workspaces' in claudeAccounts[0], false)
      assert.equal('diagnostic' in claudeAccounts[0], false)
    },
  )

  const newUrls = fetchUrls.slice(startFetchIndex)
  assert.deepEqual(
    newUrls.filter(u => !u.startsWith('https://registry.npmjs.org/@anthropic-ai')),
    [],
    'status and setDefault must not issue any Codex/OpenAI/ChatGPT network requests',
  )
})

test('status RPC reports auth-expired and unknown locally without triggering token refresh', async () => {
  const expiredWs = '33333333-4444-5555-6666-777777777777'
  const unknownPlanWs = '88888888-9999-aaaa-bbbb-cccccccccccc'
  const expiredKey = JSON.stringify([expiredWs, 'email', 'expired@example.invalid'])
  const unknownPlanKey = JSON.stringify([unknownPlanWs, 'email', 'noplan@example.invalid'])
  const noAccountIdKey = 'legacy-no-account-id'
  const startFetchIndex = fetchUrls.length

  await withOfflineHost(
    {
      codex: {
        default: unknownPlanKey,
        accounts: {
          [unknownPlanKey]: {
            accessToken: 'offline-at-noplan',
            refreshToken: 'offline-rt-noplan',
            expiresAt: Date.now() + HOUR_MS,
            accountId: unknownPlanWs,
            emailAddress: 'noplan@example.invalid',
          },
          [expiredKey]: {
            accessToken: 'offline-at-expired',
            refreshToken: 'offline-rt-expired',
            expiresAt: Date.now() - 60_000,
            accountId: expiredWs,
            emailAddress: 'expired@example.invalid',
            planType: 'plus',
          },
          [noAccountIdKey]: {
            accessToken: 'offline-at-noid',
            refreshToken: 'offline-rt-noid',
            expiresAt: Date.now() + HOUR_MS,
            emailAddress: 'noid@example.invalid',
            planType: 'plus',
          },
        },
      },
    },
    async ({ callRpc }) => {
      const status = await callRpc('status')
      assert.equal(status.ok, true)
      const byKey = new Map(status.value.providers.codex.accounts.map(a => [a.key, a]))

      const unknownPlan = byKey.get(unknownPlanKey)
      assert.equal(unknownPlan.isDefault, true)
      assert.equal(unknownPlan.workspaceHint, expectedHint(unknownPlanWs))
      assert.deepEqual(unknownPlan.diagnostic, { code: 'unknown' })

      const expired = byKey.get(expiredKey)
      assert.equal(expired.isDefault, false)
      assert.equal(expired.workspaceHint, expectedHint(expiredWs))
      assert.deepEqual(expired.diagnostic, { code: 'auth-expired' })

      const noAccountId = byKey.get(noAccountIdKey)
      assert.equal(noAccountId.isDefault, false)
      assert.equal('workspaceHint' in noAccountId, false)
      assert.deepEqual(noAccountId.diagnostic, { code: 'unknown' })
    },
  )

  const newUrls = fetchUrls.slice(startFetchIndex)
  assert.deepEqual(
    newUrls.filter(u => !u.startsWith('https://registry.npmjs.org/@anthropic-ai')),
    [],
    'expired/unknown status checks must not call Codex/OpenAI endpoints or refresh tokens',
  )
})

test('codexWorkspaces extracts sanitized org hints from idToken without leaking raw org ids or fabricating bound state', () => {
  const orgPersonalId = 'org-personal-111111111111'
  const orgTeamId = 'org-team-222222222222'
  const orgMinimalId = 'org-minimal-333333333333'
  const orgEmojiId = 'org-emoji-444444444444'
  const longTitle = '  \u0000\u0007' + 'A'.repeat(30) + '\n\r\t\u001b\u007f\u0085\u009f' + 'B'.repeat(50) + '  '
  const emojiBoundaryTitle = 'X'.repeat(63) + '🚀' + 'tail'

  const token = fakeJwt({
    'https://api.openai.com/auth': {
      chatgpt_account_id: '55555555-6666-7777-8888-999999999999',
      organizations: [
        null,
        { title: 'missing-id-skipped', role: 'owner', is_default: true },
        { id: '   ', title: 'blank-id-skipped' },
        {
          id: orgPersonalId,
          title: '  Personal Workspace \u0001\u001f ',
          role: 'owner',
          is_default: true,
          extra_claim: 'ignored',
        },
        {
          id: orgTeamId,
          title: longTitle,
          role: 'member',
          is_default: false,
        },
        {
          id: orgMinimalId,
          title: '  \u0000\u0007\u007f  ',
          role: '   ',
          is_default: 'yes',
        },
        {
          id: orgEmojiId,
          title: emojiBoundaryTitle,
        },
      ],
    },
  })

  const workspaces = codexWorkspaces({ idToken: token })
  assert.ok(Array.isArray(workspaces))
  assert.equal(workspaces.length, 4)

  assert.deepEqual(workspaces[0], {
    hint: expectedHint(orgPersonalId),
    title: 'Personal Workspace',
    role: 'owner',
    isDefault: true,
  })
  assert.deepEqual(workspaces[1], {
    hint: expectedHint(orgTeamId),
    title: ('A'.repeat(30) + 'B'.repeat(50)).slice(0, 64),
    role: 'member',
    isDefault: false,
  })
  assert.equal(workspaces[1].title.length, 64)
  assert.deepEqual(workspaces[2], {
    hint: expectedHint(orgMinimalId),
  })
  assert.deepEqual(workspaces[3], {
    hint: expectedHint(orgEmojiId),
    title: 'X'.repeat(63),
  })

  const serialized = JSON.stringify(workspaces)
  for (const rawId of [orgPersonalId, orgTeamId, orgMinimalId, orgEmojiId]) {
    assert.equal(serialized.includes(rawId), false, 'raw organization id must never appear in workspaces output')
  }
  for (const ws of workspaces) {
    assert.match(ws.hint, /^[0-9a-f]{8}$/)
    assert.equal('id' in ws, false)
    assert.equal('is_default' in ws, false)
    assert.equal('bound' in ws, false)
    for (const key of Object.keys(ws)) {
      assert.equal(['hint', 'title', 'role', 'isDefault'].includes(key), true)
    }
  }

  // Missing, unparseable, or empty/invalid organizations omit the field completely.
  assert.equal(codexWorkspaces(undefined), undefined)
  assert.equal(codexWorkspaces({}), undefined)
  assert.equal(codexWorkspaces({ idToken: '' }), undefined)
  assert.equal(codexWorkspaces({ idToken: 'not-a-jwt' }), undefined)
  assert.equal(codexWorkspaces({ idToken: 'hdr.!!!invalid!!!.sig' }), undefined)
  assert.equal(codexWorkspaces({ idToken: fakeJwt({}) }), undefined)
  assert.equal(codexWorkspaces({ idToken: fakeJwt({ 'https://api.openai.com/auth': {} }) }), undefined)
  assert.equal(codexWorkspaces({ idToken: fakeJwt({ 'https://api.openai.com/auth': { organizations: 'bad' } }) }), undefined)
  assert.equal(codexWorkspaces({ idToken: fakeJwt({ 'https://api.openai.com/auth': { organizations: [] } }) }), undefined)
  assert.equal(codexWorkspaces({ idToken: fakeJwt({ 'https://api.openai.com/auth': { organizations: [{ title: 'no-id' }] } }) }), undefined)
})

test('status RPC exposes optional Codex workspaces from stored idToken and omits when missing or unparseable with zero network', async () => {
  const email = 'orgs@example.invalid'
  const wsWithOrgs = 'aaaa1111-bbbb-4ccc-8ddd-111111111111'
  const wsBadToken = 'aaaa2222-bbbb-4ccc-8ddd-222222222222'
  const wsNoToken = 'aaaa3333-bbbb-4ccc-8ddd-333333333333'
  const orgIdA = 'org-alpha-999999999999'
  const orgIdB = 'org-beta-888888888888'
  const keyWithOrgs = JSON.stringify([wsWithOrgs, 'user', 'u-orgs'])
  const keyBadToken = JSON.stringify([wsBadToken, 'user', 'u-orgs'])
  const keyNoToken = JSON.stringify([wsNoToken, 'user', 'u-orgs'])
  const expiresAt = Date.now() + 8 * HOUR_MS
  const startFetchIndex = fetchUrls.length

  const validIdToken = fakeJwt({
    email,
    'https://api.openai.com/auth': {
      chatgpt_account_id: wsWithOrgs,
      chatgpt_user_id: 'u-orgs',
      chatgpt_plan_type: 'team',
      organizations: [
        { id: orgIdA, title: '  Alpha\u0000 Org  ', role: 'owner', is_default: true },
        { id: orgIdB, title: 'Beta Org', role: 'member', is_default: false },
      ],
    },
  })

  await withOfflineHost(
    {
      codex: {
        default: keyWithOrgs,
        accounts: {
          [keyWithOrgs]: {
            accessToken: 'offline-at-orgs',
            refreshToken: 'offline-rt-orgs',
            idToken: validIdToken,
            expiresAt,
            accountId: wsWithOrgs,
            emailAddress: email,
            // Display and diagnostics must agree even without a cached plan.
          },
          [keyBadToken]: {
            accessToken: 'offline-at-badjwt',
            refreshToken: 'offline-rt-badjwt',
            idToken: 'corrupted.jwt',
            expiresAt,
            accountId: wsBadToken,
            planType: 'plus',
          },
          [keyNoToken]: {
            accessToken: 'offline-at-notoken',
            refreshToken: 'offline-rt-notoken',
            expiresAt,
            accountId: wsNoToken,
            emailAddress: email,
            planType: 'free',
          },
        },
      },
      claude: {
        default: 'claude-orgs@example.invalid',
        accounts: {
          'claude-orgs@example.invalid': {
            accessToken: 'offline-claude-at',
            refreshToken: 'offline-claude-rt',
            idToken: validIdToken,
            expiresAt,
            emailAddress: 'claude-orgs@example.invalid',
            subscriptionType: 'pro',
          },
        },
      },
    },
    async ({ callRpc }) => {
      const status = await callRpc('status')
      assert.equal(status.ok, true)

      const codexAccounts = status.value.providers.codex.accounts
      assert.equal(codexAccounts.length, 3)
      const byKey = new Map(codexAccounts.map(a => [a.key, a]))

      const withOrgs = byKey.get(keyWithOrgs)
      assert.equal(withOrgs.isDefault, true)
      assert.equal(withOrgs.account, email)
      assert.equal(withOrgs.plan, 'team')
      assert.equal(withOrgs.workspaceHint, expectedHint(wsWithOrgs))
      assert.deepEqual(withOrgs.diagnostic, { code: 'ready' })
      assert.deepEqual(withOrgs.workspaces, [
        { hint: expectedHint(orgIdA), title: 'Alpha Org', role: 'owner', isDefault: true },
        { hint: expectedHint(orgIdB), title: 'Beta Org', role: 'member', isDefault: false },
      ])
      // chatgpt_account_id differs from organization ids; no bound claim is ever added.
      assert.notEqual(withOrgs.workspaceHint, withOrgs.workspaces[0].hint)
      assert.notEqual(withOrgs.workspaceHint, withOrgs.workspaces[1].hint)
      for (const ws of withOrgs.workspaces) {
        assert.equal('bound' in ws, false)
        assert.equal('id' in ws, false)
      }

      // Raw org ids must never leak into the RPC payload.
      const payloadJson = JSON.stringify(status.value)
      assert.equal(payloadJson.includes(orgIdA), false)
      assert.equal(payloadJson.includes(orgIdB), false)

      // Unparseable or missing idToken omits workspaces completely without breaking existing fields.
      const badToken = byKey.get(keyBadToken)
      assert.equal(badToken.account, `Codex #${expectedHint(wsBadToken)}`)
      assert.equal('workspaces' in badToken, false)
      assert.equal(badToken.workspaceHint, expectedHint(wsBadToken))
      assert.deepEqual(badToken.diagnostic, { code: 'not-default' })

      const noToken = byKey.get(keyNoToken)
      assert.equal('workspaces' in noToken, false)
      assert.equal(noToken.workspaceHint, expectedHint(wsNoToken))
      assert.deepEqual(noToken.diagnostic, { code: 'not-default' })

      // Workspace org hint is display-only and cannot be used to switch default account.
      const badSwitch = await callRpc('setDefault', { provider: 'codex', account: withOrgs.workspaces[0].hint })
      assert.equal(badSwitch.ok, false)

      // Non-codex providers never receive Codex workspaces.
      const claudeAcct = status.value.providers.claude.accounts[0]
      assert.equal('workspaces' in claudeAcct, false)
    },
  )

  const newUrls = fetchUrls.slice(startFetchIndex)
  assert.deepEqual(
    newUrls.filter(u => !u.startsWith('https://registry.npmjs.org/@anthropic-ai')),
    [],
    'status with idToken organizations must make zero Codex/OpenAI network calls',
  )
})
