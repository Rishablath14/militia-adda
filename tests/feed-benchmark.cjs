// Synthetic observations at the text boundary. No screen permissions or OS speech.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const {chromium}=require('playwright-core')
const src=fs.readFileSync('tv/tv.js','utf8')
const hook=`
 window.replay=(groups,mode)=>{
  session='live'
  fixture={mode,groups,confirmedAt:1}
  names=groups.flat().map(p=>p.name)
  clearRound()
  voiceOn=true
  const start=performance.now()
  window.credits=[]
  const recordEvent=memory.event
  memory.event=(kind,a,b,demo,gun,...rest)=>{
   if(['kill','flag','self'].includes(kind))credits.push({kind,a,b,gun,at:performance.now()-start})
   return recordEvent(kind,a,b,demo,gun,...rest)
  }
  window.scanCosts=[]
  window.feed=lines=>{
   const begin=window.realNow()
   analyse(evidence.accept(lines,performance.now()).join('\\n'))
   scanCosts.push(window.realNow()-begin)
  }
  window.round=()=>memory.save().round
 }
`
async function run(browser,mode,size,sides){
 const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.addInitScript(()=>{
  window.realNow=performance.now.bind(performance)
  window.spoken=[]
  window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
  speechSynthesis.getVoices=()=>[{name:'Neel',voiceURI:'Neel',lang:'hi-IN',localService:true}]
  speechSynthesis.speak=u=>{
   spoken.push([performance.now(),u.text])
   u.onstart?.()
   setTimeout(()=>u.onend?.(),650)
  }
 })
 await page.clock.install({time:new Date('2026-01-01T12:00:00Z')})
 await page.clock.pauseAt(new Date('2026-01-01T12:00:05Z'))
 await page.route('**/tv/tv.js',r=>r.fulfill({contentType:'application/javascript',body:src.replace('function progress(step){',hook+'function progress(step){')}))
 await page.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 const groups=['Viper','Sky','Blaze','Nova','Echo'].slice(0,sides).map((name,i)=>
  Array.from({length:size},(_,j)=>({name:j?'Unit'+i+j:name})))
 const start=await page.evaluate(([g,m])=>{replay(g,m);return performance.now()},[groups,mode])
 const hit='Viper killed Sky',gun=hit+' [M4]',trade='Sky killed Viper [MP5]'
 const burst=groups.map((g,i)=>g[1].name+' killed '+groups[(i+1)%sides][1].name)
 const flag=mode==='CTF'?['Sky captured the flag']:[]
 const expected=[],pending=[]
 let elapsed=0
 async function frame(gap,...lines){
  await page.clock.runFor(gap)
  elapsed+=gap
  await page.evaluate(lines=>feed(lines),lines)
 }
 function expectHit(a,b,gun){expected.push([a,b,gun]);pending.push(elapsed)}
 await frame(0,hit)
 expectHit('Viper','Sky')
 await frame(180,gun)
 await frame(180,gun)
 await frame(180,hit+' [M14]')
 await frame(180)
 await frame(2100,gun)
 expectHit('Viper','Sky')
 await frame(180,hit+' [M14]')
 await frame(180)
 await frame(2100,'Vloer killed 5ky [M4]',trade,...flag)
 expectHit('Viper','Sky','M4');expectHit('Sky','Viper','MP5')
 await frame(180,gun,trade,...flag)
 await frame(180,gun,trade,...flag)
 await frame(180)
 await frame(2100,...burst,...burst)
 groups.forEach((g,i)=>expectHit(g[1].name,groups[(i+1)%sides][1].name))
 await frame(180,...burst)
 await frame(180,...burst)
 await frame(2000,'Bench killed Sky',hit)
 await frame(1400,'Bench killed Sky',hit)
 await frame(2500)
 const data=await page.evaluate(()=>({credits,spoken,scanCosts,players:round().players}))
 // The same pair can legitimately appear twice after a clear feed and a
 // different confirmed weapon, even inside the normal duplicate cooldown.
 await frame(100,gun)
 await frame(180,gun)
 await frame(180)
 await frame(180)
 await frame(180,hit+' [M14]')
 await frame(180,hit+' [M14]')
 const rapid=await page.evaluate(n=>credits.slice(n).map(e=>e.gun),data.credits.length)
 await page.close()
 assert.deepEqual(errors,[])
 const kills=data.credits.filter(e=>e.kind==='kill')
 const actual=kills.map(e=>[e.a,e.b,e.gun])
 const flags=data.credits.filter(e=>e.kind==='flag')
 const starts=data.spoken.map(([t])=>t-start)
 const unique=new Set(data.spoken.map(([,text])=>text))
 const windows=[...new Set(pending)]
 const delays=windows.map((t,i)=>starts.find(s=>s>=t&&s<(windows[i+1]??Infinity))-t)
 function percentile(values,p){
  const played=values.filter(Number.isFinite).sort((a,b)=>a-b)
  return played[Math.ceil(played.length*p)-1]??null
 }
 const counts={missed:0,wrongActor:0,wrongWeapon:0,duplicates:0}
 for(const [i,t] of windows.entries()){
  const wanted=expected.filter((_,j)=>pending[j]===t)
  for(const e of kills.filter(e=>e.at>=t&&e.at<(windows[i+1]??Infinity))){
   const j=wanted.findIndex(([a,b])=>a===e.a&&b===e.b)
   if(j<0){
    if(expected.some(([a,b],k)=>pending[k]===t&&a===e.a&&b===e.b))counts.duplicates++
    else counts.wrongActor++
   }else if(wanted.splice(j,1)[0][2]!==e.gun)counts.wrongWeapon++
  }
  counts.missed+=wanted.length
 }
 const result={mode,layout:groups.map(g=>g.length).join('v'),expected:expected.length,kills:kills.length,
  ...counts,captures:flags.length,speechStarts:starts.length,duplicateLines:starts.length-unique.size,
  silentBursts:delays.filter(Number.isNaN).length,medianMs:percentile(delays,.5),p95Ms:percentile(delays,.95),
  maxHandlerMs:Math.round(Math.max(...data.scanCosts)*10)/10}
 console.log(JSON.stringify(result))
 assert.deepEqual(rapid,['M4','M14'])
 assert.deepEqual(actual,expected)
 assert.deepEqual(flags.map(e=>e.a),mode==='CTF'?['Sky']:[])
 assert(kills.every((e,i)=>e.at-pending[i]===180))
 assert.deepEqual(data.players.find(p=>p.name==='Viper').weapons,[['M4',2]])
 assert.equal(starts.length,windows.length)
 assert(delays.every(ms=>ms>=180&&ms<2000))
 assert.equal(data.spoken.some(([,line])=>line.includes('झंडा')),mode==='CTF')
 assert.equal(result.duplicateLines,0)
}
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  for(const mode of ['CTF','Normal'])for(const size of [2,3,4])await run(browser,mode,size,2)
  for(const sides of [3,4,5])await run(browser,'Normal',2,sides)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
