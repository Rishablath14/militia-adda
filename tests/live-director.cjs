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
 window.roundTest=(mode)=>{
  session=''
  const groups=[['Nova','Blaze','Ghost'],['Ace','Viper','Echo']].map(g=>g.map(name=>({name})))
  fixture={mode,groups,confirmedAt:1}
  names=groups.flat().map(p=>p.name)
  clearRound();session='live'
 }
 window.pulse=(seconds,score)=>{
  const now=performance.now()
  if(score){
   if(fixture.mode==='CTF'){
    updateCTF(score,null,[]);updateCTF(score,null,[])
   }else{
    ctfState.table=tdm
    tdm.observe([],{Blue:score[0],Orange:score[1]},now)
   }
  }
  analyse(Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'))
  ctfState.director.tick(now,seconds)
 }
 function progress(step){`)}))
 await p.clock.install()
 await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 await p.context().setOffline(true)
 await p.evaluate(()=>{
  localStorage[careers.tv]=JSON.stringify([{at:1,complete:true,players:[{name:'Nova',kills:3,verified:true}],duels:[],result:'Blue wins'}])
  const speak=speechSynthesis.speak
  speechSynthesis.speak=u=>{speak(u);setTimeout(()=>u.onend?.(),700)}
 })
 const feed=text=>p.evaluate(text=>feed(text),text)
 const wait=ms=>p.clock.runFor(ms)
 const log=()=>p.locator('#log').textContent()
 const start=mode=>p.evaluate(m=>roundTest(m),mode)
 const pulse=(sec,pair)=>p.evaluate(args=>pulse(...args),[sec,pair])
 for(const mode of ['Normal','CTF']){
  await start(mode)
  await feed('Nova killed Ace [M4]\nBlaze killed Viper [M4]\nGhost killed Echo [M4]')
  await wait(600)
  assert.match(await log(),/Blue.*3 kill/i)
  assert.equal(await p.textContent('.castBanner b'),'Momentum shift')
  assert(await p.isVisible('.castBanner'))
  assert.match(await p.evaluate(()=>lines.at(-1).text),/ब्लू.*3 किल/)
  await wait(13000)
  await pulse(110,[1,0]);await wait(1000);await pulse(109,[1,0])
  assert.match(await log(),mode==='CTF'?/ek jhanda/:/point ka gap/)
  await wait(25000);await pulse(109,[1,0]);await wait(1000);await pulse(108,[1,0])
  await pulse(107,[2,1]);await wait(25000)
  await pulse(82,[2,1]);await wait(1000);await pulse(81,[2,1])
  assert.equal(await p.locator('#log li').filter({hasText:'Match pulse'}).count(),1)
  await start(mode)
  await feed('Ace killed Nova [M4]');await feed('');await wait(3000);await feed('Ace killed Nova [M4]')
  await wait(8000);await feed('Nova killed Ace [AK-47]')
  assert.match(await log(),/2 kill ke baad/)
  await start(mode)
  for(const target of ['Ace','Viper','Echo','Ace']){
   await feed('Nova killed '+target+' [M93BA]');await wait(13500)
  }
  assert.match(await log(),/Sniper se 3 kill/)
  await pulse(128);await wait(1000);await pulse(127)
  assert.match(await log(),/pichhle match ke 3 kill/)
  await start(mode)
  for(const killer of ['Ace','Viper','Echo']){
   await feed(killer+' killed Nova');await wait(11000)
  }
  await feed('Nova killed Viper')
  assert.match(await log(),/waapsi/)
  await wait(15000);await pulse(34,[1,0]);await wait(1000);await pulse(33,[1,0])
  assert.doesNotMatch(await log(),/Match pulse/)
 }
 await start('CTF')
 await pulse(173,[0,0]);await pulse(172,[1,0]);await pulse(171,[2,0])
 assert.match(await log(),/pehla jhanda/)
 assert.match(await log(),/lagataar 2 flag/)
 for(const teamFirst of [true,false]){
  await start('CTF')
  const before=await p.evaluate(()=>lines.length)
  const team='Blue team captured the flag',player='Nova captured the flag'
  await feed(teamFirst?team:player)
  await wait(400)
  await feed(teamFirst?player:team)
  await wait(900)
  assert.equal(await p.locator('#log li').count(),1)
  assert.equal(await p.evaluate(()=>lines.length),before+1)
  await feed('Orange team captured the flag');await wait(900)
  assert.equal(await p.locator('#log li').count(),2)
 }
 for(const scoreFirst of [true,false]){
  await start('CTF')
  const before=await p.evaluate(()=>lines.length)
  await pulse(150,[0,0])
  if(scoreFirst)await pulse(149,[1,0])
  else await feed('Nova captured the flag')
  await wait(800)
  if(scoreFirst)await feed('Nova captured the flag')
  else await pulse(149,[1,0])
  await wait(900)
  assert.equal(await p.locator('#log li').count(),1)
  assert.equal(await p.evaluate(()=>lines.length),before+1)
  await pulse(148,[2,0]);await wait(800)
  assert.equal(await p.locator('#log li').count(),2)
  assert.equal(await p.evaluate(()=>lines.length),before+2)
 }
 for(const mode of ['Normal','CTF']){
  await start(mode)
  await feed('Nova killed Ace [M4]\nNova killed Ghost [M4]\nNova killed Viper [M4]')
  await wait(150)
  assert.equal(await p.textContent('.castBanner b'),'Triple kill')
  await wait(2300)
  assert(await p.isHidden('.castBanner'))
  await feed('Ace killed Nova [M4]')
  await wait(150)
  assert.equal(await p.textContent('.castBanner b'),'Streak ended')
  await pulse(30)
  await wait(150)
  assert.equal(await p.textContent('.castBanner b'),'Final 30s')
  await feed('Blue wins')
  await wait(150)
  assert.equal(await p.textContent('.castBanner b'),'Blue wins')
 }
 assert(await p.evaluate(()=>lines.every(u=>u.voice.name==='Neel')))
 assert.equal(await p.evaluate(()=>careers.read(careers.tv).length),3)
 assert.equal(await p.evaluate(()=>careers.read(careers.tv).at(-1).at),1)
 assert.deepEqual(errors,[])
 console.log('CTF/TDM verified runs, quiet score context, rivalry, weapons, recovery, previous match, late silence and captures passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
