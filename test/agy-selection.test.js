import test from 'node:test'
import assert from 'node:assert/strict'
import { restoreSelection, nativeSelection } from '../ui/agy-selection.js'

test('selection restores known legacy ids only', () => {
  const models = [{id:'a'}, {id:'b'}]
  const data = { models, legacyOff:true }
  assert.equal(restoreSelection(data, () => '["a"]')[1].hidden, true)
  assert.equal(restoreSelection(data, () => 'bad'), models)
  assert.equal(restoreSelection({ models }, () => '["a"]'), models)
})

test('selection expands only exact variants', () => {
  const rows = [{id:'m_HIGH', label:'M High'}, {id:'m-low', label:'M (Low)'}, {id:'m-max', label:'Other'}]
  assert.deepEqual(nativeSelection([{id:'m'}], rows), rows.slice(0,2))
  assert.deepEqual(nativeSelection([{id:'m', hidden:true}], rows), [])
  assert.deepEqual(nativeSelection([], rows), [])
})
