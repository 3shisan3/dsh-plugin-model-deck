import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const stub = 'export class LlmAdapter {}; export class LlmError extends Error { constructor(message, code) { super(message); this.code = code } }'
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id === '@deepseek-ai/dsh-llm') return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stub) }
    return next(id, context)
  }
})
const { installSubscriptions } = await import('../host/subscriptions.js')
hooks.deregister()

const request = { provider: 'deck-codex', model: 'gpt-test' }

async function setup(name, calls) {
  const registrations = new Map()
  let remove
  const ctx = {
    credentials: { readRecord: async () => undefined },
    effect(fn) { remove = fn() },
    llm: {
      listProviders: () => [...registrations.keys()].map(id => ({ id })),
      registerAdapter([id], adapter) { registrations.set(id, adapter); return () => registrations.delete(id) }
    }
  }
  await installSubscriptions(ctx, ({ llm }) => {
    llm.registerAdapter(['codex'], {
      async prepareCall(provider, id) {
        calls.push(name)
        assert.equal(provider, 'codex')
        assert.equal(id, request.model)
        return {
          model: { provider, id },
          async *stream(options) {
            assert.equal(options.provider, 'codex')
            if (name === 'cooling') throw Object.assign(new Error('old pool'), { code: 'RATE_LIMIT' })
            yield { type: 'text', text: name }
          }
        }
      }
    })
  })
  const alias = registrations.get(request.provider)
  assert.ok(alias)
  return { remove, run: () => Array.fromAsync(alias.stream(request)) }
}

test('legacy alias routes to the new pool after reload', async () => {
  const calls = []
  const old = await setup('cooling', calls)
  await assert.rejects(old.run(), { code: 'RATE_LIMIT' })
  await old.remove()
  const fresh = await setup('fresh', calls)
  assert.deepEqual(await fresh.run(), [{ type: 'text', text: 'fresh' }])
  assert.deepEqual(calls, ['cooling', 'fresh'])
  await fresh.remove()
})

test('disposed legacy alias never calls an unregistered adapter', async () => {
  const calls = []
  const old = await setup('cooling', calls)
  await old.remove()
  await assert.rejects(old.run(), { code: 'NO_ADAPTER' })
  assert.deepEqual(calls, [])
})
