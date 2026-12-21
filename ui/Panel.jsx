import React from 'react'
import NativeCodex from './NativeCodex.jsx'
import { mainSession, localTime, percent, providerPlan, poolFor, routingClient, scopes } from './routing.js'

export default function Panel({ Accounts, tPanel: t, models, ...props }) {
  const sessionId = props.useSessions?.(mainSession) || null
  const [mode, setMode] = React.useState(props.useSessions ? 'model' : 'manage')
  if (mode === 'native' && sessionId) return <div style={{ height: '100%', minHeight: 0, overflow: 'auto' }}>
    <NativeCodex key={sessionId} sessionId={sessionId} rpc={props.rpc} zh={t('language') === 'zh'} onBack={() => setMode('model')} />
  </div>
  return <div className="mdk-panel">
    <style>{styles}</style>
    <nav className="mdk-nav" aria-label={t('title')}>
      {['model', 'native', 'manage'].map(id => <button type="button" key={id} aria-pressed={mode === id}
        disabled={id === 'native' && !sessionId} onClick={() => setMode(id)}>{t(id)}</button>)}
    </nav>
    <div className="mdk-body">
      {mode === 'manage' ? <Accounts {...props} /> : <Routing key={sessionId} sessionId={sessionId} t={t}
        models={models} rpc={props.rpc} bridge={props.modelDeck} manage={() => setMode('manage')} />}
    </div>
  </div>
}

function poolLabel(count, t) {
  return count ? `${count} · ${t(count > 1 ? 'active' : 'single')}` : t('off')
}

function Overview({ data, directory, t }) {
  const { last } = data
  const actual = last && data.accounts.find(a => a.provider === last.provider && a.id === last.accountId)
  const model = directory?.current
  const pool = poolFor(data.pools, model)
  return <div className="mdk-grid mdk-box">
    <div><small>{t('last')}</small>
      {last ? <><strong>{actual?.label || last.accountId}</strong>
        <div>{last.provider} / {last.model} · {localTime(last.at, t('language')) || t('missing')}</div></> : t('none')}
    </div>
    <div><small>{t('current')}</small>
      {model ? <><strong>{model.provider} / {model.model}</strong>
        <div>{directory.routable === false ? t('notRoutable') : poolLabel(pool?.count, t)}</div></> : t('unavailable')}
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

function Account({ account, t }) {
  const { windows, usage } = account
  return <article className="mdk-account">
    <div className="mdk-line"><strong>{account.label}</strong><span>{t(account.pooled ? 'pooled' : 'separate')}</span></div>
    <div className="mdk-grid">
      {windows.length ? windows.map((w, i) => {
        const label = /^(weekly|week|7d)$/i.test(w.label) ? t('weekly') : w.label === 'short' ? t('short') : w.label
        const remaining = percent(w.remaining)
        return <div key={i}>
          <div className="mdk-line">{label} · {t('remaining')} <strong>{remaining || t('missing')}</strong></div>
          {remaining && <meter aria-label={`${label} ${t('remaining')}`} max={100} value={w.remaining} />}
          <small>{t('reset')} · {localTime(w.resetAt, t('language')) || t('missing')}</small>
        </div>
      }) : <small>{t('quotaMissing')}</small>}
    </div>
    <div className="mdk-stats">
      {['input', 'output', 'cached', 'requests', 'hitRate'].map(key => {
        const n = usage?.[key]
        const value = key === 'hitRate' ? percent(n) : Number.isFinite(n) && n >= 0 ? n.toLocaleString(t('language')) : null
        return <div key={key}><small>{t(key)}</small>{value || t('missing')}</div>
      })}
    </div>
  </article>
}

function Provider({ data, provider, t, save, visibility, toggle }) {
  const { accounts, options, priority, rules, pools } = providerPlan(data, provider)
  const selected = options.find(a => a.id === priority?.accountId)
  return <section className="mdk-box">
    <div className="mdk-line">
      <strong>{provider}</strong>
      {visibility && <button type="button" role="switch" aria-checked={!visibility.hidden}
        onClick={() => toggle(provider, !visibility.hidden)}>{t('visible')}</button>}
    </div>
    <details><summary>{t('pool')} · {pools.length || t('off')}</summary>
      {pools.map(p => <div key={p.model}>{p.model} · {poolLabel(p.count, t)}</div>)}
    </details>
    {data.targets.session && (options.length > 0 || priority) && <>
      <div>{t('next')} · <strong>{priority ? `${t(priority.scope)} → ${selected?.label || t('gone')}` : t('auto')}</strong></div>
      <div className="mdk-grid">{scopes.map((scope, index) => {
        const value = data.targets[scope]
        const id = rules[index]?.accountId || ''
        return <label key={scope}>{t(scope)}
          <select value={id} disabled={!value} onChange={e => save({ provider, scope, value, accountId: e.target.value })}>
            <option value="">{t(value ? 'auto' : scope === 'task' ? 'noTask' : 'unavailable')}</option>
            {id && !options.some(a => a.id === id) && <option disabled value={id}>{t('gone')}</option>}
            {options.map(a => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
          <small>{value}</small>
        </label>
      })}</div>
    </>}
    <div className="mdk-cards">{accounts.map(account => <Account key={account.id} account={account} t={t} />)}</div>
  </section>
}

function Routing({ sessionId, models, rpc, bridge, t, manage }) {
  const client = routingClient(rpc, sessionId)
  const [snapshot, setSnapshot] = React.useState(null)
  const [status, setStatus] = React.useState('loading')
  const generation = React.useRef(0)
  const busy = status === 'loading' || status === 'saving'

  async function refresh(write, failure = 'saveError') {
    const version = ++generation.current
    setStatus(write ? 'saving' : 'loading')
    let saved = false
    try {
      if (write) {
        await write()
        saved = true
        if (version !== generation.current) return
      }
      const [data, directory, visibility] = await Promise.all([
        client.load(),
        Promise.resolve().then(() => sessionId && models()?.directoryFor(sessionId).load()).catch(() => null),
        bridge.listProviderVisibility().catch(() => []),
      ])
      if (version !== generation.current) return
      setSnapshot({ data, directory, visibility })
      setStatus(saved ? 'saved' : '')
    } catch {
      if (version !== generation.current) return
      if (saved || !write) setSnapshot(null)
      setStatus(saved ? 'stale' : write ? failure : 'loadError')
    }
  }
  React.useEffect(() => {
    refresh()
    return () => { generation.current++ }
  }, [rpc, sessionId])

  const { data, directory, visibility } = snapshot || {}
  const providers = data && [...new Set([...data.accounts, ...data.rules, ...data.pools].map(item => item.provider))]
  return <div className="mdk-routing">
    <header className="mdk-line"><strong>{t('title')}</strong>
      <button type="button" disabled={busy} onClick={() => refresh()}>{t('refresh')}</button>
    </header>
    <small>{t('hint')}</small>
    {!sessionId && <p>{t('noSession')}</p>}
    {status && <div className="mdk-notice" role={busy || status === 'saved' ? 'status' : 'alert'}>
      {busy && <progress />} {t(status)}
    </div>}
    {data && <fieldset disabled={busy} aria-busy={busy}>
      {sessionId && <Overview t={t} data={data} directory={directory} />}
      {!data.accounts.length && <div className="mdk-box">{t('empty')}
        <button type="button" onClick={manage}>{t('manage')}</button>
      </div>}
      {sessionId && data.accounts.length > 0 && <>
        <Task key={data.targets.task} task={data.targets.task} source={data.taskSource} t={t}
          save={value => refresh(() => client.setTask(value))} />
        <small>{t('order')}</small>
      </>}
      {providers.map(provider => <Provider key={provider} provider={provider} data={data} t={t}
        visibility={visibility.find(v => v.provider === provider)}
        toggle={(name, hidden) => refresh(() => bridge.setProviderVisibility(name, hidden), 'visibilityError')}
        save={rule => refresh(() => client.setRoute(rule))} />)}
    </fieldset>}
  </div>
}

const styles = `
.mdk-panel { --edge:var(--dsw-alias-border-l2); --hover:var(--dsw-alias-interactive-bg-hover); display:flex; flex-direction:column; height:100%; min-height:0; background:var(--dsw-alias-bg-base); color:var(--dsw-alias-label-primary); font-size:14px; line-height:1.55 }
.mdk-nav, .mdk-line { display:flex; flex-wrap:wrap; gap:8px; align-items:center }
.mdk-nav { padding:calc(12px + var(--dsh-frame-top-clearance,0px)) 16px 12px calc(16px + var(--dsh-frame-leading-clearance,0px)); border-bottom:1px solid var(--edge) }
.mdk-body { flex:1; min-height:0; overflow:auto }
.mdk-routing { max-width:1000px; margin:auto; padding:16px 20px 48px; overflow-wrap:anywhere; font-variant-numeric:tabular-nums }
.mdk-routing *, .mdk-nav button { box-sizing:border-box; min-width:0 }
.mdk-nav button, .mdk-routing :is(button,input,select) { color:inherit; font:inherit; background:var(--dsw-alias-bg-base); border:1px solid var(--edge); border-radius:8px; padding:6px 10px; max-width:100% }
.mdk-nav button, .mdk-routing :is(button,summary,select) { cursor:pointer }
.mdk-nav button:disabled, .mdk-routing :is(button,input,select):disabled { opacity:.55; cursor:default }
.mdk-nav button[aria-pressed=true], .mdk-nav button:enabled:hover, .mdk-routing button:enabled:hover { background:var(--hover) }
.mdk-nav button[aria-pressed=true] { border-color:var(--dsw-alias-border-selected); font-weight:600 }
.mdk-routing small { display:block; color:var(--dsw-alias-label-secondary); font-size:13px }
.mdk-routing strong { font-weight:600 }
.mdk-routing header strong { font-size:18px }
.mdk-routing .mdk-line > strong:first-child { margin-inline-end:auto }
.mdk-routing fieldset, .mdk-box, .mdk-grid, .mdk-cards, .mdk-account { display:grid; gap:12px; margin:0; padding:0; border:0 }
.mdk-routing fieldset { margin-top:16px }
.mdk-box { border:1px solid var(--edge); border-radius:12px; padding:16px }
.mdk-grid { grid-template-columns:repeat(auto-fit,minmax(min(200px,100%),1fr)) }
.mdk-cards { grid-template-columns:repeat(auto-fit,minmax(min(360px,100%),1fr)) }
.mdk-account { padding:12px; border-radius:8px; background:var(--hover); align-content:start }
.mdk-stats { display:flex; flex-wrap:wrap; gap:8px 16px }
.mdk-routing :is(select,meter) { width:100%; display:block; margin:4px 0 }
.mdk-notice { position:sticky; top:0; background:var(--dsw-alias-bg-base); padding:8px 0 }
.mdk-routing [role=switch]::before { content:'○'; margin-inline-end:6px }
.mdk-routing [aria-checked=true]::before { content:'✓' }
`
