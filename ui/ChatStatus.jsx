import React from 'react'
import { createNativeStatusWatcher, describeChatStatus } from './chat-status.js'

// Read the raw model directory (never the subscriptions view that normalizes
// the legacy deck-codex alias) so the status matches what actually routes.
function useRawCurrentModel(models, sessionId) {
  const modelsRef = React.useRef(models)
  modelsRef.current = models
  const [model, setModel] = React.useState(null)
  React.useEffect(() => {
    let alive = true
    let directory
    try {
      const source = modelsRef.current
      const service = typeof source === 'function' ? source() : source
      directory = service?.directoryFor?.(sessionId)
    } catch {
      directory = null
    }
    if (!directory) {
      setModel(null)
      return
    }
    const read = () => {
      try {
        const current = directory.store?.getSnapshot?.()?.current ?? null
        if (alive) setModel(current)
      } catch {
        if (alive) setModel(null)
      }
    }
    read()
    let unsubscribe
    try { unsubscribe = directory.store?.subscribe?.(read) } catch {}
    try { Promise.resolve(directory.load?.()).then(read, () => {}) } catch {}
    return () => {
      alive = false
      try { unsubscribe?.() } catch {}
    }
  }, [sessionId])
  return model
}

export default function ChatStatus({ sessionId, rpc, models, openSubscriptions, t }) {
  const [snapshot, setSnapshot] = React.useState(undefined)
  React.useEffect(() => {
    setSnapshot(undefined)
    if (!sessionId || typeof rpc?.call !== 'function') return
    const watcher = createNativeStatusWatcher({ sessionId, rpc, onChange: setSnapshot })
    return watcher.dispose
  }, [rpc, sessionId])
  const model = useRawCurrentModel(models, sessionId)
  const view = describeChatStatus({ snapshot, model, t })
  if (!view) return null
  const open = () => {
    try { openSubscriptions?.() } catch {}
  }
  return <span className="mdk-chat-status" data-model-deck-native-status={view.kind}>
    <style>{styles}</style>
    <button type="button" className="mdk-chat-status-btn" data-tone={view.tone}
      title={view.title} aria-label={view.title} onClick={open}>{view.text}</button>
  </span>
}

const styles = `
.mdk-chat-status { display:inline-flex; min-width:0; max-width:100%; font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px); line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px)) }
.mdk-chat-status-btn { box-sizing:border-box; max-width:100%; padding:1px 8px; border:0; border-radius:999px; background:transparent; color:var(--dsw-alias-label-tertiary); font:inherit; line-height:inherit; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:pointer }
.mdk-chat-status-btn:hover, .mdk-chat-status-btn:focus-visible { background:var(--dsw-alias-interactive-bg-hover); color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-btn[data-tone=ok] { color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-btn[data-tone=running] { color:var(--dsw-alias-state-business-primary) }
.mdk-chat-status-btn[data-tone=warn] { color:var(--dsw-alias-state-warn-label) }
.mdk-chat-status-btn[data-tone=error] { color:var(--dsw-alias-state-error-primary) }
`
