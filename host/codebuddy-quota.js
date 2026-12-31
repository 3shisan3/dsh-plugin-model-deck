import fs from 'node:fs/promises'
import path from 'node:path'
import { gunzipSync } from 'node:zlib'

const limit = 256 * 1024

async function local(file) {
  if (!path.isAbsolute(file) || (process.platform === 'win32' && !/^[a-z]:[\\/]/i.test(file))) return
  for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    if (!(await fs.lstat(dir)).isDirectory()) return
  }
  const info = await fs.lstat(file)
  if (!info.isFile() || info.nlink !== 1 || info.size > limit) return
  const handle = await fs.open(file, 'r')
  try {
    const stat = await handle.stat()
    if (stat.ino !== info.ino || stat.dev !== info.dev || stat.size !== info.size) return
    const buf = Buffer.alloc(info.size + 1)
    if ((await handle.read(buf)).bytesRead !== info.size) return
    const value = JSON.parse(buf.toString('utf8', 0, info.size))
    if (typeof value !== 'string') return value
    return JSON.parse(gunzipSync(Buffer.from(value, 'base64'), { maxOutputLength: limit }))
  } finally {
    await handle.close()
  }
}

function number(value) {
  if (typeof value === 'string' && /^-?\d+(?:\.\d+)?$/.test(value)) value = Number(value)
  return Number.isFinite(value) ? value : NaN
}

function millis(value) {
  const n = number(value)
  return n < 1e11 ? n * 1000 : n
}

function credits(data, enterprise) {
  if (enterprise) {
    const total = number(data.limit_num ?? data.limitNum)
    if (total < 0) return { unlimited: true, plan: '企业' }
    const used = number(data.used_num ?? data.credit)
    if (total >= 0 && used >= 0) return { total, remaining: Math.max(0, total - used), plan: '企业' }
    return
  }
  if (!Array.isArray(data.Packages) || !data.Packages.length) return
  let total = 0, remaining = 0
  for (const item of data.Packages) {
    const capacity = number(item.CycleTotalCapacity)
    const left = number(item.CycleRemainCapacity)
    if (!(capacity >= 0 && left >= 0)) return
    total += capacity
    remaining += left
  }
  if (!Number.isFinite(total + remaining)) return
  const plan = data.SubscriptionPackageName
  return { total, remaining, ...(typeof plan === 'string' && /^[\p{L}\p{N} +._()-]{1,48}$/u.test(plan) ? { plan } : {}) }
}

function regionDomain(region) {
  return region === 'cn' ? 'codebuddy.cn' : region === 'intl' ? 'codebuddy.ai' : null
}

export async function localIdentity(region, file) {
  try {
    const domain = regionDomain(region)
    if (!domain) return null
    const { auth, account } = await local(file) ?? {}
    if (![domain, 'www.' + domain].includes(auth?.domain) || !account) return null
    const { uid, nickname } = account
    if (nickname != null && typeof nickname !== 'string') return null
    const name = nickname?.trim()
    if (name) return name.length <= 256 && !/[\p{Cc}\p{Bidi_Control}]/u.test(name) ? name : null
    if ((!Number.isSafeInteger(uid) && typeof uid !== 'string') || !/^[\w.-]{1,128}$/.test(uid)) return null
    return String(uid)
  } catch { return null }
}

export async function queryQuota(region, absolutePath) {
  const domain = regionDomain(region)
  const failure = { quotaState: 'unavailable' }
  try {
    const { auth, account } = await local(absolutePath) ?? {}
    if (!domain || !auth?.domain || !account) return { quotaState: 'unsupported' }
    if (![domain, 'www.' + domain].includes(auth.domain)) return { quotaState: 'mismatch' }
    const { uid, nickname, enterpriseId } = account
    if ((!Number.isSafeInteger(uid) && typeof uid !== 'string') || !/^[\w.-]{1,128}$/.test(uid)) return failure
    const name = Array.from(typeof nickname === 'string' && nickname.trim() || String(uid))
    failure.account = name.length > 1 && /^[\p{L}\p{N}]$/u.test(name[0]) ? name[0] + '***' : '***'
    const expiry = auth.expiresAt == null ? millis(auth.lastRefreshTime) + number(auth.expiresIn) * 1000 : millis(auth.expiresAt)
    if (expiry <= Date.now()) return { ...failure, quotaState: 'expired' }
    if (typeof auth.accessToken !== 'string' || !/^[!-~]{1,16384}$/.test(auth.accessToken)) return failure
    const headers = {
      Authorization: 'Bearer ' + auth.accessToken, 'Content-Type': 'application/json',
      'X-Domain': auth.domain, 'X-User-Id': String(uid), 'X-Product': 'SaaS'
    }
    let endpoint = '/billing/meter/get-user-resource-summary'
    if (enterpriseId) {
      if (typeof enterpriseId !== 'string' || !/^[\w.-]{1,128}$/.test(enterpriseId)) return failure
      headers['X-Enterprise-Id'] = headers['X-Tenant-Id'] = enterpriseId
      endpoint = '/v2/billing/meter/get-enterprise-user-usage'
    }
    const response = await fetch('https://www.' + domain + endpoint, {
      method: 'POST', headers, body: '{}', redirect: 'error', signal: AbortSignal.timeout(5000)
    })
    if (!response.ok) {
      await response.body?.cancel()
      return response.status === 401 ? { ...failure, quotaState: 'expired' } : failure
    }
    const chunks = []
    let size = 0
    for await (const chunk of response.body) {
      size += chunk.byteLength
      if (size > limit) return failure
      chunks.push(chunk)
    }
    const { code = 0, data } = JSON.parse(Buffer.concat(chunks))
    const result = code === 0 && data && credits(data, enterpriseId)
    return result ? { account: failure.account, quotaState: 'ok', quotaAt: Date.now(), unlimited: false, ...result } : failure
  } catch {
    return failure
  }
}
