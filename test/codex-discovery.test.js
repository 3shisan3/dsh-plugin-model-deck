import {test} from 'node:test'
import assert from 'node:assert/strict'
import {discover} from '../host/codex-rpc.js'
const signal=()=>new AbortController().signal
test('no subscription, no API fallback or login attempt',async()=>{
  for(const account of [null,{type:'apiKey'}]) {
    let closed=false
    const result=await discover(signal(),async()=>({call:async(method,params)=>{
      assert.equal(method,'account/read');assert.equal(params.refreshToken,false);return {account}
    },close(){closed=true}}))
    assert.deepEqual(result,{state:'signedOut',models:[]});assert.equal(closed,true)
  }
})
test('official account catalog is paged, deduped, filtered, and never echoes account fields', async()=>{
  const result=await discover(signal(),async()=>({call:async(method,p)=>{
    if(method==='account/read')return {account:{type:'chatgpt',email:'private'}}
    assert.equal(method,'model/list');assert.equal(p.includeHidden,false)
    if(!p.cursor)return {data:[{model:'alpha'},{id:'hidden',hidden:true}],nextCursor:'two'}
    return {data:[{model:'alpha'},{model:'beta',displayName:'B'}]}
  },close(){}}))
  assert.deepEqual(result,{state:'ready',models:[{id:'alpha',name:'alpha'},{id:'beta',name:'B'}]})
})
test('model errors release the transport',async()=>{
  let closed=false
  await assert.rejects(discover(signal(),async()=>({call:async()=>{throw Error('failed')},close(){closed=true}})))
  assert.ok(closed)
})
