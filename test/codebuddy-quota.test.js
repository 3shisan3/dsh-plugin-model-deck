import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import path from 'node:path'
import { gzipSync } from 'node:zlib'
import { queryQuota, localIdentity } from '../host/codebuddy-quota.js'

const file = path.resolve('fictional.info')
function fixture(t) {
  const auth = { domain: 'codebuddy.cn', accessToken: 'fictional' }
  const account = { uid: 123, nickname: 'Demo' }
  const state = { auth, account, data: {} }
  const stat = { isFile: () => !state.link, nlink: 1 }
  t.mock.method(fs, 'lstat', async p => {
    if (p !== file) return { isDirectory: () => true }
    const raw = JSON.stringify({ auth, account })
    state.buf = Buffer.from(state.gz ? JSON.stringify(gzipSync(raw).toString('base64')) : raw)
    stat.size = state.buf.length
    return stat
  })
  t.mock.method(fs, 'open', async () => ({
    stat: () => stat, read: buf => ({ bytesRead: state.buf.copy(buf) }), close() {}
  }))
  state.fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({ data: state.data }, { status: state.status }))
  return state
}

test('identity stays local, fresh and region bound', async t => {
  const f = fixture(t)
  assert.equal(await localIdentity('cn', file), 'Demo')
  assert.equal(await localIdentity('intl', file), null)
  f.gz = true
  f.auth.domain = 'codebuddy.ai'
  delete f.account.nickname
  assert.equal(await localIdentity('intl', file), '123')
  f.link = true
  assert.equal(await localIdentity('intl', file), null)
  assert.equal(f.fetch.mock.callCount(), 0)
})

test('plain personal packages, masking, no cache or guessed zero', async t => {
  const f = fixture(t)
  const item = { CycleTotalCapacity: '5', CycleRemainCapacity: 2 }
  f.data.Packages = [item, item]
  const result = await queryQuota('cn', file)
  assert.deepEqual(result, { quotaState: 'ok', account: 'D***', total: 10, remaining: 4, unlimited: false, quotaAt: result.quotaAt })
  assert.ok(result.quotaAt > 0)
  const [url, options] = f.fetch.mock.calls[0].arguments
  assert.equal(url, 'https://www.codebuddy.cn/billing/meter/get-user-resource-summary')
  assert.equal(options.redirect, 'error')
  assert.ok(options.signal)
  delete item.CycleRemainCapacity
  assert.equal((await queryQuota('cn', file)).quotaState, 'unavailable')
  f.status = 401
  assert.equal((await queryQuota('cn', file)).quotaState, 'expired')
})

test('gzip international enterprise', async t => {
  const f = fixture(t)
  f.gz = true
  f.auth.domain = 'www.codebuddy.ai'
  f.account.enterpriseId = 'demo'
  f.data = { limit_num: 7, used_num: 3 }
  assert.equal((await queryQuota('intl', file)).remaining, 4)
  assert.equal(f.fetch.mock.calls[0].arguments[0], 'https://www.codebuddy.ai/v2/billing/meter/get-enterprise-user-usage')
  f.data.limit_num = -1
  assert.equal((await queryQuota('intl', file)).unlimited, true)
})

test('no request for mismatch, expiry, link or oversized input', async t => {
  const f = fixture(t)
  assert.equal((await queryQuota('intl', file)).quotaState, 'mismatch')
  f.auth.expiresAt = 1
  assert.equal((await queryQuota('cn', file)).quotaState, 'expired')
  delete f.auth.expiresAt
  f.link = true
  await queryQuota('cn', file)
  f.link = false
  f.account.pad = 'x'.repeat(300000)
  await queryQuota('cn', file)
  f.gz = true
  await queryQuota('cn', file)
  assert.equal(f.fetch.mock.callCount(), 0)
})
