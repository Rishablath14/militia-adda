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
 window.finale=(mode,scenario)=>{
  session='';fixture=null;clearRound();session='live';lobbyMode=mode
  const before=lines.length
  const ctf=mode==='CTF'
  let table
  if(ctf){
   for(const pair of [[0,2],[2,2],scenario==='draw'?[2,2]:[3,2]]){
    ctfState.score=pair;memory.score(...pair,30)
   }
  }else{
   const match={confirmedAt:10,mode,groups:[[{name:'Nova'}],[{name:'Ace'}],[{name:'Rio'}]]}
   const t=normalScores(match,teams)
   t.observe([],{Blue:4,Orange:1,Purple:0},1)
   table=t.observe([],{Blue:4,Orange:-1,Purple:scenario==='draw'?4:5},2)
  }
  memory.event('kill','Guest','Unknown',false,'M4',false)
  memory.event('kill','Nova','Ace')
  memory.event('kill','Nova','Rio')
  if(ctf)memory.event('flag','Ace')
  if(scenario==='tied'){memory.event('kill','Rio','Ace');memory.event('kill','Rio','Nova')}
  ctfState.finalTable=table;ctfState.ending=true
  analyse(scenario==='conflict'?'Orange wins':'GAME OVER')
  analyse('Blue wins')
  finishMatch({winner:'Orange'})
  return {calls:lines.length-before,voice:lines.at(-1).voice.name,hi:lines.at(-1).text,
   text:$('log').textContent,entries:$('log').children.length,result:careers.read(careers.tv)[0].result}
 }
 function progress(step){`)}))
 await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 for(const mode of ['CTF','Normal']){
  const sample=scenario=>p.evaluate(([m,s])=>finale(m,s),[mode,scenario])
  const all=new Set()
  for(let i=0;i<3;i++){
   const d=await sample('comeback')
   assert.equal(d.calls,1);assert.equal(d.entries,1);assert.equal(d.voice,'Neel')
   assert.match(d.hi,/वापसी/)
   assert.doesNotMatch(d.hi,/Guest/)
   if(mode==='CTF'){
    assert.match(d.hi,/ब्लू 3, ऑरेंज 2/);assert.match(d.hi,/ऐस/);assert.match(d.hi,/2 फ्लैग पीछे/)
   }else{
    assert.match(d.hi,/पर्पल 5, ब्लू 4, ऑरेंज माइनस 1/);assert.match(d.hi,/नोवा/);assert.match(d.hi,/4 पॉइंट पीछे/)
   }
   all.add(d.hi)
   await p.waitForTimeout(10)
  }
  assert.equal(all.size,3)
  const draw=await sample('draw')
  assert.match(draw.hi,/बराबर/);assert.doesNotMatch(draw.hi,/वापसी/)
  const conflict=await sample('conflict')
  assert.equal(conflict.result,'Orange wins')
  assert.doesNotMatch(conflict.hi,/ब्लू 3|पर्पल 5|वापसी/)
  if(mode==='Normal')assert.match((await sample('tied')).hi,/दोनों के 2 किल/)
 }
 assert.deepEqual(errors,[])
 console.log('Closing variants, verified stars, ties, comeback winners, conflicting scores and duplicate results passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
