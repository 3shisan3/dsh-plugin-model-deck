import test from 'node:test'
import assert from 'node:assert/strict'
import { intent } from '../host/agy-intent.js'

const both = { targets: ['codex', 'codebuddy_intl'], probe: true, prompt: '只回复 OK，不使用工具或访问项目。' }
test('fixed connectivity requests', () => {
  for (const line of ['实测调用 codex 和 codebuddy', '请测试一下 Codex、CodeBuddy 的连通性。',
    'Please test connectivity to Codex and CodeBuddy!', 'ping codex & codebuddy']) assert.deepEqual(intent(line), both)
})
test('local codex probes are explicit and fixed', () => {
  for (const line of ['测试能否调用本地codex', '测试调用本地codex', '测试一下 是否 调用 本机 Codex', 'test local codex'])
    assert.deepEqual(intent(line), { targets: ['codex'], probe: true, prompt: '只回复 OK，不使用工具或访问项目。' })
  assert.deepEqual(intent('测试调用本地 CodeBuddy').targets, ['codebuddy_intl'])
  assert.deepEqual(intent('test local CodeBuddy国内版').targets, ['codebuddy'])
  assert.deepEqual(intent('测试能否调用本地 CodeBuddy 和 Codex').targets, ['codebuddy_intl', 'codex'])
  for (const line of ['能否调用 codex', '能否调用本地 CodeBuddy？', '别测试调用本地codex', '“测试调用本地codex”'])
    assert.equal(intent(line), undefined)
  assert.deepEqual(intent('再试试', { targets: ['codex'], probe: true, prompt: 'unsafe' }),
    { targets: ['codex'], probe: true, prompt: '只回复 OK，不使用工具或访问项目。' })
})
test('tasks require approval even on retry', () => {
  const job = { targets: ['codex'], probe: false, prompt: 'review code' }
  for (const line of ['实测调用 Codex：review code', 'ask Codex to review code', '让 Codex review code'])
    assert.deepEqual(intent(line), job)
  assert.deepEqual(intent('再试试', { ...job, failed: [] }), job)
  assert.equal(intent('让 CodeBuddy国内版检查代码').targets[0], 'codebuddy')
})
test('retry never expands destinations or reuses probe payload', () => {
  const prev = { ...both, prompt: 'unsafe', failed: ['codebuddy_intl', 'codebuddy'] }
  assert.deepEqual(intent('再次尝试', prev), both)
  assert.deepEqual(intent('只重试失败的', prev), { ...both, targets: ['codebuddy_intl'] })
  assert.deepEqual(intent('重试 Codex', prev), { ...both, targets: ['codex'] })
  assert.ok(intent('重试 CodeBuddy国内版', prev).hint)
  assert.ok(intent('只重试失败的', { ...prev, failed: [] }).hint)
})
test('builtin probes and retries use only the fixed prompt', () => {
  const probe = { ...both, targets: ['builtin'] }
  for (const line of ['测试调用子智能体协作看看', '测试一下子智能体协作', '请帮我测试内置子智能体。'])
    assert.deepEqual(intent(line), probe)
  assert.deepEqual(intent('再尝试看看', { ...probe, prompt: 'unsafe' }), probe)
  assert.equal(intent('再尝试看看'), undefined)
})
test('builtin tasks remain tasks on retry', () => {
  const job = { targets: ['builtin'], probe: false, prompt: '测试登录流程。' }
  assert.deepEqual(intent('让子智能体：测试登录流程。'), job)
  assert.deepEqual(intent('再尝试看看', job), job)
})
test('reject indirect, negative and ambiguous builtin requests', () => {
  for (const line of ['“测试一下子智能体协作”', '他说让子智能体：检查代码', '不要测试子智能体协作',
    '测试子智能体协作吗', '再尝试看看？', '测试子智能体协作，检查代码', '拒绝测试子智能体协作',
    '让子智能体：拒绝测试', '让子智能体：', '让子智能体：能否检查代码', '测试子智能体协作：修复代码'])
    assert.equal(intent(line, both), undefined, line)
})
test('no implicit dispatch', () => {
  assert.equal(intent('再次尝试'), undefined)
  for (const line of ['不要实测调用 Codex', '“重试 Codex”', '再试试？', 'Can you test Codex?',
    'test Codex but not CodeBuddy', '调用 Codex：可以吗', '实测调用 Codex，别调用'])
    assert.equal(intent(line, both), undefined)
})
