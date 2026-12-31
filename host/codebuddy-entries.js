import fs from 'node:fs/promises'
import os from 'node:os'
import { win32 } from 'node:path'
import { createHash } from 'node:crypto'

async function checkedRead(file) {
  const stat = await fs.lstat(file)
  if (!stat.isFile() || stat.size > 65536) return null
  if (win32.normalize(await fs.realpath(file)).toLowerCase() !== file.toLowerCase()) return null
  return fs.readFile(file)
}

export async function trustedEntry(region) {
  if (os.platform() !== 'win32' || (region !== 'cn' && region !== 'intl')) return null
  try {
    // Use the OS account home, not USERPROFILE or the working directory.
    const home = os.userInfo().homedir.replaceAll('\\', '/')
    if (!/^[a-z]:[\/]/i.test(home)) return null
    const config = win32.join(home, '.model-deck', 'codebuddy.json')
    const data = await checkedRead(config)
    if (!data) return null
    const entry = JSON.parse(data.toString('utf8'))?.[region]
    const { file, sha256 } = entry ?? {}
    if (typeof sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(sha256)) return null
    // Both cmd invocations require a single literal token without expansion.
    if (typeof file !== 'string' || !/^[a-z]:[\/][a-z0-9_.\/-]+$/i.test(file)) return null
    const path = win32.normalize(file)
    if (path !== file.replaceAll('/', '\\') || path.includes('.\\')) return null
    if (win32.basename(path).toLowerCase() !== (region === 'cn' ? 'codebuddy.cmd' : 'codebuddy-intl.cmd')) return null
    const bytes = await checkedRead(path)
    if (!bytes || createHash('sha256').update(bytes).digest('hex') !== sha256.toLowerCase()) return null
    return { file: path, sha256 }
  } catch { return null }
}
