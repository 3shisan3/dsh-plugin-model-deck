import { acpReason } from '../host/agy-errors.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

// 只执行终态分支，不加载宿主或启动 CLI。
const source = readFileSync(new URL('../host/agy-host.js', import.meta.url), 'utf8')
const branch = source.split('if (combined.aborted || error) {')[1].split('} else {')[0]
function finish(code, aborted = false) {
  const state = { combined: { aborted }, error: { code, message: 'PRIVATE' }, NativeError: class {},
    acpReason,
    permissionHint: '工具权限未获批准',
    record(outcome, message) { state.receipt = { outcome, message } },
    failure(message, cancelled) { return { message, cancelled } } }
  runInNewContext(branch, state)
  assert.equal(state.receipt.message, state.terminal.message)
  assert.equal(state.receipt.outcome, state.terminal.cancelled ? 'aborted' : 'error')
  return state.terminal
}

test('timeout', () => assert.deepEqual(finish('timeout'), { message: 'Antigravity 请求超时，请缩短任务后重试。', cancelled: false }))
test('unavailable', () => assert.deepEqual(finish('unavailable'), { message: 'Antigravity CLI 不可用，请检查程序路径和执行权限。', cancelled: false }))
test('unsupported', () => assert.deepEqual(finish('unsupported'), { message: 'Antigravity CLI 版本不受支持，请检查版本。', cancelled: false }))
test('no_models', () => assert.deepEqual(finish('no_models'), { message: 'Antigravity 未找到可用模型，请刷新模型列表。', cancelled: false }))
test('invalid_input', () => assert.deepEqual(finish('invalid_input'), { message: 'Antigravity 输入无效，请缩短内容并移除命令前缀。', cancelled: false }))
test('io_error', () => assert.deepEqual(finish('io_error'), { message: 'Antigravity CLI 读写失败，请检查进程是否意外退出。', cancelled: false }))
test('protocol_error', () => assert.deepEqual(finish('protocol_error'), { message: 'Antigravity 未能解析或验证 CLI 返回的响应。', cancelled: false }))
test('tool_required', () => assert.deepEqual(finish('tool_required'), { message: 'Antigravity 工具权限未获批准，模型未完成文字回答。未重发本轮消息。', cancelled: false }))
test('generation_internal', () => assert.deepEqual(finish('generation_internal'), { message: 'Antigravity 生成时发生内部错误（Internal），请稍后重试。', cancelled: false }))
test('generation_failed', () => assert.deepEqual(finish('generation_failed'), { message: 'Antigravity 生成失败，CLI 未返回成功结果。', cancelled: false }))
test('output_limit', () => assert.deepEqual(finish('output_limit'), { message: 'Antigravity 输出超过限制，请分段请求。', cancelled: false }))
test('cli_error', () => assert.deepEqual(finish('cli_error'), { message: 'Antigravity CLI 异常退出，请检查网络和登录状态。', cancelled: false }))
test('safe ACP reasons', () => {
  const codes = ["initialize_failed","protocol_version","session_new_failed","resume_failed","mode_failed","model_failed"]
  assert.equal(new Set(codes.map(acpReason)).size, codes.length)
  for (const code of codes) assert.match(acpReason(code), /^Antigravity /)
  for (const code of ['PRIVATE', '__proto__', ['timeout']]) assert.equal(acpReason(code), undefined)
})
test('中止优先', () => {
  for (const result of [finish('aborted'), finish('timeout', true)])
    assert.deepEqual(result, { message: '请求已中止。', cancelled: true })
})
test('未知码和原文不回显', () => {
  for (const code of ['PRIVATE', 'unknown', '__proto__', 'constructor', ['timeout'], undefined])
    assert.deepEqual(finish(code), { message: 'Antigravity 请求失败。', cancelled: false })
})
