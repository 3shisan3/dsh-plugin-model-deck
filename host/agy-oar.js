const PROVIDER = '@deepseek-ai/dsh-experimental-subagent-oar'
const TOOL = '@deepseek-ai/dsh-experimental-tool-subagent-oar'
const ACTIVE = 2 // Cordis FiberState.ACTIVE (const enum)
const text = value => typeof value === 'string' && !!value.trim()
const providerOf = config => config.providerName ?? 'oar'
const blocked = state => ({ value: { state, model: null, effort: null, efforts: [] } })









function resolve(ctx) {
  try {
    const editor = ctx.get('configEditor')
    if (typeof editor?.edit !== 'function') return blocked('unavailable')
    const rows = editor.entries()
    const providers = rows.filter(row => row.options.name === PROVIDER)
    const matches = providers.filter(row => row.options.config?.runtime === 'antigravity')
    const tools = rows.filter(row => row.options.name === TOOL &&
      (row.options.config?.toolName ?? 'subagent_oar') === 'subagent_oar')
    if (matches.length > 1 || tools.length > 1) return blocked('ambiguous')
    const [entry] = matches
    const [tool] = tools
    if (!entry || !tool) return blocked('missing')
    if (entry.options.disabled || tool.options.disabled) return blocked('disabled')
    const config = entry.options.config
    const name = providerOf(config)
    if (!text(name) || tool.options.config?.providers?.antigravity !== name ||
        [config.model, config.effort].some(v => v !== undefined && !text(v))) return blocked('unsupported')
    if (providers.some(row => row !== entry && providerOf(row.options.config ?? {}) === name)) return blocked('ambiguous')
    if (entry.fiber?.state !== ACTIVE || tool.fiber?.state !== ACTIVE ||
        !ctx.get('tools')?.get('subagent_oar') || ctx.get('subagents')?.getProvider(name)?.name !== name) {
      return blocked('unavailable')
    }
    // OAR discovers thinking_level only for the current ACP model, not via configEditor.
    const value = { state: 'ready', model: config.model ?? null, effort: config.effort ?? null, efforts: [] }
    return { editor, entry, name, value }
  } catch {
    return blocked('unavailable')
  }
}

function allowed(values) {
  return ['none', 'low', 'medium', 'high', 'xhigh', 'max'].filter(v => Array.isArray(values) && values.includes(v))
}

export function oarStatus(ctx, efforts = []) {
  const { value } = resolve(ctx)
  if (value.state === 'ready') value.efforts = allowed(efforts)
  return value
}

function fail(code) {
  throw Object.assign(new Error(code), { code })
}

export async function saveOar(ctx, payload, efforts = []) {
  const { model, effort, expectedModel, expectedEffort } = payload ?? {}
  if (!text(model) || (effort !== null && !allowed(efforts).includes(effort)) || [expectedModel, expectedEffort].some(v => v !== null && !text(v))) fail('invalid')
  const { editor, entry, name, value } = resolve(ctx)
  if (!entry) fail('unavailable')
  const stale = config => (config.model ?? null) !== expectedModel || (config.effort ?? null) !== expectedEffort
  if (stale(value)) fail('conflict')
  const id = entry.options.id
  let conflict = false
  try {
    await editor.edit(entry, current => {
      const live = resolve(ctx)
      if (live.entry !== entry || live.name !== name || current.runtime !== 'antigravity' ||
          providerOf(current) !== name || stale(current) || stale(live.value)) {
        conflict = true
        fail('conflict')
      }
      const next = { ...current, model }
      if (effort === null) delete next.effort
      else next.effort = effort
      return next
    })
  } catch {
    fail(conflict ? 'conflict' : 'failed')
  }
  const after = resolve(ctx)
  if (after.entry?.options.id !== id || after.name !== name ||
      after.value.model !== model || after.value.effort !== effort) fail('failed')
  return { ...after.value, efforts: allowed(efforts) }
}
