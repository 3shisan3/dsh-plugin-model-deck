import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const script = fileURLToPath(new URL('../host/agy-list.js', import.meta.url))
const root = fileURLToPath(new URL('../', import.meta.url))
const call = args => ({ method: 'tools/call', params: { name: 'list_project', arguments: args } })
function rpc(messages) {
  const input = messages.map((m,id) => JSON.stringify({jsonrpc:'2.0',id,...m})).join('\n')
  const r = spawnSync(process.execPath, [script, root], {input, encoding:'utf8'})
  assert.equal(r.status, 0, r.stderr)
  return r.stdout.trim().split('\n').map(line => JSON.parse(line).result)
}
test('stdio lists names only', () => {
  const [init, list, top, sub] = rpc([{method:'initialize',params:{protocolVersion:'2025-06-18'}},
    {method:'tools/list'}, call({}), call({path:'host/'})])
  assert.equal(init.protocolVersion,'2025-06-18')
  assert.deepEqual(list.tools.map(t=>t.name),['list_project'])
  const names = JSON.parse(top.content[0].text)
  assert.ok(names.includes('host/') && !names.some(n=>n.startsWith('.') || n==='node_modules/'))
  assert.ok(JSON.parse(sub.content[0].text).includes('agy-list.js'))
})
test('no root override or traversal', () => {
  const bad = ['../','host/../test','C:/','/','host\\..','.git','node_modules',root,'host/agy-list.js']
  const replies = rpc([...bad.map(path=>call({path})),call({root})])
  assert.equal(replies.length,bad.length+1)
  for (const r of replies) assert.equal(r.isError,true)
})
