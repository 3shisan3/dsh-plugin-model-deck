import test from 'node:test'
import assert from 'node:assert/strict'
import { groupModels, exactModel } from '../host/agy-models.js'

test('medium compatibility applies only to plain models', () => {
  const plain = { id: 'p', label: 'P' }
  const { models, routes } = groupModels([plain, { id: 'x-low', label: 'X Low' }, { id: 'x-high', label: 'X High' }])
  const route = routes.get('p')
  assert.deepEqual(models[0], plain)
  assert.deepEqual(route.reasoning, { defaultEffort: 'medium', efforts: [{ id: 'medium', name: 'medium' }] })
  assert.equal(exactModel(route), 'p')
  assert.equal(exactModel(route, 'medium'), 'p')
  assert.equal(exactModel(route, 'high'), undefined)
  assert.equal(exactModel(routes.get('x'), 'medium'), undefined)
  assert.equal(exactModel(routes.get('x'), 'high'), 'x-high')
})
