import {spawn} from 'node:child_process'
import {existsSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join,delimiter,isAbsolute} from 'node:path'
import {PassThrough} from 'node:stream'
import {createInterface} from 'node:readline'

function binary() {
  const win=process.platform==='win32'
  const arch=process.arch==='arm64'?'aarch64':'x86_64'
  const dirs=(process.env.PATH || '').split(delimiter).filter(isAbsolute)
  if(win && process.env.APPDATA) dirs.push(join(process.env.APPDATA,'npm'))
  for(const dir of dirs) {
    const exe=join(dir,win?'codex.exe':'codex')
    if(existsSync(exe)) return exe
    if(win) for(const root of [join(dir,'node_modules/@openai/codex/node_modules/@openai','codex-win32-'+process.arch),join(dir,'node_modules/@openai/codex')]) {
      for(const sub of ['bin','codex']) {
        const file=join(root,'vendor',arch+'-pc-windows-msvc',sub,'codex.exe')
        if(existsSync(file)) return file
      }
    }
  }
  throw Error('Codex CLI not found')
}

export async function openCodex(signal) {
  signal.throwIfAborted()
  const exe=binary()
  const cwd=await mkdtemp(join(tmpdir(),'model-deck-'))
  let child
  try {
    child=spawn(exe,['app-server','--listen','stdio://','-c','approval_policy="never"','-c','sandbox_mode="read-only"','-c','features.hooks=false','-c','features.plugins=false','-c','features.apps=false','-c','mcp_servers={}','-c','features.multi_agent=false','-c','features.js_repl=false','-c','features.shell_tool=false','-c','web_search="disabled"'],{cwd,windowsHide:true,shell:false,stdio:['pipe','pipe','ignore']})
  } catch(err) {await rm(cwd,{recursive:true,force:true});throw err}
  const ended=new Promise(resolve=>child.once('close',resolve))
  const pending=new Map(),events=new PassThrough({objectMode:true})
  let next=1,closed=false,cleanup
  function stop() {
    if(closed) return
    closed=true
    for(const waiter of pending.values()) waiter.reject(Error('Codex closed'))
    pending.clear();events.end()
    child.stdin.destroy(); if(child.exitCode==null) child.kill()
  }
  function close(){
    signal.removeEventListener('abort',stop);stop()
    return cleanup??=ended.then(()=>rm(cwd,{recursive:true,force:true,maxRetries:3})).catch(()=>{})
  }
  signal.addEventListener('abort',stop,{once:true})
  child.on('error',stop);child.on('close',stop);child.stdin.on('error',stop);child.stdout.on('error',stop)
  const send=msg=>child.stdin.write(JSON.stringify(msg)+'\n')
  const call=(method,params)=>new Promise((resolve,reject)=>{
    if(closed) return reject(Error('Codex closed'))
    const id=next++; pending.set(id,{resolve,reject}); send({id,method,params})
  })
  const lines=createInterface({input:child.stdout,crlfDelay:Infinity})
  lines.on('line',line=>{
    if(closed) return
    if(line.length>16777216) return stop()
    let msg;try {msg=JSON.parse(line)} catch {return stop()}
    if(msg?.method){
      if(msg.id!=null) send({id:msg.id,error:{code:-32601,message:'Local actions not permitted'}})
      if(events.readableLength>4096 || events.writableLength>4096) return stop()
      events.write(msg); return
    }
    const waiter=pending.get(msg?.id); if(!waiter) return
    pending.delete(msg.id)
    if(msg.error) waiter.reject(Object.assign(Error('Codex RPC rejected'),{code:msg.error.code}))
    else waiter.resolve(msg.result)
  })
  try {
    signal.throwIfAborted()
    await call('initialize',{clientInfo:{name:'model_deck',title:'Model Deck',version:'0.2.0'},capabilities:{experimentalApi:true}})
    send({method:'initialized'})
    return {call,events,close,cwd}
  } catch(e){await close();throw e}
}

export async function discover(signal,open=openCodex) {
  const rpc=await open(AbortSignal.any([signal,AbortSignal.timeout(10000)]))
  try {
    const {account}=await rpc.call('account/read',{refreshToken:false})
    if(!account) return {state:'signedOut',models:[]}
    if(!['chatgpt','chatgptAuthTokens'].includes(account.type)) return {state:'signedOut',models:[]}
    const found=new Map()
    let cursor=null
    do {
      const page=await rpc.call('model/list',{cursor,limit:100,includeHidden:false})
      for(const m of page.data) {
        const id=m.model || m.id
        if(!m.hidden && typeof id==='string' && /^[a-z0-9_.:-]{1,128}$/i.test(id)) found.set(id,{id,name:m.displayName||id})
      }
      cursor=page.nextCursor
    } while(cursor && found.size<500)
    return {state:found.size?'ready':'unavailable',models:[...found.values()]}
  } finally {await rpc.close()}
}
