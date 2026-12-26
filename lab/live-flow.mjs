import {chromium} from 'playwright-core'
import {studio} from './server.mjs'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome'})
try{
 for(const mode of ['CTF','Normal','timeout','partial']){
  const dir=fs.mkdtempSync(os.tmpdir()+'/puck-flow-')
  const requests=[]
  const app=studio(undefined,()=> 'fixture',dir,async(_,body)=>{
   requests.push(body.input[0].content[0].text)
   if(mode==='timeout'&&requests.length===1)await new Promise(r=>setTimeout(r,2000))
   if(mode==='Normal'&&requests.length===1)return new Response('',{status:503})
   const delta='data: '+JSON.stringify({delta:{type:'audio',data:Buffer.alloc(16000).toString('base64')}})+'\n\n'
   const complete='data: {"event_type":"interaction.completed","interaction":{"status":"completed"}}\n\n'
   return new Response(delta.repeat(3)+(mode==='partial'&&requests.length===1?'':complete))
  }).listen(0,'127.0.0.1')
  await once(app,'listening')
  const origin='http://127.0.0.1:'+app.address().port
  const context=await b.newContext({serviceWorkers:'block'})
  const p=await context.newPage()
  try{
   const errors=[]
   context.setDefaultTimeout(7000)
   context.on('page',page=>page.on('pageerror',e=>errors.push(e.message)))
   p.on('pageerror',e=>errors.push(e.message))
   await context.route('**/*',route=>{
    const url=new URL(route.request().url())
    if(url.origin===origin)return route.continue()
    if(url.origin!=='https://test.invalid')return route.abort()
    const path='dist'+url.pathname
    if(path==='dist/tv/tv.js')return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(path,'utf8').replace('http://127.0.0.1:4186',origin).replace('function progress(step){',`
    window.beginTest=mode=>{
     fixture={mode,groups:[['Nova','Blaze','Ghost'],['Ace','Echo','Viper']].map(g=>g.map(name=>({name}))),confirmedAt:1}
     names=fixture.groups.flat().map(r=>r.name)
     clearRound();session='live'
     analyse(mode==='CTF'?'Nova captured the flag':['Ace','Echo','Viper'].map(n=>'Nova killed '+n).join('\\n'))
    }
    window.endTest=()=>finishMatch(fixture.mode==='CTF'?{winner:'Orange',flags:[4,5]}:{winner:'Blue'})
    function progress(step){`)})
    return fs.existsSync(path)?route.fulfill({path}):route.abort()
   })
   await p.addInitScript(()=>{
    Object.defineProperty(window,'showDirectoryPicker',{value:undefined})
    window.calls=[]
    window.starts=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
     starts.push(this.buffer.duration)
     return start.apply(this,args)
    }
    speechSynthesis.speak=()=>calls.push('device')
   })
   await p.goto('https://test.invalid/tv.html')
   await p.click('#voicePanel >> .. >> summary')
   await p.click('text=Use local Puck library')
   await p.locator('#voicePanel input[type=file]').setInputFiles(process.cwd()+'/private/puck-library')
   const ready=p.waitForEvent('popup')
   await p.click('text=Connect live Puck')
   const popup=await ready
   await popup.click('#allow')
   await p.waitForSelector('text=2 left')
   await p.evaluate(mode=>beginTest(mode),mode==='CTF'?'CTF':'Normal')
   await p.waitForSelector(mode==='CTF'?'#voiceNote:text("Played · Puck live")':'#voiceNote:text("Played · Puck")')
   assert.equal(requests.length,1)
   assert.match(requests[0],/नोवा/)
   await p.evaluate(()=>endTest())
   await p.waitForSelector('text=0 left')
   await p.waitForSelector('#voiceNote:text("Speaking · Puck live")')
   await p.waitForSelector('#voiceNote:text("Played · Puck live")')
   assert.equal(requests.length,2)
   assert.match(requests[1],mode==='CTF'?/ऑरेंज/:/ब्लू/)
   assert.deepEqual(await p.evaluate(()=>calls),[])
   const durations=await p.evaluate(()=>starts)
   assert.equal(durations.length,2)
   assert.equal(durations[1],1)
   if(mode!=='CTF')assert(durations[0]>1)
   assert.deepEqual(errors,[])
   console.log(mode,'live highlights, solo playback and finish passed')
  }finally{await context.close();app.close();fs.rmSync(dir,{recursive:true,force:true})}
 }
}finally{await b.close()}
