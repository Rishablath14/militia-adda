const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage({viewport:{width:320,height:760},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 for(const flags of [true,false]){
 await p.evaluate(flags=>{
  const m=window.testMemory??=tvMemory(id=>document.getElementById(id),false)
  m.reset();m.event('kill','Shadow','Viper');m.event('kill','Shadow','Ghost')
  if(flags)m.event('flag','Viper')
  m.finish(flags?'Blue 1 – 0 Orange':'TDM · Blue 2 · Orange 0')
 },flags)
 const sheet=p.locator('.tvRecap[open]').last().locator('.roundSheet')
 assert.equal(await sheet.evaluate(e=>e.open),false)
 await sheet.locator('summary').click()
 assert.equal(await sheet.locator('th').last().innerText(),flags?'Flags':'Net')
 assert.equal(await sheet.locator('tbody tr').count(),3)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
 if(process.env.PICTURE)await sheet.screenshot({path:process.env.PICTURE+(flags?'ctf':'tdm')+'.png',animations:'disabled'})
 }
 assert.deepEqual(errors,[])
 console.log('CTF and TDM player stats, compact mobile layout and offline rendering passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
