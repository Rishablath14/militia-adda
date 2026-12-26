// Local end-to-end check with the private Puck library and actual Chrome decoding.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome'})
try{
 const p=await browser.newPage()
 p.setDefaultTimeout(7000)
 const errors=[]
 p.on('pageerror',e=>errors.push(String(e)))
 await p.addInitScript(()=>{
  window.spoken=[];window.jobs=[];window.overlap=false
  Object.defineProperty(window,'showDirectoryPicker',{value:undefined})
  speechSynthesis.speak=u=>spoken.push(u.text)
  const start=AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start=function(...args){
   if(jobs.at(-1)&&!jobs.at(-1).ended)window.overlap=true
   const job={duration:this.buffer.duration}
   jobs.push(job)
   this.addEventListener('ended',()=>job.ended=true)
   return start.apply(this,args)
  }
 })
 await p.route('**/tv/tv.js',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('dist/tv/tv.js','utf8').replace('function progress(step){',`
 window.round=mode=>{
  session=''
  fixture={mode,groups:[['Nova','Blaze'],['Ace','Echo']].map(g=>g.map(name=>({name}))),confirmedAt:1}
  names=fixture.groups.flat().map(r=>r.name)
  clearRound();session='live'
 }
 window.feed=analyse
 window.endTest=()=>finishMatch({winner:'Orange',flags:[4,5]})
 function progress(step){`)}))
 await p.goto(pathToFileURL(process.cwd()+'/dist/tv.html').href)
 await p.context().setOffline(true)
 await p.click('#voicePanel >> .. >> summary')
 const before=await p.evaluate(()=>[localStorage.militiaVoice,localStorage.tvDuo,localStorage.miniRoster])
 await p.click('text=Use local Puck library')
 await p.locator('#voicePanel input[type=file]').setInputFiles(process.cwd()+'/private/puck-library')
 await p.waitForSelector('text=Switch to device voice')
 await p.evaluate(()=>{round('Normal');feed('Nova killed Ace\nNova killed Echo')})
 await p.waitForFunction(()=>jobs.length===1)
 const double=JSON.parse(fs.readFileSync('private/puck-library/manifest.json')).rows.find(r=>r.event==='double')
 const duration=await p.evaluate(()=>jobs[0].duration)
 assert(Math.abs(duration-(double.endMs-double.startMs)/1000)<.1,JSON.stringify({duration,double}))
 await p.evaluate(()=>feed('Nova killed Ace\nNova killed Echo'))
 await p.waitForFunction(()=>jobs[0].ended)
 await p.evaluate(()=>{round('CTF');feed('Nova captured the flag')})
 await p.waitForFunction(()=>jobs.length===2)
 await p.evaluate(()=>{feed('Nova killed Ace');endTest()})
 await p.waitForFunction(()=>jobs[1].ended)
 await p.waitForTimeout(450)
 assert.deepEqual(await p.evaluate(()=>[spoken,overlap]),[[],false])
 await p.click('text=Switch to device voice')
 assert.deepEqual(before,await p.evaluate(()=>[localStorage.militiaVoice,localStorage.tvDuo,localStorage.miniRoster]))
 assert.deepEqual(errors,[])
 console.log('Offline Puck playback, CTF capture, TDM double, solo audio and settings passed')
}finally{await browser.close()}
