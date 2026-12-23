import test from 'node:test'
import assert from 'node:assert/strict'
import { panelLocale } from '../ui/panel-locale.js'
import { scopedRouting } from '../ui/routing.js'
import { createChatStatusWatcher, describeChatStatus } from '../ui/chat-status.js'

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
const combined = (native, routing = null) => ({ native, routing })
const routingData = (patch = {}) => ({
  accounts: [
    { provider: 'codex', id: 'acc-a', label: 'Codex A', pooled: true, windows: [] },
    { provider: 'codex', id: 'acc-b', label: 'Codex B', pooled: true, windows: [] },
    { provider: 'claude', id: 'cl-1', label: 'Claude 1', pooled: true, windows: [] },
  ],
  rules: [{ provider: 'codex', scope: 'session', value: 's', accountId: 'acc-a' }],
  pools: [
    { provider: 'codex', model: 'gpt-test', count: 2, accountIds: ['acc-a', 'acc-b'] },
    { provider: 'claude', model: 'c', count: 1, accountIds: ['cl-1'] },
  ],
  ...patch,
})

test('chat status: hidden unless enabled, locked or a native receipt exists', () => {
  assert.equal(describeChatStatus({ snapshot: null, model: codex, t: zh }), null)
  assert.equal(describeChatStatus({ snapshot: combined(snapshot()), model: codex, t: zh }), null)
  assert.equal(describeChatStatus({
    snapshot: combined(snapshot({ last: receipt({ kind: 'dsh', provider: 'codex' }) })), model: codex, t: zh,
  }), null)
  assert.ok(describeChatStatus({ snapshot: combined(snapshot({ last: receipt() })), model: codex, t: zh }))
})

test('chat status: native success, running, error/aborted and closed states are distinct', () => {
  const ok = describeChatStatus({ snapshot: combined(snapshot({ enabled: true, bound: true, last: receipt() })), model: codex, t: zh })
  assert.equal(ok.text, '本会话：本机 Codex 原生续聊（只读） · 上轮由本机 Codex 回答')
  assert.equal(ok.tone, 'ok')
  assert.match(describeChatStatus({ snapshot: combined(snapshot({ enabled: true, last: receipt() })), model: codex, t: en }).text,
    /last turn answered by local Codex/)

  const running = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, running: true, last: receipt({ outcome: 'running' }) })), model: codex, t: zh,
  })
  assert.equal(running.text, '本机 Codex 原生续聊中…')
  const staleRunning = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ outcome: 'running' }) })), model: codex, t: zh,
  })
  assert.equal(staleRunning.kind, 'running')

  const failed = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ outcome: 'error', errorReason: 'Codex 未返回文本。' }) })),
    model: codex, t: zh,
  })
  assert.equal(failed.text, '本会话：本机 Codex 原生续聊（只读） · 上轮原生请求失败')
  assert.equal(failed.tone, 'error')
  assert.match(failed.title, /Codex 未返回文本。/)
  assert.match(failed.title, /在模型菜单的「本会话来源」中更改/)
  assert.doesNotMatch(failed.title, /点击打开订阅面板/)

  const aborted = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ outcome: 'aborted' }) })), model: codex, t: zh,
  })
  assert.equal(aborted.text, '本会话：本机 Codex 原生续聊（只读） · 上轮原生请求已取消')
  assert.notEqual(aborted.tone, 'ok')

  const closedOk = describeChatStatus({ snapshot: combined(snapshot({ last: receipt() })), model: codex, t: zh })
  assert.equal(closedOk.text, '上轮由本机 Codex 回答；本机续聊已关闭')
  const closedError = describeChatStatus({ snapshot: combined(snapshot({ last: receipt({ outcome: 'error' }) })), model: codex, t: zh })
  assert.equal(closedError.text, '上轮本机 Codex 原生请求失败；本机续聊已关闭')
  const closedAborted = describeChatStatus({ snapshot: combined(snapshot({ last: receipt({ outcome: 'aborted' }) })), model: codex, t: zh })
  assert.equal(closedAborted.text, '上轮本机 Codex 原生请求已取消；本机续聊已关闭')
})

test('chat status: pending takeover, DSH source labels, legacy alias and non-Codex native state', () => {
  const pending = describeChatStatus({ snapshot: combined(snapshot({ enabled: true, last: null })), model: codex, t: zh })
  assert.equal(pending.text, '本机 Codex 待接管；上一轮暂无回执')
  assert.equal(pending.tone, 'info')

  const bound = describeChatStatus({ snapshot: combined(snapshot({ enabled: true, bound: true, last: null })), model: codex, t: zh })
  assert.equal(bound.text, '本机 Codex 待接管；已有原生线程绑定，上轮来源重启后未知/等待下一轮')
  assert.doesNotMatch(bound.text, /上轮由本机 Codex 回答/)

  const pool = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool' }) })),
    model: codex, t: zh,
  })
  assert.equal(pool.text, '本机 Codex 待接管；上一轮为 DSH 账号池')
  const dshRunning = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'running' }) })),
    model: codex, t: zh,
  })
  assert.equal(dshRunning.kind, 'dsh-running'); assert.equal(dshRunning.tone, 'running')
  assert.doesNotMatch(dshRunning.text, /上一轮为/)
  const dshFailed = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'error', errorReason: 'QUOTA' }) })),
    model: codex, t: zh,
  })
  assert.equal(dshFailed.kind, 'dsh-error'); assert.equal(dshFailed.tone, 'error')
  assert.match(dshFailed.text, /DSH 请求失败/); assert.match(dshFailed.title, /QUOTA/)
  const dshCanceled = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'codex', model: 'pool', outcome: 'aborted' }) })),
    model: codex, t: zh,
  })
  assert.equal(dshCanceled.kind, 'dsh-aborted'); assert.equal(dshCanceled.tone, 'warn')
  assert.match(dshCanceled.text, /DSH 请求已取消/)
  const aliasPool = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'deck-codex', model: 'pool' }) })),
    model: codex, t: zh,
  })
  assert.equal(aliasPool.text, '本机 Codex 待接管；上一轮为 DSH 账号池')
  const otherPool = describeChatStatus({
    snapshot: combined(snapshot({ enabled: true, last: receipt({ kind: 'dsh', provider: 'claude', model: 'c' }) })),
    model: codex, t: zh,
  })
  assert.equal(otherPool.text, '本机 Codex 待接管；上一轮为 DSH · claude')

  const legacy = describeChatStatus({ snapshot: combined(snapshot({ enabled: true, last: null })), model: { provider: 'deck-codex', model: 'gpt' }, t: zh })
  assert.equal(legacy.text, '本机 Codex 已启用，但旧别名 deck-codex 不会接管；请切到 Codex 模型')

  // Codex native state never turns into a warning for Claude/DeepSeek/other models.
  for (const model of [{ provider: 'claude', model: 'c' }, { provider: 'deepseek', model: 'd' }, null]) {
    assert.equal(describeChatStatus({ snapshot: combined(snapshot({ enabled: true, last: null })), model, t: zh }), null)
    assert.equal(describeChatStatus({ snapshot: combined(snapshot({ enabled: true, running: true, last: receipt() })), model, t: zh }), null)
  }
})

test('chat status: session account lock shows label, stale warning, and stays independent of Codex native', () => {
  const data = scopedRouting(routingData(), 's')
  const locked = describeChatStatus({ snapshot: combined(snapshot(), data), model: codex, t: zh })
  assert.equal(locked.kind, 'locked')
  assert.equal(locked.tone, 'info')
  assert.equal(locked.text, '本会话固定账号：Codex A')
  assert.match(locked.title, /在模型菜单的「本会话来源」中更改/)
  assert.match(describeChatStatus({ snapshot: combined(snapshot(), data), model: codex, t: en }).text, /Session account locked: Codex A/)

  // A lock takes precedence over an old closed native receipt.
  const afterNative = describeChatStatus({
    snapshot: combined(snapshot({ last: receipt({ outcome: 'ok' }) }), data), model: codex, t: zh,
  })
  assert.equal(afterNative.kind, 'locked')

  // Lock for another provider doesn't leak into Codex and vice versa.
  const claude = { provider: 'claude', model: 'c' }
  assert.equal(describeChatStatus({ snapshot: combined(snapshot(), data), model: claude, t: zh }), null)
  const claudeLock = scopedRouting(routingData({
    rules: [{ provider: 'claude', scope: 'session', value: 's', accountId: 'cl-1' }],
  }), 's')
  assert.equal(describeChatStatus({ snapshot: combined(snapshot({ enabled: true }), claudeLock), model: claude, t: zh }).text,
    '本会话固定账号：Claude 1')
  assert.equal(describeChatStatus({ snapshot: combined(snapshot({ enabled: true }), claudeLock), model: codex, t: zh }).kind, 'pending')

  // Locked account not supporting the current model or disabled is flagged as stale.
  const stale = scopedRouting(routingData({
    pools: [{ provider: 'codex', model: 'gpt-test', count: 1, accountIds: ['acc-b'] }],
  }), 's')
  const staleView = describeChatStatus({ snapshot: combined(snapshot(), stale), model: codex, t: zh })
  assert.equal(staleView.kind, 'locked-stale')
  assert.equal(staleView.tone, 'warn')
  assert.match(staleView.text, /本会话固定账号：Codex A/)
  assert.match(staleView.text, /已不适用于当前模型/)
  const missing = scopedRouting(routingData({
    accounts: routingData().accounts.filter(a => a.id !== 'acc-a'),
  }), 's')
  assert.equal(describeChatStatus({ snapshot: combined(snapshot(), missing), model: codex, t: zh }).kind, 'locked-stale')
})

test('chat status: watcher polls native status and routing snapshot in one round, dedups and cleans up', async () => {
  let nativeResponse = { ok: true, value: { enabled: false, bound: false, running: false, last: null } }
  let routingResponse = { ok: true, value: routingData({ rules: [], pools: [] }) }
  const calls = [], changes = []
  let timer, interval, cleared = false, intervals = 0
  const timers = {
    setInterval(fn, ms) { timer = fn; interval = ms; intervals++; return 7 },
    clearInterval(id) { if (id === 7) cleared = true },
  }
  const rpc = { async call(...args) {
    calls.push(args)
    if (args[0] === '/model-deck') return nativeResponse
    if (args[0] === '/api' && args[1] === 'model-deck/routing') return routingResponse
    throw new Error('unexpected ' + args[0] + ' ' + args[1])
  } }
  const watcher = createChatStatusWatcher({ sessionId: 's', rpc, onChange: value => changes.push(value), timers })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(intervals, 1)
  assert.equal(interval, 2000)
  assert.equal(calls.length, 2)
  assert.deepEqual(calls[0].slice(0, 3), ['/model-deck', 'native', { sessionId: 's', provider: 'codex', action: 'status' }])
  assert.deepEqual(calls[1].slice(0, 3), ['/api', 'model-deck/routing', { sessionId: 's' }])
  assert.ok(calls.every(call => call[3] instanceof AbortSignal))
  assert.equal(changes.length, 1)
  assert.equal(changes[0].native.enabled, false)
  assert.deepEqual(changes[0].routing.rules, [])
  assert.deepEqual(changes[0].routing.pools, [])

  nativeResponse = { ok: true, value: { enabled: true, bound: true, running: false,
    last: { kind: 'native', provider: 'codex', model: 'gpt-test', outcome: 'ok', at: 5 } } }
  routingResponse = { ok: true, value: routingData() }
  timer()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(calls.length, 4)
  assert.equal(changes.length, 2)
  assert.equal(changes[1].native.enabled, true)
  assert.equal(changes[1].native.last.outcome, 'ok')
  assert.equal(changes[1].routing.rules[0].accountId, 'acc-a')

  // Identical poll results do not re-render the dock.
  timer()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(changes.length, 2)

  watcher.dispose()
  assert.equal(cleared, true)
  await watcher.refresh()
  assert.equal(calls.length, 6)
})

test('chat status: watcher aborts in-flight polls on dispose and degrades each part independently', async () => {
  const nativeDeferred = Promise.withResolvers()
  const routingDeferred = Promise.withResolvers()
  const signals = [], changes = []
  const timers = { setInterval: () => 1, clearInterval() {} }
  const rpc = { call(channel, endpoint, payload, signal) {
    signals.push(signal)
    return endpoint === 'native' ? nativeDeferred.promise : routingDeferred.promise
  } }
  const watcher = createChatStatusWatcher({ sessionId: 's', rpc, onChange: value => changes.push(value), timers })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(signals.length, 2)
  assert.ok(signals.every(signal => signal instanceof AbortSignal))
  watcher.dispose()
  assert.ok(signals.every(signal => signal.aborted))
  // Late replies after dispose never reach onChange.
  nativeDeferred.resolve({ ok: true, value: { enabled: true, bound: false, running: false } })
  routingDeferred.resolve({ ok: true, value: routingData() })
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(changes, [])

  // Native status invalid while routing is valid: routing still drives the lock pill.
  const invalid = createChatStatusWatcher({
    sessionId: 's', timers,
    rpc: { async call(channel, endpoint) {
      if (endpoint === 'native') return { ok: true, value: { enabled: true, bound: false, running: false,
        last: { kind: 'native', provider: 'codex', model: 'x', outcome: 'ok', at: 'bad' } } }
      return { ok: true, value: routingData() }
    } },
    onChange: value => changes.push(value),
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(changes.length, 1)
  assert.equal(changes[0].native, null)
  assert.equal(changes[0].routing.rules[0].accountId, 'acc-a')
  invalid.dispose()
})
