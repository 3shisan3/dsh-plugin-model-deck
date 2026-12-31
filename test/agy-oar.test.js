import test from 'node:test'
import assert from 'node:assert/strict'
import { oarStatus, saveOar } from '../host/agy-oar.js'

const payload = { model: 'new', effort: null, expectedModel: 'old', expectedEffort: 'low' }
function fixture() {
  const row = (id, config) => ({ fiber: { state: 2 }, options: { id, name: '@deepseek-ai/dsh-experimental-' + id, config } })
  const provider = row('subagent-oar', { runtime: 'antigravity', model: 'old', effort: 'low', env: { KEEP: 'example' } })
  const tool = row('tool-subagent-oar', { providers: { antigravity: 'oar' } })
  const rows = [provider, tool]
  const editor = { entries: () => rows, async edit(entry, change) { entry.options.config = change(entry.options.config) } }
  const services = { configEditor: editor, tools: { get: name => name === 'subagent_oar' }, subagents: { getProvider: name => ({ name }) } }
  return { get: key => services[key], services, provider, tool, rows, editor }
}

test('default removes effort and preserves unrelated settings', async () => {
  const ctx = fixture()
  assert.deepEqual(await saveOar(ctx, payload), { state: 'ready', model: 'new', effort: null, efforts: [] })
  assert.deepEqual(ctx.provider.options.config, { runtime: 'antigravity', model: 'new', env: { KEEP: 'example' } })
})

test('only trusted supported levels', async () => {
  const ctx = fixture()
  const levels = ['high', 'fake', 'high']
  assert.deepEqual(oarStatus(ctx, levels).efforts, ['high'])
  const request = { ...payload, effort: 'high', efforts: levels }
  await assert.rejects(saveOar(ctx, request), { code: 'invalid' })
  await assert.rejects(saveOar(ctx, { ...request, effort: 'fake' }, levels), { code: 'invalid' })
  assert.equal((await saveOar(ctx, request, levels)).effort, 'high')
})

test('exclude inactive, unofficial, unmapped and duplicate rows', async () => {
  for (const [state, change] of [
    ['missing', ctx => { ctx.provider.options.name = 'fake' }],
    ['unsupported', ctx => { ctx.tool.options.config.providers.antigravity = 'other' }],
    ['disabled', ctx => { ctx.provider.options.disabled = true }],
    ['ambiguous', ctx => ctx.rows.push(structuredClone(ctx.provider))],
    ['unavailable', ctx => { ctx.tool.fiber.state = 3 }],
    ['unavailable', ctx => { delete ctx.services.subagents }],
  ]) {
    const ctx = fixture()
    change(ctx)
    assert.equal(oarStatus(ctx).state, state)
    await assert.rejects(saveOar(ctx, payload), { code: 'unavailable' })
    assert.equal(ctx.provider.options.config.model, 'old')
  }
})

test('check expectations inside edit and verify persisted result', async () => {
  const ctx = fixture()
  await assert.rejects(saveOar(ctx, { ...payload, expectedModel: null }), { code: 'conflict' })
  ctx.editor.edit = (entry, change) => change({ ...entry.options.config, effort: 'medium' })
  await assert.rejects(saveOar(ctx, payload), { code: 'conflict' })
  ctx.editor.edit = (entry, change) => change(entry.options.config)
  await assert.rejects(saveOar(ctx, payload), { code: 'failed' })
})

test('only injected services are used', async () => {
  let reads = 0
  const ctx = new Proxy(fixture(), { get(obj, key) {
    if (key === 'root') { reads++; throw new Error('forbidden') }
    return obj[key]
  } })
  assert.equal((await oarStatus(ctx, [])).state, 'ready')
  assert.equal((await saveOar(ctx, payload)).model, 'new')
  delete ctx.services.tools
  assert.equal((await oarStatus(ctx, [])).state, 'unavailable')
  assert.equal(reads, 0)
})
