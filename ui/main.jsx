import { useAgyPage } from './Agy.jsx'
import React from 'react'
import Deck from './Deck.jsx'
import { panelLocale } from './panel-locale.js'
import { apiLocale } from './api-locale.js'
import { mountSubscriptions } from './subscription-mount.js'
import { isValidManageResponse } from './subscriptions-panel.js'
import { createModelDeckBridge } from './model-deck-bridge.js'
import ChatStatus from './ChatStatus.jsx'
import { SessionSourceRow, SessionSourcePane } from './SessionSource.jsx'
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
        const agy = useAgyPage(ctx.get('connection')?.rpc, t)
        return <Accounts {...props} agy={agy} accountExtras={<Deck t={apiText} request={request} presets={presets} />} />
      },
    })
    // The model menu owns the session source picker and the composer dock keeps
    // only a read-only status pill. Only mount alongside a working Subscriptions
    // page, since routing and native mode exist only in embedded mode.
    let disposed = false
    const releases = []
    function track(release) {
      if (typeof release !== 'function') return
      if (disposed) {
        try { release() } catch {}
      } else releases.push(release)
    }
    ctx.effect(() => () => {
      disposed = true
      for (const release of releases.splice(0).reverse()) {
        try { release() } catch {}
      }
    })
    subscriptionsUi.ready.then(() => {
      if (disposed || subscriptionsUi.getError()) return
      const inject = sessionId => ({
        sessionId, t,
        rpc: ctx.get('connection')?.rpc,
        models: () => ctx.get('modelDirectories'),
      })
      track(ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
        name: 'conversation.composer.dock', id: 'model-deck-native-status', order: 5,
        locale: 'modelDeck.panel', inject,
      }, ChatStatus)))
      track(ctx.slots.inject('conversation.input.model.options', () => ctx.slots.register({
        name: 'conversation.input.model.options', id: 'model-deck-session-source', order: 10,
        locale: 'modelDeck.panel', inject,
      }, SessionSourceRow)))
      track(ctx.slots.inject('conversation.input.model.pane', () => ctx.slots.register({
        name: 'conversation.input.model.pane', key: 'model-deck-session-source',
        locale: 'modelDeck.panel', inject,
      }, SessionSourcePane)))
    })
  }
}
