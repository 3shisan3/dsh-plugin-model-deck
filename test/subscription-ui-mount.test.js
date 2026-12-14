import test from 'node:test'
import assert from 'node:assert/strict'
import { mountSubscriptions } from '../ui/subscription-mount.js'

test('rolls back partial registrations, retries only once and cleans up', async () => {
  let count = 0, attempts = 0
  const ctx = { effect: fn => fn(), slots: { register() { count++; return () => count-- } } }
  const controller = mountSubscriptions(ctx, {
    modelDeck: { listProviderVisibility: async () => [] },
    loadSubscriptions: () => ({ apply(scope) {
      scope.slots.register({ name: 'main' })
      if (++attempts === 1) throw Error('slot conflict')
    } }),
  })
  await controller.ready
  assert.match(controller.getError(), /slot conflict/)
  assert.equal(count, 0)
  await Promise.all([controller.retry(), controller.retry()])
  assert.equal(count, 1)
  assert.equal(controller.getError(), null)
  controller.dispose()
  assert.equal(count, 0)
})

test('dispose during preflight prevents registration', async () => {
  let loaded = false
  const controller = mountSubscriptions({ effect: fn => fn() }, {
    modelDeck: { listProviderVisibility: async () => [] },
    loadSubscriptions() { loaded = true },
  })
  controller.dispose()
  await controller.ready
  assert.equal(loaded, false)
})
