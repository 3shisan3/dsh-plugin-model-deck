import { PROVIDER_MAP } from './subscriptions-panel.js'

/**
 * Bridge that lets the upstream subscriptions client drive the Model Deck
 * manage API without touching `fetch` itself.
 *
 * The bridge is injected into the vendor client through the subscription
 * context (`ctx.get('modelDeck')`), so the upstream Subscriptions page can
 * read and flip the per-provider visibility without knowing the host route.
 *
 * @param request - the manage-API caller of this plugin.
 * @returns the bridge handed to the upstream client.
 */
export function createModelDeckBridge(request) {
  return {
    async refreshCatalog(provider) {
      if (!PROVIDER_MAP.has(provider)) throw new Error('未知订阅服务商。')
      const { subscription } = await request({ action: 'subscription-refresh', provider })
      if (subscription.provider !== provider || subscription.error) throw new Error('目录暂不可用')
      return subscription.visibleCount
    },
    async listProviderVisibility() {
      const data = await request({ action: 'subscription-provider-list' })
      const providers = Array.isArray(data?.providers) ? data.providers : []
      return providers
        .filter(item => item && typeof item.provider === 'string')
        .map(item => ({ provider: item.provider, hidden: Boolean(item.hidden) }))
    },
    async setProviderVisibility(provider, hidden) {
      if (!PROVIDER_MAP.has(provider)) throw new Error('未知订阅服务商。')
      if (typeof hidden !== 'boolean') throw new Error('服务商显示状态参数无效。')
      const data = await request({ action: 'subscription-provider-visibility', provider, hidden })
      return {
        provider: typeof data?.provider === 'string' ? data.provider : provider,
        hidden: typeof data?.hidden === 'boolean' ? data.hidden : hidden,
      }
    },
  }
}
