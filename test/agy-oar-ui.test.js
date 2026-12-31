import test from 'node:test'
import assert from 'node:assert/strict'
import { requestOar, saveArgs, selection, oarChoices } from '../ui/agy-oar.js'
const base = { state:'ready', model:'old', effort:'low', efforts:['low'] }
const draft = { model:'new', effort:null }
const models = [{ id:'new', hidden:true }]
test('hidden models and default effort preserve expected values', () => {
  assert.deepEqual(saveArgs(base,draft,models), {...draft, expectedModel:'old', expectedEffort:'low'})
})
test('empty catalog and invalid effort block writes', () => {
  assert.equal(saveArgs(base,draft,[]), null)
  assert.equal(saveArgs(base,{...draft,effort:'bad'},models), null)
})
test('isolated status and conflict without automatic overwrite', async () => {
  const calls = []
  const rpc = { call(...args) {
    calls.push(args.slice(0,3))
    return calls.length === 1 ? {ok:true,value:base} : {ok:false,error:{code:'conflict'}}
  } }
  assert.deepEqual(await requestOar(rpc), {base})
  const args = saveArgs(base,draft,models)
  assert.deepEqual(await requestOar(rpc,args), {error:'conflict'})
  assert.deepEqual(calls, [['/model-deck-oar','status',{}],['/model-deck-oar','save',args]])
})

const rows = ['xhigh','medium','low','max','high'].map(level => ({
  id:'nova_' + level, label:`Nova (${level})`
}))
test('one family round trips exact IDs without stacking effort', () => {
  const choices = oarChoices(rows)
  assert.equal(choices.length, 1)
  assert.equal(choices[0].initial, 'nova_medium')
  assert.deepEqual(choices[0].levels, ['low','medium','high','xhigh','max'])
  for (const [level, model] of choices[0].variants) {
    assert.equal(selection(choices, model).level, level)
    assert.deepEqual(saveArgs(base,{model},rows), {model, effort:null, expectedModel:'old', expectedEffort:'low'})
  }
})
test('removed variants stay unselected; standalone models keep default', () => {
  const filtered = [rows[0], ...models, ...models]
  const choices = oarChoices(filtered)
  assert.equal(choices.length, 2)
  assert.deepEqual(choices[0].levels, ['xhigh'])
  assert.equal(selection(choices, 'new').level, null)
  assert.equal(selection(choices, 'nova_low').choice, undefined)
  assert.equal(saveArgs(base,{model:'nova_low'},filtered), null)
})

import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'

const readUi = name => readFileSync(new URL(`../ui/${name}`, import.meta.url), 'utf8')
const sectionSource = readFileSync(new URL('../vendor/subscriptions/lib/client/SubscriptionsSection.js', import.meta.url), 'utf8')
const reactStub = { useState(){}, useEffect(){}, useRef(){}, useMemo(){}, useId(){} }
const jsxStub = { jsx(){}, jsxs(){}, Fragment: Symbol('Fragment') }

function evalCjs(file, modules) {
  const code = transformSync(readFileSync(file, 'utf8'), { loader:'jsx', format:'cjs' }).code
  const module = { exports:{} }
  const req = id => {
    if (Object.hasOwn(modules, id)) return modules[id]
    throw new Error(`unexpected fixture import: ${id}`)
  }
  new Function('require', 'module', 'exports', code)(req, module, module.exports)
  return module.exports
}

const visibility = evalCjs(new URL('../vendor/subscriptions/lib/client/provider-visibility.js', import.meta.url), {
  react: reactStub, 'react/jsx-runtime': jsxStub,
})
const oar = evalCjs(new URL('../ui/AgyOar.jsx', import.meta.url), {
  react: reactStub, './agy-oar.js': {},
  '../vendor/subscriptions/lib/client/provider-visibility.js': visibility,
})
const agy = evalCjs(new URL('../ui/Agy.jsx', import.meta.url), {
  react: reactStub,
  './agy-selection.js': {},
  './AgyOar.jsx': oar,
  '../vendor/subscriptions/lib/client/ProviderAccountManager.js': { useManagerDialog(){} },
  '../vendor/subscriptions/lib/client/provider-visibility.js': visibility,
  '../vendor/subscriptions/lib/client/provider-settings-styles.js': { dialogLayout:{} },
})

const oarSource = readUi('AgyOar.jsx')
const agySource = readUi('Agy.jsx')

test('subagent and main-chat rows share one label/bar/switch vocabulary', () => {
  const label = oar.agyRowStyles.label
  assert.equal(label.fontSize, 12)
  assert.equal(label.fontWeight, 500)
  assert.equal(label.color, visibility.visibilityStyles.label.color)
  assert.equal(oar.agyRowStyles.row, visibility.visibilityStyles.row)
  assert.deepEqual(oar.agyRowStyles.bar, { ...visibility.visibilityStyles.bar, justifyContent:'flex-start' })
  assert.match(oarSource, /style=\{agyRowStyles\.label\}/)
  assert.match(agySource, /style=\{agyRowStyles\.label\}/)
  assert.match(agySource, /style=\{agyRowStyles\.hint\}/)
  assert.match(agySource, /data-agy-visibility=""/)
  assert.match(oarSource, /style=\{styles\.switch\}/)
})

test('refresh lives in the card header and the agy card has only one toggle', () => {
  const card = sectionSource.slice(sectionSource.indexOf('"data-agy-card"'), sectionSource.indexOf('agy.oar'))
  assert.ok(card.includes('agy.headerExtra'))
  assert.ok(card.indexOf('agy.headerExtra') < card.indexOf('"data-agy-manage"'))
  const visibilityBlock = agySource.slice(agySource.indexOf('const visibility ='), agySource.indexOf('const editor ='))
  assert.doesNotMatch(visibilityBlock, /data-agy-refresh/)
  assert.match(agySource, /data-agy-refresh=""/)
  assert.equal((agySource.match(/data-agy-toggle/g) || []).length, 1)
  assert.match(visibilityBlock, /agyRowStyles.label.*?data-agy-toggle.*?agyRowStyles.hint/s)
  assert.match(agySource, /卡片上的「主会话接入」开关/)
  assert.match(agySource, /headerExtra/)
})

test('header refresh copy is bilingual and never a raw locale key', () => {
  assert.doesNotMatch(agySource, /catalogUpdate/)
  assert.match(agySource, /data-agy-refresh=""/)
  assert.match(agySource, /en \? "Refresh" : "更新"/)
})

test('OAR unavailable reason is visible in the title row with details kept', () => {
  for (const state of ['missing', 'disabled', 'unsupported', 'ambiguous', 'unavailable']) {
    const zh = oar.agyOarReason(state, false)
    const en = oar.agyOarReason(state, true)
    assert.ok(zh && en)
    assert.notEqual(zh, en)
    assert.doesNotMatch(zh, /missing|disabled|unsupported|ambiguous|unavailable/)
  }
  assert.ok(oar.agyOarReason('unknown', false))
  assert.match(oarSource, /data-agy-oar-reason=''/)
  const block = oarSource.slice(oarSource.indexOf("if (base?.state !== 'ready')"), oarSource.indexOf('const choices ='))
  assert.ok(block.includes('agyOarReason'))
  assert.ok(block.indexOf('data-agy-oar-reason') < block.indexOf('<details'))
  assert.match(block, /<details/)
  assert.match(block, /retry/)
  assert.equal(oar.agyRowStyles.note.fontSize, 12)
  assert.equal(oar.agyRowStyles.note.color, 'var(--dsw-alias-label-secondary)')
})

test('main-chat copy and scanning line stay bilingual while polling', () => {
  assert.match(agy.agyVisibilityHint(false), /管理.*主会话.*子智能体/)
  assert.match(agy.agyVisibilityHint(true), /Manage.*main chat.*subagent/i)
  assert.equal(agy.agyScanningText(false), '更新中…')
  assert.equal(agy.agyScanningText(true), 'Updating…')
  assert.match(sectionSource, /agy\.scanning/)
  assert.match(agySource, /data\?\.scanning === true/)
  assert.match(agySource, /SCAN_POLL_MS = 1500/)
  assert.match(agySource, /SCAN_MAX_MS = 90_000/)
  assert.match(agySource, /scheduleScan/)
})
