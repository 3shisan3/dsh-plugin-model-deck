import React from 'react'
import Deck from './Deck.jsx'
import Panel from './Panel.jsx'
import { panelLocale } from './panel-locale.js'
import { apiLocale } from './api-locale.js'
import { mountSubscriptions } from './subscription-mount.js'
import { isValidManageResponse } from './subscriptions-panel.js'
import { createModelDeckBridge } from './model-deck-bridge.js'
import ChatStatus from './ChatStatus.jsx'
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
        title={this.props.t('quotaError')}>{this.props.t('quotaError')}</span>
    }
    return this.props.children
  }
}

function wrapBadge(Component, badgeState, t) {
  return function GuardedSubscriptionUsageBadge(props) {
    const [status, setStatus] = React.useState(() => badgeState.get())
    React.useEffect(() => badgeState.subscribe(setStatus), [])
    return <BadgeErrorBoundary t={t}>
      <Component {...props} />
      {status.degraded && status.showFallback && <span className="mdk-quota-degraded" role="status"
        style={DEGRADED_STYLE} title={status.reason || t('quotaError')}>
        {t('quotaError')}
      </span>}
    </BadgeErrorBoundary>
  }
}

async function manage(payload, t) {
  const res = await fetch('/api/model-deck/manage', {method:'POST', credentials:'same-origin', redirect:'error', cache:'no-store',
    headers:{'content-type':'application/json','x-model-deck':'1'}, body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)})
  const data = await res.json().catch(() => null)
  if (!res.ok || !isValidManageResponse(payload?.action, data)) throw Error(data?.error || t('apiError'))
  return data
}

export default {
  inject: ['slots','connection','locale'],
  apply(ctx) {
    const namespace = 'modelDeck.panel'
    ctx.effect(() => ctx.locale.register(namespace, panelLocale))
    const t = ctx.locale.bind(namespace)
    ctx.effect(() => ctx.locale.register('modelDeck.api', apiLocale))
    const apiText = ctx.locale.bind('modelDeck.api')
    // The upstream subscriptions client owns the left-sidebar Subscriptions
    // main page; the bridge lets it read and flip per-provider visibility
    // through the Model Deck manage API without calling `fetch` itself.
    const request = payload => manage(payload, t)
    const modelDeck = createModelDeckBridge(request)
    const subscriptionsUi = mountSubscriptions(ctx, {
      loadSubscriptions: () => loadSubscriptions(),
      wrapBadge: (Component, state) => wrapBadge(Component, state, t),
      modelDeck,
      wrapPage: Accounts => function Subscriptions(props) {
        return <Panel {...props} Accounts={Accounts} tPanel={t} models={() => ctx.get('modelDirectories')}
          accountExtras={<Deck t={apiText} request={request} presets={presets} />} />
      },
    })
    // One compact, read-only status in the main-chat composer dock. It never
    // writes native mode; clicking opens the Subscriptions panel where the
    // switch lives, and degrades to a no-op if panel navigation is unavailable.
    // Only mount alongside a working Subscriptions page, since native routing
    // itself only exists when subscriptions run in embedded mode.
    let disposed = false
    let disposeStatus = () => {}
    ctx.effect(() => () => {
      disposed = true
      disposeStatus()
    })
    subscriptionsUi.ready.then(() => {
      if (disposed || subscriptionsUi.getError()) return
      const release = ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock', id: 'model-deck-native-status', order: 5,
        locale: 'modelDeck.panel',
        inject: sessionId => ({
          sessionId, t,
          rpc: ctx.get('connection')?.rpc,
          models: () => ctx.get('modelDirectories'),
          openSubscriptions: () => {
            try {
              const layout = ctx.get('layout')
              if (typeof layout?.selectPanel === 'function') layout.selectPanel('subscriptions')
            } catch {}
          },
        }),
      }, ChatStatus))
      if (disposed) release?.()
      else disposeStatus = () => { release?.() }
    })
  }
}
