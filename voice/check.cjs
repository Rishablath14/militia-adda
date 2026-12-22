const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--mute-audio']})
 try{
  const p=await browser.newPage()
  p.on('pageerror',error=>console.error(error))
  const host='http://127.0.0.1:4174'
  await p.goto(host+'/lab')
  for(const voice of ['hm_omega','hm_psi','hf_alpha','hf_beta','hf_beta']){
   await p.selectOption('#lead',voice)
   const response=p.waitForResponse(host+'/voice')
   await p.click('#play')
   const r=await response
   assert.equal(r.status(),200)
   await p.waitForFunction(()=>document.querySelector('audio').currentTime>0)
   console.log(voice,r.headers()['x-render-ms'],r.headers()['x-cache'])
   await p.click('#stop')
  }
  assert.match(await p.innerText('#metrics'),/hit/)
  await p.goto(host+'/tv.html')
  await p.selectOption('#voiceChoice','kokoro:hm_omega|hi-IN',{force:true})
  await p.click('#test')
  await p.waitForFunction(()=>document.querySelector('#voiceNote').textContent.includes('Played · Kokoro'))
  await p.evaluate(()=>document.querySelector('#tvDuo').click())
  const voices=[]
  p.on('request',req=>{if(req.url()===host+'/voice')voices.push(req.postDataJSON().voice)})
  await p.evaluate(()=>announcer.speak('माइक चेक! चलो!','Hello!',false,()=>{},1,true,'चलो!'))
  await p.waitForTimeout(5500)
  assert.deepEqual(voices,['hm_omega','hm_psi'])
  await p.evaluate(()=>{
   window.reports=[]
   announcer.speak('माइक चेक!', 'hello',true,x=>reports.push(x))
   announcer.stop()
  })
  await p.waitForTimeout(1200)
  assert.equal(await p.evaluate(()=>reports.length),1)
  console.log('Live preview, duo and stop passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
