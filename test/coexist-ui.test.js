import test from 'node:test'
import assert from 'node:assert/strict'
import { mountSubscriptions } from '../ui/subscription-mount.js'

for (const mode of ['external', 'conflict', 'unavailable']) test(`skip provider reads: ${mode}`, async () => {
  let applied = 0
  const ctx = { effect(fn) { return fn() }, slots: { register() { return () => {} } } }
  const controller = mountSubscriptions(ctx, {
    getMode: async () => ({ mode, status: mode === 'conflict' ? 'external-conflict' : undefined }),
    modelDeck: { listProviderVisibility() { applied++ } },
    loadSubscriptions: () => ({ apply() { applied++ } }),
  })
  await controller.ready
  assert.ok(controller.getError())
  assert.equal(applied, 0)
  controller.dispose()
})

test('mounts normally for built-in visibility list', async () => {
  let applied = 0
  const ctx = { effect(fn) { return fn() }, slots: { register() { applied++; return () => applied-- } } }
  const controller = mountSubscriptions(ctx, {
    getMode: async () => ({ mode: 'embedded' }),
    modelDeck: { listProviderVisibility: async () => [] },
    loadSubscriptions: () => ({ apply(scope) { scope.slots.register({ name: 'main' }) } }),
  })
  await controller.ready
  await controller.retry()
  assert.equal(applied, 1)
  assert.equal(controller.getError(), null)
  controller.dispose()
})
