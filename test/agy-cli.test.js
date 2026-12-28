import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import cp from 'node:child_process'
import { EventEmitter } from 'node:events'
import { PassThrough } from 'node:stream'
import { discoverAgy, runAgyTurn } from '../host/agy-cli.js'

const conversation_id = '11111111-2222-3333-4444-555555555555'
const model = 'test-model', prompt = '测试秘密'
function fake(t, reply, exitCode = 0) {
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
      setImmediate(() => child.emit('close', exitCode))
    })
    return child
  })
}

const toolStep = { event: 'step_update', step_update: { conversation_id, step_type: 'tool', text_delta: prompt } }
for (const [name, frames, code] of [
  ['tool steps', [toolStep, toolStep], 'tool_required'],
  ['confirmation', [{ event: 'tool_confirmation', conversation_id, message: prompt }], 'tool_required'],
  ['foreign tool', [{ ...toolStep, step_update: { ...toolStep.step_update, conversation_id: '00000000-2222-3333-4444-555555555555' } }], 'protocol_error'],
  ['empty success', [], 'protocol_error'],
]) test(`fail closed: ${name}`, async t => {
  const chunks = []
  fake(t, () => [
    { event: 'init', conversation_id, init: { model } },
    ...frames,
    { event: 'result', result: { conversation_id, status: 'SUCCESS', response: '' } },
  ].map(x => JSON.stringify(x)).join('\n'))
  await assert.rejects(runAgyTurn({ model, prompt, onDelta: x => chunks.push(x) }), err => {
    assert.equal(err.code, code)
    assert.equal(err.message, code)
    assert.equal(err.conversationId, undefined)
    return true
  })
  assert.deepEqual(chunks, [])
  assert.equal(cp.spawn.mock.callCount(), 1)
  if (frames.length) assert.ok(cp.spawn.mock.calls[0].result.stdin.destroyed)
})

test('stdin, resume, assistant-only deltas and cleanup', async t => {
  let cwd
  fake(t, (args, opts, input) => {
    cwd = opts.cwd
    assert.deepEqual(fs.readdirSync(cwd), [])
    assert.equal(opts.shell, false)
    assert.deepEqual(args.slice(-2), ['--conversation', conversation_id])
    assert.ok(!args.includes(prompt) && args.includes('plan'))
    assert.equal(JSON.parse(input).message.content, '只读聊天：直接用文本回答，不调用工具、不访问工作区、不执行命令。简短含糊的输入仅作对话，必要时请澄清。\n\n' + prompt)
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
  fake(t, (_, __, input) => {
    assert.equal(JSON.parse(input).message.content, '只读聊天：直接用文本回答，不调用工具、不访问工作区、不执行命令。简短含糊的输入仅作对话，必要时请澄清。\n\n' + prompt)
    return prompt + '\n'
  })
  await assert.rejects(runAgyTurn({ model, prompt }), { code: 'protocol_error', message: 'protocol_error' })
})

for (const suffix of ['\n', '']) {
  test(`redacted failures without retries, trailing newline: ${!!suffix}`, async t => {
    const init = JSON.stringify({ event: 'init', conversation_id, init: { model } })
    const failed = { conversation_id, status: 'FAILED', response: `Internal: ${prompt}` }
    const cases = [
      [{ event: 'result', result: failed }, 'generation_failed'],
      [{ event: 'result', result: { ...failed, error: `Internal: ${prompt}` } }, 'generation_internal'],
      [{ event: 'error', error: { code: 'INTERNAL', message: prompt } }, 'generation_internal'],
      [{ event: 'error', error: `${prompt} Internal` }, 'generation_failed'],
      [{ event: 'error', error: {} }, 'protocol_error'],
      [{ event: 'other', error: 'Internal' }, 'protocol_error'],
      [{ event: 'result', result: { ...failed, status: null } }, 'protocol_error'],
      [{ event: 'result', result: { ...failed, conversation_id: 'wrong' } }, 'protocol_error'],
      [{ event: 'error', error: { conversation_id: 'wrong', code: 13 } }, 'protocol_error'],
    ]
    let output
    fake(t, () => output, 1)
    for (const [frame, code] of cases) {
      output = `${init}\n${JSON.stringify(frame)}${suffix}`
      await assert.rejects(runAgyTurn({ model, prompt }), { code, message: code })
    }
    assert.equal(cp.spawn.mock.callCount(), cases.length)
  })
}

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
