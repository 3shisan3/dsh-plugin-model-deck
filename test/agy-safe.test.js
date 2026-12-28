import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { safeOperation } from '../host/agy-safe.js'

const cwd = fs.realpathSync.native(import.meta.dirname)
const rawInput = { ServerName: 'deck_project', ToolName: 'list_project', Arguments: {} }
const call = { name: 'call_mcp_tool', kind: 'execute', rawInput }
const check = patch => safeOperation({ ...call, ...patch }, cwd)
test('only verified MCP listings', () => {
  assert.equal(check({ args: structuredClone(rawInput) }), 'read')
  assert.equal(check({ kind: 'other', rawInput: { serverName: 'deck_project', toolName: 'list_project', arguments: {} } }), 'read')
})
test('reject conflicting identity and inputs', () => {
  for (const patch of [{ name: undefined }, { name: 'run_command' }, { title: 'view_file' }, { kind: 'other' },
    { args: { ...rawInput, Arguments: { path: '.' } } }, { args: { ...rawInput, command: undefined } }]) assert.equal(check(patch), undefined)
  for (const extra of [{ ServerName: 'fake' }, { ToolName: 'write' }, { command: 'pwd' }])
    assert.equal(check({ rawInput: { ...rawInput, ...extra } }), undefined)
})
test('reject unsafe listing arguments', () => {
  for (const Arguments of [null, [], { command: 'pwd' }, { path: '..' }, { path: cwd }, { path: '.git' }])
    assert.equal(check({ rawInput: { ...rawInput, Arguments } }), undefined)
})
test('no command, direct read or write approvals', () => {
  for (const command of ['pwd', 'Get-Location', 'Get-ChildItem']) {
    for (const input of [{ command }, { CommandLine: command }])
      assert.equal(check({ name: 'run_command', rawInput: input }), undefined)
  }
  const file = path.join(cwd, 'sample.txt')
  for (const input of [{ Path: file }, { AbsolutePath: file }])
    assert.equal(check({ kind: 'read', name: 'read_file', rawInput: input }), undefined)
  assert.equal(check({ kind: 'edit', rawInput: { TargetFile: file, CodeContent: 'ok' } }), undefined)
})
