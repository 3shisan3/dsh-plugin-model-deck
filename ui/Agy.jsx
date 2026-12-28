import React from 'react'
import { useManagerDialog } from '../vendor/subscriptions/lib/client/ProviderAccountManager.js'
import { visibilityStyles as styles } from '../vendor/subscriptions/lib/client/provider-visibility.js'
import { dialogLayout } from '../vendor/subscriptions/lib/client/provider-settings-styles.js'

function snapshot(old, next) {
  if (!next) return old ? { ...old, stale:true } : null
  if (next.signedOut || next.login === '未登录' || next.reason === '未登录') {
    return { ...next, login:'未登录', email:'', quota:'', models:[] }
  }
  if (!old || !next.stale || next.identityChanged || (next.email && next.email !== old.email)) return next
  return { ...next, email:next.email || old.email, login:next.login || old.login,
    quota:next.quota || old.quota, models:next.models?.length ? next.models : old.models }
}

function warning(t) {
  return t('language') === 'en' ? 'Refresh incomplete; values may be outdated' : '刷新未完成，部分数据可能为旧值'
}

function useAgy({ rpc, sessionId, model, pill }) {
  const scope = React.useMemo(() => ({}), [sessionId, model])
  const [state, setState] = React.useState({})
  const data = state.scope === scope ? state.data : undefined
  function update(next) {
    setState(prev => ({ scope, data:snapshot(prev.scope === scope ? prev.data : undefined, next) }))
  }
  const [busy, setBusy] = React.useState(false)
  const current = React.useRef()
  const [saveFailed, setSaveFailed] = React.useState(false)
  async function load(action, hidden) {
    const saving = action === "set-visibility"
    setSaveFailed(false)
    const controller = new AbortController()
    current.current?.abort()
    current.current = controller
    const { signal } = controller
    setBusy(true)
    try {
      const args = sessionId ? { action, sessionId, model } : { action }
      if (saving) args.hidden = hidden
      const result = await rpc.call('/model-deck', 'agy', args, signal)
      const value = result?.value
      if (!result?.ok || !value || typeof value !== 'object') throw new Error()
      if ((saving || action === 'refresh') && !Array.isArray(value.models) && !value.stale &&
          !value.signedOut && !value.identityChanged && !value.email && value.login !== '未登录' && value.reason !== '未登录') throw new Error()
      if (!signal.aborted) update(value)
    } catch {
      if (!signal.aborted) {
        if (saving || action === "refresh") setSaveFailed(action)
        if (!saving) update(null)
      }
    } finally {
      if (!signal.aborted) {
        current.current = undefined
        setBusy(false)
      }
    }
  }
  React.useEffect(() => {
    load('status')
    const timer = (pill || sessionId) && setInterval(() => {
      if (!document.hidden && !current.current) load('status')
    }, 2000)
    return () => { clearInterval(timer); current.current?.abort() }
  }, [rpc, sessionId, model, pill])
  return { data, busy, load, saveFailed }
}

export function useAgyPage(rpc, t) {
  const { data, busy, load, saveFailed } = useAgy({ rpc })
  const en = t('language') === 'en'
  const rows = (typeof data?.quota === 'string' ? data.quota : '').split('\n').flatMap(line => {
    const match = /^(.+) 剩余 (\d+(?:\.\d+)?)%(?: · 重置 (.+))?$/.exec(line.trim())
    if (!match || +match[2] > 100) return []
    const [, name, remaining, reset] = match
    const date = reset && !isNaN(Date.parse(reset)) ? new Date(reset).toLocaleString(en ? 'en' : 'zh') : reset
    return [{ name, remaining: Number(remaining), date }]
  })
  const status = !data ? data === null ? t('agyFailed') : '…' : [
    data.stale && warning(t),
    data.available ? t('agyAvailable') : t('agyGuide'), data.reason,
    data.login && (en && data.login === '已登录' ? 'Signed in' : data.login),
    !rows.length && `${t('agyQuota')}: ${t('agyUnknown')}`,
  ].filter(Boolean).join(' · ')
  const email = typeof data?.email === "string" ? data.email.trim() : ""
  const connected = !!email || data?.login === "已登录" || rows.length > 0
  const models = data?.models ?? []
  const ids = models.map(m => m.id)
  const visible = models.filter(m => !m.hidden).map(m => m.id)
  const on = visible.length > 0
  const key = "model-deck.agy.visible:" + email
  const save = hidden => load("set-visibility", hidden)
  function toggle() {
    if (on) {
      try { localStorage.setItem(key, JSON.stringify(visible)) }
      catch { if (visible.length !== ids.length) return setStorageError(true) }
      setStorageError(false)
      return save(ids)
    }
    let previous
    try { previous = JSON.parse(localStorage.getItem(key)) } catch {}
    if (Array.isArray(previous) && previous.length) {
      if (!ids.some(id => previous.includes(id))) return setStorageError(true)
      setStorageError(false)
      return save(ids.filter(id => !previous.includes(id)))
    }
    setStorageError(false)
    return save([])
  }
  const [storageError, setStorageError] = React.useState(false)
  const visibility = t => <div className="dsh-subscription-provider-visibility" style={styles.row}>
    <div style={styles.bar}>
      <span style={styles.label}>{t("modelSelectorVisibility")}</span>
      <button type="button" data-agy-refresh="" style={styles.switch} disabled={busy} onClick={() => load("refresh")}>{t("catalogUpdate")}</button>
      <button type="button" data-agy-toggle="" role="switch" aria-checked={on} aria-label={t("modelSelectorVisibility")}
        style={{...styles.switch, ...(on && styles.switchOn)}} disabled={busy || !ids.length} onClick={toggle}>
        {t(on ? "modelSelectorVisibilityOn" : "modelSelectorVisibilityOff")}
      </button>
    </div>
    {storageError && <span role="alert">{en ? "Select models in Manage." : "请在管理中选择模型。"}</span>}
    {saveFailed && <span role="alert">{t(saveFailed === "refresh" ? "catalogError" : "modelSelectorVisibilityToggleFailed")}</span>}
  </div>
  const editor = (onClose, t) => <AgyModels {...{ models, en, busy, saveFailed, save, onClose, t }} />
  return { editor, visibility, en, email, connected, status, rows, busy, version: data?.version }
}

function AgyModels({ models, en, busy, saveFailed, save, onClose, t }) {
  const { dialog } = useManagerDialog()
  const title = React.useId()
  const [query, setQuery] = React.useState("")
  const hidden = models.filter(m => m.hidden).map(m => m.id)
  const matches = models.filter(m => `${m.label} ${m.id}`.toLowerCase().includes(query.trim().toLowerCase()))
  const search = en ? "Search models" : "搜索模型"
  return <dialog ref={dialog} className="dsh-subscription-manager" aria-labelledby={title} onClose={onClose}
    style={{width:900, maxWidth:"calc(100vw - 32px)", maxHeight:"calc(100dvh - 32px)", overflow:"auto"}}>
    <div data-agy-models="" style={{...dialogLayout.stack, padding:20}}>
      <header style={{...dialogLayout.actions, justifyContent:"space-between"}}>
        <h2 id={title} style={{margin:0}}>{t("accountsTitle", {provider:"Antigravity CLI"})}</h2>
        <button type="button" autoFocus onClick={onClose}>{t("imageClose")}</button>
      </header>
      <strong>{en ? "Models" : "模型列表"} · {models.length-hidden.length}/{models.length}</strong>
    {saveFailed === "set-visibility" && <div role="alert">{en ? "Could not save visibility. Retry or refresh." : "模型显隐保存失败，请重试或刷新。"}</div>}
    {!models.length ? <small>{en ? "No models available" : "暂无可用模型"}</small> : <>
      <div style={{display:"flex", gap:6, flexWrap:"wrap"}}>
        <input data-agy-search="" type="search" aria-label={search} placeholder={search} value={query} onChange={e => setQuery(e.target.value)} />
        <button type="button" disabled={busy || !hidden.length} onClick={() => save([])}>{en ? "Show all" : "恢复全部"}</button>
        <button type="button" disabled={busy || hidden.length === models.length} onClick={() => save(models.map(m => m.id))}>{en ? "Hide all" : "全部隐藏"}</button>
      </div>
      {!matches.length && <small>{en ? "No matching models" : "没有匹配的模型"}</small>}
      {matches.map(({id, label, hidden: off, efforts}) => <label key={id} style={{display:"flex", gap:8, alignItems:"center"}}>
        <input type="checkbox" role="switch" checked={!off} disabled={busy} aria-label={label}
          onChange={() => save(off ? hidden.filter(key => key !== id) : [...hidden, id])} />
        <span className="dsh-subscription-model-name">{label}
          <span className="dsh-subscription-model-id">ID: {id}</span>
          {!!efforts?.length && <small>{en ? "Reasoning: " : "推理档位："}{efforts.join(" · ")}</small>}
        </span>
      </label>)}
    </>}
    </div>
  </dialog>
}

export function Agy({ rpc, t, sessionId, model, pill, locked }) {
  const { data, busy, load } = useAgy({ rpc, sessionId, model, pill })
  const last = data?.last
  const outcome = data?.running ? 'running' : last?.outcome
  const phase = data?.running && ["connecting","generating","tool","approval","blocked","delegating","responding"].includes(last?.phase) && last.phase
  const count = last?.toolCount
  const receipt = outcome && [t(phase ? 'agyPhase_' + phase : 'agy_' + outcome),
    Number.isSafeInteger(count) && count >= 0 && `${t('agyToolCount')}: ${count}`,
    last?.model, last?.errorReason].filter(Boolean).join(' · ')
  if (pill) return receipt ? <span className='mdk-chat-status-text' data-model-deck-native-status='agy' title={String(last?.at ?? '')}>agy · {receipt}{data?.stale && ` · ${warning(t)}`}</span> : null
  const unknown = t('agyUnknown')
  return <section data-agy='' style={{ display:'flex', flexWrap:'wrap', gap:8, padding:10, alignItems:'center', overflowWrap:'anywhere', fontSize:'13px' }}>
    <strong>Antigravity CLI {data?.version} {model}</strong>
    <span role='status'>{!data ? data === null ? t('agyFailed') : '…' : [
      data.stale && warning(t),
      data.available ? t('agyAvailable') : t('agyGuide'), data.reason,
      t('agyLogin') + ': ' + (data.login === '已登录' && t('language') === 'en' ? 'Signed in' : data.login || unknown), !data.quota && t('agyQuota') + ': ' + unknown,
      data.models?.length ? t('agyModels') + ': ' + data.models.length : null,
      sessionId && t(data.bound ? 'agyBound' : 'agyNew'), sessionId && receipt,
    ].filter(Boolean).join(' · ')}</span>
    {data?.quota && <div style={{ width:'100%', display:'grid', gap:5, gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,225px),1fr))' }}>
      {data.quota.split('\n').map((line, index) => {
        const match = /^(.+) 剩余 (\d+(?:\.\d+)?)%(?: · 重置 (.+))?$/.exec(line)
        if (!match || +match[2] > 100) return <span key={index}>{line}</span>
        const [, name, percent, reset] = match
        const en = t('language') === 'en'
        return <div key={index}>{name} · {en ? 'Remaining' : '剩余'} {percent}%
          <progress aria-label={name} style={{ width:'100%', display:'block', height:6 }} max={100} value={percent} />
          {reset && <small>{en ? 'Resets' : '重置'} {isNaN(Date.parse(reset)) ? reset : new Date(reset).toLocaleString(en ? 'en' : 'zh')}</small>}
        </div>
      })}
    </div>}
    {sessionId && <div>{t('agyBoundary')}</div>}
    <button type='button' data-model-deck-source-action='refresh' disabled={busy} onClick={() => load('refresh')}>{t('agyRefresh')}</button>
    {sessionId && <button type='button' data-model-deck-source-action='reset' disabled={locked || busy || !model || !data?.bound || data.running}
      onClick={() => { if (window.confirm(t('agyConfirm'))) load('reset') }}>{t('agyReset')}</button>}
  </section>
}
