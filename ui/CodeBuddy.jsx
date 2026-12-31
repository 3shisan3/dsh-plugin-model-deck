import React from 'react'
import { queryStatus, queryIdentity, openTerminal, regionRows, saveModel } from './codebuddy-status.js'

const line = { display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }

function DefaultModel({ rpc, en, row, busy, setBusy, onSaved }) {
  const { model, models, label } = row
  const [choice, select] = React.useState(models.includes(model) ? model : '')
  const [failed, fail] = React.useState(false)
  async function save() {
    fail(false)
    setBusy(true)
    if (await saveModel(rpc, row, choice)) onSaved(choice)
    else fail(true)
    setBusy(false)
  }
  return <>
    <label style={{ minWidth: 0, maxWidth: '100%' }}>{en ? 'Default model' : '默认模型'} <select aria-label={`${label} · ${en ? 'Default model' : '默认模型'}`}
      style={{ maxWidth: 'min(180px, 100%)', font: 'inherit', colorScheme: 'inherit' }} value={choice} disabled={busy} onChange={e => { fail(false); select(e.target.value) }}>
      {!choice && <option disabled value="">{en ? 'Select' : '请选择'}</option>}
      {models.map(m => <option key={m} value={m}>{m}</option>)}
    </select></label>
    <button style={{ font: 'inherit', maxWidth: '100%', colorScheme: 'inherit' }} type="button" disabled={busy || !choice || choice === model} onClick={save}>{en ? 'Save' : '保存'}</button>
    {failed && <span role="alert">{en ? 'Save failed. Refresh and retry.' : '保存失败，请刷新后重试。'}</span>}
  </>
}

export function useCodeBuddyPage(rpc, en) {
  const [rows, setRows] = React.useState()
  const [revision, refresh] = React.useReducer(n => n + 1, 0)
  const [opening, setOpening] = React.useState(false)
  const [opened, setOpened] = React.useState()
  const [loading, load] = React.useState(false)
  const [failed, fail] = React.useState(false)
  React.useEffect(() => {
    const controller = new AbortController()
    load(true)
    setOpened(undefined)
    queryStatus(rpc, controller.signal).then(result => {
      if (controller.signal.aborted) return
      if (result) setRows(result)
      fail(!result)
      load(false)
    })
    return () => controller.abort()
  }, [rpc, revision])

  async function launch(region) {
    setOpening(true)
    setOpened(undefined)
    setOpened(await openTerminal(rpc, region))
    setOpening(false)
  }

  const login = en ? 'Open login terminal' : '打开登录终端'

  const regions = regionRows(rows, en)
  if (!regions.length) return null
  const busy = opening || loading
  return {
    connected: regions.some(row => row.connected),
    render: ({ handle, styles, usageBarColor, cardRef }) => (
      <section key="deck-codebuddy" ref={cardRef} tabIndex={-1} data-provider-id="deck-codebuddy" data-subscription-provider="deck-codebuddy"
        className="dsh-subscription-settings-card dsh-subscription-provider-card" style={{ ...styles.card, minWidth: 0, overflowWrap: "anywhere" }}>
        <div className="dsh-subscription-provider-header">
          <div className="dsh-subscription-provider-identity">
            <div style={{ ...styles.cardHeader, flexWrap: "wrap" }}><span aria-hidden="true" style={{ ...styles.dot, background: regions.some(r => r.connected) ? usageBarColor(0) : usageBarColor(NaN) }} />{handle}</div>
            <p role="status" style={styles.statusLine}>{failed
              ? (en ? "Refresh failed · Previous data" : "刷新失败 · 显示上次数据")
              : (en ? "Local accounts · Online credits on open or refresh" : "本地账号 · 打开或刷新时在线查询积分")}</p>
          </div>
          <button type="button" disabled={busy} onClick={() => { load(true); refresh() }}>{loading ? "…" : en ? "Refresh" : "刷新"}</button>
        </div>
        {regions.map(row => <Region ready={!loading && !failed} revision={revision} key={row.region} usageBarColor={usageBarColor} {...{ row, rpc, styles, en, busy, login }} setBusy={setOpening}
          launch={() => launch(row.region)} onSaved={model => setRows(list => list.map(item => item.region === row.region ? { ...item, model } : item))} />)}
        {opened === true && <div role="status">{en ? 'Terminal launch requested. Authorization is not confirmed. Run /login in the terminal or follow its prompts, then refresh here.' : '仅已请求打开终端，不代表授权成功。请在终端输入 /login 或按提示完成登录，再回到这里刷新。'}</div>}
        {opened === false && <div role="alert">{en ? 'Could not open the terminal.' : '无法打开登录终端。'}</div>}
      </section>
    ),
  }
}

function ExpandedName({ rpc, region, fallback }) {
  const [name, setName] = React.useState(null)
  React.useEffect(() => {
    const controller = new AbortController()
    queryIdentity(rpc, region, controller.signal).then(value => {
      if (!controller.signal.aborted) setName(value)
    })
    return () => controller.abort()
  }, [rpc, region])
  return name ?? fallback
}

function Region({ ready, revision, usageBarColor, row, rpc, styles, en, busy, login, setBusy, launch, onSaved }) {
  const [open, toggle] = React.useReducer(value => !value, false)
  const id = React.useId()
  const group = `deck-codebuddy-${row.region}`
  const { percent } = row
  return <div className="dsh-subscription-account-group" data-account-group={group} data-expanded={String(open)}>
    <button type="button" className="dsh-subscription-account-summary" data-account-toggle={group} aria-expanded={open} aria-controls={id} onClick={toggle}>
      <span className="dsh-subscription-account-summary-main" style={{ minWidth: 0 }}>
        <span className="dsh-subscription-account-summary-name" style={{ whiteSpace: "normal", overflowWrap: "anywhere", minWidth: 0 }}>
          {row.label} · {open && ready ? <ExpandedName key={revision} rpc={rpc} region={row.region} fallback={row.title} /> : row.title}
          {percent !== null && ` · ${en ? "Remaining" : "剩余"} ${Math.round(percent)}%`}
        </span>
      </span>
      <span aria-hidden="true">{open ? "▾" : "▸"}</span>
    </button>
    {open && <div className="dsh-subscription-account-details" id={id}>
      <small style={styles.statusLine}>{row.details}</small>
      {percent !== null && <div style={styles.usageRow}>
        <div style={styles.usageMeta}><span>{en ? "Credits remaining" : "剩余积分"}</span><span>{Math.round(percent)}%</span></div>
        <div style={styles.usageTrack} aria-hidden="true"><div style={{ ...styles.usageFill, width: `${percent}%`, background: usageBarColor(100 - percent) }} /></div>
      </div>}
      <div style={line}>
        {row.models.length > 0 && <DefaultModel key={JSON.stringify([row.model, row.models])} {...{ rpc, en, row, busy, setBusy, onSaved }} />}
        {row.enabled && <button type="button" disabled={busy} aria-label={`${row.label} · ${login}`} onClick={launch}>{login}</button>}
      </div>
    </div>}
  </div>
}
