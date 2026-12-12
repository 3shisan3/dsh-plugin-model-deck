import test from 'node:test'
import assert from 'node:assert/strict'
import {change,decode,publicState} from '../host/store.js'
const create = (state,provider,key)=>change(state,{action:'save',provider,key,revision:state.revision})
const empty = decode()
const a = {name:'A',baseUrl:'https://example.invalid/v1',models:[{id:'custom/one'}]}
const initial = create(empty,a,'only-test')
test('no keys in list; unchanged endpoint preserves key',()=>{
  const visible = publicState(initial)
  assert.equal(visible.providers[0].hasKey,true)
  assert.ok(!JSON.stringify(visible).includes('only-test'))
  assert.equal(create(initial,visible.providers[0]).providers[0].key,'only-test')
})
test('new URL cannot inherit an old key',()=>{
  const p=publicState(initial).providers[0]
  assert.throws(()=>create(initial,{...p,baseUrl:'https://changed.invalid'}))
  assert.equal(create(initial,{...p,baseUrl:'http://localhost:8888'}).providers[0].key,'')
})
test('reject embedded credentials, query parameters, plain remote HTTP',()=>{
  for(const baseUrl of ['https://secret@example.invalid','http://example.invalid','https://example.invalid?key=x','file:///tmp']) assert.throws(()=>create(empty,{...a,baseUrl},'x'))
})
test('duplicate model, name and stale revision rejected',()=>{
  assert.throws(()=>create(initial,a,'x'))
  assert.throws(()=>create(empty,{...a,models:[...a.models,...a.models]},'x'))
  assert.throws(()=>change(initial,{revision:0,action:'delete',id:initial.providers[0].id}))
})
test('two instances can share URL and model ID without sharing keys',()=>{
  const next=create(initial,{...a,name:'B'},'other')
  const [first,second]=next.providers
  assert.notEqual(first.id, second.id)
  const left=change(next,{action:'delete',revision:2,id:first.id})
  assert.deepEqual(left.providers,[second]);assert.ok(!JSON.stringify(left).includes('only-test'))
})
