export async function queryStatus(rpc, signal) {
  try {
    const result = await rpc.call('/model-deck-codebuddy', 'codebuddyStatus', {}, signal)
    return result?.ok === true && Array.isArray(result.value) ? result.value : null
  } catch { return null }
}

export async function queryIdentity(rpc, region, signal) {
  try {
    const result = await rpc.call('/model-deck-codebuddy', 'codebuddyIdentity', { region }, signal)
    const name = result?.value?.name
    return !signal.aborted && result?.ok === true && typeof name === 'string' && name.trim() ? name : null
  } catch { return null }
}

export async function openTerminal(rpc, region) {
  try {
    const result = await rpc.call('/model-deck-codebuddy', 'codebuddyLogin', { region })
    return result?.ok === true && result.value?.ok === true
  } catch { return false }
}

function creditDetails({ quotaState, state, plan, remaining, total, unlimited, quotaAt }, en) {
  if (quotaState === 'expired' || state === 'expired') return [en ? 'Login expired. Sign in again.' : '登录已过期，请重新登录。']
  if (quotaState === 'mismatch') return [en ? 'Account mismatch. Credits hidden.' : '账号不匹配，已隐藏积分。']
  if (quotaState === 'unsupported') return [en ? 'Online credit checks are not supported.' : '暂不支持在线查询积分。']
  const unavailable = en ? 'Credits unavailable' : '积分暂不可用'
  if (quotaState !== 'ok') return quotaState ? [unavailable] : []
  const balance = unlimited === true
    ? [en ? 'Unlimited credits' : '积分不限量']
    : [
        Number.isFinite(remaining) && `${en ? 'Credits remaining' : '剩余积分'} ${remaining}`,
        Number.isFinite(total) && `${en ? 'Total credits' : '总积分'} ${total}`,
      ].filter(Boolean)
  return [
    typeof plan === 'string' && plan && `${en ? 'Plan' : '套餐'}: ${plan}`,
    ...(balance.length ? balance : [unavailable]),
    Number.isFinite(quotaAt) && Number.isFinite(new Date(quotaAt).getTime()) &&
      `${en ? 'Credits updated' : '积分更新时间'}: ${new Date(quotaAt).toLocaleString(en ? 'en' : 'zh')}`,
  ]
}

export function regionRows(rows, en) {
  const states = en ? { cached: 'Cached', missing: 'No record', expired: 'Expired' }
    : { cached: '本地缓存', missing: '无记录', expired: '已过期' }
  return ['intl', 'cn'].filter(id => rows?.some(item => item?.region === id)).map(region => {
    const row = rows.find(item => item?.region === region) ?? {}
    const { account, observedAt } = row
    const details = [
      row.state !== 'expired' && (Object.hasOwn(states, row.state) ? states[row.state] : en ? 'Unknown' : '未知'),
      ...creditDetails(row, en),
      typeof row.model === 'string' && row.model && `${en ? 'Current model' : '当前模型'}: ${row.model}`,
      Number.isFinite(observedAt) && `${en ? 'Login record updated' : '登录记录更新时间'}: ${new Date(observedAt).toLocaleString(en ? 'en' : 'zh')}`,
    ].filter(Boolean).join(' · ')
    const label = region === 'intl' ? (en ? 'International' : '国际版') : (en ? 'China' : '国内版')
    const models = Array.isArray(row.models) ? row.models.filter(m => typeof m === 'string' && m.trim()) : []
    const { remaining, total, quotaState, state } = row
    const expired = state === 'expired' || quotaState === 'expired'
    const percent = !expired && quotaState === 'ok' && !row.unlimited && Number.isFinite(remaining) && Number.isFinite(total) && total > 0
      ? Math.max(0, Math.min(100, remaining / total * 100)) : null
    const connected = !expired && quotaState !== 'mismatch' && (state === 'cached' || quotaState === 'ok')
    const title = typeof account === 'string' && account || (expired ? states.expired : states[state] || label)
    return { region, label, details, title, connected, percent, enabled: row.canLaunch === true, models, model: row.model ?? null }
  })
}

export async function saveModel(rpc, { region, model: expectedModel, models }, model) {
  if (!models.includes(model) || model === expectedModel) return false
  try {
    const result = await rpc.call('/model-deck-codebuddy', 'codebuddySetModel', { region, model, expectedModel })
    return result?.ok === true && result.value?.ok === true
  } catch { return false }
}
