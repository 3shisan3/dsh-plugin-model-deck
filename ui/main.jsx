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
   if (res.status === 409 || data?.error?.startsWith?.('[external-conflict]')) throw Object.assign(Error(t('externalConflict')), { status: 'external-conflict' })
  if (res.ok && payload.action === 'subscriptions-mode' && data?.mode && !data.error) return data
  if (!res.ok || !isValidManageResponse(payload?.action, data)) throw Error(data?.error || t('apiError'))
  return data
}

export default {
  inject: ['slots','connection','locale'],
  apply(ctx) {
    const namespace = 'modelDeck.panel'
    ctx.effect(() => ctx.locale.register(namespace, {
      zh: { ...panelLocale.zh, externalConflict: "其他插件已占用订阅路由。agy 和自定义模型仍可用。如需内置订阅，请手动停用 dsh-plugin-subscriptions 后重载 Model Deck。", },
      en: { ...panelLocale.en, externalConflict: "Another plugin owns subscriptions. agy and custom models remain available. For built-in subscriptions, manually disable dsh-plugin-subscriptions and reload Model Deck.", },
    }))
    const t = ctx.locale.bind(namespace)
    ctx.effect(() => ctx.locale.register('modelDeck.api', apiLocale))
    const apiText = ctx.locale.bind('modelDeck.api')
    // The upstream subscriptions client owns the left-sidebar Subscriptions
    // main page; the bridge lets it read and flip per-provider visibility
    // through the Model Deck manage API without calling `fetch` itself.
    let external = false
    let subscriptionsBlocked = false
    const request = payload => manage(payload, t).catch(error => {
      if (payload.action === 'subscription-provider-list') external = error.status === 'external-conflict'
      throw error
    })
    // Only newer hosts advertise the side-effect-free mode capability. Legacy
    // mocks/DSH instances must go straight to the provider list flow.
    const rpcCapabilities = ctx.get('connection')?.rpc?.capabilities
    const supportsSubscriptionsMode = rpcCapabilities?.subscriptionsMode === true
    const modelDeck = createModelDeckBridge(request)
    const subscriptionsUi = mountSubscriptions(ctx, {
      async getMode() {
        if (!supportsSubscriptionsMode) return null
        const state = await request({ action: 'subscriptions-mode' })
        subscriptionsBlocked = state.mode !== 'embedded' || state.status === 'external-conflict'
        external = ['external', 'conflict'].includes(state.mode) || state.status === 'external-conflict'
        return state
      },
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
    function LocalModels() {
      const agy = useAgyPage(ctx.get('connection')?.rpc, t)
      const [editing, setEditing] = React.useState(false)
      return <><button type='button' onClick={() => setEditing(true)}>Antigravity CLI · {agy.status}</button>
        {agy.visibility(t)}
        {editing && agy.editor(() => setEditing(false), t)}
        <Deck t={apiText} request={request} presets={presets} /></>
    }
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
      if (disposed) return
      if (subscriptionsUi.getError()) {
        // An explicit external owner must not register a competing local slot.
        if (subscriptionsBlocked || external || /external-conflict|conflict|unavailable/i.test(subscriptionsUi.getError() || '')) return
        const notice = t('externalConflict')
        track(ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
          name: 'conversation.composer.dock', id: 'model-deck-local', locale: namespace,
        }, function LocalDeck() {
          const dialog = React.useRef(null)
          const [open, setOpen] = React.useState(false)
          return <><button type='button' title={notice} onClick={() => { setOpen(true); dialog.current.showModal() }}>Model Deck</button>
            <dialog aria-label="Model Deck" style={{width:'min(90vw, 840px)', maxHeight:'85vh', overflow:'auto'}} ref={dialog} onClose={() => setOpen(false)}>
              <button type='button' aria-label={t('language') === 'en' ? 'Close' : '关闭'} onClick={() => dialog.current.close()}>×</button>
              <p role="status">{notice}</p>
              {open && <LocalModels />}
            </dialog></>
        })))
        return
      }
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
