import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { createRequire } from 'node:module'
assert(process.env.DSH_ROOT, 'Set DSH_ROOT to a built deepseek-harness checkout')
const base = pathToFileURL(resolve(process.env.DSH_ROOT, 'packages')).href + '/'
const require = createRequire(new URL(base+'core/tools/package.json'))
const { Context } = require('@deepseek-ai/cordis')
const { ToolsService } = await import(base+'core/tools/lib/index.js')
const ptc = await import(base+'core/tool-registry-ptc/lib/index.js')
const { SubagentRuntime } = await import(base+'subagent/subagent/lib/index.js')

const native = await import(base+'core/tool-registry-native/lib/index.js')
async function test(root, check) {
  const ctx = new Context()
  const agent = {id:'hostcheck', ctx, session:{header:{id:'hostcheck'},id:'hostcheck', append(){} }}
  const noop = () => () => {}
  for (const [key,value] of Object.entries({
    systemPrompt:{tools:noop, section:noop, getSectionOrder:()=>1},
    workingDirectory:{ensure:()=>process.cwd()}, agents:{get:id=>id===agent.id?agent:undefined},
    permissionPresets:{current:()=> 'danger-full-access'}, ptcRuntime:{ language:'typescript',
      // Only replace the evaluator: call the real registry binding, never eval code.
      resolve: spec => ({...spec, timeoutMs:60000}),
      async run({program, bindings}) {
        assert.equal(program, 'inspect(await tools.model_deck_delegate({}))')
        const tools = bindings.find(b => b.global === 'tools').functions
        const text = await tools.model_deck_delegate({})
        assert.equal(text, 'OK')
        return {output:[{type:'text',text}]}
      },
    },
    sessionProjections:{register:()=>({stateOf:()=>new Map()})},
  })) { ctx.provide(key); ctx.set(key,value) }
  ctx.plugin(ToolsService)
  ctx.plugin(SubagentRuntime)
  await new Promise(setImmediate)
  try {
    root.apply(ctx, {})
    await check(ctx, agent)
  } finally { await ctx.fiber.dispose() }
}

await test(ptc, async (ctx, agent) => {
  const starts=[]
  for(const name of ['codex','codebuddy_intl']) {
    ctx.tools.register({output:{schema:{type:'string'},render:()=>[]},name:name==='codex'?'subagent_codex':name})
    ctx.subagents.registerProvider({name,inheritsParentContext:false,start(req){
      starts.push(name)
      return {id:crypto.randomUUID(),result:Promise.resolve({stopReason:'completed',output:[{type:'text',text:'OK'}]}),dispose(){}}
    }})
  }
  assert.deepEqual(ctx.tools.getAll(agent).map(t => t.name), ['run_code'])
  const { delegateTask } = await import('../host/agy-delegate.js')
  const targets = ['codex', 'codebuddy_intl']
  const results = await Promise.all(targets.map(target => delegateTask({
    ctx, agent, target, prompt: 'probe', cwd: process.cwd(), signal: AbortSignal.timeout(2000),
  })))
  assert.deepEqual(results, ['OK', 'OK'])
  assert.deepEqual(starts.sort(), targets.sort())
  console.log('PASS PTC dual activation')
})

for (const root of [native, ptc]) await test(root, async (ctx, agent) => {
  const { installBridge } = await import('../host/agy-tools.js')
  const bridge = installBridge(ctx)
  const signal = AbortSignal.timeout(2000)
  let runs = 0
  const call = bridge.issue(agent, signal, ctx.tools.getAll(agent), async active => {
    runs++
    active.throwIfAborted()
    return 'OK'
  })
  assert.equal(call.name, root === native ? 'model_deck_delegate' : 'run_code')
  const execute = async () => {
    const { results } = await ctx.tools.execute({ calls: [call], agent, signal })
    assert.equal(results.length, 1)
    return results[0].result
  }
  const first = await execute()
  assert(!first.isError, JSON.stringify(first.content))
  assert.equal(runs, 1)
  assert.equal((await execute()).isError, true)
  assert.equal(runs, 1)
  console.log('PASS ' + call.name + ' bridge, replay denied')
})