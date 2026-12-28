import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog, discovery, selection } from '../host/agy-discovery.js'

const ok = { registered: true, visible: true, independent: true }
const health = { active: true, fullAccess: true, targets: { builtin: { ...ok, configured: true }, codex: ok, codebuddy: ok, codebuddy_intl: ok } }

test('local inventory never requests a probe', () => {
  for (const text of ['测试下你能调哪些子智能体', '检查委派通道', 'Which subagents can you call?', 'check delegation channels']) {
    const result = discovery(text, health)
    assert.deepEqual(Object.keys(result), ['hint'])
    assert.match(result.hint, /未实测.*内置.*Codex.*国际版.*国内版/)
  }
})

test('health gates distinguish reasons', () => {
  const broken = { ...health, targets: { builtin: { ...ok, configured: false }, codex: { ...ok, visible: false }, codebuddy: { ...ok, independent: false } } }
  assert.deepEqual(catalog(broken), [])
  assert.match(discovery('检查委派通道', broken).hint, /未配置.*不可见.*缺失.*非独立/)
  for (const patch of [{ active: false }, { fullAccess: false }]) {
    const result = discovery('试试外部cli', { ...health, ...patch })
    assert.equal(result.choices, undefined)
    assert.match(result.hint, /权限|父会话/)
  }
})

test('even a single external option requires confirmation', () => {
  const single = { ...health, targets: { builtin: health.targets.builtin, codex: ok } }
  assert.deepEqual(catalog(single), ['builtin', 'codex'])
  for (const text of ['试试外部cli', '请帮我测试一下外部 CLI。', 'try an external CLI']) {
    const result = discovery(text, single)
    assert.deepEqual(result.choices, ['codex'])
    assert.match(result.hint, /Codex.*费用/)
    assert.doesNotMatch(result.hint, /CodeBuddy/)
    assert.equal(result.targets, undefined)
  }
})

test('only explicit offered names become fixed probes', () => {
  const { choices } = discovery('试试外部cli', health)
  for (const [text, id] of [['Codex', 'codex'], ['用 CodeBuddy 国内版', 'codebuddy'], ['Use CodeBuddy International', 'codebuddy_intl']]) {
    assert.deepEqual(selection(text, choices), { targets: [id], probe: true, prompt: '只回复 OK，不使用工具或访问项目。' })
    assert.equal(selection(text, choices.filter(x => x !== id)), undefined)
  }
  assert.equal(selection('Codex'), undefined)
  for (const text of ['Codex？', '不用 Codex', '“Codex”', 'CodeBuddy', 'Codex: review', '用 Codex 写代码', '试试外部cli：读文件', '让子智能体：检查委派通道', 'test Codex', '试试子智能体']) {
    assert.equal(selection(text, choices), undefined)
    assert.equal(discovery(text, health), undefined)
  }
})
