import React from 'react'
import { createNativeSession, MAX_NATIVE_TEXT } from './native-session.js'

const css = `
.mdk-native { box-sizing:border-box; display:flex; flex-direction:column; gap:10px; padding:clamp(10px,3vw,24px);
  height:100%; min-width:0; max-width:960px; margin:auto; overflow:auto; overflow-wrap:anywhere;
  font-size:14px; line-height:1.55; color:var(--dsw-alias-label-primary) }
.mdk-native > * { flex:none; min-width:0 }
.mdk-native .mn-row { display:flex; flex-wrap:wrap; gap:8px; align-items:center }
.mdk-native .mn-note { font-size:13px; color:var(--dsw-alias-label-secondary) }
.mdk-native .mn-title { font-size:16px; margin-inline-end:auto }
.mdk-native .mn-error { color:var(--dsw-alias-state-error-primary) }
.mdk-native button,.mdk-native textarea,.mdk-native .mn-feed { border:1px solid var(--dsw-alias-border-l2); border-radius:9px }
.mdk-native button,.mdk-native textarea { background:transparent; color:inherit; font:inherit; padding:6px 12px }
.mdk-native button:enabled { cursor:pointer }
.mdk-native button:enabled:hover { background:var(--dsw-alias-interactive-bg-hover) }
.mdk-native button.mn-send { background:var(--dsw-alias-button-primary-fill); color:var(--dsw-alias-label-primary-inverted) }
.mdk-native button.mn-send:enabled:hover { background:var(--dsw-alias-button-primary-hover) }
.mdk-native button:disabled { opacity:.5 }
.mdk-native textarea { box-sizing:border-box; width:100%; resize:vertical; min-height:64px; max-height:35vh }
.mdk-native .mn-feed { flex:1 0 130px; min-height:130px; overflow:auto; overscroll-behavior:contain; padding:12px; user-select:text }
.mdk-native .mn-feed article + article { margin-top:14px }
.mdk-native .mn-feed article div { white-space:pre-wrap }
.mdk-native .mn-feed article[data-type=user] { background:var(--dsw-alias-interactive-bg-hover); border-radius:8px; padding:8px 12px }
.mdk-native .mn-feed article[data-type=tool] div { font:13px/1.55 ui-monospace,monospace }
.mdk-native progress { width:64px; height:6px; accent-color:var(--dsw-alias-button-primary-fill) }
`

export default function NativeCodex(props) {
  // Remount before paint: never show the previous session’s draft or transcript.
  return <NativeThread key={props.sessionId} {...props} />
}

function NativeThread({ sessionId, rpc, zh, onBack }) {
  const t = (cn, en) => zh ? cn : en
  const [draft, setDraft] = React.useState('')
  const [confirm, setConfirm] = React.useState(false)
  const [{ snapshot, pending, error }, setState] = React.useState({})
  const owner = React.useRef(null)
  const feed = React.useRef(null)
  const follow = React.useRef(true)

  React.useEffect(() => {
    const session = createNativeSession(sessionId, rpc, setState)
    owner.current = session
    session.request('status')
    return () => session.dispose()
  }, [sessionId, rpc])

  const { bound, running, stopping, events = [] } = snapshot ?? {}
  React.useLayoutEffect(() => {
    if (follow.current && feed.current) feed.current.scrollTop = feed.current.scrollHeight
  }, [snapshot])

  const ready = snapshot && !pending && !error && !running
  const canSend = ready && !confirm && draft.trim() && draft.length <= MAX_NATIVE_TEXT
  async function send() {
    if (!canSend) return
    follow.current = true
    if (await owner.current.request('send', draft)) setDraft('')
  }

  const labels = {
    user: t('你', 'You'), assistant: 'Codex', tool: t('工具', 'Tool'),
    error: t('错误', 'Error'), info: t('提示', 'Info'),
  }
  const status = pending === 'stop' || stopping ? t('正在停止…', 'Stopping…')
    : pending === 'send' ? t('正在发送…', 'Sending…')
    : pending === 'reset' ? t('正在解绑…', 'Unlinking…')
    : running ? t('运行中 · 返回不会停止', 'Running · continues if you leave')
    : bound ? t('已绑定', 'Linked') : snapshot ? t('未绑定', 'Not linked')
    : error ? t('状态未知', 'Status unknown') : t('同步中…', 'Syncing…')

  return <section className="mdk-native">
    <style>{css}</style>
    <div className="mn-row">
      <strong className="mn-title">{t('原生 Codex · 只读', 'Native Codex · Read-only')}</strong>
      <button type="button" onClick={onBack}>{t('← 返回模型模式', '← Back to model mode')}</button>
    </div>
    <div className="mn-note">
      {t('仅下方原生输入框有效，不走主聊天或账号池。首次发送才启动，可能产生费用。',
        'Only the input below sends to Codex, outside main chat and the account pool. First send starts the CLI and may incur charges.')}
      <br />
      {t('当前支持 Windows 版 Codex CLI 0.179.0（npm）。请先在本机登录并配置只读沙箱。工具可能读取工作区内容并发给模型。',
        'Requires Codex CLI 0.179.0 (Windows, npm), local sign-in and a configured read-only sandbox. Tools may send workspace contents to the model.')}
      <br />
      {t('本会话的原生历史独立。重启后发送可续用原线程，面板只显示本次运行的近期消息。',
        'Native history is separate for this session. Sending after restart resumes the linked thread. Only recent messages since startup appear here.')}
    </div>
    <div className="mn-row">
      <span role="status">{status}</span>
      {(running || pending) && <progress aria-label={status} />}
      {running ? <button type="button" disabled={!!pending || stopping}
        onClick={() => owner.current.request('stop')}>{t('停止', 'Stop')}</button>
        : !confirm && (bound || events.length > 0) && <button type="button" disabled={!ready}
          onClick={() => setConfirm(true)}>{bound ? t('解绑', 'Unlink') : t('清空面板', 'Clear panel')}</button>}
    </div>
    {confirm && <div className="mn-row">
      {t('清空面板并解除本会话绑定？不会删除 Codex 历史。',
        'Clear this panel and unlink this session? Codex history will not be deleted.')}
      <button type="button" onClick={() => setConfirm(false)}>{t('取消', 'Cancel')}</button>
      <button type="button" disabled={!ready} onClick={() => {
        setConfirm(false)
        owner.current.request('reset')
      }}>{t('确认', 'Confirm')}</button>
    </div>}
    {error && <div role="alert" className="mn-error mn-row">
      {error === true ? t('未能确认结果，请刷新状态后核对。', 'Result unknown. Refresh status before retrying.') : error}
      <button type="button" onClick={() => owner.current.request('status')}>{t('刷新状态', 'Refresh status')}</button>
    </div>}
    <div className="mn-feed" ref={feed} tabIndex={0} role="log"
      aria-label={t('原生对话及工具结果', 'Native conversation and tool results')}
      onScroll={({ currentTarget: el }) => {
        follow.current = el.scrollHeight - el.scrollTop - el.clientHeight < 32
      }}>
      {!events.length && snapshot && !running && <span className="mn-note">
        {bound ? t('发送消息继续原生对话。', 'Send a message to resume this thread.')
          : t('发送第一条消息以新建原生对话。', 'Send your first message to start a native thread.')}
      </span>}
      {events.map(({ type, text }, i) => <article key={i} data-type={type}
        className={type === 'error' ? 'mn-error' : undefined}>
        <strong>{labels[type]}</strong>
        <div>{text}</div>
      </article>)}
    </div>
    <textarea rows={3} value={draft} maxLength={MAX_NATIVE_TEXT} readOnly={pending === 'send'}
      aria-label={t('原生 Codex 输入框', 'Native Codex input')}
      placeholder={t('输入消息，Ctrl / ⌘ + Enter 发送', 'Message Codex · Ctrl / ⌘ + Enter to send')}
      onChange={event => setDraft(event.target.value)}
      onKeyDown={event => {
        if (event.key !== 'Enter' || !(event.ctrlKey || event.metaKey) || event.nativeEvent?.isComposing) return
        event.preventDefault()
        event.stopPropagation()
        if (!event.repeat) send()
      }} />
    <div className="mn-row" style={{ justifyContent: 'flex-end' }}>
      <span className="mn-note">{draft.length} / {MAX_NATIVE_TEXT}</span>
      <button type="button" className="mn-send" disabled={!canSend} onClick={send}>
        {t('发送到 Codex', 'Send to Codex')}
      </button>
    </div>
  </section>
}
