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
export async function writeFile(path, data) { if (path.includes('model-deck-routing.json')) globalThis.__poolFiles.set(path, JSON.parse(data)) }
export async function rename(path, to) { if (globalThis.__poolFiles.has(path)) globalThis.__poolFiles.set(to, globalThis.__poolFiles.get(path)) }
export { noop as mkdir, noop as mkdirSync, noop as writeFileSync, noop as chmod,
  noop as chmodSync, noop as appendFile, noop as rm }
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

const saved = 'plugins/subscriptions/model-deck-routing.json'
const message = (role, text) => ({role, content: [{type:'text', text}]})
async function fixture(t, { a = 10, b = 96, first, accounts = {}, one, pool, restore, unsupported, noUsage, workingDirectory } = {}) {
  const session = accountId => ({ accountId, accessToken: 'fake-' + accountId, refreshToken: 'fake', expiresAt: Date.now() + 86400000 })
  globalThis.__poolFiles = new Map([
    ['plugins/subscriptions/auth.json', { codex: { default: 'a', accounts: { a: session('a'), b: session('b') } } }],
    ['plugins/subscriptions/provider-settings.json', { providers: { codex: { accounts } }, toolHistory: [] }],
  ])
  if (restore) globalThis.__poolFiles.set(saved, restore)
  if (one) delete globalThis.__poolFiles.get('plugins/subscriptions/auth.json').codex.accounts.b
  const bodies = [], routes = new Map()
  const attempts = []
  const usage = []
  const reset = Math.floor(Date.now() / 1000) + 18000
  globalThis.fetch = async (url, init) => {
    const path = new URL(url).pathname
    const id = new Headers(init?.headers).get('chatgpt-account-id')
    if (path.endsWith('/latest')) return Response.json({ version: '0.153.4' })
    if (path.endsWith('/codex/models')) return Response.json({
      models: [{ slug: unsupported === id ? 'gpt-5.3' : MODEL, display_name: 'GPT-5.4', visibility: 'list', priority: 1, context_window: 272000 }],
    })
    if (path.endsWith('/wham/usage')) {
      usage.push(id)
      return Response.json({
        plan_type: 'pro',
        rate_limit: { primary_window: { used_percent: id === 'a' ? a : b, limit_window_seconds: 18000, reset_at: reset } },
      })
    }
    if (path.endsWith('/codex/responses')) {
      attempts.push(id)
      bodies.push(JSON.parse(init.body))
      if (id === 'a' && first) return first()
      const tokens = {input_tokens: 10, output_tokens: 4, input_tokens_details: {cached_tokens: 6}}
      return sse(delta(id), { type:'response.completed', response:{status:'completed', output:[], usage:noUsage ? undefined : tokens} })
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
    agents: { get: id => ({ id, session: { id, header: {cwd: id === 'other' ? '/elsewhere' : '/work'} } }) },
    workingDirectory,
    subagents: { namesOf: agent => ({self: agent.id === 'child' ? 'review' : 'lead'}) },
    connection: { fetch: { register(route) { routes.set(route.path, route); return () => routes.delete(route.path) } } },
    llm: {
      registerAdapter(ids, adapter) {
        for (const id of ids) adapters.set(id, adapter)
        return { replace() {} }
      },
      listProviders: () => [...adapters.keys()].map(id => ({ id })),
    },
  }
  const { apply } = await import('../vendor/subscriptions/lib/index.js')
  await installSubscriptions(ctx, pool ? (scope,cfg) => apply(scope,{...cfg,pool}) : undefined)
  const route = adapters.get('codex')
  assert.ok(route, 'host registered codex')
  async function raw(method, payload, headers = {}) {
    const path = '/api/' + method
    return routes.get(path).fetch(new Request('http://localhost' + path, {
      method: 'POST', headers: {'content-type':'application/json', ...headers},
      body: JSON.stringify({type:'client-request', rpcId:'test', method, payload}),
    }))
  }
  async function rpc(name, payload) {
    const method = name.includes('.') ? name : 'model-deck/' + name
    const { result, rpcId } = await (await raw(method, payload)).json()
    assert.equal(rpcId, 'test')
    if (!result.ok) throw new Error(result.error.message)
    return result.value
  }
  const get = sessionId => rpc('routing', {sessionId})
  const set = (scope, value, accountId) => rpc('set-route', {provider:'codex', scope, value, accountId})
  const prepared = await route.prepareCall('codex', MODEL)
  async function run(sessionId, messages = [message('user','private-prompt')], call = prepared) {
    let text = ''
    for await (const chunk of call.stream({provider:'codex', model:call.model.id, messages, sessionId})) {
      if (chunk.type === 'text-delta') text += chunk.text
    }
    return text
  }
  const state = await get('s')
  return { get, set, raw, rpc, state, run, attempts, route, bodies, reset, ids:state.accounts.map(x => x.id) }
}

test('workspace-root/change moves RPC and prepared streams without overriding session pins', async t => {
  const events = []
  const workingDirectory = { get(session) {
    assert.equal(session.header.cwd, '/work')
    return events.reduce((cwd, e) => e.sessionId === session.id && e.type === 'workspace-root/change' ? e.data.cwd : cwd, session.header.cwd)
  } }
  const { get, run, set, ids: [a, b], attempts } = await fixture(t, { workingDirectory })
  // Legacy workspace rules are stored but no longer pin.
  await set('workspace', '/work', a)
  await set('workspace', '/moved', b)
  await set('session', 's', a)
  await set('session', 'child', b)
  assert.equal(await run('s'), 'a')
  events.push({sessionId:'s', type:'workspace-root/change', data:{cwd:'/moved'}})
  assert.equal(await run('s'), 'a')
  assert.equal((await get('s')).cwd, '/moved')
  assert.equal((await get('child')).cwd, '/work')
  assert.equal(await run('child'), 'b')
  assert.deepEqual(attempts, ['a','a','b'])
})

test('429 replays DSH history intact and counts only the successful call', async t => {
  const { attempts, bodies, run, get, state, ids, reset } = await fixture(t, {first:quota429})
  assert.equal(state.pools.length, 1)
  assert.equal(state.pools[0].provider, 'codex')
  assert.equal(state.pools[0].model, MODEL)
  assert.equal(state.pools[0].count, 2)
  assert.deepEqual([...state.pools[0].accountIds].sort(), [...ids].sort())
  assert.ok(state.pools[0].accountIds.every(id => /^[0-9a-f]{32}$/.test(id)))
  assert.equal(new Set(state.pools[0].accountIds).size, state.pools[0].count)
  assert.equal(state.last, null)
  assert.deepEqual(state.accounts[0].windows, [{label:'5h', remaining:90, resetAt:reset*1000}])
  const history = [message('user','private-prompt'), message('assistant','previous-answer'), message('user','continue')]
  const before = structuredClone(history)
  assert.equal(await run('s',history), 'b')
  assert.deepEqual(attempts,['a','b'])
  assert.deepEqual(bodies[0].input, bodies[1].input)
  assert.match(JSON.stringify(bodies[1].input), /private-prompt.*previous-answer.*continue/)
  assert.deepEqual(history,before)
  assert.equal(bodies[1].prompt_cache_key,'s')
  const after = await get('s')
  assert.equal(after.last.accountId,ids[1])
  assert.equal(after.last.model,MODEL)
  assert.equal(after.accounts[0].usage.requests,0)
  assert.deepEqual(after.accounts[1].usage,{input:10,output:4,cached:6,requests:1,hitRate:60})
  assert.equal((await get('other')).last,null)
  assert.equal((await get()).last,null)
  assert.doesNotMatch(JSON.stringify([after,globalThis.__poolFiles.get(saved)]), /private-prompt|previous-answer|fake-|accessToken|refreshToken/)
})

test('automatic stickiness is isolated by DSH session after a transient disconnect', async t => {
  let failed = false
  const {run, attempts, get} = await fixture(t, {a:10,b:10, first:() => {
    if (!failed) { failed = true; throw new TypeError('offline disconnect') }
    return sse(delta('a'), {type:'response.completed', response:{status:'completed',output:[]}})
  }})
  assert.equal(await run('s'), 'b')
  assert.equal(await run('other'), 'a')
  assert.equal(await run('s'), 'b')
  assert.deepEqual(attempts,['a','b','a','b'])
  assert.equal((await get('s')).accounts[1].usage.requests,2)
})

test('a mid-stream failure does not create a receipt or token counters', async t => {
  const {run, get, attempts} = await fixture(t, {first:()=>sse(delta('partial'),fail('insufficient_quota'))})
  await assert.rejects(run('s'), {code:'QUOTA'})
  const state = await get('s')
  assert.equal(state.last,null)
  assert.equal(state.accounts[0].usage.requests,0)
  assert.deepEqual(attempts,['a'])
})

test('session pin is the only active level; legacy task and workspace rules never override auto', async t => {
  const {run,get,set,rpc,ids:[a,b]} = await fixture(t,{a:100,b:10})
  assert.equal((await get('child')).task,'review')
  assert.equal((await get('other')).task,null)
  await rpc('set-task',{sessionId:'other',task:'review'})
  await Promise.all([set('task','review',a),set('workspace','/work',a)])
  const child = await get('child')
  assert.equal(child.task,'review')
  assert.equal(child.taskSource,'agent')
  assert.ok(child.rules.some(r=>r.scope==='workspace' && r.accountId===a))
  assert.ok(child.rules.some(r=>r.scope==='task' && r.accountId===a))
  // Account a is exhausted; legacy rules pin it, but are ignored, so automatic routing succeeds on b.
  assert.equal(await run('child'),'b')
  assert.equal(await run('other'),'b')
  // Session pins still take effect per session and clear back to automatic.
  await set('session','other',b)
  assert.equal(await run('other'),'b')
  assert.deepEqual((await get('other')).rules.filter(r=>r.scope==='session'),
    [{provider:'codex', scope:'session', value:'other', accountId:b}])
  await set('session','other','')
  assert.equal(await run('other'),'b')
  // Legacy rules/tasks survive reload and usage history clearing.
  const reopened = await fixture(t,{a:100,b:10,restore:globalThis.__poolFiles.get(saved)})
  await reopened.rpc('subscriptions-auth.clearUsageHistory',{provider:'all',confirm:true})
  const cleared = await reopened.get('other')
  assert.equal(cleared.task,'review')
  assert.ok(cleared.rules.some(r=>r.scope==='task'))
  assert.ok(cleared.rules.some(r=>r.scope==='workspace'))
})

test('pin rejects unsupported models, unrelated accounts and cross-origin requests', async t => {
  const {run,set,get,raw,rpc,attempts,ids:[a,b]} = await fixture(t,{unsupported:'b'})
  const pool = (await get('s')).pools.find(p=>p.provider==='codex' && p.model===MODEL)
  assert.deepEqual(pool, {provider:'codex', model:MODEL, count:1, accountIds:[a]})
  assert.deepEqual((await get('s')).pools.some(p=>p.model===MODEL && p.accountIds.includes(b)), false)
  await set('session','s',b)
  await assert.rejects(run('s'),/手动指定/)
  await assert.rejects(set('session','s','bogus'))
  const rule = {provider:'claude',scope:'session',value:'s',accountId:a}
  await assert.rejects(rpc('set-route',rule))
  assert.equal((await raw('model-deck/set-route',rule,{origin:'https://cross.test'})).status,403)
  assert.equal((await raw('model-deck/routing',{}, {host:'127.0.0.1:3080',origin:'http://127.0.0.1:3080','sec-fetch-site':'same-origin'})).status,200)
  assert.equal((await raw('model-deck/routing',{}, {'sec-fetch-site':'cross-site'})).status,403)
  assert.equal((await raw('model-deck/routing',{extra:'x'.repeat(33000)})).status,413)
  assert.deepEqual(attempts,[])
})

test('pin cannot fail over on 429 or retry a cooling account; clearing releases it', async t => {
  // A fresh healthy window releases a 429 (external reset). Keep this window lagging.
  const {run,set,get,attempts,ids:[a]} = await fixture(t,{a:99,first:quota429})
  await set('session','s',a)
  await assert.rejects(run('s'),/手动指定/)
  await assert.rejects(run('s'),/手动指定/)
  assert.deepEqual(attempts,['a'])
  assert.equal((await get('s')).last,null)
  await set('session','s','')
  assert.equal(await run('s'),'b')
})

test('pin cannot select exhausted account; independent entry cannot bypass pin', async t => {
  const {run,set,attempts,ids:[a],route} = await fixture(t,{a:100,accounts:{b:{independentEntry:true}}})
  await set('session','s',a)
  await assert.rejects(run('s'),/手动指定/)
  const independent = await route.prepareCall('codex','~account:b:'+MODEL)
  await assert.rejects(run('s',undefined,independent),/手动指定/)
  assert.deepEqual(attempts,[])
  await set('session','s','')
  assert.equal(await run('s',undefined,independent),'b')
})

test('pool off: manual pin works without automatic failover', async t => {
  const {run,set,attempts,ids:[,b],state} = await fixture(t,{pool:{enabled:false},first:quota429})
  assert.deepEqual(state.pools,[])
  await set('session','s',b)
  assert.equal(await run('s'),'b')
  await assert.rejects(run('other'),{code:'RATE_LIMIT'})
  assert.deepEqual(attempts,['b','a'])
})

test('single account, missing usage, and disabled account policy', async t => {
  const {run,get,ids:[a],set} = await fixture(t,{one:true,noUsage:true})
  await set('session','s',a)
  assert.equal(await run('s'),'a')
  assert.deepEqual((await get('s')).accounts[0].usage,{input:null,output:null,cached:null,requests:1,hitRate:null})
  const disabled = await fixture(t,{accounts:{a:{poolEnabled:false}}})
  await assert.rejects(disabled.set('session','s',a))
  assert.equal(await disabled.run('s'),'b')
})
