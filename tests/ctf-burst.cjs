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
  speechSynthesis.speak=u=>{u.onstart();lines.push(u)}
 })
 await p.route('**/tv/tv.js',route=>route.fulfill({contentType:'application/javascript',
  body:fs.readFileSync('tv/tv.js','utf8').replace('function progress(step){',`
 window.burst=()=>{
  session='live';clearRound()
  names=['Arun','Ravi','Mehul','Joy','Vinod','Akash','Ron','Sam']
  const score=(a,b)=>{for(let i=0;i<2;i++)updateCTF([a,b],null,[])}
  score(1,2)
  analyse('Arun killed Vinod [M4]\\nRavi killed Akash [MP5]\\nMehul killed Ron [M14]\\nJoy killed Sam [M4]')
  score(2,2)
  analyse('00:30')
 }
 window.lastPush=()=>{
  analyse('Vinod killed Arun [M4]\\nAkash killed Mehul [MP5]\\nRon killed Ravi [M14]\\nSam killed Joy [M4]')
  for(let i=0;i<2;i++)updateCTF([3,2],null,[])
  analyse('00:10')
 }
 window.fullTime=()=>{updateCTF([3,2],null,['GAME OVER']);memory.finish('Blue 3 – 2 Orange')}
 function progress(step){`)}))
 await p.goto(pathToFileURL(process.cwd()+'/tv.html').href)
 await p.evaluate(()=>burst())
 await p.waitForFunction(()=>lines.length===1)
 await p.evaluate(()=>lastPush())
 await p.waitForTimeout(400)
 await p.evaluate(()=>lines[0].onend())
 await p.waitForFunction(()=>lines.length===2)
 await p.evaluate(()=>{fullTime();lines[1].onend()})
 const data=await p.evaluate(()=>({calls:lines.map(u=>u.text),voices:lines.map(u=>u.voice.name),players:careers.read(careers.tv)[0].players,events:document.querySelectorAll('#log li').length}))
 console.log(data.calls)
 assert.deepEqual(errors,[])
 assert.deepEqual(data.voices,['Neel','Neel','Neel'])
 assert.match(data.calls[0],/30.*बराबरी/)
 assert.match(data.calls[1],/10.*ब्लू.*3.*2/)
 assert.match(data.calls[2],/ब्लू जीत गई|बाज़ी ब्लू के नाम|ब्लू ने मार ली बाज़ी/)
 assert.match(data.calls[2],/ब्लू 3, ऑरेंज 2/)
 assert.equal(data.players.filter(p=>p.kills===1&&p.deaths===1).length,8)
 assert.equal(data.players.find(p=>p.name==='Blue').flags,2)
 assert.equal(data.events,13)
 console.log('Eight players, eight kills, two flags, two countdowns and one result preserved in three calls')
 }finally{await b.close()}
})()
