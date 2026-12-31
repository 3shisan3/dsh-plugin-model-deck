import { win32 } from 'node:path'
import { createHash } from 'node:crypto'
import { EventEmitter } from 'node:events'
import test from 'node:test'
import assert from 'node:assert/strict'
import cp from 'node:child_process'
import fs from 'node:fs/promises'
import os from 'node:os'
import { cliStatus, launchLogin } from '../host/codebuddy-cli.js'

function fixture(t) {
  const calls = []
  const sha256 = createHash('sha256').update('fixture').digest('hex')
  const config = { cn: { file: 'X:/mock/codebuddy.cmd', sha256 }, intl: { file: 'X:/mock/codebuddy-intl.cmd', sha256 } }
  t.mock.method(os, 'userInfo', () => ({ homedir: 'X:\\home' }))
  t.mock.method(fs, 'readFile', async path => {
    if (path === win32.normalize('X:/home/.model-deck/codebuddy.json')) return JSON.stringify(state.config)
    return state.changed ? 'changed' : 'fixture'
  })
  t.mock.method(cp, 'spawn', (cmd, args, opts) => {
    calls.push({ cmd, args, opts })
    const child = new EventEmitter()
    queueMicrotask(() => state.error ? child.emit('error', state.error) : child.emit('exit', state.code ?? 0))
    return child
  })
  const state = { platform: 'win32', config, calls }
  t.mock.method(os, 'platform', () => state.platform)
  t.mock.method(fs, 'lstat', async () => ({ isFile: () => true }))
  t.mock.method(fs, 'realpath', async path => state.redirect || path)
  t.mock.method(cp, 'execFile', (cmd, args, opts, done) => {
    calls.push({ cmd, args, opts })
    const id = args.join(' ').includes('intl') ? 'fiction-v1.2' : 'sample-cn'
    done(state.error, `  --model <model>  Model. Currently supported: (${id}, bad&x, ${id})`)
  })
  return state
}

test('isolates regions, bounds help and coalesces calls', async t => {
  const { calls } = fixture(t)
  const [a,b] = await Promise.all([cliStatus('intl'), cliStatus('intl')])
  a.models.pop()
  assert.deepEqual(b, { canLaunch: true, models: ['fiction-v1.2'] })
  assert.deepEqual(await cliStatus('intl'), b)
  assert.deepEqual((await cliStatus('cn')).models, ['sample-cn'])
  assert.equal(calls.length, 2)
  const { args, opts } = calls[0]
  assert.equal(args.at(-1), '--help')
  assert.ok(opts.windowsHide && opts.timeout === 5000 && opts.maxBuffer === 131072)
  assert.equal(opts.env.PATH.split(';').at(-1), win32.dirname(process.execPath))
  assert.equal(opts.env.NODE_OPTIONS, undefined)
  assert.equal(opts.cwd.replaceAll('\\', '/'), 'X:/mock')
})

test('starts a new console without a prompt and suppresses errors', async t => {
  const state = fixture(t)
  assert.deepEqual(await launchLogin('cn'), { ok: true })
  const { cmd, args } = state.calls[0]
  assert.equal(cmd.replaceAll('\\', '/'), 'C:/Windows/System32/cmd.exe')
  assert.deepEqual(args.slice(0,-1), ['/d','/v:off','/c','start',cmd,'/d','/v:off','/k'])
  assert.equal(state.calls[0].opts.stdio, 'ignore')
  assert.match(state.calls[0].opts.env.PATH, /WindowsPowerShell/)
  state.code = 1
  assert.equal((await launchLogin('cn')).ok, false)
  assert.equal(args.at(-1).replaceAll('\\', '/'), 'X:/mock/codebuddy.cmd')
  state.error = Error('fiction')
  assert.deepEqual(await launchLogin('cn'), { ok: false })
})

test('rejects injection, redirects and other platforms', async t => {
  const state = fixture(t)
  assert.equal((await launchLogin('cn & other')).ok, false)
  state.redirect = 'D:/fixture.cmd'
  assert.equal((await launchLogin('intl')).ok, false)
  state.platform = 'linux'
  assert.deepEqual(await cliStatus('intl'), { canLaunch: false, models: [] })
  assert.equal(state.calls.length, 0)
})
test('changed digest blocks both paths', async t => {
  const state = fixture(t)
  state.changed = true
  assert.equal((await cliStatus('intl')).canLaunch, false)
  assert.equal((await launchLogin('cn')).ok, false)
  assert.equal(state.calls.length, 0)
})

test('rejects absent regions and unsafe paths even after a cached success', async t => {
  const state = fixture(t)
  const { cn } = state.config
  for (const file of ['codebuddy.cmd', '//server/share/codebuddy.cmd', 'X:/../codebuddy.cmd', 'X:/%TEMP%/codebuddy.cmd', 'X:/a&b/codebuddy.cmd', 'X:/codebuddy-intl.cmd']) {
    cn.file = file
    assert.equal((await launchLogin('cn')).ok, false)
    assert.equal((await cliStatus('cn')).canLaunch, false)
  }
  for (const config of [{}, undefined, { intl: state.config.intl }]) {
    state.config = config
    assert.equal((await cliStatus('cn')).canLaunch, false)
    assert.equal((await launchLogin('cn')).ok, false)
  }
  assert.equal(state.calls.length, 0)
})

test('failed help disables launch for a new entry', async t => {
  const state = fixture(t)
  state.config.cn.file = 'X:/broken/codebuddy.cmd'
  state.error = Error('fixture')
  assert.deepEqual(await cliStatus('cn'), { canLaunch: false, models: [] })
  assert.equal(state.calls.length, 1)
})
