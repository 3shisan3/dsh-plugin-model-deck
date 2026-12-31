import { lstat } from 'node:fs/promises'
import os from 'node:os'
import { win32 as path } from 'node:path'
import { cliStatus, launchLogin } from './codebuddy-cli.js'
import { modelStatus, saveModel } from './codebuddy-model.js'
import { queryQuota, localIdentity } from './codebuddy-quota.js'

const regions = ['intl', 'cn']
const supported = region => regions.includes(region) && os.platform() === 'win32'
const directory = region => path.join(os.homedir(), region === 'intl' ? '.codebuddy-intl' : '.codebuddy')

function accountPath(region, dir) {
  const base = region === 'intl' ? dir : process.env.LOCALAPPDATA
  if (!base || !path.isAbsolute(base)) return null
  const file = region === 'intl' ? 'auth.info' : 'CodeBuddyExtension/Data/Public/auth/Tencent-Cloud.coding-copilot.info'
  return path.join(base, file)
}

export async function codebuddyIdentity(region) {
  try {
    if (supported(region) && (await cliStatus(region))?.canLaunch === true) {
      const file = accountPath(region, directory(region))
      if (file) return { name: await localIdentity(region, file) }
    }
  } catch { /* Never forward local errors. */ }
  return { name: null }
}

async function marker(region, dir) {
  const absolutePath = accountPath(region, dir)
  if (!absolutePath) return { state: 'unknown' }
  try {
    const stat = await lstat(absolutePath)
    if (!stat.isFile()) return { state: 'unknown' }
    if (!(stat.size > 0)) return { state: 'missing' }
    const auth = { state: 'cached', observedAt: stat.mtimeMs }
    try {
      return { ...await queryQuota(region, absolutePath), ...auth }
    } catch {
      return { ...auth, quotaState: 'unavailable' }
    }
  } catch (error) {
    return { state: error.code === 'ENOENT' ? 'missing' : 'unknown' }
  }
}

export async function codebuddyStatus() {
  const rows = await Promise.allSettled(regions.map(async region => {
    if (!supported(region)) return null
    const cli = await cliStatus(region)
    if (cli?.canLaunch !== true) return null
    const dir = directory(region)
    const [auth, config] = await Promise.all([
      marker(region, dir), modelStatus(dir).catch(() => ({ model: null })),
    ])
    return { ...auth, region, model: config.model, models: config.writable ? cli.models : [], canLaunch: cli.canLaunch }
  }))
  return rows.flatMap(row => row.status === 'fulfilled' && row.value ? [row.value] : [])
}

export async function codebuddyLogin(region) {
  if (!supported(region)) return { ok: false }
  return launchLogin(region).catch(() => ({ ok: false }))
}

export async function codebuddySetModel(region, model, expectedModel) {
  if (!supported(region) || typeof model !== 'string' || !model ||
      (expectedModel !== null && typeof expectedModel !== 'string')) return { ok: false }
  try {
    const { canLaunch, models } = await cliStatus(region)
    if (canLaunch !== true || !models.includes(model)) return { ok: false }
    // saveModel checks writability and expectedModel against the current snapshot.
    return await saveModel(directory(region), model, expectedModel, models)
  } catch { return { ok: false } }
}
