import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { modelStatus, saveModel } from '../host/codebuddy-model.js'

async function fixture(t) {
  const dir = await fs.mkdtemp(join(await fs.realpath(tmpdir()), "deck-model-"))
  t.after(() => fs.rm(dir, { recursive: true, force: true }))
  return [dir, join(dir, "settings.json")]
}
const save = dir => saveModel(dir, "new", null, ["new"])

test("preserves unrelated bytes", async t => {
  const [dir, file] = await fixture(t)
  const text = '{"nested":[{"model":"fake"}],"n":9007199254740993,"model" : "old"}\n'
  await fs.writeFile(file, text)
  assert.deepEqual(await modelStatus(dir), { model: "old", writable: true })
  assert.deepEqual(await save(dir), { ok: false })
  assert.deepEqual(await saveModel(dir, "new", "old", ["new"]), { ok: true })
  assert.equal(await fs.readFile(file, "utf8"), text.replace("old", "new"))
})

test("missing or malformed settings fail closed", async t => {
  const [dir, file] = await fixture(t)
  assert.equal((await save(dir)).ok, false)
  assert.deepEqual(await fs.readdir(dir), [])
  for (const text of ['[]', 'null', '{//fake}', '{"model":1}', '{"model":null,"model":null}', '{"model":"bad path"}']) {
    await fs.writeFile(file, text)
    assert.deepEqual(await modelStatus(dir), { model: null, writable: false })
    assert.equal((await save(dir)).ok, false)
    assert.equal(await fs.readFile(file, "utf8"), text)
  }
})

test("allowlist and concurrent writes", async t => {
  const [dir, file] = await fixture(t)
  await fs.writeFile(file, "{}")
  for (const id of ["../fake", "", "a b", "-flag", null]) {
    assert.equal((await saveModel(dir, id, null, [id])).ok, false)
  }
  assert.equal((await saveModel(dir, "other", null, ["new"])).ok, false)
  const results = await Promise.all([save(dir), save(dir)])
  assert.equal(results.filter(r => r.ok).length, 1)
  assert.deepEqual(await fs.readdir(dir), ["settings.json"])
  assert.equal((await modelStatus(dir)).model, "new")
})

test("rejects traversal, junctions and hard links", async t => {
  const [dir, file] = await fixture(t)
  const [other] = await fixture(t)
  await fs.writeFile(file, "{}")
  const alias = join(other, "alias")
  await fs.symlink(dir, alias, "junction")
  assert.equal((await save(alias)).ok, false)
  assert.equal((await save(dir + "/dummy/..")).ok, false)
  await fs.link(file, join(other, "copy"))
  assert.equal((await save(dir)).ok, false)
  assert.equal(await fs.readFile(file, "utf8"), "{}")
})

test("preserves BOM and ignores abandoned legacy lock", async t => {
  const [dir, file] = await fixture(t)
  const text = '\uFEFF{"memo":"虚构", "model":null}\r\n'
  await fs.writeFile(file, text)
  await fs.writeFile(file + ".model-deck.lock", "fixture")
  assert.deepEqual(await save(dir), { ok: true })
  assert.equal(await fs.readFile(file, "utf8"), text.replace("null", '"new"'))
})
