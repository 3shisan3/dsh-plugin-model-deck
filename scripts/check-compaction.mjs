// DSH_ROOT points to a built checkout. Offline unless DECK_TEST_CODEX=1.
import assert from 'node:assert/strict'
import {createRequire, registerHooks} from 'node:module'
import {resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

// Do not print local paths, account data or discovered model names on failure.
process.once('uncaughtException', error => {
  const reason = ['no context capacity', 'no pressure budget'].find(s => error.message?.includes(s))
  console.error('FAIL compaction-basic:', error.code || error.name, reason || 'check DSH_ROOT, build and fixtures')
  process.exitCode = 1
})

const root = process.env.DSH_ROOT
assert.ok(root, 'Set DSH_ROOT to a built DSH checkout')
const req = createRequire(resolve(root, 'apps/cli/package.json'))
const modules = new Map()
for (const name of ['cordis', 'dsh-llm', 'dsh-agent', 'dsh-compaction-basic']) {
  const id = '@deepseek-ai/' + name
  if (name !== 'cordis') assert.equal(req(id + '/package.json').version, '0.2.3-alpha.4')
  modules.set(id, pathToFileURL(req.resolve(id)).href)
}

// Only discovery is replaced. Never start a thread or expose a working turn transport.
const live = process.env.DECK_TEST_CODEX === '1'
let models = [{id:'fixture-codex', name:'Fixture'}]
if (live) {
  const {openCodex} = await import('../host/codex-rpc.js')
  const rpc = await openCodex(AbortSignal.timeout(10000))
  try {
    const page = await rpc.call('model/list', {limit:100, includeHidden:false})
    models = page.data.filter(m => !m.hidden).map(m => ({id:m.model || m.id, name:m.displayName || m.id, contextWindow:m.contextWindow}))
  } finally { await rpc.close() }
} else {
  // Keep the plugin's optional model cache lookup away from user files.
  process.env.CODEX_HOME = fileURLToPath(import.meta.url)
}
assert.ok(models.length > 0, 'No Codex models')
const discovery = [
  'export function openCodex() { throw Error("Inference forbidden") }',
  `export async function discover() { return {state:'ready',models:${JSON.stringify(models)}} }`,
].join('\n')
modules.set('./codex-rpc.js', 'data:text/javascript,' + encodeURIComponent(discovery))
registerHooks({resolve(id, ctx, next) {
  if (modules.has(id)) return {shortCircuit:true, url:modules.get(id)}
  return next(id, ctx)
}})

const {Context} = await import('@deepseek-ai/cordis')
const {LlmRuntime, LlmAdapter} = await import('@deepseek-ai/dsh-llm')
const {BasicCompactionEngine} = await import('@deepseek-ai/dsh-compaction-basic')
const {agentEvents} = await import('@deepseek-ai/dsh-agent')
const plugin = await import('../host/index.js')
const ctx = new Context()
const provider = {id:'deck-fixture', name:'Fixture', baseUrl:'https://example.invalid/v1',
  models:[{id:'org/custom'}, {id:'explicit', contextWindow:196608}]}
let route, measured
ctx.reflect.provide('credentials', {async readRecord(key) {
  if (key === 'model-deck/providers') return {kind:'grant', payload:{revision:1, providers:[provider]}}
}})
ctx.reflect.provide('connection', {fetch:{register(r) { route = r; return () => { route = null } }}})
ctx.reflect.provide('sessions', {})
ctx.reflect.provide('sessionProjections', {register:async () => ({})})
ctx.reflect.provide('tokenMeter', {measure(session, header) {
  measured = header.config
  return {totalTokens:1} // Below pressure threshold: no summarization or inference.
}})

async function switchTo(provider, model) {
  const session = {seq:0, requestHeader:() => ({config:{provider:'previous', model:'old'}})}
  const modelSelection = {provider, model}
  measured = undefined
  const result = await agentEvents(ctx, {session}).waterfall('agent/pre-step', {
    modelSelection, turn:2, step:1, messages:[], signal:new AbortController().signal,
  }, async () => ({kind:'enter', messages:[]}))
  assert.deepEqual(measured, modelSelection)
  assert.equal(result.kind, 'enter')
  const info = await ctx.llm.resolveModelInfo(provider, model)
  const size = info.context?.contextWindow
  assert.ok(Number.isSafeInteger(size) && size > 0)
  return size
}

try {
  await ctx.plugin(LlmRuntime)
  await ctx.plugin(BasicCompactionEngine)
  await ctx.plugin(plugin)
  // The base adapter returns identity only: this guards against a skipped switch check.
  ctx.llm.registerAdapter(['missing'], new LlmAdapter())
  await assert.rejects(switchTo('missing', 'window'), {
    code:'MODEL_SWITCH_COMPACTION_FAILED', message:/no context capacity for missing\/window/,
  })
  console.log('Control: MODEL_SWITCH_COMPACTION_FAILED (no context capacity)')
  const response = await route.fetch(new Request('https://example.invalid' + route.path, {
    method:'POST', headers:{'content-type':'application/json','x-model-deck':'1'},
    body:JSON.stringify({action:'codex-status'}),
  }))
  assert.equal(response.status, 200)
  assert.equal((await response.json()).codex.state, 'ready')
  const fallback = await switchTo(provider.id, 'org/custom')
  const explicit = await switchTo(provider.id, 'explicit')
  assert.equal(explicit, 196608)
  const windows = []
  for (const {id} of models) windows.push(await switchTo('deck-codex', id))
  console.log('PASS compaction-basic agent/pre-step: API', fallback, explicit, live ? 'discovered' : 'fixture',
    'Codex:', models.length, 'min window:', Math.min(...windows))
} finally {
  await ctx.fiber.dispose()
}
