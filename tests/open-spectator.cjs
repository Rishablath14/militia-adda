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
 const signals=await p.evaluate(()=>{
  const names=[],room=spectatorRoom(names,['Blue','Orange','Purple','Yellow','Green'],()=>{})
  const known=[{name:'Echo',team:'Blue'},{name:'Fox',team:'Green'}]
  const totals={Blue:4,Green:3}
  room.feed('joined','Spark')
  room.feed('kill','Spark','Echo')
  room.observe(known,totals,false)
  const early=room.side('Echo')
  const tracker=room.observe(known.slice().reverse(),totals,false)
  const incomplete=tracker.observe(known,{Blue:4},100)
  const changed=[{name:'Echo',team:'Green'},{name:'Fox',team:'Green'}]
  room.observe(changed,totals,false)
  room.observe(changed,totals,false)
  const split=[{name:'Ranger1'},{name:'Ranger1'}]
  room.separate([{name:'Ranger1'},{name:'RangerI'}],split)
  if(split[0].name!=='Ranger1'||split[1].name!=='RangerI')throw Error('Distinct handles merged')
  const ambiguous=room.side('Echo')
  const unmarked=room.side('Spark')
  return {names,unconfirmed:!early,ambiguous:!ambiguous,unmarked:!unmarked,partialRejected:!incomplete}
 })
 assert.deepEqual(signals,{names:['Spark','Echo','Fox'],unconfirmed:true,ambiguous:true,unmarked:true,partialRejected:true})
 await p.setViewportSize({width:375,height:812})
 const snapshot=()=>p.evaluate(()=>[careers.key,careers.tv,careers.live,'miniRoster','militiaVoice'].map(k=>localStorage.getItem(k)))
 await p.evaluate(()=>{
  const groups=[[{name:'LocalOne'}],[{name:'LocalTwo'}]]
  localStorage.miniRoster=JSON.stringify({history:[{mode:'CTF',groups,confirmedAt:1,map:'Outpost'}],players:groups.flat()})
  localStorage.setItem(careers.live,JSON.stringify({version:1,saved:Date.now(),stats:[],calls:[],memory:{round:{players:[]}}}))
  localStorage.setItem(careers.tv,'[]')
 })
 const before=await snapshot()
 for(const mode of ['TDM','CTF']){
  await p.click('#openRoom')
  await p.waitForSelector('#openRoom[aria-current]')
  assert.equal(await p.isVisible('#resumeLive'),false)
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  await p.evaluate(mode=>{
   const canvas=document.createElement('canvas');canvas.width=800;canvas.height=480
   const ctx=canvas.getContext('2d')
   navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,2,2),150);return canvas.captureStream(6)}
   speechSynthesis.getVoices=()=>[{name:'Neel',voiceURI:'Neel',lang:'hi-IN',localService:true}]
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
   speechSynthesis.speak=u=>{u.onstart();setTimeout(()=>u.onend?.(),40)}
   const rows=['Falcon','Mango'].map((name,i)=>({name,team:i?(mode==='CTF'?'Orange':'Green'):'Blue',kills:1-i,deaths:i,points:1-2*i}))
   window.snap=(end=false)=>{window.readMMC=()=>({rows,lines:end?['GAME OVER']:['Falcon killed Mango [M4]'],time:end?'':'01:24',
    totals:mode==='TDM'?{Blue:1,Green:-1}:{},ctf:mode==='CTF'?[2,1]:null})}
   snap()
  },mode)
  await p.click('#start');await p.click('#begin')
  await p.waitForFunction(mode=>document.querySelector('#lineUp').textContent.includes(mode),mode)
  assert.match(await p.textContent('#lineUp'),/Blue · Falcon/)
  assert.match(await p.textContent('#lineUp'),mode==='CTF'?/Orange · Mango/:/Green · Mango/)
  await p.waitForFunction(()=>document.querySelector('#log').textContent.includes('Falcon'))
  await p.evaluate(()=>snap(true))
  await p.waitForSelector('#recaps[open]')
  assert.match(await p.textContent('#recaps h3'),/Blue/i)
  assert.doesNotMatch(await p.textContent('#recaps'),/LocalOne|LocalTwo|Outpost/)
  await p.click('#stop')
  assert.deepEqual(await snapshot(),before)
  await p.click('#squadRoom')
  await p.waitForSelector('#squadRoom[aria-current]')
  assert.match(await p.textContent('#lineUp'),/Confirmed lineup.*Outpost/)
 }
 assert.deepEqual(errors,[])
 console.log('Open CTF and TDM offline discovery, results, isolation and squad return passed')
 }finally{await browser.close();server.close()}
})()
