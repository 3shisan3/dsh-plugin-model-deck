import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'

const stub = `
export class LlmAdapter {
  providerInfo(id) { return { id, name: id } }
  imageRequestTarget(_p, _m, img) { return img }
}
export class LlmError extends Error {
  constructor(message, code) { super(message); this.code = code }
}
`
const hooks = registerHooks({
  resolve(id, context, next) {
    if (id === '@deepseek-ai/dsh-llm') return { shortCircuit: true, url: 'data:text/javascript,' + encodeURIComponent(stub) }
    return next(id, context)
  }
})
const { installSubscriptions } = await import('../host/subscriptions.js')
hooks.deregister()

for (const id of ['codex', 'claude', 'deck-codex']) test(`external-conflict preserves ${id}`, async () => {
  const manage = await installSubscriptions({
    credentials: { readRecord: async () => undefined },
    llm: { listProviders: () => [{ id }], registerAdapter: assert.fail },
  }, assert.fail)
  const mode = await manage({ action: 'subscriptions-mode' })
  assert.equal(mode.status, 'external-conflict')
  assert.match(mode.error, /独立入口/)
  const { subscription } = await manage({ action: 'subscription-status', provider: id })
  assert.equal(subscription.editable, false)
  assert.equal(subscription.status, mode.status)
  await assert.rejects(manage({ action: 'subscription-provider-list' }), /external-conflict/)
})

for (const id of [null, 'codex']) test('external preserves ' + id, async () => {
  const manage = await installSubscriptions({
    llm: { listProviders: () => id ? [{id}] : [], registerAdapter: assert.fail },
  }, assert.fail, 'external')
  assert.deepEqual(await manage({action:'subscriptions-mode'}), {mode:'external', providers:id ? [id] : []})
  for (const action of ['subscription-provider-list','subscription-visibility','subscription-provider-visibility','codex-visibility'])
    await assert.rejects(manage({action,provider:'codex'}), /独立入口/)
  assert.equal((await manage({action:'codex-refresh'})).codex.editable,false)
})
