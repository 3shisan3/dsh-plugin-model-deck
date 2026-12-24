import test from 'node:test'
import assert from 'node:assert/strict'
import { createReceipts } from '../host/native-chat.js'

test('receipt store: newest started owns the session, clear blocks late writes, fields stay bounded', () => {
  const receipts = createReceipts()
  const first = receipts.begin('s', { kind: 'dsh', provider: 'codex', model: 'first' })
  const second = receipts.begin('s', { kind: 'native', provider: 'codex', model: 'second' })
  assert.deepEqual(receipts.get('s'), {
    kind: 'native', provider: 'codex', model: 'second', outcome: 'running', at: receipts.get('s').at,
  })
  first.update({ outcome: 'ok' })
  assert.equal(receipts.get('s').model, 'second')
  assert.equal(receipts.get('s').outcome, 'running')
  second.update({ outcome: 'error', errorReason: 'bad\n' + 'z'.repeat(300) })
  const finished = receipts.get('s')
  assert.deepEqual(Object.keys(finished).sort(), ['at', 'errorReason', 'kind', 'model', 'outcome', 'provider'])
  assert.ok(finished.errorReason.length <= 120)
  assert.ok(!finished.errorReason.includes('\n'))
  assert.equal(receipts.get('missing'), null)
  receipts.clear('s')
  assert.equal(receipts.get('s'), null)
  second.update({ outcome: 'ok' })
  assert.equal(receipts.get('s'), null)
  const cleaned = receipts.begin('t', { kind: 'native', provider: 'codex\n', model: 'm'.repeat(300) })
  cleaned.update({ outcome: 'ok' })
  assert.equal(receipts.get('t').provider, 'codex')
  assert.equal(receipts.get('t').model.length, 120)
})
