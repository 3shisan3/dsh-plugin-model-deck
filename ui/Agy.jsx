import React from 'react'

export function Agy({ rpc, t, sessionId, model, pill, locked }) {
  const [data, setData] = React.useState()
  const [busy, setBusy] = React.useState(false)
  const current = React.useRef()
  async function load(action) {
    const controller = new AbortController()
    current.current?.abort()
    current.current = controller
    const { signal } = controller
    setBusy(true)
    try {
      const args = sessionId ? { action, sessionId, model } : { action }
      const result = await rpc.call('/model-deck', 'agy', args, signal)
      if (!signal.aborted) setData(result?.ok ? result.value : null)
    } catch {
      if (!signal.aborted) setData(null)
    } finally {
      if (!signal.aborted) setBusy(false)
    }
  }
  React.useEffect(() => {
    load('status')
    const timer = pill && setInterval(() => {
      if (!document.hidden) load('status')
    }, 4000)
    return () => { clearInterval(timer); current.current?.abort() }
  }, [rpc, sessionId, model, pill])
  const last = data?.last
  const outcome = data?.running ? 'running' : last?.outcome
  const receipt = outcome && [t('agy_' + outcome), last?.model, last?.errorReason].filter(Boolean).join(' · ')
  if (pill) return receipt ? <span className='mdk-chat-status-text' data-model-deck-native-status='agy' title={String(last?.at ?? '')}>agy · {receipt}</span> : null
  const unknown = t('agyUnknown')
  return <section data-agy='' style={{ display:'flex', flexWrap:'wrap', gap:8, padding:10, alignItems:'center', overflowWrap:'anywhere', fontSize:'13px' }}>
    <strong>Antigravity CLI {data?.version} {model}</strong>
    <span role='status'>{!data ? data === null ? t('agyFailed') : '…' : [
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
