import test from 'node:test'
import assert from 'node:assert/strict'
import { delegateTask, runDelegation } from '../host/agy-delegate.js'

function fixture() {
  const controller = new AbortController()
  const calls = []
  const agent = { ctx: { get: () => ({ current: () => 'danger-full-access' }) } }
  const activation = {
    result: Promise.resolve({ stopReason: 'completed', output: [{ type: 'text', text: 'reply' }] }),
    async dispose() { calls.push(null) },
  }
  const ctx = {
    tools: { get: () => ({}) },
    subagents: {
      getProvider: name => ({ name, inheritsParentContext: false }),
      async startActivation(spec) { calls.push(spec); return activation },
    },
  }
  const args = { ctx, agent, signal: controller.signal, target: 'codex', prompt: 'task' }
  return { args, activation, controller, calls }
}

for (const target of ['codex', 'codebuddy_intl', 'codebuddy']) {
  test(target, async () => {
    const { args, calls } = fixture()
    assert.equal(await delegateTask({ ...args, target }), 'reply')
    assert.deepEqual(calls, [{
      provider: target === 'codebuddy' ? 'acp-codebuddy' : target, parent: args.agent,
      signal: args.signal, label: target, delivery: 'caller', prompt: [{ type: 'text', text: 'task' }],
    }, null])
  })
}

test('deny before launch', async () => {
  for (const change of [
    a => a.target = 'other', a => a.ctx.tools.get = () => undefined,
    a => a.agent.ctx.get = () => undefined, a => a.ctx.subagents.getProvider = () => undefined,
  ]) {
    const { args, calls } = fixture()
    change(args)
    await assert.rejects(delegateTask(args))
    assert.deepEqual(calls, [])
  }
})

test('abort without waiting for output', async () => {
  const { args, controller, activation, calls } = fixture()
  activation.result = new Promise(() => {})
  const task = delegateTask(args)
  controller.abort()
  await assert.rejects(task, /cancelled/)
  assert.deepEqual(calls.slice(1), [null])
})

test('redact and dispose once', async () => {
  const { args, activation, calls } = fixture()
  activation.result = Promise.reject(new Error('private'))
  await assert.rejects(delegateTask(args), { message: 'Delegation failed' })
  assert.deepEqual(calls.slice(1), [null])
})

test('PTC scoped caller and safe status', async () => {
  const { args, activation } = fixture()
  const services = { ...args.ctx, permissionPresets: args.agent.ctx.get() }
  services.tools = { get: n => n === 'run_code', registrations: { get: (n, a) => a === args.agent && n === 'subagent_codex' } }
  args.agent.ctx.get = key => services[key]
  args.ctx = {}
  const codes = []
  const run = () => runDelegation({ ...args, current: () => true, approve: () => true,
    request: { targets: ['codex'], prompt: 'task' }, emit() {}, onResult: (_, code) => codes.push(code) })
  await run()
  activation.result = { stopReason: 'refusal' }
  await run()
  assert.deepEqual(codes, ['ok', 'stop_refusal'])
})
