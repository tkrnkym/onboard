import assert from 'node:assert/strict'
import worker from './worker.mjs'
const url='https://onboard.tkrnkym.workers.dev'
const env={OWNER_EMAIL:'test@example.invalid',PRIVATE:{get:async k=>k==='dashboard'?null:k==='ui:/index.html'?'app':{at:k==='live:peers'?1:Date.now(),data:{ok:true}}}}
const owner={access:{getIdentity:async()=>({email:env.OWNER_EMAIL})}}
const send=(path,ctx={},method='GET',site='same-origin')=>worker.fetch(new Request(url+path,{method,headers:{'Sec-Fetch-Site':site,'Cf-Access-Authenticated-User-Email':env.OWNER_EMAIL}}),env,ctx)
for(const path of ['/','/assets/main.js','/api/summary','/api/notion']){
 assert.equal((await send(path)).status,403)
 assert.equal((await send(path,{access:{getIdentity:async()=>({email:'other@example.invalid'})}})).status,403)
}
assert.equal(await (await send('/',owner)).text(),'app')
assert.deepEqual(await (await send('/api/summary',owner)).json(),{ok:true})
assert.equal((await send('/api/summary',owner,'GET','cross-site')).status,403)
assert.equal((await send('/api/peers',owner)).status,503)
assert.equal((await send('/api/other',owner)).status,404)
assert.equal((await send('/api/summary',owner,'POST')).status,405)
assert.equal((await send('/worker.mjs',owner)).status,404)
assert.equal((await send('/',owner)).headers.get('Cache-Control'),'private, no-store')
console.log('access, read-only routes, freshness and cache tests passed')
const names=['summary','notion','costs','vaults','peers']
const parts=Object.fromEntries(names.map(name=>[name,{at:Date.now(),data:{name}}]))
let bundle={schema:1,parts}
const calls=[]
env.PRIVATE.get=async key=>{calls.push(key);return key==='dashboard'?bundle:{at:Date.now(),data:{old:true}}}
for(const name of names){
 calls.length=0
 assert.deepEqual(await (await send('/api/'+name,owner)).json(),{name})
 assert.deepEqual(calls,['dashboard'])
}
delete parts.costs
assert.equal((await send('/api/costs',owner)).status,503)
assert.equal((await send('/api/vaults',owner)).status,200)
for(const at of [Date.now()-361000,Date.now()+31000,null,String(Date.now())]){
 parts.peers.at=at
 assert.equal((await send('/api/peers',owner)).status,503)
}
bundle={schema:2,parts}
assert.equal((await send('/api/notion',owner)).status,503)
bundle=null
assert.deepEqual(await (await send('/api/notion',owner)).json(),{old:true})
console.log('dashboard isolation, partial data, freshness and legacy fallback passed')
