import { Agy } from './Agy.jsx'
import React from 'react'
import { createChatStatusWatcher, describeChatStatus } from './chat-status.js'
import { useRawCurrentModel } from './use-model.js'

// A read-only status pill in the main-chat composer dock. It never navigates
// or writes; source changes live in the model menu's "Session source" pane.
export default function ChatStatus({ sessionId, rpc, models, t }) {
  const model = useRawCurrentModel(models, sessionId)
  const agy = model?.provider === 'deck-agy' && !!sessionId
  const [snapshot, setSnapshot] = React.useState(undefined)
  React.useEffect(() => {
    setSnapshot(undefined)
    if (agy || !sessionId || typeof rpc?.call !== 'function') return
    const watcher = createChatStatusWatcher({ sessionId, rpc, onChange: setSnapshot })
    return watcher.dispose
  }, [rpc, sessionId, agy])
  if (agy) return <><style>{styles}</style><Agy pill key={JSON.stringify([sessionId, model.model])} {...{ sessionId, rpc, t }} model={model.model} /></>
  const view = describeChatStatus({ snapshot, model, t })
  if (!view) return null
  return <span className="mdk-chat-status" data-model-deck-native-status={view.kind}
    data-tone={view.tone} title={view.title}>
    <style>{styles}</style>
    <span className="mdk-chat-status-text" data-tone={view.tone}>{view.text}</span>
  </span>
}

const styles = `
.mdk-chat-status { display:inline-flex; min-width:0; max-width:100%; font-size:calc(var(--dsh-content-font-size-secondary,13px) - 1px); line-height:calc(20px + var(--dsh-content-font-delta-secondary,0px)) }
.mdk-chat-status-text { box-sizing:border-box; max-width:100%; padding:1px 8px; border-radius:999px; background:transparent; color:var(--dsw-alias-label-tertiary); line-height:inherit; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; cursor:default }
.mdk-chat-status-text[data-tone=ok] { color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-text[data-tone=info] { color:var(--dsw-alias-label-secondary) }
.mdk-chat-status-text[data-tone=running] { color:var(--dsw-alias-state-business-primary) }
.mdk-chat-status-text[data-tone=warn] { color:var(--dsw-alias-state-warn-label) }
.mdk-chat-status-text[data-tone=error] { color:var(--dsw-alias-state-error-primary) }
`
