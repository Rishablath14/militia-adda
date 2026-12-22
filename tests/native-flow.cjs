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
 for(const mode of ['Normal','CTF']){
  await p.evaluate(mode=>{
   const groups=['A','B'].map(team=>Array.from({length:4},(_,j)=>({name:team+'Player'+j})))
   localStorage.miniRoster=JSON.stringify({players:groups.flat(),history:[{mode,confirmedAt:Date.now(),groups}]})
  },mode)
  await p.reload()
  await p.waitForFunction(()=>speechSynthesis.getVoices().some(v=>v.localService&&v.name==='Neel'))
  await p.evaluate(mode=>{
   const menu=document.querySelector('#voiceChoice')
   menu.value=[...menu.options].find(o=>o.text.includes('Neel')).value
   menu.dispatchEvent(new Event('change'))
   const c=document.createElement('canvas');c.width=800;c.height=480
   const ctx=c.getContext('2d')
   navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,1,1),150);return c.captureStream(6)}
   window.played=[]
   const native=speechSynthesis.speak.bind(speechSynthesis)
   speechSynthesis.speak=u=>{
    const entry={voice:u.voice.name,text:u.text}
    played.push(entry)
    for(const k of ['start','end','error'])u.addEventListener(k,()=>entry[k]=performance.now())
    native(u)
   }
   const rows=JSON.parse(localStorage.miniRoster).players.map(p=>({...p,kills:0,deaths:0,points:0}))
   window.snap=(blue,orange,time,over=false)=>{
    window.readMMC=()=>({rows:mode==='CTF'?[]:rows,lines:over?['GAME OVER']:[],time,
     ctf:mode==='CTF'?[blue,orange]:null,totals:mode==='Normal'?{Blue:blue,Orange:orange}:{}})
   }
   snap(1,2,'00:35')
  },mode)
  await p.click('#start');await p.click('#begin')
  await p.waitForFunction(()=>played[0]?.start&&document.querySelector('.mmcBoard').textContent.includes('Blue'))
  await p.evaluate(()=>snap(2,2,'00:30'))
  await p.waitForFunction(()=>played[1]?.start)
  await p.evaluate(()=>snap(3,2,'00:10'))
  await p.waitForFunction(()=>played[2]?.start).catch(async e=>{console.log(await p.evaluate(()=>[played,document.querySelector('#log').innerText]));throw e})
  await p.evaluate(()=>snap(3,2,'',true))
  await p.waitForFunction(()=>played[3]?.end,null,{timeout:20000})
  await p.waitForTimeout(600)
  const data=await p.evaluate(()=>played)
  console.log(mode,data.map((e,i)=>[e.text,i?Math.round(e.start-data[i-1].end):0]))
  assert.equal(data.length,4)
  assert.equal(new Set(data.map(e=>e.text)).size,4)
  assert(data.every((e,i)=>e.voice==='Neel'&&e.end>e.start&&!e.error&&(!i||e.start>=data[i-1].end)))
  await p.click('#stop')
 }
 assert.deepEqual(errors,[])
 }finally{await browser.close();server.closeAllConnections();server.close()}
})()
