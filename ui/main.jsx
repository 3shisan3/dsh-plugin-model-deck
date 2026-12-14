import React from 'react'
import Deck from './Deck.jsx'
import { mountSubscriptions } from './subscription-mount.js'
import { isValidManageResponse } from './subscriptions-panel.js'
import { createModelDeckBridge } from './model-deck-bridge.js'
import { presets } from '../catalog.js'

const DEGRADED_STYLE = { fontSize: '12px', opacity: 0.72, padding: '1px 8px', whiteSpace: 'nowrap' }

class BadgeErrorBoundary extends React.Component {
  constructor(props) {
    super(props)
    this.state = { failed: false }
  }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) {
      return <span className="mdk-quota-degraded" role="status" style={DEGRADED_STYLE}
        title="订阅额度显示异常，已自动降级">额度暂不可用</span>
    }
    return this.props.children
  }
}

function wrapBadge(Component, badgeState) {
  return function GuardedSubscriptionUsageBadge(props) {
    const [status, setStatus] = React.useState(() => badgeState.get())
    React.useEffect(() => badgeState.subscribe(setStatus), [])
    return <BadgeErrorBoundary>
      <Component {...props} />
      {status.degraded && status.showFallback && <span className="mdk-quota-degraded" role="status"
        style={DEGRADED_STYLE} title={status.reason || '订阅额度暂不可用'}>
        {status.label || '额度暂不可用'}
      </span>}
    </BadgeErrorBoundary>
  }
}

async function request(payload) {
  const res = await fetch('/api/model-deck/manage', {method:'POST', credentials:'same-origin', redirect:'error', cache:'no-store',
    headers:{'content-type':'application/json','x-model-deck':'1'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)})
  const data = await res.json().catch(() => null)
  if (!res.ok || !isValidManageResponse(payload?.action, data)) throw Error(data?.error || '无法访问模型库，请刷新页面或检查权限。')
  return data
}

export default {
  inject: ['slots','connection','locale'],
  apply(ctx) {
    // The upstream subscriptions client owns the left-sidebar Subscriptions
    // main page; the bridge lets it read and flip per-provider visibility
    // through the Model Deck manage API without calling `fetch` itself.
    const modelDeck = createModelDeckBridge(request)
    const subscriptions = mountSubscriptions(ctx, {
      loadSubscriptions: () => loadSubscriptions(),
      wrapBadge,
      modelDeck,
    })
    ctx.slots.inject('settings.section', () => ctx.slots.register({
      name:'settings.section', id:'model-deck', order:73, label:()=>'模型库'
    }, function Library() {
      const error = React.useSyncExternalStore(subscriptions.subscribe, subscriptions.getError)
      return <>
        {error && <p role="alert">{error} <button type="button" onClick={subscriptions.retry}>重试</button></p>}
        <Deck request={request} presets={presets} />
      </>
    }))
  }
}
