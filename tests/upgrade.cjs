// Usage: node tests/upgrade.cjs <old extracted release> <new extracted release>
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http'),path=require('node:path')
async function assertActivated(context,suffix){
 const deadline=Date.now()+12000
 while(Date.now()<deadline){
  for(const worker of context.serviceWorkers()){
   const ready=await worker.evaluate(async suffix=>{
    const keys=(await caches.keys()).filter(key=>key.startsWith('militia-'))
    return keys.length===1&&keys[0].endsWith(suffix)&&
     self.registration.active?.state==='activated'&&!self.registration.waiting
   },suffix).catch(()=>false) // Chrome may retire the previous worker mid-check.
   if(ready)return
  }
  await new Promise(resolve=>setTimeout(resolve,100))
 }
 assert.fail('The replacement worker did not activate after closing the old client')
}
let root=process.argv[2]
const server=http.createServer((req,res)=>{
 const file=req.url.slice(1)
 if(!/^[a-zA-Z0-9_.\/-]+$/.test(file)||file.includes('..')||!fs.existsSync(path.join(root,file))){res.writeHead(404);res.end();return}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'})[file.split('.').pop()]||'application/octet-stream')
 res.end(fs.readFileSync(path.join(root,file)))
})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const b=await chromium.launch({channel:'chrome'})
 try{
 const ctx=await b.newContext({viewport:{width:375,height:825},reducedMotion:'reduce'})
 let p=await ctx.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const go=f=>p.goto('http://127.0.0.1:'+server.address().port+'/'+f+'.html')
 await go('index')
 await p.evaluate(()=>{
  const s=JSON.parse(localStorage.miniRoster)
  Object.assign(s.players[0],{name:'My Buddy',t:0,r:2,spoken:'बडी'})
  s.players[1].off=true;s.pool=['Pyramid','Crossfire'];s.map='Pyramid';s.skin=2
  s.pairs=[[s.players[0].id,s.players[2].id,true]]
  localStorage.miniRoster=JSON.stringify(s)
  localStorage.tvDuo='on';localStorage.tvCrop='[0,0,1,1]'
  localStorage.militiaVoice=JSON.stringify({id:'Neel|hi-IN',rate:1.05})
 })
 await p.reload()
 await p.click('#fast');await p.click('#startMatch')
 await go('tv')
 await p.evaluate(()=>{
  const m=tvMemory(id=>document.getElementById(id),false)
  m.reset();m.event('kill','My Buddy','Nova');m.finish('Blue wins')
 })
 const saved=()=>p.evaluate(()=>Object.fromEntries(['militiaCareer.v1','miniRoster','militiaTV.rounds.v1','militiaVoice','tvDuo','tvCrop'].map(k=>[k,localStorage.getItem(k)])))
 const before=await saved()
 const careerCount=await p.evaluate(()=>typeof careers==="undefined"?0:careers.period().length)
 assert.equal(JSON.parse(before.miniRoster).history.length,1)
 root=process.argv[3]
 await go('index')
 await p.evaluate(()=>navigator.serviceWorker.getRegistration().then(reg=>reg?.update()))
 // A reload alone can still be controlled by the previous cache-first release.
 const worker=fs.readFileSync(path.join(root,'sw.js'),'utf8')
 const target=(worker.match(/scopePrefix\+'(-\w+)'/)?.[1]||'')+worker.match(/prefix\+'(-\d+)'/)[1]
 await p.waitForFunction(async suffix=>{
  const reg=await navigator.serviceWorker.getRegistration()
  return !!reg?.waiting&&reg.waiting.state==='installed'||(!reg?.installing&&(await caches.keys()).some(k=>k.endsWith(suffix)))
 },target,{timeout:12000})
 // Release the old client before reopening. Cache creation alone can precede activation.
 await p.close()
 await assertActivated(ctx,target)
 p=await ctx.newPage()
 p.on('pageerror',e=>errors.push(e.message))
 await go('index')
 await p.waitForFunction(async suffix=>{
  const keys=(await caches.keys()).filter(k=>k.startsWith('militia-'))
  return keys.length===1&&keys[0].endsWith(suffix)&&navigator.serviceWorker.controller
 },target,{timeout:12000})
 await p.context().setOffline(true)
 await p.reload()
 const expected=fs.readFileSync(path.join(root,'app.js'),'utf8')
 assert.equal(await p.evaluate(async code=>(await (await fetch('app.js')).text())===code,expected),true,'Offline app must match the selected release')
 assert.deepEqual(await saved(),before)
 assert.equal(await p.evaluate(()=>careers.validate(careers.read(careers.snapshot))),JSON.parse(before.miniRoster).players.length)
 await go('tv')
 assert.deepEqual(await saved(),before)
 await go('hall')
 assert.equal(await p.evaluate(()=>careers.period().length),careerCount)
 await p.evaluate(()=>{const s=JSON.parse(localStorage.miniRoster);delete s.rosterImported;localStorage.miniRoster=JSON.stringify(s)})
 await go('index')
 const restored=await saved()
 assert.deepEqual({...restored,miniRoster:JSON.parse(restored.miniRoster)},{...before,miniRoster:JSON.parse(before.miniRoster)})
 assert.deepEqual(errors,[])
 console.log('Same origin upgrade, recovery, old recaps and legacy roster passed')
 }finally{await b.close();server.close()}
})()
