export const PROVIDER_MAP = new Set(['codex', 'claude', 'grok', 'copilot', 'google-ai-ultra'])

function validProvider(item) {
  return PROVIDER_MAP.has(item?.provider) && typeof item.hidden === 'boolean'
}

export function isValidManageResponse(action, data) {
  if (!data || data.error) return false
  if (action === 'subscription-refresh') return PROVIDER_MAP.has(data.subscription?.provider) && Number.isInteger(data.subscription.visibleCount)
  if (action === 'subscription-provider-visibility') return validProvider(data)
  if (action === 'subscription-provider-list') return Array.isArray(data.providers) && data.providers.every(validProvider)
  return Array.isArray(data.providers)
}
