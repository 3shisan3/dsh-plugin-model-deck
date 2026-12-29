import { Agy } from './Agy.jsx'
import React from 'react'
import { normalizeNativeSnapshot } from './native-session.js'
import { providerNames } from './routing.js'
import { fetchSessionSource, quotaHint, sessionSourceState, sessionSourceValue } from './session-source.js'
import { useRawCurrentModel } from './use-model.js'

const PANE_KEY = 'model-deck-session-source'

// Root-menu summary row. Mounted only while the model menu's root pane is
// open, so it reads a fresh snapshot every time the menu is reopened.
export function SessionSourceRow({ sessionId, rpc, models, t, locked, openPane }) {
  const model = useRawCurrentModel(models, sessionId)
  const provider = model?.provider
  const [loaded, setLoaded] = React.useState(null)
  const [failed, setFailed] = React.useState(false)
  const [retryKey, setRetryKey] = React.useState(0)
  React.useEffect(() => {
    let alive = true
    const controller = new AbortController()
    setLoaded(null)
    setFailed(false)
    if (!sessionId || typeof rpc?.call !== 'function' || !provider || provider === 'deck-agy') {
      return () => { alive = false; controller.abort() }
    }
    fetchSessionSource({ rpc, sessionId, provider, signal: controller.signal }).then(result => {
      if (alive) setLoaded(result)
    }, () => { if (alive) setFailed(true) })
    return () => { alive = false; controller.abort() }
  }, [rpc, sessionId, provider, retryKey])
  const agy = provider === 'deck-agy' && sessionId
  if (!loaded && !agy) {
    if (!failed || !provider || !sessionId) return null
    return <button type="button" role="menuitem" className="mdk-source-summary mdk-source-summary-error"
      data-model-deck-source-retry="" disabled={locked === true} title={t('sourceRowLoadError')}
      onClick={() => setRetryKey(key => key + 1)}>
      <span className="mdk-source-summary-label">{t('sourceRowLabel')}</span>
      <span className="mdk-source-summary-value">{t('sourceRowRetry')}</span>
    </button>
  }
  const state = agy ? { visible: true } : sessionSourceState({ data: loaded.data, sessionId, model, native: loaded.native })
  if (!state.visible) return null
  const value = agy ? t('agySource') : sessionSourceValue(state, t)
  return <>
    <style>{sourceStyles}</style>
    <button type="button" role="menuitem" className="mdk-source-summary"
      data-model-menu-pane={PANE_KEY} disabled={locked === true}
      title={t('sourceTitle')}
      onClick={() => openPane?.({ key: PANE_KEY, title: t('sourceTitle') })}>
      <span className="mdk-source-summary-label">{t('sourceRowLabel')}</span>
      <span className="mdk-source-summary-value">{value}</span>
      <span className="mdk-source-chevron" aria-hidden="true">
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor"
          strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
      </span>
    </button>
  </>
}

function modelLabelOf(model) {
  if (!model?.provider || !model?.model) return ''
  const provider = model.provider === 'deck-codex' ? 'codex' : model.provider
  return `${providerNames.get(provider) || provider} / ${model.model}`
}

function focusableRows(root) {
  if (!root || typeof root.querySelectorAll !== 'function') return []
  return Array.from(root.querySelectorAll(
    'button[data-source-option]:not([disabled]), button[data-model-deck-source-action]:not([disabled]), button[data-model-deck-source-back]:not([disabled])',
  ))
}

export function SessionSourcePane({ sessionId, rpc, models, t, locked, dismiss, reportFailure }) {
  const model = useRawCurrentModel(models, sessionId)
  const provider = model?.provider
  const paneRef = React.useRef(null)
  const mounted = React.useRef(true)
  const pendingRef = React.useRef(false)
  const [loaded, setLoaded] = React.useState(null)
  const [status, setStatus] = React.useState('loading')
  const [pending, setPending] = React.useState(false)
  const [error, setError] = React.useState(null)
  const [reloadKey, setReloadKey] = React.useState(0)

  React.useEffect(() => () => { mounted.current = false }, [])

  React.useEffect(() => {
    let alive = true
    const controller = new AbortController()
    setLoaded(null)
    setStatus('loading')
    setError(null)
    if (!sessionId || typeof rpc?.call !== 'function' || !provider || provider === 'deck-agy') {
      return () => { alive = false; controller.abort() }
    }
    fetchSessionSource({ rpc, sessionId, provider, signal: controller.signal }).then(result => {
      if (!alive) return
      setLoaded(result)
      setStatus('ready')
    }, () => {
      if (alive) setStatus('error')
    })
    return () => { alive = false; controller.abort() }
  }, [rpc, sessionId, provider, reloadKey])

  const state = React.useMemo(() => {
    if (!loaded || !model?.provider || !model?.model) return null
    return sessionSourceState({ data: loaded.data, sessionId, model, native: loaded.native })
  }, [loaded, sessionId, model])

  const fail = React.useCallback(message => {
    if (mounted.current) setError(message)
    try { reportFailure?.(message) } catch {}
  }, [reportFailure])

  const finish = React.useCallback(() => {
    pendingRef.current = false
    if (mounted.current) setPending(false)
  }, [])

  const setNativeSnapshot = React.useCallback(next => {
    setLoaded(prev => prev ? { ...prev, native: next } : prev)
  }, [])

  async function setNativeMode(enabled) {
    const result = await rpc.call('/model-deck', 'native',
      { sessionId, provider: 'codex', action: 'set-mode', enabled })
    if (result?.ok !== true) throw new Error('native unavailable')
    const snapshot = normalizeNativeSnapshot(result.value, sessionId)
    if (snapshot.enabled !== enabled) throw new Error('native mode not confirmed')
    return snapshot
  }

  async function writeRoute(routeProvider, accountId) {
    const result = await rpc.call('/api', 'model-deck/set-route',
      { provider: routeProvider, scope: 'session', value: sessionId, accountId })
    if (result?.ok !== true || result.value?.ok !== true) throw new Error('route unavailable')
  }

  function rulesWithout(rules, routeProvider) {
    return (Array.isArray(rules) ? rules : []).filter(rule =>
      !(rule?.provider === routeProvider && rule?.scope === 'session' && rule?.value === sessionId))
  }

  async function reloadActual() {
    try {
      const fresh = await fetchSessionSource({ rpc, sessionId, provider })
      if (mounted.current) {
        setLoaded(fresh)
        setStatus('ready')
      }
      return true
    } catch {
      if (mounted.current) setStatus('error')
      return false
    }
  }

  async function commit(accountId) {
    if (!state || pendingRef.current || locked === true) return
    const routeProvider = state.routeProvider
    if (!routeProvider) return
    const wasNative = provider === 'codex' && loaded?.native?.enabled === true
    pendingRef.current = true
    setPending(true)
    setError(null)
    let nextNative = loaded?.native ?? null
    let nativeToggled = false
    let step = 'route'
    try {
      if (wasNative) {
        step = 'native'
        nextNative = await setNativeMode(false)
        nativeToggled = true
        if (mounted.current) setNativeSnapshot(nextNative)
        step = 'route'
      }
      await writeRoute(routeProvider, accountId)
    } catch {
      let rollbackOk = true
      if (nativeToggled) {
        try {
          nextNative = await setNativeMode(true)
          if (mounted.current) setNativeSnapshot(nextNative)
        } catch {
          rollbackOk = false
        }
      }
      const freshOk = await reloadActual()
      let message = step === 'native' ? t('sourceNativeDisableFailed') : t('sourceSaveFailed')
      if (nativeToggled) message += ' ' + t(rollbackOk ? 'sourceRestored' : 'sourceRollbackUncertain')
      if (!freshOk) message += ' ' + t('sourceReloadFailed')
      fail(message)
      finish()
      return
    }
    if (mounted.current) {
      const rules = rulesWithout(loaded.data.rules, routeProvider)
      if (accountId) rules.push({ provider: routeProvider, scope: 'session', value: sessionId, accountId })
      setLoaded(prev => prev ? { data: { ...prev.data, rules }, native: nextNative } : prev)
      finish()
    } else {
      pendingRef.current = false
    }
    try { dismiss?.() } catch {}
  }

  async function chooseNative() {
    if (!state || !state.nativeAvailable || blocked || pendingRef.current || locked === true) return
    const routeProvider = state.routeProvider
    const wasEnabled = loaded?.native?.enabled === true
    pendingRef.current = true
    setPending(true)
    setError(null)
    let nextNative = null
    try {
      nextNative = await setNativeMode(true)
    } catch {
      const freshOk = await reloadActual()
      fail(t('sourceNativeFailed') + (freshOk ? '' : ' ' + t('sourceReloadFailed')))
      finish()
      return
    }
    if (mounted.current) setNativeSnapshot(nextNative)
    try {
      await writeRoute(routeProvider, '')
    } catch {
      let rollbackOk = true
      if (!wasEnabled) {
        try {
          nextNative = await setNativeMode(false)
          if (mounted.current) setNativeSnapshot(nextNative)
        } catch {
          rollbackOk = false
        }
      }
      const freshOk = await reloadActual()
      let message = t('sourceNativeClearFailed')
      if (!wasEnabled) message += ' ' + t(rollbackOk ? 'sourceRestored' : 'sourceRollbackUncertain')
      if (!freshOk) message += ' ' + t('sourceReloadFailed')
      fail(message)
      finish()
      return
    }
    if (mounted.current) {
      const rules = rulesWithout(loaded.data.rules, routeProvider)
      setLoaded(prev => prev ? { data: { ...prev.data, rules }, native: nextNative } : prev)
      finish()
    } else {
      pendingRef.current = false
    }
    try { dismiss?.() } catch {}
  }

  function onKeyDown(event) {
    if (event.nativeEvent?.isComposing) return
    const rows = focusableRows(paneRef.current)
    if (!rows.length) return
    const active = typeof document !== 'undefined' && document.activeElement ? document.activeElement : null
    let index = rows.findIndex(row => row === event.target || row === active
      || (typeof row.contains === 'function' && event.target && row.contains(event.target)))
    if (event.key === 'Tab') {
      // DSH closes a detail pane on Tab; keep focus inside our controls instead.
      event.preventDefault()
      event.stopPropagation()
      const offset = event.shiftKey ? -1 : 1
      const next = index < 0 ? (event.shiftKey ? rows.length - 1 : 0) : (index + offset + rows.length) % rows.length
      try { rows[next].focus() } catch {}
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      event.stopPropagation()
      const offset = event.key === 'ArrowDown' ? 1 : -1
      const next = index < 0 ? 0 : (index + offset + rows.length) % rows.length
      try { rows[next].focus() } catch {}
    }
  }

  const ready = status === 'ready' && state
  const preflight = loaded?.native?.preflight
  const blocked = preflight?.ready === false
  const modelLabel = modelLabelOf(model)
  const autoFocusKey = !ready ? null
    : state.selection === 'native' ? 'native'
      : state.selection === 'locked' ? `account:${state.lockedAccountId}`
        : 'auto'
  const busy = pending || locked === true

  if (provider === 'deck-agy' && sessionId) return <div ref={paneRef} className='mdk-source-pane' tabIndex={-1} onKeyDown={onKeyDown}>
    <style>{sourceStyles}</style>
    <Agy key={JSON.stringify([sessionId, model.model])} {...{ sessionId, rpc, t, locked }} model={model.model} />
    <button type='button' data-model-deck-source-back='' onClick={() => dismiss?.()}>{t('sourceBack')}</button>
  </div>
  return <div ref={paneRef} className="mdk-source-pane" tabIndex={-1} autoFocus onKeyDown={onKeyDown}>
    <style>{sourceStyles}</style>
    <div className="mdk-source-head">
      <div className="mdk-source-title">
        {modelLabel ? t('sourceCurrentModel', { model: modelLabel }) : t('sourceRowLabel')}
      </div>
      <div className="mdk-source-note">{t('sourceScopeNote')}</div>
    </div>
    {status === 'loading' && <div className="mdk-source-status" role="status">{t('sourceLoading')}</div>}
    {status === 'error' && <div className="mdk-source-alert" role="alert">
      <span>{t('sourceLoadError')}</span>{' '}
      <button type="button" className="mdk-source-link" data-model-deck-source-action="retry"
        disabled={pending} onClick={() => setReloadKey(key => key + 1)}>{t('retry')}</button>
    </div>}
    {status === 'ready' && !state && <div className="mdk-source-status" role="status">{t('sourceNoModel')}</div>}
    {ready && <>
      {state.lockedStale && <p className="mdk-source-warning" role="status">{t('sourceStale')}</p>}
      {error && <p className="mdk-source-alert" role="alert">{error}</p>}
      <button type="button" role="menuitemradio" className="mdk-source-option"
        data-source-option="auto" aria-checked={state.selection === 'auto'}
        disabled={busy} autoFocus={autoFocusKey === 'auto'} onClick={() => { void commit('') }}>
        <span className="mdk-source-check" aria-hidden="true">{state.selection === 'auto' ? '✓' : ''}</span>
        <span className="mdk-source-option-copy">
          <span className="mdk-source-option-label">{t('sourceAuto')}</span>
          <span className="mdk-source-option-hint">{t('sourceAutoHint')}</span>
        </span>
      </button>
      {state.accounts.map(account => {
        const checked = state.selection === 'locked' && state.lockedAccountId === account.id
        const hint = quotaHint(account)
        return <button type="button" role="menuitemradio" className="mdk-source-option"
          key={account.id} data-source-option={`account:${account.id}`} aria-checked={checked}
          disabled={busy} autoFocus={autoFocusKey === `account:${account.id}`}
          onClick={() => { void commit(account.id) }}>
          <span className="mdk-source-check" aria-hidden="true">{checked ? '✓' : ''}</span>
          <span className="mdk-source-option-copy">
            <span className="mdk-source-option-label">{account.label || t('sourceAccountGone')}</span>
            {hint && <span className="mdk-source-option-hint">{hint}</span>}
          </span>
        </button>
      })}
      {state.nativeAvailable && <button type="button" role="menuitemradio" className="mdk-source-option"
        data-source-option="native" aria-checked={state.selection === 'native'}
        disabled={busy || blocked} autoFocus={autoFocusKey === 'native'} onClick={() => { void chooseNative() }}>
        <span className="mdk-source-check" aria-hidden="true">{state.selection === 'native' ? '✓' : ''}</span>
        <span className="mdk-source-option-copy">
          <span className="mdk-source-option-label">{t('sourceNative')}</span>
          <span className="mdk-source-option-hint">{blocked ? t('sourceNativeBlocked') : preflight?.ready === true ? t('sourceNativeCandidate') : t('sourceNativeUnknown')}
            {' '}{blocked && typeof preflight.reason === 'string' ? preflight.reason : t('sourceNativeHint')}</span>
        </span>
      </button>}
    </>}
    <hr className="mdk-source-divider" />
    <button type="button" className="mdk-source-back" data-model-deck-source-back=""
      onClick={() => { try { dismiss?.() } catch {} }}>
      {t('sourceBack')}
    </button>
  </div>
}

const sourceStyles = `
.mdk-source-summary { box-sizing:border-box; display:flex; align-items:center; gap:6px; width:100%; min-width:100%; height:34px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:20px; text-align:left; cursor:pointer }
.mdk-source-summary:hover:not(:disabled), .mdk-source-summary:focus-visible { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-source-summary:disabled { color:var(--dsw-alias-label-dimmed); cursor:default }
.mdk-source-summary-label { flex:0 0 auto; white-space:nowrap }
.mdk-source-summary-value { flex:1 1 auto; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; text-align:right; color:var(--dsw-alias-label-tertiary) }
.mdk-source-summary-error .mdk-source-summary-value { color:var(--dsw-alias-state-warn-label) }
.mdk-source-chevron { display:inline-flex; align-items:center; flex:none; color:var(--dsw-alias-label-tertiary) }
.mdk-source-pane { display:flex; flex-direction:column; gap:2px; min-width:0; outline:none }
.mdk-source-head { display:grid; gap:2px; padding:4px 8px 6px }
.mdk-source-title { color:var(--dsw-alias-label-primary); font-size:13px; line-height:18px; overflow-wrap:anywhere }
.mdk-source-note { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-option { box-sizing:border-box; display:flex; align-items:flex-start; gap:6px; width:100%; min-width:100%; padding:6px 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-primary); font:inherit; font-size:13px; line-height:18px; text-align:left; cursor:pointer }
.mdk-source-option:hover:not(:disabled), .mdk-source-option:focus-visible { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-source-option:disabled { color:var(--dsw-alias-label-dimmed); cursor:default }
.mdk-source-option-copy { display:flex; flex:1; flex-direction:column; gap:2px; min-width:0 }
.mdk-source-option-label { overflow-wrap:anywhere }
.mdk-source-option-hint { color:var(--dsw-alias-label-secondary); font-size:12px; line-height:16px; overflow-wrap:anywhere }
.mdk-source-check { flex:0 0 14px; width:14px; color:var(--dsw-alias-label-primary); text-align:center }
.mdk-source-warning { margin:0; padding:4px 8px; color:var(--dsw-alias-state-warn-label); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-alert { margin:0; padding:4px 8px; color:var(--dsw-alias-state-error-primary); font-size:12px; line-height:17px; overflow-wrap:anywhere }
.mdk-source-status { padding:4px 8px; color:var(--dsw-alias-label-secondary); font-size:12px; line-height:17px }
.mdk-source-link { padding:0; border:0; background:transparent; color:var(--dsw-alias-state-business-primary); font:inherit; text-decoration:underline; cursor:pointer }
.mdk-source-link:disabled { opacity:.6; cursor:default }
.mdk-source-divider { height:1px; margin:4px 0; border:0; background:var(--dsw-alias-border-l1,var(--dsw-alias-border-l2)) }
.mdk-source-back { box-sizing:border-box; display:flex; align-items:center; justify-content:center; gap:6px; width:100%; height:32px; padding:0 8px; border:0; border-radius:var(--dsw-radius-md); outline:none; background:transparent; color:var(--dsw-alias-label-secondary); font:inherit; font-size:13px; cursor:pointer }
.mdk-source-back:hover, .mdk-source-back:focus-visible { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-primary) }
`
