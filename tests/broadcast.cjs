const {chromium}=require('playwright-core'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const p=await b.newPage({viewport:{width:320,height:710},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.addInitScript(()=>{
   window.tones=0
   const oscillator=AudioContext.prototype.createOscillator
   AudioContext.prototype.createOscillator=function(){
    window.tones++
    return oscillator.call(this)
   }
   speechSynthesis.speak=()=>{}
  })
  await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
  await p.context().setOffline(true)
  await p.click('#practice')
  await p.waitForSelector('.castBanner')
  assert.equal(await p.textContent('.castBanner b'),'Headshot')
  assert.equal(await p.evaluate(()=>tones),2)
  assert(await p.evaluate(()=>{
   const box=document.querySelector('.castBanner')
   return !box.getAnimations({subtree:true}).length&&box.getBoundingClientRect().top>=document.querySelector('#play').getBoundingClientRect().bottom&&document.body.scrollWidth<=320
  }))
  await p.click('#stop')
  assert(await p.isHidden('.castBanner'))
  await p.click('#voice')
  await p.click('#practice')
  await p.waitForSelector('.castBanner')
  assert.equal(await p.evaluate(()=>tones),2)
  await p.click('#stop')
  await p.click('#voice')
  await p.click('#voicePanel >> .. >> summary')
  await p.uncheck('.castSettings label:nth-child(2) input')
  await p.uncheck('.castSettings label:first-child input')
  await p.click('#practice')
  await p.waitForTimeout(500)
  assert.equal(await p.evaluate(()=>tones),2)
  assert(await p.isHidden('.castBanner'))
  assert.equal(await p.locator('#log li').count(),1)
  assert.deepEqual(errors,[])
  console.log('Demo, reduced motion, Web Audio cues, muted and disabled effects, mobile and stop passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
