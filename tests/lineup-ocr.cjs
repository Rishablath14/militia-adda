// Full local OCR worker, synthetic mirrored window, no parser or OCR mocks.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 for(const mode of ['CTF','Normal']){
  const p=await b.newPage({offline:true})
  p.setDefaultTimeout(9000)
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(mode=>{
   const groups=[[{name:'Viper'}],[{name:'Sky'}]]
   localStorage.miniRoster=JSON.stringify({players:[...groups.flat(),{name:'Vloer',off:true},{name:'Bench',off:true}],history:[{mode,confirmedAt:1,groups}]})
   const c=document.createElement('canvas');c.width=1280;c.height=720
   const ctx=c.getContext('2d')
   window.draw=line=>{
    ctx.fillStyle='#181825';ctx.fillRect(0,0,c.width,c.height)
    ctx.fillStyle='white';ctx.font='bold 38px Arial';ctx.fillText(line,45,640)
   }
   draw('5ky was killed by Vloer')
   navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,1,1),180);return c.captureStream(5)}
  },mode)
  await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
  await p.click('#voice');await p.click('#start');await p.click('#begin')
  try{await p.waitForFunction(()=>document.querySelector('#log li'))}
  finally{console.log(mode,await p.textContent('#raw'),await p.textContent('#log'))}
  assert.match(await p.textContent('#log'),/Viper → Sky/)
  await p.evaluate(()=>draw('Sky was killed by Viper'))
  await p.waitForTimeout(1100)
  await p.evaluate(()=>draw('Viper was killed by Bench'))
  await p.waitForTimeout(1200)
  assert.equal(await p.locator('#log li').count(),1)
  await p.click('#stop')
  const rows=await p.evaluate(()=>JSON.parse(localStorage[careers.tv])[0].players)
  assert.deepEqual(rows.map(x=>[x.name,x.kills,x.deaths]),[['Viper',1,0],['Sky',0,1]])
  assert.deepEqual(errors,[])
  await p.close()
 }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
