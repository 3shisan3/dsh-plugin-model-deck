import React from 'react'
import NativeCodex, { NativeThread, useNativeCodex } from './NativeCodex.jsx'
import { mainSession, localTime, providerNames, providerPlan, poolFor, routingClient, scopes } from './routing.js'

export default function Panel({ Accounts, tPanel: t, models, accountExtras, ...props }) {
  const sessionId = props.useSessions?.(mainSession) || null
  return <Accounts {...props} usageControls={
    <Routing key={sessionId} sessionId={sessionId} t={t} models={models} rpc={props.rpc} />
  } accountExtras={accountExtras} />
}

function poolLabel(count, t) {
  return count ? `${count} · ${t(count > 1 ? 'active' : 'single')}` : t('off')
}

function Overview({ data, directory: source, native, t }) {
  const directory = React.useSyncExternalStore(
    React.useCallback(fn => source?.store?.subscribe(fn) ?? (() => {}), [source]),
    () => source?.store?.getSnapshot(),
  )
  const { last } = data
  const actual = last && data.accounts.find(a => a.provider === last.provider && a.id === last.accountId)
  const model = directory?.current
  const codex = ['codex', 'deck-codex'].includes(model?.provider)
  const blocked = codex && (native.snapshot?.enabled || !native.snapshot || native.pending)
  const pool = poolFor(data.pools, model)
  return <div className="mdk-grid mdk-box">
    <div><small>{t('last')}</small>
      {last ? <><strong>{actual?.label || last.accountId}</strong>
        <div>{last.provider} / {last.model} · {localTime(last.at, t('language')) || t('missing')}</div></> : t('none')}
    </div>
    <div><small>{t('current')}</small>
      {model ? <><strong>{model.provider} / {model.model}</strong>
        <div>{blocked ? t(native.snapshot?.enabled ? 'cli' : 'unavailable')
          : directory.routable === false ? t('notRoutable') : poolLabel(pool?.count, t)}</div></> : t('unavailable')}
    </div>
  </div>
}

function Task({ task, source, save, t }) {
  const [value, setValue] = React.useState(task || '')
  if (source === 'agent') return <div>{t('agent')} · <strong>{task}</strong></div>
  return <div className="mdk-line">
    <label>{t('classify')} <input maxLength={80} value={value} placeholder={t('taskHint')} onChange={e => setValue(e.target.value)} /></label>
    <button type="button" disabled={!value.trim() || value.trim() === task} onClick={() => save(value)}>{t('setTask')}</button>
    {task && <button type="button" onClick={() => save('')}>{t('clearTask')}</button>}
  </div>
}

function Assignment({ scope, plan, data, save, t, blocked, busy }) {
  const session = scope === 'session'
  const label = t(session ? 'account' : scope)
  const value = data?.targets[scope]
  const options = plan?.options || []
  const id = plan?.rules[scopes.indexOf(scope)]?.accountId || ''
  const placeholder = !value ? t(scope === 'task' ? 'noTask' : 'unavailable')
    : !options.length && !id ? t('noPool') : t('auto')
  return <label className={session ? "mdk-field mdk-session" : undefined}>{label}
    <select aria-label={label} value={blocked ? "" : id} disabled={busy || !!blocked || !value || (!id && !options.length)}
      onChange={e => save({ scope, value, accountId: e.target.value })}>
      <option value="">{blocked || placeholder}</option>
      {!blocked && id && !options.some(a => a.id === id) && <option disabled value={id}>{t('gone')}</option>}
      {!blocked && options.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
    </select>
    {!session && <small>{value}</small>}
  </label>
}

function Routing({ sessionId, models, rpc, t, usageRefreshKey }) {
  const [provider, setProvider] = React.useState('codex')
  const [more, setMore] = React.useState(false)
  const native = useNativeCodex(sessionId, rpc)
  const client = routingClient(rpc, sessionId)
  const [snapshot, setSnapshot] = React.useState(null)
  const [status, setStatus] = React.useState('loading')
  const generation = React.useRef(0)
  const busy = status === 'loading' || status === 'saving'

  async function refresh(write) {
    const version = ++generation.current
    setStatus(write ? 'saving' : 'loading')
    let saved = false
    try {
      if (write) {
        await write()
        saved = true
        if (version !== generation.current) return
      }
      const [data, directory] = await Promise.all([
        client.load(),
        Promise.resolve().then(async () => {
          const directory = sessionId && models?.()?.directoryFor(sessionId)
          await directory?.load()
          return directory
        }).catch(() => null),
      ])
      if (version !== generation.current) return
      setSnapshot({ data, directory })
      setStatus(saved ? 'saved' : '')
    } catch {
      if (version !== generation.current) return
      if (saved || !write) setSnapshot(null)
      setStatus(saved ? 'stale' : write ? 'saveError' : 'loadError')
    }
  }
  React.useEffect(() => {
    refresh()
    return () => { generation.current++ }
  }, [rpc, sessionId, usageRefreshKey])

  const { data, directory } = snapshot || {}
  const plan = data && providerPlan(data, provider)
  const priority = plan?.priority
  const selected = plan?.options.find(a => a.id === priority?.accountId)
  const codex = provider === 'codex'
  const enabled = codex && native.snapshot?.enabled
  const blocked = enabled ? t('cli') : codex && (!native.snapshot || native.pending) ? t('unavailable') : null
  const save = rule => refresh(() => client.setRoute({ ...rule, provider }))
  const assignment = { data, plan, save, busy, blocked, t }
  return <section className="mdk-routing">
    <style>{styles}</style>
    <div className="mdk-line">
      <label className="mdk-field">{t('provider')}
        <select aria-label={t('provider')} value={provider} onChange={e => setProvider(e.target.value)}>
          {[...providerNames].map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </label>
      <Assignment scope="session" {...assignment} />
      {codex && <NativeCodex native={native} sessionId={sessionId} t={t} />}
      <button type="button" aria-expanded={more} onClick={() => setMore(!more)}>{t('more')}</button>
    </div>
    <small className="mdk-provider-hint">{t('providerFilterHint')}</small>
    {enabled && <small role="status">{t('bypass')}</small>}
    {!sessionId && !codex && <small>{t('noSession')}</small>}
    {status && <div className="mdk-line" role={busy || status === 'saved' ? 'status' : 'alert'}>
      {t(status)}
      {!busy && status !== 'saved' && <button type="button" onClick={() => refresh()}>{t('retry')}</button>}
    </div>}
    {more && <div className="mdk-more">
      {codex && <NativeThread native={native} t={t} />}
      {sessionId && data && <Overview t={t} data={data} directory={directory} native={native} />}
      {plan && !blocked && <>
        {!plan.accounts.length && <small>{t('empty')}</small>}
        {sessionId && <fieldset disabled={busy}>
          <div>{t('next')} · <strong>{priority ? `${t(priority.scope)} → ${selected?.label || t('gone')}` : t('auto')}</strong></div>
          <small>{t('order')}</small>
          <div className="mdk-grid">{scopes.slice(1).map(scope =>
            <Assignment key={scope} scope={scope} {...assignment} />
          )}</div>
          <Task key={data.targets.task} task={data.targets.task} source={data.taskSource} t={t}
            save={value => refresh(() => client.setTask(value))} />
        </fieldset>}
        <details><summary>{t('pool')} · {plan.pools.length || t('off')}</summary>
          {plan.pools.map(p => <div key={p.model}>{p.model} · {poolLabel(p.count, t)}</div>)}
        </details>
      </>}
      <div><button type="button" disabled={busy || !!native.pending} onClick={() => {
        refresh()
        if (codex) native.request('status')
      }}>{t('refresh')}</button></div>
    </div>}
  </section>
}

const styles = `
.mdk-routing { --edge:var(--dsw-alias-border-l3,var(--dsw-alias-border-l2)); display:grid; gap:8px; margin-bottom:16px; overflow-wrap:anywhere }
.mdk-routing * { min-width:0 }
.mdk-line, .mdk-field { display:flex; flex-wrap:wrap; gap:8px; align-items:center }
.mdk-field { display:grid; grid-template-columns:auto minmax(0,1fr); max-width:100% }
.mdk-session { flex:1 1 210px }
.mdk-routing :is(button,input,select) { color:inherit; font:inherit; background:var(--dsw-alias-card-fill,var(--dsw-alias-bg-base)); border:1px solid var(--edge); border-radius:8px; padding:5px 8px; max-width:100%; text-overflow:ellipsis }
.mdk-routing :is(button,summary,select) { cursor:pointer }
.mdk-routing :is(button,input,select):disabled { opacity:.6; cursor:default }
.mdk-routing button:enabled:hover, .mdk-routing [aria-checked=true] { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-routing small { display:block; color:var(--dsw-alias-label-secondary); font-size:12px }
.mdk-routing :is(fieldset,.mdk-more,.mdk-grid) { display:grid; gap:10px; margin:0; padding:0; border:0 }
.mdk-routing .mdk-more { padding:12px; border:1px solid var(--edge); border-radius:10px }
.mdk-grid { grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr)) }
.mdk-grid select { display:block; width:100%; margin:4px 0 }
.mdk-native [aria-checked=true] { border-color:var(--dsw-alias-border-selected); font-weight:600 }
.mdk-routing [role=switch]::before { content:'○'; margin-inline-end:6px }
.mdk-routing [aria-checked=true]::before { content:'✓' }
.mdk-routing [aria-expanded]::after { content:'⌄'; display:inline-block; margin-inline-start:6px }
.mdk-routing [aria-expanded=true]::after { transform:rotate(180deg) }
`
