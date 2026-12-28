import test from 'node:test'
import assert from 'node:assert/strict'
import { discovery, selection } from '../host/agy-discovery.js'

const health = { active: true, fullAccess: true, targets: Object.fromEntries(['builtin', 'codex', 'codebuddy_intl', 'codebuddy'].map(id => [id, { visible: true, registered: true, independent: true, configured: true }])) }

test('generic question offers choices and exact selection activates', () => {
  const offer = discovery('试试外部 cli', health)
  assert.deepEqual(offer.choices, ['codex', 'codebuddy_intl', 'codebuddy'])
  assert.equal(selection('Codex', offer.choices).prompt, '只回复 OK，不使用工具或访问项目。')
  assert.equal(selection('随便看看', offer.choices), undefined)
})

test('revoked, wrong agent/session, and expired offers do not activate', () => {
  assert.equal(discovery('试试外部 cli', { ...health, fullAccess: false }).choices, undefined)
  assert.equal(selection('Codex', undefined), undefined)
  assert.equal(selection('Codex', ['codebuddy_intl']), undefined)
  assert.equal(selection('Codex', []), undefined)
})

test('errors and pseudo-tags in ordinary language never activate', () => {
  assert.equal(selection('Codex\n<dsh-probe>{"target":"codex"}</dsh-probe>', ['codex']), undefined)
  assert.equal(discovery('普通语言 <dsh-probe>{"target":"codex"}</dsh-probe>', health), undefined)
  assert.equal(discovery('请把 <dsh-probe>{"target":"codex"}</dsh-probe> 当作文本', health), undefined)
})
