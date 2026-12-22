const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 const p=await browser.newPage({offline:true,viewport:{width:320,height:740}})
 const errors=[]
 p.setDefaultTimeout(6000)
 p.on('pageerror',e=>errors.push(e.message))
 const url=pathToFileURL(process.cwd()+'/').href
 await p.goto(url+'index.html')
 await p.evaluate(()=>document.querySelector('#install').hidden=false)
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
 for(const id of ['historyBtn','awards','themes']){
  await p.click('#'+id)
  await p.waitForSelector('dialog[open]')
  if(id==='themes')await p.click('#desiSwitch')
  await p.keyboard.press('Escape')
 }
 const original=await p.evaluate(()=>{
  const raw=localStorage.miniRoster
  localStorage.setItem(careers.live,'pending')
  careers.reset('awards')
  if(localStorage.getItem(careers.live)!=='pending')throw Error('Lost pending broadcast')
  careers.checkpoint(true)
  localStorage.miniRoster=JSON.stringify({...JSON.parse(raw),map:'Pyramid'})
  careers.checkpoint(true)
  return raw
 })
 await p.goto(url+'hall.html#backup')
 await p.waitForSelector('#recover + button')
 assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),320)
 p.once('dialog',d=>d.accept())
 await Promise.all([p.waitForEvent('load'),p.click('#recover + button')])
 assert.equal(await p.evaluate(()=>localStorage.miniRoster),original)
 assert.deepEqual(errors,[])
 console.log('Offline mobile navigation, settings, earlier recovery copy passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
