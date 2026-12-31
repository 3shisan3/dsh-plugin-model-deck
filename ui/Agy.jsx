import React from 'react'
import { catalogReady, recentPage, rememberPage, nativeSelection, restoreSelection } from './agy-selection.js'
import { AgyOar, agyRowStyles } from './AgyOar.jsx'
import { useManagerDialog } from '../vendor/subscriptions/lib/client/ProviderAccountManager.js'
import { visibilityStyles as styles } from '../vendor/subscriptions/lib/client/provider-visibility.js'
import { dialogLayout } from '../vendor/subscriptions/lib/client/provider-settings-styles.js'

function snapshot(old, next) {
  if (!next) return old ? { ...old, stale:true } : null
  if (next.reason === "identity_unknown") return { reason:next.reason, models:[], oarModels:[] }
  if (next.signedOut || next.login === '未登录' || next.reason === '未登录') {
    return { ...next, login:'未登录', email:'', quota:'', models:[], oarModels:[] }
  }
  if (next.stale && !next.email && next.models?.length) return next
  if (!old || !next.stale || next.identityChanged || (next.email && next.email !== old.email)) return next
  const merged = { ...old }
  for (const [key, value] of Object.entries(next)) if (value !== undefined) merged[key] = value
  return { ...merged, email:next.email || old.email, login:next.login || old.login,
    quota:next.quota || old.quota, models:next.models?.length ? next.models : old.models,
    oarModels:next.oarModels?.length ? next.oarModels : old.oarModels }
}

const SCAN_POLL_MS = 1500
const SCAN_MAX_MS = 90_000

function warning(t) {
  return t('language') === 'en' ? 'Refresh incomplete; values may be outdated' : '刷新未完成，部分数据可能为旧值'
}

function useAgy({ rpc, sessionId, model, pill, page }) {
  const scope = React.useMemo(() => ({}), [rpc, sessionId, model, page])
  const [state, setState] = React.useState(() => ({ scope, data:page && !recentPage(rpc)?.pending ? recentPage(rpc)?.data : undefined }))
  const data = state.scope === scope ? state.data : undefined
  function update(next) {
    if (page) rememberPage(rpc, next)
    setState(prev => ({ scope, data:snapshot(prev.scope === scope ? prev.data : undefined, next) }))
  }
  const [busy, setBusy] = React.useState(false)
  const current = React.useRef()
  const scanStart = React.useRef()
  const scanTimer = React.useRef()
  const alive = React.useRef(false)
  const [saveFailed, setSaveFailed] = React.useState(false)
  function clearScanTimer() {
    if (scanTimer.current !== undefined) { clearTimeout(scanTimer.current); scanTimer.current = undefined }
  }
  function stopScan() {
    clearScanTimer()
    scanStart.current = undefined
  }
  function scheduleScan() {
    clearScanTimer()
    const started = scanStart.current ?? (scanStart.current = Date.now())
    if (Date.now() - started >= SCAN_MAX_MS) return
    scanTimer.current = setTimeout(() => {
      scanTimer.current = undefined
      if (alive.current && !current.current) load('status')
    }, SCAN_POLL_MS)
  }
  async function load(action, changes) {
    const saving = action === "set-visibility"
    if (action !== 'status') stopScan()
    setSaveFailed(false)
    const controller = new AbortController()
    current.current?.abort()
    current.current = controller
    const { signal } = controller
    if (page && saving && recentPage(rpc)) recentPage(rpc).pending = true
    setBusy(!(page && action === "status"))
    try {
      const args = sessionId ? { action, sessionId, model } : { action }
      if (saving) Object.assign(args, changes)
      const result = await rpc.call('/model-deck', 'agy', args, signal)
      const value = result?.value
      if (!result?.ok || !value || typeof value !== 'object') throw new Error()
      if ((saving || action === 'refresh') && !Array.isArray(value.models) && !value.stale &&
          !value.signedOut && !value.identityChanged && !value.email && value.login !== '未登录' && value.reason !== '未登录') throw new Error()
      if (!signal.aborted) {
        update(value)
        if (action === 'status') {
          if (value.scanning === true) scheduleScan()
          else stopScan()
        }
      }
    } catch {
      if (!signal.aborted) {
        if (saving || action === "refresh") setSaveFailed(action)
        if (page) rememberPage(rpc, null)
        if (page && action === "status") setState({ scope, data:null })
        else if (!saving) update(null)
        if (action === 'status' && scanStart.current !== undefined) scheduleScan()
        else if (action === 'status') stopScan()
      }
    } finally {
      if (!signal.aborted) {
        current.current = undefined
        setBusy(false)
      }
    }
  }
  React.useEffect(() => {
    alive.current = true
    load('status')
    const timer = (pill || sessionId) && setInterval(() => {
      if (!document.hidden && !current.current) load('status')
    }, 2000)
    return () => { alive.current = false; clearInterval(timer); stopScan(); current.current?.abort() }
  }, [rpc, sessionId, model, pill])
  return { data, busy, load, saveFailed }
}

export const agyScanningText = en => en ? 'Updating…' : '更新中…'
export const agyVisibilityHint = en => en
  ? 'Show models checked in Manage in main chats only; subagents are unaffected.'
  : '将「管理」中勾选的模型接入主会话，不影响子智能体。'

export function useAgyPage(rpc, t) {
  const { data, busy, load, saveFailed } = useAgy({ rpc, page:true })
  const en = t('language') === 'en'
  const rows = (typeof data?.quota === 'string' ? data.quota : '').split('\n').flatMap(line => {
    const match = /^(.+) 剩余 (\d+(?:\.\d+)?)%(?: · 重置 (.+))?$/.exec(line.trim())
    if (!match || +match[2] > 100) return []
    const [, name, remaining, reset] = match
    const date = reset && !isNaN(Date.parse(reset)) ? new Date(reset).toLocaleString(en ? 'en' : 'zh') : reset
    return [{ name, remaining: Number(remaining), date }]
  })
  const scanning = data?.scanning === true ? agyScanningText(en) : null
  const ready = catalogReady(data)
  const unknown = data?.reason === "identity_unknown"
  const changed = data?.reason === "identity_changed"
  const loading = (!!scanning && !ready) || data === undefined
  const note = unknown ? (en ? "Account not verified. Refresh to retry." : "账号身份未确认，请刷新重试。")
    : changed ? (en ? "Account changed. Refresh to reload models." : "账号已切换，请更新模型列表。")
    : !ready && !loading ? (en ? "No verified model catalog" : "暂无已验证的模型目录") : null
  const status = (unknown || changed) ? note : saveFailed === 'refresh' ? t('agyFailed')
    : scanning ? (data.email ? (en ? 'Checking models and quota' : '正在读取模型和额度') : (en ? 'Checking account' : '正在读取账号'))
    : !data ? data === null ? t('agyFailed') : '…' : [
    data.stale && warning(t),
    data.available ? t('agyAvailable') : t('agyGuide'), data.reason === 'no_models' ? (en ? 'No models returned' : '未读取到模型') : data.reason,
    data.login && (en && data.login === '已登录' ? 'Signed in' : data.login),
    !rows.length && `${t('agyQuota')}: ${t('agyUnknown')}`,
  ].filter(Boolean).join(' · ')
  const email = typeof data?.email === "string" ? data.email.trim() : ""
  const connected = !!email || data?.login === "已登录" || rows.length > 0
  const models = React.useMemo(() => restoreSelection(data), [data])
  const on = data?.mainEnabled === true
  const save = hidden => ready && !busy && load('set-visibility', { hidden })
  const toggle = () => ready && !busy && load('set-visibility', { mainEnabled: !on, hidden: models.filter(m => m.hidden).map(m => m.id) })
  const accessLabel = en ? 'Main chat access' : '主会话接入'
  const hint = !ready ? note || (en ? 'Loading models. Please wait.' : '正在加载模型，请稍候。')
    : busy ? (en ? 'Updating. Please wait.' : '正在更新，请稍候。') : agyVisibilityHint(en)
  const headerExtra = <button type="button" data-agy-refresh="" style={styles.switch} disabled={busy}
    onClick={() => load("refresh")}>{en ? "Refresh" : "更新"}</button>
  const visibility = t => <div className="dsh-subscription-provider-visibility" data-agy-visibility="" style={agyRowStyles.row}>
    <div style={{...agyRowStyles.bar, flexWrap:'wrap'}}>
      <span style={agyRowStyles.label}>{accessLabel}</span>
      <button type="button" data-agy-toggle="" role="switch" aria-checked={on} aria-label={accessLabel}
        title={hint} disabled={busy || !ready} onClick={toggle}
        style={{display:'inline-flex', alignItems:'center', gap:6, padding:'6px 0', border:0, background:'transparent',
          color:'inherit', fontSize:12, whiteSpace:'nowrap', cursor:busy || !ready ? 'not-allowed' : 'pointer'}}>
        <span aria-hidden="true" style={{width:36, height:20, borderRadius:99, padding:3,
          boxSizing:'border-box', background:on ? 'var(--dsw-alias-accent, #1769c2)' : 'var(--dsw-alias-label-secondary, GrayText)'}}>
          <span style={{display:'block', width:14, height:14, borderRadius:'50%', background:on ? '#fff' : 'Canvas',
            transform:`translateX(${on ? 16 : 0}px)`, transition:'transform 150ms'}} />
        </span>
        {en ? (on ? 'On' : 'Off') : (on ? '已开启' : '已关闭')}
      </button>
      <span style={agyRowStyles.hint}>{hint}</span>
    </div>
    {saveFailed === 'set-visibility' && <span role="alert" style={styles.error}>{en ? 'Could not save model visibility. Please retry.' : '无法保存模型显示设置，请重试。'}</span>}
  </div>
  const editor = (onClose, t) => <AgyModels {...{ models, en, busy:busy || !ready, saveFailed, save, onClose, t, note }} />
  const oar = <AgyOar key={email} email={email} cache={recentPage} note={note} rpc={rpc} models={nativeSelection(models, data?.oarModels)} en={en} loading={loading} failed={data === null} />
  return { editor, visibility, oar, headerExtra, scanning, en, email, connected, status, rows, busy, version: data?.version }
}

function AgyModels({ models, en, busy, saveFailed, save, onClose, t, note }) {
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
      <p>{en ? "Checked models are available to subagents. For main chats, turn on Main chat access on the Antigravity CLI card."
        : "勾选的模型供子智能体使用。如需在主会话中使用，请打开 Antigravity CLI 卡片上的「主会话接入」开关。"}</p>
      <strong>{en ? "Models" : "模型列表"} · {models.length-hidden.length}/{models.length}</strong>
    {saveFailed === "set-visibility" && <div role="alert">{en ? "Could not save visibility. Retry or refresh." : "模型显隐保存失败，请重试或刷新。"}</div>}
    {note && <small>{note}</small>}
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
      data.available ? t('agyAvailable') : t('agyGuide'), data.reason === "identity_unknown" ? unknown : data.reason,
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
