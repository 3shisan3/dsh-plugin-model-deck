import test from 'node:test'
import assert from 'node:assert/strict'
import { panelLocale } from '../ui/panel-locale.js'
import { createNativeStatusWatcher, describeChatStatus } from '../ui/chat-status.js'

function translate(language) {
  return (key, params) => {
    const value = panelLocale[language][key]
    assert.ok(value !== undefined, `missing key ${key}`)
    return params ? value.replaceAll(/\{(\w+)\}/g, (_, name) => String(params[name])) : value
  }
}

const zh = translate('zh')
const en = translate('en')
const receipt = patch => ({ kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'ok', at: 1, ...patch })
const snapshot = patch => ({ enabled: false, bound: false, running: false, last: null, ...patch })
const codex = { provider: 'codex', model: 'gpt-test' }

test('chat status: hidden unless enabled or last receipt was native', () => {
  assert.equal(describeChatStatus({ snapshot: snapshot(), model: codex, t: zh }), null)
  assert.equal(describeChatStatus({ snapshot: snapshot({ last: receipt({ kind: 'dsh', provider: 'codex' }) }), model: codex, t: zh }), null)
  assert.equal(describeChatStatus({ snapshot: null, model: codex, t: zh }), null)
  assert.ok(describeChatStatus({ snapshot: snapshot({ last: receipt() }), model: codex, t: zh }))
})

test('chat status: native success, running, error/aborted and closed states are distinct', () => {
  const ok = describeChatStatus({ snapshot: snapshot({ enabled: true, bound: true, last: receipt() }), model: codex, t: zh })
  assert.equal(ok.text, '本会话：本机 Codex 原生续聊（只读） · 上轮由本机 Codex 回答')
  assert.equal(ok.tone, 'ok')
  assert.match(describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt() }), model: codex, t: en }).text,
    /last turn answered by local Codex/)

  const running = describeChatStatus({ snapshot: snapshot({ enabled: true, running: true, last: receipt({ outcome: 'running' }) }), model: codex, t: zh })
  assert.equal(running.text, '本机 Codex 原生续聊中…')
  const staleRunning = describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt({ outcome: 'running' }) }), model: codex, t: zh })
  assert.equal(staleRunning.kind, 'running')

  const failed = describeChatStatus({
    snapshot: snapshot({ enabled: true, last: receipt({ outcome: 'error', errorReason: 'Codex 未返回文本。' }) }),
    model: codex, t: zh,
  })
  assert.equal(failed.text, '本会话：本机 Codex 原生续聊（只读） · 上轮原生请求失败')
  assert.equal(failed.tone, 'error')
  assert.match(failed.title, /Codex 未返回文本。/)
  assert.match(failed.title, /点击打开订阅面板/)

  const aborted = describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt({ outcome: 'aborted' }) }), model: codex, t: zh })
  assert.equal(aborted.text, '本会话：本机 Codex 原生续聊（只读） · 上轮原生请求已取消')
  assert.notEqual(aborted.tone, 'ok')

  const closedOk = describeChatStatus({ snapshot: snapshot({ last: receipt() }), model: codex, t: zh })
  assert.equal(closedOk.text, '上轮由本机 Codex 回答；本机续聊已关闭')
  const closedError = describeChatStatus({ snapshot: snapshot({ last: receipt({ outcome: 'error' }) }), model: codex, t: zh })
  assert.equal(closedError.text, '上轮本机 Codex 原生请求失败；本机续聊已关闭')
  const closedAborted = describeChatStatus({ snapshot: snapshot({ last: receipt({ outcome: 'aborted' }) }), model: codex, t: zh })
  assert.equal(closedAborted.text, '上轮本机 Codex 原生请求已取消；本机续聊已关闭')
})

test('chat status: pending takeover, DSH source labels, legacy alias and wrong/missing model', () => {
  const pending = describeChatStatus({ snapshot: snapshot({ enabled: true, last: null }), model: codex, t: zh })
  assert.equal(pending.text, '本机 Codex 待接管；上一轮暂无回执')
  assert.equal(pending.tone, 'info')

  const bound = describeChatStatus({ snapshot: snapshot({ enabled: true, bound: true, last: null }), model: codex, t: zh })
  assert.equal(bound.text, '本机 Codex 待接管；已有原生线程绑定，上轮来源重启后未知/等待下一轮')
  assert.doesNotMatch(bound.text, /上轮由本机 Codex 回答/)

  const pool = describeChatStatus({
    snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool' }) }),
    model: codex, t: zh,
  })
  assert.equal(pool.text, '本机 Codex 待接管；上一轮为 DSH 账号池')
  const dshRunning = describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'running' }) }), model: codex, t: zh })
  assert.equal(dshRunning.kind, 'dsh-running'); assert.equal(dshRunning.tone, 'running')
  assert.doesNotMatch(dshRunning.text, /上一轮为/)
  const dshFailed = describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'error', errorReason: 'QUOTA' }) }), model: codex, t: zh })
  assert.equal(dshFailed.kind, 'dsh-error'); assert.equal(dshFailed.tone, 'error'); assert.match(dshFailed.text, /DSH 请求失败/); assert.match(dshFailed.title, /QUOTA/)
  const dshCanceled = describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'aborted' }) }), model: codex, t: zh })
  assert.equal(dshCanceled.kind, 'dsh-aborted'); assert.equal(dshCanceled.tone, 'warn'); assert.match(dshCanceled.text, /DSH 请求已取消/)
  const aliasPool = describeChatStatus({
    snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'deck-codex', model: 'pool' }) }),
    model: codex, t: zh,
  })
  assert.equal(aliasPool.text, '本机 Codex 待接管；上一轮为 DSH 账号池')
  const otherPool = describeChatStatus({
    snapshot: snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'claude', model: 'c' }) }),
    model: codex, t: zh,
  })
  assert.equal(otherPool.text, '本机 Codex 待接管；上一轮为 DSH · claude')

  const wrong = describeChatStatus({ snapshot: snapshot({ enabled: true, last: null }), model: { provider: 'claude', model: 'c' }, t: zh })
  assert.equal(wrong.text, '本机 Codex 已启用，但当前模型不会接管；请切到 Codex 模型')
  const legacy = describeChatStatus({ snapshot: snapshot({ enabled: true, last: null }), model: { provider: 'deck-codex', model: 'gpt' }, t: zh })
  assert.equal(legacy.text, '本机 Codex 已启用，但旧别名 deck-codex 不会接管；请切到 Codex 模型')
  assert.notEqual(legacy.text, wrong.text)
  const noModel = describeChatStatus({ snapshot: snapshot({ enabled: true, last: null }), model: null, t: zh })
  assert.equal(noModel.text, '本机 Codex 已启用，但尚未选择模型；请选择 Codex 模型')
  assert.equal(describeChatStatus({ snapshot: snapshot({ enabled: true, last: receipt() }), model: { provider: 'claude' }, t: zh }).kind, 'other-model')
})

test('chat status: watcher polls read-only status, refreshes on timer, aborts and cleans up', async () => {
  let response = { ok: true, value: { enabled: false, bound: false, running: false, last: null } }
  const calls = [], changes = []
  let timer, interval, cleared = false
  const timers = {
    setInterval(fn, ms) { timer = fn; interval = ms; return 7 },
    clearInterval(id) { if (id === 7) cleared = true },
  }
  const rpc = { async call(...args) { calls.push(args); return response } }
  const watcher = createNativeStatusWatcher({ sessionId: 's', rpc, onChange: value => changes.push(value), timers })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(interval, 2000)
  assert.equal(calls.length, 1)
  assert.deepEqual(calls[0], ['/model-deck', 'native', { sessionId: 's', provider: 'codex', action: 'status' }, calls[0][3]])
  assert.ok(calls[0][3] instanceof AbortSignal)
  assert.deepEqual(changes.at(-1), { enabled: false, bound: false, running: false, last: null })

  response = { ok: true, value: { enabled: true, bound: true, running: false,
    last: { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'ok', at: 5 } } }
  timer()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length, 2)
  assert.equal(changes.at(-1).enabled, true)
  assert.equal(changes.at(-1).last.outcome, 'ok')
  assert.ok(calls.every(call => call[2].action === 'status'), 'never writes set-mode')

  watcher.dispose()
  assert.equal(cleared, true)
  await watcher.refresh()
  assert.equal(calls.length, 2)
})

test('chat status: watcher skips invalid payloads and aborts an in-flight status on dispose', async () => {
  let pending = Promise.withResolvers(), signal, changes = []
  const timers = { setInterval: () => 1, clearInterval() {} }
  const rpc = { call(channel, method, payload, abortSignal) { signal = abortSignal; return pending.promise } }
  const watcher = createNativeStatusWatcher({ sessionId: 's', rpc, onChange: value => changes.push(value), timers })
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(signal instanceof AbortSignal)
  watcher.dispose()
  assert.equal(signal.aborted, true)
  pending.resolve({ ok: true, value: { enabled: true, bound: false, running: false } })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(changes, [])

  const invalid = createNativeStatusWatcher({
    sessionId: 's', timers,
    rpc: { async call() { return { ok: true, value: { enabled: true, bound: false, running: false,
      last: { kind: 'native', provider: 'codex', model: 'x', outcome: 'ok', at: 'bad' } } } } },
    onChange: value => changes.push(value),
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(changes, [null])
  invalid.dispose()
})
