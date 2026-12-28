import { randomUUID } from 'node:crypto'
import { delegationHealth } from './agy-delegate.js'

const name = 'model_deck_delegate'

// A root call can redeem only its own live turn. No task text, credentials or
// user-supplied code is passed to the program runtime.
export function installBridge(ctx) {
  const registry = ctx.get?.('tools') ?? ctx.tools
  if (!registry?.register) return
  const tickets = new WeakMap()
  registry.register({
    name: 'model_deck_health', host: 'independent',
    description: 'Check Model Deck delegation availability for this Agent without calling any external service.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute(_, exec) { return JSON.stringify(delegationHealth(ctx, exec.agent)) },
  })
  registry.register({
    name, host: 'independent',
    description: 'Internal Model Deck turn continuation. Only usable by an issued Antigravity call. Do not call manually.',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: { schema: { type: 'string' }, render: (_, text) => [{ type: 'text', text }] },
    async execute(args, exec) {
      const ticket = tickets.get(exec.agent)
      if (!ticket || ticket.signal.aborted || ticket.id !== exec.rootCallId ||
          Date.now() >= ticket.expires || ticket.session !== exec.agent.session ||
          !args || typeof args !== 'object' || Array.isArray(args) || Object.keys(args).length) {
        throw new Error('Model Deck: no matching pending request')
      }
      tickets.delete(exec.agent)
      const signal = AbortSignal.any([ticket.signal, exec.signal])
      signal.throwIfAborted()
      return ticket.run(signal)
    },
  })
  return {
    revoke(agent) { tickets.delete(agent) },
    issue(agent, signal, tools, run, description = '执行已确认的 Model Deck 委派') {
      const has = key => Array.isArray(tools) && tools.some(t => t?.name === key)
      const native = has(name)
      if (!native && !has('run_code')) return
      const id = 'deck-' + randomUUID()
      tickets.set(agent, { id, signal, run, session: agent.session, expires: Date.now() + 180_000 })
      const args = native ? {} : { code: 'inspect(await tools.model_deck_delegate({}))', description }
      return { type: 'tool-call', id, name: native ? name : 'run_code', arguments: JSON.stringify(args) }
    },
  }
}

export function* toolChunks(call) {
  yield { type: 'block-start', index: 0, blockType: 'tool-call' }
  yield { type: 'tool-call-delta', index: 0, id: call.id, name: call.name, argumentsDelta: call.arguments }
  yield { type: 'block-end', index: 0, block: call }
  yield { type: 'finish', reason: { kind: 'tool-calls' } }
}
