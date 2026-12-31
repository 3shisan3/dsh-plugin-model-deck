import React from 'react'
import { requestOar, saveArgs, oarChoices, selection } from './agy-oar.js'
import { visibilityStyles } from '../vendor/subscriptions/lib/client/provider-visibility.js'

// Shared row geometry for the OAR row and the main-chat visibility row.
export const agyRowStyles = {
  row: visibilityStyles.row,
  bar: { ...visibilityStyles.bar, justifyContent: 'flex-start' },
  label: { ...visibilityStyles.label, flex: '0 0 96px', width: 96, maxWidth: '100%' },
  hint: {
    fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-secondary)',
    minWidth: 0, overflowWrap: 'anywhere', flex: '1 1 200px',
  },
  note: {
    fontSize: 12, lineHeight: '18px', color: 'var(--dsw-alias-label-secondary)',
    minWidth: 0, overflowWrap: 'anywhere',
  },
  select: width => ({ ...visibilityStyles.switch, width, maxWidth: '100%', minWidth: 0 }),
}

export function agyOarReason(state, en) {
  const text = (zh, english) => en ? english : zh
  const reasons = {
    missing:text('未配置 OAR 子智能体或 subagent_oar 工具。','OAR subagent or subagent_oar tool is not configured.'),
    disabled:text('subagent-oar 插件已停用。','The subagent-oar plugin is disabled.'),
    unsupported:text('subagent-oar 或 Antigravity 运行时版本不受支持。','The subagent-oar or Antigravity runtime is unsupported.'),
    ambiguous:text('检测到多个 Antigravity 运行时配置，无法确定使用哪一个。','Multiple Antigravity runtimes are configured.'),
    unavailable:text('OAR 当前不可用，请检查 DSH 连接与配置权限。','OAR is unavailable. Check the DSH connection and permissions.'),
  }
  return reasons[state] ?? reasons.unavailable
}

export function AgyOar({ rpc, models, en, loading, failed, email, cache, note }) {
  const styles = visibilityStyles
  const text = (zh, english) => en ? english : zh
  function initial() {
    const entry = cache?.(rpc)
    const base = entry?.data.email === email && entry?.oarUntil > Date.now() && entry.oar
    return base ? { base, draft:base } : { busy:true }
  }
  const [form, set] = React.useState(initial)
  const { base, draft, busy, error, saved } = form
  const active = React.useRef()
  async function run(args, silent = false) {
    if (active.current) {
      if (!active.current.silent || silent) return
      active.current.abort()
    }
    const controller = new AbortController()
    controller.silent = silent
    active.current = controller
    if (!silent) set(old => ({ ...old, busy:true, saved:false }))
    const result = await requestOar(rpc, args, controller.signal)
    if (controller.signal.aborted) return
    active.current = null
    const entry = cache?.(rpc)
    if (entry && entry.data.email === email) {
      entry.oar = result.base?.state === "ready" ? result.base : undefined
      entry.oarUntil = Date.now() + 30000
    }
    if (silent && !result.base) return set(old => ({ ...old, busy:false, error:'read' }))
    if (result.base) set({ base:result.base, draft:result.base, saved:!!args })
    else set(old => ({ ...old, busy:false, error:old.error === 'conflict' ? old.error : result.error }))
  }
  React.useEffect(() => {
    const fresh = initial()
    set(fresh)
    run(undefined, !!fresh.base)
    return () => { active.current?.abort(); active.current = null }
  }, [rpc])
  // Status can arrive before the account catalog is verified and cached.
  React.useEffect(() => {
    if (loading || failed || error || note || base?.state !== 'ready') return
    const entry = cache?.(rpc)
    if (entry && entry.data.email === email && !entry.oar) {
      entry.oar = base
      entry.oarUntil = Date.now() + 30000
    }
  }, [rpc, cache, email, loading, failed, error, note, base])

  const title = text('子智能体模型','Subagent model')
  const retry = <button type='button' style={styles.switch} disabled={busy} onClick={() => run()}>
    {base?.state === 'ready' ? text('放弃修改并重新读取','Discard edits and reload') : text('重试','Retry')}
  </button>
  if (!base && busy) return <div data-agy-oar='' style={agyRowStyles.row}>
    <div style={agyRowStyles.bar}>
      <span style={agyRowStyles.label}>{title}</span>
      <span role='status' style={agyRowStyles.hint}>…</span>
    </div>
  </div>
  if (!base && error) return <div data-agy-oar='' style={agyRowStyles.row}>
    <div style={agyRowStyles.bar}>
      <span style={agyRowStyles.label}>{title}</span>
      <span role='alert' style={agyRowStyles.note}>{text('未能读取子智能体配置。','Could not load subagent settings.')}</span>
      {retry}
    </div>
  </div>
  if (base?.state !== 'ready') {
    const help = {
      missing:text('请先为当前 DSH 配置启用 OAR 子智能体和 subagent_oar 工具。','Add and enable subagent-oar in Plugins.'),
      disabled:text('在插件管理中启用 subagent-oar。','Enable subagent-oar in Plugins.'),
      unsupported:text('检查 subagent-oar 版本和 Antigravity 运行时配置。','Check the subagent-oar version and Antigravity runtime configuration.'),
      ambiguous:text('检查重复配置，仅保留一个有效的 Antigravity 运行时。','Check duplicates and keep one active Antigravity runtime.'),
      unavailable:text('请检查 DSH 连接和 OAR 配置权限。','Check the DSH connection and OAR configuration permissions.'),
    }
    return <div data-agy-oar='' style={agyRowStyles.row}>
      <div style={agyRowStyles.bar}>
        <span style={agyRowStyles.label}>{title}</span>
        <span data-agy-oar-reason='' style={agyRowStyles.note}>
          {agyOarReason(base?.state, en)}
        </span>
        <details style={{ minWidth:0, flex:'1 1 220px' }}>
          <summary style={{ cursor:'pointer', fontSize:12, lineHeight:'18px', color:'var(--dsw-alias-label-secondary)' }}>
            {text('OAR 不可用，如何启用？','OAR unavailable. How to enable?')}
          </summary>
          <div style={agyRowStyles.note}>
            {help[base?.state] ?? text('请检查 DSH 连接和 OAR 配置权限。','Check the DSH connection and OAR configuration permissions.')}
            {text('将工具的 antigravity 映射到对应的 OAR 提供方后重试。无需开启主会话接入。','Verify Antigravity is configured, then retry.')}
          </div>
        </details>
        {retry}
      </div>
    </div>
  }

  const choices = oarChoices(models)
  const { choice, level } = selection(choices, draft.model)
  const args = saveArgs(base, { model:draft.model, effort:null }, models, choices)
  const locked = !!note || busy || loading || failed || error === 'conflict' || !choices.length
  const change = model => {
    active.current?.abort()
    active.current = null
    set({ base, draft:{ model, effort:null } })
  }
  return <div data-agy-oar='' style={agyRowStyles.row}>
    <div style={agyRowStyles.bar}>
      <span style={agyRowStyles.label}>{title}</span>
      <select aria-label={title} style={agyRowStyles.select(240)} disabled={locked} value={choice?.id ?? ''}
        onChange={e => change(choices.find(m => m.id === e.target.value).initial)}>
        {!choice && <option disabled value=''>{text('请选择模型','Choose a model')}</option>}
        {choices.map(m => <option key={m.id} value={m.id}>{m.label || m.id}</option>)}
      </select>
      <select aria-label={text('强度','Effort')} style={agyRowStyles.select(96)} disabled={locked || !level} value={level ?? ''}
        onChange={e => change(choice.variants.get(e.target.value))}>
        {!level && <option value=''>{text('默认','Default')}</option>}
        {choice?.levels.map(e => <option key={e}>{e}</option>)}
      </select>
      <button type='button' disabled={locked || !args} onClick={() => run(args)} style={styles.switch}>
        {busy ? '…' : text('保存','Save')}
      </button>
    </div>
    {loading ? <small style={agyRowStyles.note}>{text('正在读取可用模型…','Loading available models…')}</small>
      : failed ? null
      : note ? <small style={agyRowStyles.note}>{note}</small>
      : !choices.length ? <small style={agyRowStyles.note}>{text('请先在「管理」中勾选模型。','Select models in Manage first.')}</small>
      : !choice && base.model && <small style={agyRowStyles.note}>{text('已保存的模型不在候选中，配置未改变。','Saved model excluded. Your configuration is unchanged.')}</small>}
    {saved && <small role='status' style={agyRowStyles.note}>{text('已保存','Saved')}</small>}
    {error && <div role='alert' style={styles.error}>
      {error === 'read' ? text('未能同步子智能体配置，请重新读取。','Could not sync subagent settings. Reload to retry.')
        : error === 'conflict' ? text('配置已被修改，请重新读取后再选择。','Configuration changed. Reload before editing.')
        : error === 'invalid' ? text('请选择有效的模型和强度。','Choose a valid model and effort.')
        : text('无法确认保存结果，请重试或重新读取。','Save not confirmed. Retry or reload.')} {retry}
    </div>}
  </div>
}
