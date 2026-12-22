// Substitute decoded frames only. Exercise the real offline scanner, queue, speech routing and cards.
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http')
const {chromium}=require('playwright-core')
const server=http.createServer((req,res)=>{
 const f=req.url.slice(1)
 if(!/^[\w./-]+$/.test(f)||f.includes('..')||!fs.existsSync(f)){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({js:'application/javascript',css:'text/css',html:'text/html',svg:'image/svg+xml'})[f.split('.').pop()]||'application/octet-stream')
 res.end(fs.readFileSync(f))
})
;(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok))
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 p.setDefaultTimeout(10000)
 const url='http://127.0.0.1:'+server.address().port+'/tv.html'
 await p.goto(url)
 await p.waitForSelector('#offlineStatus[data-state=ready]')
 await p.context().setOffline(true)
 await p.evaluate(()=>{
  const groups=['A','B','C'].map(team=>Array.from({length:3},(_,j)=>({name:team+'Player'+j})))
  localStorage.miniRoster=JSON.stringify({players:groups.flat(),history:[{mode:'Normal',confirmedAt:1,groups}]})
 })
 await p.reload()
 await p.evaluate(()=>{
  const c=document.createElement('canvas');c.width=800;c.height=480
  const ctx=c.getContext('2d')
  navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,2,2),180);return c.captureStream(6)}
  window.lines=[]
  speechSynthesis.getVoices=()=>[{name:'Neel',voiceURI:'Neel',localService:true,lang:'hi-IN'}]
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
  speechSynthesis.speak=u=>{lines.push(u.text);u.onstart();setTimeout(()=>u.onend?.(),50)}
  const rows=JSON.parse(localStorage.miniRoster).players.map(p=>({...p,kills:0,deaths:0,points:0}))
  window.snap=(blue,purple,time,over=false)=>{
   Object.assign(rows[0],{kills:blue,deaths:purple,points:blue-purple})
   Object.assign(rows[6],{kills:purple,deaths:blue,points:purple-blue})
   window.readMMC=()=>({rows,lines:over?['GAME OVER']:[],time,totals:{}})
  }
  snap(2,0,'01:10')
 })
 await p.click('#start');await p.click('#begin')
 await p.waitForFunction(()=>document.querySelector('.mmcBoard').textContent.includes('Blue 2'))
 for(const [x,y,t,end] of [[2,2,'00:42'],[2,3,'00:23'],[2,3,'00:10'],[2,3,'',true]]){
  const n=await p.locator('#log li').count()
  await p.evaluate(args=>snap(...args),[x,y,t,end])
  await p.waitForFunction(n=>document.querySelectorAll('#log li').length>n,n)
  await p.waitForTimeout(500)
  if(end)assert.equal(await p.textContent('.castBanner b'),'Purple wins')
  else if(t==='00:42')assert.equal(await p.textContent('.castBanner b'),'Comeback')
 }
 const result=await p.evaluate(()=>({lines,log:document.querySelector('#log').innerText,round:careers.read(careers.tv)[0]}))
 console.log(result.lines)
 assert.deepEqual(errors,[])
 assert.equal(result.lines.length,5)
 assert.match(result.log,/came back from 4 down to tie/)
 assert.match(result.log,/Purple takes the lead by 1/)
 assert.equal(result.lines.filter(l=>l.includes("फ़ासला")).length,1)
 assert.match(result.log,/10 seconds left/)
 assert.match(result.log,/Full time · Purple/i)
 assert.doesNotMatch(result.log,/CTF|flag/i)
 assert.match(result.round.highlights.comeback,/Purple erased a 4-point deficit/)
 // Lingering and briefly disappearing winner banners must not cut off the result.
 await p.evaluate(()=>{window.readMMC=()=>({rows:[],lines:['Purple wins'],time:'00:10'})})
 await p.waitForTimeout(1250)
 await p.evaluate(()=>{window.readMMC=()=>({rows:[],lines:[],time:'00:10'})})
 await p.waitForTimeout(1200)
 assert.equal(await p.locator('#log li').count(),4)
 assert.equal(await p.evaluate(()=>careers.read(careers.tv).length),1)
 assert.equal(await p.evaluate(()=>lines.length),5)
 await p.evaluate(()=>snap(0,0,'04:59'))
 await p.waitForFunction(()=>document.querySelectorAll('#log li').length===0)
 await p.waitForFunction(()=>document.querySelector('.mmcBoard').textContent.includes('Blue 0'))
 await p.evaluate(()=>snap(1,0,'04:54'))
 await p.waitForFunction(()=>document.querySelector('#log').textContent.includes('Blue'))
 await p.click('#stop')
 console.log('Offline three-team TDM draw, comeback, clutch, result and saved story passed')
 }finally{await browser.close();server.closeAllConnections();server.close()}
})()
