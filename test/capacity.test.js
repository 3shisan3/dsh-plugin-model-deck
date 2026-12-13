import test from 'node:test'
import assert from 'node:assert/strict'
import {codexWindows} from '../host/capacity.js'
import {change,publicState} from '../host/store.js'
import {mkdtemp,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('use effective default, never extended maximum, fallback when unknown',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'deck-test-'))
  try {
    await writeFile(join(dir,'models_cache.json'),JSON.stringify({models:[{slug:'astra',context_window:272000,max_context_window:872000,effective_context_window_percent:95}]}))
    const [a,b]=await codexWindows([{id:'astra'},{id:'unknown'}],dir)
    assert.equal(a.contextWindow,258400);assert.equal(b.contextWindow,131072);assert.ok(b.estimated)
  } finally {await rm(dir,{recursive:true,force:true})}
})
test('API model capacity survives editing and rejects invalid values',()=>{
  const save=contextWindow=>change({revision:0,providers:[]},{revision:0,action:'save',provider:{name:'Local',baseUrl:'http://localhost:3000',models:[{id:'local',contextWindow}]}})
  assert.equal(publicState(save(12345)).providers[0].models[0].contextWindow,12345)
  for(const n of [0,-1,3.14,Infinity,'2']) assert.throws(()=>save(n))
})
