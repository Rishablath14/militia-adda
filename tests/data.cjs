// Run in an extracted release. Mimic an extensionless static host and a stalled hotspot.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http')
let stall=false,revision=0,broken=false
const unexpected=[]
const server=http.createServer((req,res)=>{
 let f=req.url.split('?')[0].slice(1)||'index'
 if(stall&&f!=='sw.js'){unexpected.push(f);return}
 if(['hall.html','tv.html','index.html'].includes(f)){res.writeHead(301,{Location:'/'+f.slice(0,-5)});res.end();return}
 if(['index','tv','hall'].includes(f))f+='.html'
 if(!/^[a-zA-Z0-9_.\/-]+$/.test(f)||f.includes('..')||!fs.existsSync(f)||broken&&f==='tv/ocr.js'){res.writeHead(404);res.end();return}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',webmanifest:'application/manifest+json'})[f.split('.').pop()]||'application/octet-stream')
 res.end(f==='sw.js'?fs.readFileSync(f,'utf8').replace("prefix+'-33'","prefix+'-"+(33+revision)+"'"):fs.readFileSync(f))
})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const b=await chromium.launch({channel:'chrome'})
 try{
 const origin='http://127.0.0.1:'+server.address().port+'/'
 const ctx=await b.newContext({viewport:{width:375,height:825}})
 let p=await ctx.newPage()
 p.setDefaultTimeout(12000)
 const ready=()=>p.waitForSelector('#offlineStatus[data-state=ready]')
 const go=async file=>{await p.goto(origin+file,{timeout:4500});await ready()}
 await go('index')
 await ctx.setOffline(true)
 p.on('pageerror',e=>unexpected.push(e.message))
 const stores=()=>p.evaluate(()=>careers.bundle().stores)
 await p.evaluate(()=>{
  const r=JSON.parse(localStorage.miniRoster)
  r.pairs=[[r.players[0].id,r.players[1].id,true]]
  const m={date:'Today',map:'Crossfire',groups:[[r.players[0]],[r.players[1]]]}
  r.history=[{...m,confirmedAt:123},{...m,confirmedAt:122,date:'Yesterday'}]
  r.archivedSplits=[m]
  localStorage.miniRoster=JSON.stringify(r)
  localStorage[careers.key]=JSON.stringify({all:[],days:[],ids:[123]})
  localStorage[careers.tv]=JSON.stringify([{at:123,result:'Won',players:[],duels:[]}])
  localStorage.militiaVoice=JSON.stringify({id:'Neel',rate:1})
  localStorage.unrelated='keep'
 })
 await p.reload()
 const old=await stores(),click=s=>p.click(s)
 const menu=async()=>{await click('#themes');await click('#manageData')}
 const confirm=async()=>{await Promise.all([p.waitForEvent('load'),click('#dataConfirm')])}
 assert(await p.evaluate(()=>{
  const raw=localStorage.miniRoster
  const other=JSON.stringify({...JSON.parse(raw),skin:3})
  localStorage.miniRoster=other
  const guarded=!save()&&localStorage.miniRoster===other
  localStorage.miniRoster=raw
  return guarded
 }))
 await p.evaluate(()=>{
  const write=Storage.prototype.setItem
  Storage.prototype.setItem=function(k,v){
   if(k===careers.snapshot)throw new DOMException('Full','QuotaExceededError')
   return write.call(this,k,v)
  }
 })
 await menu();await click('[data-reset=season]');await click('#dataConfirm')
 assert.match(await p.textContent('#title'),/Could not complete/)
 assert.deepEqual(await stores(),old)
 await p.reload()
 await menu()
 await p.evaluate(()=>window.samePage=true)
 for(const key of ['awards','tv']){
  await click('[data-reset='+key+']');await click('#dataConfirm')
  assert(await p.evaluate(()=>window.samePage&&document.querySelector('dialog').open))
  assert(await p.isDisabled('[data-reset='+key+']'))
 }
 await click('#undoData')
 assert.equal((await stores())['militiaTV.rounds.v1'],old['militiaTV.rounds.v1'])
 assert(JSON.parse((await stores()).miniRoster).history.every(m=>m.awardsCleared))
 await p.evaluate(file=>careers.restore(file),{format:'militia-1',stores:old})
 await p.reload()
 const hall=await ctx.newPage()
 await hall.goto(origin+'hall#backup')
 await hall.waitForSelector('#exportAll')
 for(const key of ['archive','match','awards','history','hall','tv','stats','season','factory']){
  console.log(key)
  if(key==='match'||key==='archive'){
   await click('#historyBtn');if(key==='archive'){await click('#content summary');await click('#content details button[data-index]')}
   else await click('button[data-index="1"]')
   await click('#deleteMatch')
  }else{
   await menu()
   await click('[data-reset='+key+']')
  }
  if(key==='factory'){
   await click('#dataConfirm');await click('#dataCancel')
   assert.deepEqual(await stores(),old)
   await click('[data-reset=factory]');await click('#dataConfirm')
  }
  if(key==='factory')await confirm()
  else{
   await click('#dataConfirm')
   assert(await p.isVisible(key==='match'||key==='archive'?'.successLine':'#undoData'))
  }
  const actual=await stores(),r=JSON.parse(actual.miniRoster)
  assert.equal(await p.evaluate(()=>localStorage.unrelated),'keep')
  if(key==='factory'){
   await hall.waitForSelector('#recover',{state:'hidden'})
   assert.equal(r.players.length,0)
   assert.equal(r.history.length,0)
   assert.equal(actual.militiaVoice,null)
   assert(!await p.evaluate(()=>localStorage[careers.snapshot]?.includes('Neel')))
   break
  }
  const expected={...old},base=JSON.parse(old.miniRoster)
  if(key==='archive')base.archivedSplits=[]
  if(key==='match')base.history.pop()
  if(['stats','awards'].includes(key))base.history.forEach(m=>m.awardsCleared=true)
  if(['history','season'].includes(key)){base.history=[];base.archivedSplits=[]}
  if(['stats','season','hall'].includes(key))expected['militiaCareer.v1']=null
  if(['stats','season','tv'].includes(key))expected['militiaTV.rounds.v1']=null
  expected.miniRoster=JSON.stringify(base)
  assert.deepEqual(actual,expected)
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage[careers.snapshot]).stores),old)
  if(key==='season'){
   await hall.waitForSelector('#recover')
   hall.once('dialog',d=>d.accept())
   await Promise.all([hall.waitForEvent('load'),hall.click('#recover')])
  }else await p.evaluate(()=>careers.restore(JSON.parse(localStorage[careers.snapshot])))
  await p.reload()
  assert.deepEqual(await stores(),old)
 }
 assert.deepEqual(unexpected,[])
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)})
