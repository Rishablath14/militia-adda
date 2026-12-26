// Serve built files in a disposable profile, without reading the deployed site.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const site='https://mini-team-divider.netlify.app',host='http://127.0.0.1:4174'
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  const c=await b.newContext()
  await c.grantPermissions(['local-network-access'],{origin:site})
  const p=await c.newPage()
  let down=false,checks=0,hotspot=false
  const calls=[],errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,150))})
  await c.route('**/*',async route=>{
   const url=new URL(route.request().url())
   if(url.origin===site&&hotspot)return route.abort()
   if(url.origin===site)return route.fulfill({path:'dist'+url.pathname})
   if(url.origin!==host)return route.abort()
   if(url.pathname==='/voice/status'){
    checks++
    if(down)return route.abort()
   }
   if(url.pathname==='/voice'){
    calls.push(route.request().postDataJSON())
    if(down)return route.abort()
   }
   return route.continue()
  })
  await p.addInitScript(()=>{
   if(!localStorage.militiaVoice)localStorage.militiaVoice=JSON.stringify({id:'Neel|hi-IN',rate:1.1})
   speechSynthesis.getVoices=()=>[{name:'Neel',voiceURI:'Neel',lang:'hi-IN',localService:true}]
   window.plays=0
   const AudioClass=Audio
   window.Audio=function(){const a=new AudioClass();a.onended=null;a.addEventListener('ended',()=>plays++);return a}
  })
  p.setDefaultTimeout(12000)
  await p.goto(site+'/tv.html')
  await p.locator('details:has(#voiceChoice) > summary').click()
  assert.equal(checks,0)
  await p.getByText('Connect Mac voice',{exact:true}).click()
  const ready=()=>p.waitForFunction(()=>document.querySelector('#voiceChoice').value.startsWith('kokoro:'))
  await ready()
  const menu=p.locator('#voiceChoice')
  assert.equal(await menu.locator('option').count(),2)
  await p.click('#listen')
  await p.waitForFunction(()=>plays===1)
  await menu.selectOption('kokoro:hf_beta|hi-IN')
  await p.waitForSelector('#offlineStatus[data-state=ready]')
  hotspot=true
  const offlinePage=await p.reload()
  assert(offlinePage.fromServiceWorker())
  await ready()
  assert.equal(await menu.inputValue(),'kokoro:hf_beta|hi-IN')
  await p.click('#test')
  await p.waitForFunction(()=>plays===1)
  assert.deepEqual(calls.map(x=>x.voice),['hm_omega','hf_beta'])
  down=true
  await p.click('#test')
  await p.waitForFunction(()=>document.querySelector('#voiceChoice').value==='Neel|hi-IN')
  down=false
  await ready()
  assert.equal(calls.length,3)
  assert.equal(await p.evaluate(()=>plays),1)
  await p.click('#test')
  await p.waitForFunction(()=>plays===2)
  assert.equal(calls.at(-1).voice,'hf_beta')
  assert.equal(await menu.inputValue(),'kokoro:hf_beta|hi-IN')
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.militiaVoice)),{id:'Neel|hi-IN',rate:1.1})
  assert.deepEqual(errors,[])
  const bad=await c.request.post(host+'/voice',{headers:{Origin:site+'.example.org'},data:calls[0]})
  assert.equal(bad.status(),403)
  console.log('Opt-in, cached offline reload, failed render, automatic reconnect, device preference and origin rejection passed')
 }finally{await b.close()}
})()
