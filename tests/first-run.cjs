const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:375,height:824},reducedMotion:'reduce'})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 p.setDefaultTimeout(6000)
 const url=pathToFileURL(process.cwd()+'/').href
 await p.goto(url+'index.html')
 assert(await p.isVisible('#fresh'))
 await p.click('#fresh')
 await p.click('#beginRoster')
 for(const name of ['Quartz','Zephyr']){
  if(name==='Zephyr')await p.click('#add')
  await p.fill('#playerName',name);await p.click('form button.accent')
 }
 await p.reload()
 const roster=await p.evaluate(()=>localStorage.miniRoster)
 assert.equal(JSON.parse(roster).players.length,2)
 for(const file of ['index','hall','tv','notices']){
  await p.goto(url+file+'.html')
  for(const width of [320,375,768,1120,1440]){
   await p.setViewportSize({width,height:820})
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width,file+' '+width)
  }
 }
 await p.goto(url+'tv.html')
 const total=await p.evaluate(()=>{
  const m=tvMemory(id=>document.getElementById(id),false,'Crossfire')
  function round(i){
   m.reset()
   const ctf=i%2===0
   for(let j=0;j<80;j++)m.event('kill',j%3?'Quartz':'Zephyr',j%3?'Zephyr':'Quartz',false,'M4')
   if(ctf){m.score(1,0,20);m.event('flag','Quartz')}
   const score=ctf?'Blue 1 – 0 Orange':'TDM · Blue 26 · Orange -26'
   m.finish(score);m.finish(score)
  }
  const now=Date.now,fixed=now()
  Date.now=()=>fixed
  try{for(let i=0;i<80;i++)round(i)}finally{Date.now=now}
  const before=JSON.stringify(careers.bundle().stores)
  const write=Storage.prototype.setItem
  for(const failure of [careers.tv,careers.key]){
   let triggered=false
   Storage.prototype.setItem=function(k,v){
    if(k===failure){triggered=true;throw new DOMException('Full','QuotaExceededError')}
    return write.call(this,k,v)
   }
   try{round(81)}finally{Storage.prototype.setItem=write}
   if(!triggered||JSON.stringify(careers.bundle().stores)!==before)throw Error('Failed rollback '+failure)
   if(!document.querySelector('.tvRecap[open] [role=status]').textContent.includes('save failed'))throw Error('No warning')
  }
  round(82)
  return [careers.read(careers.tv).length,careers.period().map(p=>p.games),localStorage.miniRoster]
 })
 assert.deepEqual(total,[20,[81,81],roster])
 assert.deepEqual(errors,[])
 console.log('Offline first run, 5 widths, 80 simulated rounds, 2 failed writes and next save passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
