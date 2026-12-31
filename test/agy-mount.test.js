import test from 'node:test'
import assert from 'node:assert/strict'
import { apply } from '../host/index.js'

test('SDK keeps management; late webServer mounts RPC without optional services', async () => {
  const paths = [], pending = []
  const ctx = {
    credentials: { readRecord: async () => undefined }, llm: {}, sessions: {},
    connection: {
      fetch: { register: route => paths.push(route.path) },
      rpc: { handle: path => paths.push(path) },
    },
    effect: fn => fn(),
    inject(deps, fn) {
      const keys = Array.isArray(deps) ? deps : Object.keys(deps)
      const mount = () => keys.every(key => ctx[key]) && fn(ctx)
      if (keys.every(key => ctx[key])) mount()
      else pending.push(mount)
    },
  }
  await apply(ctx, { subscriptionsMode: 'external' })
  assert.deepEqual(paths, ['/api/model-deck/manage'])
  ctx.webServer = {}
  pending.forEach(mount => mount())
  assert.deepEqual(paths.slice(1).sort(), ['/model-deck', '/model-deck-codebuddy', '/model-deck-oar'])
})
