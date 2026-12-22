// Inject decoded lines at the OCR boundary, keeping scoring, calls and speech scheduling intact.
const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const fs=require('node:fs'),{pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const p=await b.newPage()
 const errors=[]
 p.on('pageerror',e=>errors.push(e.stack))
 await p.addInitScript(()=>{
  localStorage.militiaVoice=JSON.stringify({id:'Neel|hi-IN',rate:1})
  localStorage.tvDuo='on'
  window.lines=[]
  speechSynthesis.getVoices=()=>['Neel','Lekha'].map(name=>({name,voiceURI:name,lang:'hi-IN',localService:true}))
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
  Object.defineProperty(speechSynthesis,'speaking',{get:()=>!!window.talking})
  speechSynthesis.cancel=()=>{window.talking=false}
  speechSynthesis.speak=u=>{
   window.talking=true
   const end=u.onend
   u.onend=()=>{window.talking=false;end()}
   u.onstart();lines.push(u)
  }
 })
 await p.route('**/tv/tv.js',route=>route.fulfill({contentType:'application/javascript',
  body:fs.readFileSync('tv/tv.js','utf8').replace('function progress(step){',`
 window.feed=analyse
 window.zeroBoard=mode=>{
  if(mode==='CTF'){
   updateCTF([0,0],null,[]);updateCTF([0,0],null,[])
  }else{
   const match={confirmedAt:1,mode,groups:[[{name:'Ravi'}],[{name:'Arun'}]]}
   ctfState.table=ctfState.normal=normalScores(match,teams)
   ctfState.table.observe([],{Blue:0,Orange:0},performance.now())
  }
 }
 window.beginRound=(mode,history=[])=>{
  session=''
  fixture=null
  lobbyMode=mode
  localStorage.setItem(careers.tv,JSON.stringify(history))
  clearRound()
  session='live'
 }
 function progress(step){`)}))
 await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 const joins='Arun joined the game\nRavi joined the game\nMehul joined the game'
 const previous=[{complete:true,at:1,players:[{name:'Ravi',verified:true,kills:7,flags:2},{name:'Arun',verified:false,kills:21,flags:9}],result:'Game over',duels:[]}]
 for(const mode of ['Normal','CTF']){
  const before=await p.evaluate(()=>lines.length)
  await p.evaluate(([mode,history,joins])=>{
   beginRound(mode,history);feed(joins);feed('Joy joined the game')
  },[mode,previous,joins])
  await p.waitForTimeout(1800)
  await p.evaluate(()=>feed('Sam joined the game'))
  assert.equal(await p.locator('#log li').count(),1)
  assert.equal(await p.evaluate(()=>lines.length),before+1)
  assert.equal(await p.evaluate(()=>lines.at(-1).voice.name),'Neel')
  assert.match(await p.evaluate(()=>lines.at(-1).text),/[ऀ-ॿ]/)
  assert.match(await p.locator('#log').textContent(),mode==='Normal'?/TDM kickoff[\s\S]*Ravi[\s\S]*7|TDM kickoff[\s\S]*7[\s\S]*Ravi/:/CTF kickoff[\s\S]*Ravi/)
  await p.evaluate(mode=>{
   beginRound(mode);zeroBoard(mode)
   feed('Game starts in 2');feed('04:59')
   feed('Ravi joined the game')
  },mode)
  await p.waitForTimeout(650)
  assert.equal(await p.locator('#log li').count(),1)
  assert.match(await p.locator('#log').textContent(),mode==='Normal'?/TDM kickoff/:/CTF kickoff/)
  const spoken=await p.evaluate(()=>lines.length)
  assert.equal(spoken,before+2)
  await p.evaluate(()=>feed('Ravi killed Arun [M4]'))
  await p.waitForTimeout(450)
  assert.equal(await p.evaluate(()=>lines.length),spoken)
  await p.evaluate(()=>lines.at(-1).onend())
  await p.waitForFunction(n=>lines.length===n+1,spoken,{timeout:1500})
  assert.equal(await p.evaluate(()=>lines.at(-1).voice.name),'Neel')
  const variants=[]
  for(let i=0;i<6;i++){
   variants.push(await p.evaluate(mode=>{
    beginRound(mode);feed('Game starts in 3');feed('04:59')
    return document.querySelector('#story').textContent
   },mode))
   await p.waitForTimeout(10)
  }
  assert.equal(new Set(variants).size,6)
 }
 await p.evaluate(joins=>{beginRound('Normal');feed(joins);feed('Arun killed Ravi [M4]')},joins)
 await p.waitForTimeout(1500)
 assert.doesNotMatch(await p.locator('#log').textContent(),/kickoff|Joined/)
 assert.match(await p.locator('#log').textContent(),/M4/)
 await p.evaluate(joins=>{beginRound('CTF');feed('Blue 0 - 0 Orange');feed(joins);feed('Blue captured the flag')},joins)
 await p.waitForTimeout(1700)
 assert.equal(await p.locator('#log li').count(),1)
 assert.doesNotMatch(await p.locator('#log').textContent(),/kickoff|Joined/)
 await p.evaluate(joins=>{beginRound('Normal');feed('04:59');feed('04:30');feed(joins)},joins)
 await p.waitForTimeout(1300)
 assert.equal(await p.locator('#log li').count(),0)
 assert.deepEqual(errors,[])
 console.log('Staggered joins, history, countdown, variants and early kill passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
