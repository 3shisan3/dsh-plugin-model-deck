import React from 'react'

function visibility(hidden, id) {
  return {
    action: 'codex-visibility',
    hidden: hidden.includes(id) ? hidden.filter(item => item !== id) : [...hidden, id],
  }
}

export default function Codex({ request }) {
  const [data, setData] = React.useState(null)
  const [pending, setPending] = React.useState({ action: 'codex-status' })
  const [failed, setFailed] = React.useState(false)

  React.useEffect(() => {
    if (!pending) return
    let cancelled = false
    async function load(payload) {
      try {
        const { codex } = await request(payload)
        if (cancelled) return
        if (codex?.state === 'ready' && (!Array.isArray(codex.models) || !Array.isArray(codex.hidden))) {
          throw Error()
        }
        setData(codex)
        setFailed(false)
      } catch {
        if (cancelled) return
        if (payload.action !== 'codex-visibility') setData(null)
        setFailed(true)
      }
      setPending(null)
    }
    load(pending)
    return () => { cancelled = true }
  }, [request, pending])

  const ready = data?.state === 'ready'
  const models = ready ? data.models : []
  const hidden = new Set(data?.hidden || [])
  const visible = models.filter(m => !hidden.has(m.id)).length
  const status = pending ? (pending.action === 'codex-visibility' ? '保存中…' : '检测中…')
    : failed ? '操作失败' : ready ? `${visible}/${models.length} 个模型可见`
    : data?.state === 'signedOut' ? '未登录' : data?.state === 'loading' ? '仍在加载' : '不可用'

  return <details className="codex">
    <summary><strong>Codex · 本机</strong> <span className="note" role="status">{status}</span></summary>
    <div className="line">
      <span className="note grow">使用本机官方 CLI 会话，工具有限。不导入旧订阅账号，也无需配置 API 密钥。</span>
      <button type="button" disabled={!!pending} aria-label="刷新 Codex"
        onClick={() => setPending({ action: 'codex-refresh' })}>刷新</button>
    </div>
    {!pending && (failed || !ready) && <div className="note" role="status">
      {data?.state === 'loading' ? '检测尚未完成，请稍后刷新。' : <>请先在终端运行 <code>codex login</code>，再刷新。</>}
    </div>}
    {models.map(({ id, name, contextWindow, estimated }) => {
      const concealed = hidden.has(id)
      const action = concealed ? '恢复' : '隐藏'
      return <div className="line row" key={id}>
        <span className={'grow' + (concealed ? ' muted' : '')} title={id}>
          {name || id}{concealed && ' · 已隐藏'}
          {contextWindow && <small className="note"> · {estimated?'估算':''}上下文预算 {contextWindow.toLocaleString()} tokens</small>}
        </span>
        <button type="button" className="plain" disabled={!!pending} aria-label={`${action} ${id}`}
          onClick={() => setPending(visibility(data.hidden, id))}>{action}</button>
      </div>
    })}
  </details>
}
