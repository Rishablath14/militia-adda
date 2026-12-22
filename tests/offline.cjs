// Run in an extracted release. Mimic an extensionless static host and a stalled hotspot.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),http=require('node:http')
let stall=false,revision=0,broken=false
const unexpected=[]
const server=http.createServer((req,res)=>{
 let f=req.url.split('?')[0].slice(1)||'index'
 if(stall&&f!=='sw.js'){unexpected.push(f);return}
 if(['notices.html','hall.html','tv.html','index.html'].includes(f)){res.writeHead(301,{Location:'/'+f.slice(0,-5)});res.end();return}
 if(['index','tv','hall','notices'].includes(f))f+='.html'
 if(!/^[a-zA-Z0-9_.\/-]+$/.test(f)||f.includes('..')||!fs.existsSync(f)||broken&&f==='tv/ocr.js'){res.writeHead(404);res.end();return}
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml',webmanifest:'application/manifest+json'})[f.split('.').pop()]||'application/octet-stream')
 res.end(f==='sw.js'?fs.readFileSync(f,'utf8').replace(/prefix\+'-\d+'/,"prefix+'-"+(52+revision)+"'"):fs.readFileSync(f))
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
 broken=true
 await p.goto(origin)
 await p.waitForSelector('#offlineStatus[data-state=retry]')
 broken=false
 await p.evaluate(()=>window.dispatchEvent(new Event('online')))
 await ready()
 console.log('Initial interrupted download recovered')
 let before=await p.evaluate(()=>localStorage.miniRoster)
 assert(before)
 stall=true
 await p.goto(origin+'notices',{timeout:4500})
 assert.equal(await p.locator('details').count(),4)
 await go('index.html?hotspot=1')
 await go('hall')
 await go('tv.html')
 assert.deepEqual(unexpected,[])
 await ctx.setOffline(true)
 await p.close()
 p=await ctx.newPage()
 await go('tv')
 await p.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1280;c.height=720
  const ctx=c.getContext('2d')
  ctx.fillStyle='#181825';ctx.fillRect(0,0,1280,720);ctx.fillStyle='white';ctx.font='bold 38px Arial'
  ctx.fillText('Falcon was killed by Ranger',45,640)
  navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,1,1),180);return c.captureStream(5)}
 })
 await p.click('#start');await p.click('#begin')
 await p.waitForFunction(()=>document.querySelector('#log').children.length>=1)
 console.log('Offline OCR',await p.innerText('#log'))
 await p.click('#stop')
 await go('hall.html')
 await go('')
 assert.equal(await p.evaluate(()=>localStorage.miniRoster),before)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),375)
 await p.click('#fast')
 await p.waitForSelector('#startMatch')
 await p.click('#startMatch')
 await p.click('.versus button')
 await p.click('#enableCommentary')
 await p.waitForSelector('.matchTV #start')
 const started=await p.evaluate(()=>localStorage.miniRoster)
 assert.equal(JSON.parse(started).history.length,JSON.parse(before).history.length+1)
 before=started
 await p.evaluate(()=>{
  const c=document.createElement('canvas');c.width=1280;c.height=720
  const ctx=c.getContext('2d')
  window.drawFeed=text=>{
   ctx.fillStyle='#181825';ctx.fillRect(0,0,1280,720)
   ctx.fillStyle='white';ctx.font='bold 38px Arial';ctx.fillText(text,45,640)
  }
  const [first,second]=JSON.parse(localStorage.miniRoster).history[0].groups
  drawFeed(first[0].name+' was killed by '+second[0].name)
  navigator.mediaDevices.getDisplayMedia=async()=>{
   window.feed=c.captureStream(5)
   setInterval(()=>ctx.fillRect(0,0,1,1),180)
   return feed
  }
 })
 console.log('Local Hindi voices',await p.evaluate(()=>speechSynthesis.getVoices().filter(v=>v.localService&&v.lang.startsWith('hi')).map(v=>v.name)))
 if(process.env.CHECK_NEEL)await p.evaluate(()=>{
  const menu=document.querySelector('.matchTV #voiceChoice')
  menu.value=[...menu.options].find(o=>o.text.includes('Neel')).value
  menu.dispatchEvent(new Event('change'))
  window.playback=[]
  const speak=speechSynthesis.speak.bind(speechSynthesis)
  speechSynthesis.speak=u=>{
   const item={name:u.voice?.name,state:'queued'}
   playback.push(item)
   for(const type of ['start','end','error'])u.addEventListener(type,e=>item.state=e.error||type)
   speak(u)
  }
 })
 await p.click('.matchTV #start')
 await p.click('.matchTV #begin')
 await p.waitForFunction(()=>document.querySelectorAll('.matchTV #log li').length===1)
 if(process.env.CHECK_NEEL){
  try{await p.waitForFunction(()=>playback.length>=2&&playback.at(-1).state==='end',null,{timeout:18000})}
  finally{console.log('Native speech events',await p.evaluate(()=>playback))}
  assert(await p.evaluate(()=>playback.every(u=>u.name==='Neel'&&u.state==='end')))
 }
 await p.click('.matchTV #begin')
 await p.evaluate(()=>drawFeed('Blue captured the flag'))
 await p.waitForTimeout(850)
 assert.equal(await p.locator('.matchTV #log li').count(),1)
 await p.click('.matchTV #begin')
 await p.waitForFunction(()=>document.querySelectorAll('.matchTV #log li').length===2)
 await p.waitForTimeout(1200)
 assert.equal(await p.locator('.matchTV #log li').count(),2)
 assert.equal(await p.textContent('.matchTV .castBanner b'),'Flag captured')
 assert(await p.isVisible('.matchTV .castBanner'))
 console.log('Offline match log',await p.innerText('.matchTV #log'))
 await p.click('#returnMatch')
 await p.waitForFunction(()=>feed.getVideoTracks()[0].readyState==='ended')
 await go('index.html')
 assert.equal(await p.evaluate(()=>localStorage.miniRoster),before)
 console.log('Offline start, kill, pause, flag, cleanup and saved history passed')
 stall=false
 await ctx.setOffline(false)
 await p.waitForTimeout(500)
 const update=()=>p.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update()})
 revision=1;broken=true
 await update()
 await p.waitForFunction(async()=>!(await navigator.serviceWorker.getRegistration()).installing)
 await ready()
 assert(await p.evaluate(async()=>!!(await caches.match('tv/ocr.js'))))
 broken=false;revision=2
 await update()
 await p.waitForSelector('#offlineStatus[data-state=update]')
 await p.close()
 p=await ctx.newPage()
 await go('')
 await p.waitForFunction(async()=>!!(await caches.keys()).find(k=>k.endsWith('-54')))
 assert.equal(await p.evaluate(()=>localStorage.miniRoster),before)
 console.log('Stalled hotspot, offline cold start, interrupted update, next launch and data passed')
 }finally{await b.close();server.closeAllConnections();server.close()}
})()
