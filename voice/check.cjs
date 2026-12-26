const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage()
  const requests=[],errors=[],external=[]
  await page.context().route('**/*',route=>{
   const url=new URL(route.request().url())
   if(url.protocol.startsWith('http')&&url.origin!=='http://127.0.0.1:4174'){
    external.push(url.origin)
    return route.abort()
   }
   return route.continue()
  })
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{
   if(r.url().endsWith('/voice'))requests.push([r.request().postDataJSON(),r.status(),r.headers()['x-cache']])
  })
  await page.addInitScript(()=>{
   window.played=0
   window.starts=0
   window.interruptions=0
   if(!sessionStorage.seeded){
    localStorage.militiaVoice=JSON.stringify({id:'kokoro:hm_psi|hi-IN',rate:1.25})
    localStorage.tvDuo='on'
    sessionStorage.seeded='yes'
   }
   window.nativeCalls=0
   speechSynthesis.speak=()=>nativeCalls++
   const AudioClass=Audio
   window.Audio=function(...args){
    const audio=new AudioClass(...args)
    audio.addEventListener('playing',()=>starts++)
    audio.addEventListener('waiting',()=>{if(audio.currentTime>0)interruptions++})
    audio.addEventListener('ended',()=>played++)
    return audio
   }
  })
  await page.goto('http://127.0.0.1:4174/tv.html')
  // Cached clients send speed without a separate delivery stage.
  for(const voice of ['hm_omega','hf_beta']){
   const legacy=await page.evaluate(async voice=>{
    const response=await fetch('/voice',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({voice,speed:1.25,text:'माइक चेक! भाई लोग, मैच शुरू करें?'})})
    if(!response.ok)throw Error('Preview returned '+response.status)
    const ctx=new OfflineAudioContext(1,24000,24000)
    const audio=await ctx.decodeAudioData(await response.arrayBuffer())
    return audio.duration>0&&audio.getChannelData(0).some(x=>Math.abs(x)>.01)
   },voice)
   assert(legacy,'Expected audible preview data for '+voice)
  }
  requests.length=0
  const menu=page.locator('#voiceChoice')
  const options=await menu.evaluate(e=>Array.from(e.options,o=>o.value))
  assert.deepEqual(options,['kokoro:hm_omega|hi-IN','kokoro:hf_beta|hi-IN'])
  assert.equal(await menu.inputValue(),options[0])
  assert.equal(await page.evaluate(()=>JSON.parse(localStorage.militiaVoice).id),'kokoro:hm_psi|hi-IN')
  assert.equal(await page.locator('#tvDuo').isVisible(),false)
  let n=0
  for(const option of options){
   await menu.selectOption(option,{force:true})
   await page.click('#test')
   await page.waitForFunction(i=>played===i,++n,{timeout:12000})
   for(const ctf of [true,false]){
    await page.evaluate(ctf=>{
     announcer.stop()
     const item={kind:ctf?'objective':'result',ctf,tdm:!ctf,style:0,seconds:50,
      hi:ctf?'झंडा वापस! ब्लू बच गई!':'अरुण ने ब्लू को जिता दिया!',en:'test',report:()=>{}}
     announcer.cast({...item})
     setTimeout(()=>announcer.cast({...item}),600)
    },ctf)
    await page.waitForFunction(i=>played===i,++n,{timeout:12000})
    assert.equal(requests.at(-1)[0].stage,ctf?'swing':'finish')
    assert.equal(requests.at(-1)[0].voice,option.split('|')[0].slice(7))
   }
  }
  assert.equal(requests.length,6)
  assert(requests.every(x=>x[1]===200))
  assert.equal(await page.evaluate(()=>nativeCalls),0)
  // A pending render must never start after a voice change.
  await page.route('**/voice',async route=>{
   await new Promise(resolve=>setTimeout(resolve,400))
   await route.continue().catch(()=>{})
  })
  const sent=page.waitForRequest(req=>req.url().endsWith('/voice'))
  await page.click('#test')
  await sent
  await menu.selectOption(options[0],{force:true})
  await page.waitForTimeout(1000)
  assert.equal(await page.evaluate(()=>played),n)
  await page.unroute('**/voice')
  await page.click('#test')
  await page.waitForFunction(i=>played===i,++n,{timeout:12000})
  assert.equal(requests.at(-1)[2],'hit')
  // Replay the same call after the short cooldown, while the clip is still playing.
  await page.evaluate(()=>{
   announcer.stop()
   window.repeatCall=()=>announcer.speak('आख़िरी दस सेकंड बचे हैं। ब्लू और ऑरेंज दोनों बराबर हैं। अब देखना है कि झंडा लेकर कौन वापस आता है!', 'Final seconds', false, undefined, 1, true)
   repeatCall()
  })
  await page.waitForFunction(i=>starts===i,++n,{timeout:10000})
  await page.waitForTimeout(3200)
  assert.equal(await page.evaluate(()=>played),n-1)
  assert.equal(await page.evaluate(()=>repeatCall()),false)
  await page.waitForFunction(i=>played===i,n,{timeout:20000})
  assert.equal(await page.evaluate(()=>starts),n)
  assert.equal(await page.evaluate(()=>interruptions),0)
  assert.equal(await page.evaluate(()=>localStorage.tvDuo),'on')
  assert.deepEqual(external,[])
  assert.deepEqual(errors,[])
  console.log('Both voices played preview, CTF and TDM calls without native speech')
 }finally{await browser.close()}
})()
