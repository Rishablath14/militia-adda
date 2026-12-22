// Exercise real tab locks and reloads with local video and decoded events.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
 for(const mode of ['Normal','CTF']){
  const ctx=await browser.newContext({offline:true})
  const url=pathToFileURL(process.cwd()+'/tv.html').href,errors=[]
  await ctx.route('**/tv/tv.js',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync('tv/tv.js','utf8')
   .replace('function progress(step){','window.inject=analyse;window.testState=()=>memory.save();function progress(step){')
   .replace('async function loadOCR(){','async function loadOCR(){return {terminate(){}};')
   .replace('function inspectWindow(){','function inspectWindow(){return {lines:[],rows:[],time:""};')
   .replace('&&changed()', '&&false')}))
  await ctx.addInitScript(mode=>{
   const groups=['Nova','Ace'].map(name=>[{name}])
   localStorage.miniRoster??=JSON.stringify({history:[{groups,mode,confirmedAt:123,map:'Crossfire'}],players:groups.flat()})
   navigator.mediaDevices.getDisplayMedia=async()=>{
    const c=document.createElement('canvas');c.width=640;c.height=360
    const stream=c.captureStream(5)
    window.track=stream.getVideoTracks()[0]
    c.getContext('2d').fillRect(0,0,640,360)
    return stream
   }
  },mode)
  const p=await ctx.newPage(),other=await ctx.newPage()
  for(const tab of [p,other]){tab.on('pageerror',e=>errors.push(e.message));tab.setDefaultTimeout(6000);await tab.goto(url)}
  await p.click('#voice');await p.click('#start');await p.click('#begin')
  await other.click('#start');await other.waitForFunction(()=>document.querySelector('#info').textContent.includes('another tab'))
  await other.click('#practice')
  await other.waitForFunction(()=>document.querySelector('#info').textContent.includes('before trying the demo'))
  assert.equal(await other.isVisible('#demo'),false)
  await p.evaluate(()=>{inject('01:23\nBlue 2 - 1 Orange\nNova killed Ace [M4]')})
  await p.reload()
  await p.click('#resumeLive')
  await p.waitForFunction(()=>document.querySelector('#begin').textContent.includes('Pause'))
  assert.equal(await p.evaluate(()=>testState().round.players.find(p=>p.name==='Nova').kills),1)
  await p.evaluate(()=>{inject('Nova killed Ace [M4]');track.onended()})
  await p.click('#resumeLive')
  await p.waitForFunction(()=>document.querySelector('#begin').textContent.includes('Pause'))
  await p.evaluate(()=>inject('Blue wins'))
  await p.click('#stop')
  const saved=await p.evaluate(()=>JSON.parse(localStorage[careers.tv]))
  assert.equal(saved.length,1)
  assert.equal(saved[0].players.find(p=>p.name==='Nova').kills,1)
  assert.equal(await p.evaluate(()=>localStorage.getItem(careers.live)),null)
  assert.deepEqual(errors,[])
  await ctx.close()
  console.log(mode,'offline reload, disconnect, single broadcast, no duplicate kill or recap passed')
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
