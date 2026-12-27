import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import cp from 'node:child_process'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { discoverAgy, runAgyTurn } from '../host/agy-cli.js'

const conversation_id = '11111111-2222-3333-4444-555555555555'
const model = 'test-model', prompt = '测试秘密'
function fake(t, reply) {
  t.mock.method(fs, 'realpathSync', x => x)
  t.mock.method(fs, 'lstatSync', () => ({ isFile: () => true }))
  t.mock.method(cp, 'spawn', (file, args, opts) => {
    const child = new EventEmitter()
    child.stdin = new PassThrough()
    child.stdout = new PassThrough()
    child.kill = () => queueMicrotask(() => child.emit('close', 1))
    setImmediate(() => {
      const output = reply(args, opts, String(child.stdin.read() ?? ''))
      if (output === undefined) return
      child.stdout.write(output.slice(0, 8))
      child.stdout.end(output.slice(8))
      setImmediate(() => child.emit('close', 0))
    })
    return child
  })
}

test('stdin, resume, assistant-only deltas and cleanup', async t => {
  let cwd
  fake(t, (args, opts, input) => {
    cwd = opts.cwd
    assert.deepEqual(fs.readdirSync(cwd), [])
    assert.equal(opts.shell, false)
    assert.deepEqual(args.slice(-2), ['--conversation', conversation_id])
    assert.ok(!args.includes(prompt) && args.includes('plan'))
    assert.equal(JSON.parse(input).message.content, prompt)
    return [
      { event: 'init', conversation_id, init: { model } },
      { event: 'step_update', step_update: { conversation_id, step_type: 'user_input', text_delta: prompt } },
      { event: 'step_update', step_update: { conversation_id, step_type: 'agent_response', text_delta: '你' } },
      { event: 'result', result: { conversation_id, status: 'SUCCESS', response: '你好' } },
    ].map(x => JSON.stringify(x)).join('\n')
  })
  const chunks = []
  const result = await runAgyTurn({ model, prompt, conversationId: conversation_id, onDelta: x => chunks.push(x) })
  assert.deepEqual(result, { conversationId: conversation_id, text: '你好' })
  assert.deepEqual(chunks, ['你', '好'])
  assert.equal(fs.existsSync(cwd), false)
})

test('discovery excludes account details', async t => {
  const buckets = [{ window: 'weekly', remaining_fraction: 0.75 }]
  fake(t, ([cmd]) => ({ login: 'Signed in as demo@example.test (Test Mode).', '--version': '1.6.4', models: 'test-model\tTest', usage: JSON.stringify({
    status: 'SUCCESS', command: { data: { description: prompt, groups: [{ name: 'Gemini Models', buckets }] } },
  }) })[cmd])
  const d = await discoverAgy()
  assert.equal(d.email, 'demo@example.test')
  assert.equal(d.models[0].id, model)
  assert.equal(d.quota, 'Gemini weekly 剩余 75%')
  assert.ok(!JSON.stringify(d).includes(prompt))
})

test('redacts malformed output', async t => {
  fake(t, () => prompt + '\n')
  await assert.rejects(runAgyTurn({ model, prompt }), { code: 'protocol_error', message: 'protocol_error' })
})

test('abort closes child', async t => {
  const ac = new AbortController()
  fake(t, () => ac.abort())
  await assert.rejects(runAgyTurn({ model, prompt, signal: ac.signal }), { code: 'aborted' })
})

test('rejects command expansion before launch', async () => {
  for (const input of [' /run', 'test\n@file', '$skill', '!cmd']) {
    await assert.rejects(runAgyTurn({ model, prompt: input }), { code: 'invalid_input' })
  }
})
