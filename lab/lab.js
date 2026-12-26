const el=id=>document.getElementById(id)
const speech=window.speechSynthesis
let scene=0,id,busy=false,ready=false,n=0,scenes,playing
const controls=['persona','voice','energy','reset','local','free']
const notify=text=>el('notice').textContent=text
function stop(){
 if(playing)playing.pause()
 speech?.cancel()
}
function update(){
 for(const key of controls)el(key).disabled=busy
 for(const button of el('events').children)button.disabled=busy
 for(const key of ['write','voiceBtn'])el(key).disabled=busy||!ready||!el('free').checked
}
function select(index){
 stop()
 scene=index
 id='sample'+scene
 const [mode,title,facts,text]=scenes[scene]
 Array.from(el('events').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===scene))
 el('tag').textContent=mode+' / Simulation'
 el('title').textContent=title
 el('facts').textContent=facts
 el('script').textContent=text
 el('source').textContent='Sample script'
 notify('')
}
function meter(quota){
 if(!quota)return
 el('meter').textContent=ready?'Local budget left · '+quota.voice.remaining+' voice · '+quota.text.remaining+' text':'Local preview'
}
async function setup(){
 const data=await (await fetch('/setup')).json()
 scenes=data.scenes
 ready=data.ready
 meter(data.quota)
 el('setup').hidden=ready
 el('models').textContent=data.textModel+'  /  '+data.voiceModel+'  ·  Fictional matches only'
 for(const voice of data.voices)el('voice').add(new Option(voice))
 for(const persona of data.personas)el('persona').add(new Option(persona.split(':')[0]))
 scenes.forEach(([mode,title],index)=>{
  const b=document.createElement('button')
  const tag=document.createElement('small')
  tag.textContent=mode
  b.append(tag,title)
  b.onclick=()=>select(index)
  el('events').append(b)
 })
 select(0)
 update()
}
function addTake(data){
 const card=document.createElement('article')
 const title=document.createElement('small')
 title.textContent='Take '+(++n)+' • '+el('voice').value+' / '+el('energy').value
 const info=document.createElement('p')
 info.textContent=[scenes[scene][1],el('persona').value,'Rendered in '+data.ms+' ms'].join(' · ')
 const script=document.createElement('div')
 script.lang='hi'
 script.textContent=el('script').textContent
 const audio=document.createElement('audio')
 audio.controls=true
 audio.src='data:audio/wav;base64,'+data.audio
 audio.onplay=()=>{
  if(playing!==audio)stop()
  playing=audio
 }
 audio.onerror=()=>notify('Could not decode this take.')
 const link=document.createElement('a')
 link.href=audio.src
 link.download='militia-take-'+n+'.wav'
 link.textContent='Save WAV'
 card.append(title,info,script,audio,link)
 el('takes').prepend(card)
 if(el('takes').childElementCount>6)el('takes').lastChild.remove()
 el('empty').hidden=true
}
async function run(action){
 if(busy)return
 stop()
 busy=true
 update()
 notify(action==='write'?'Writing a new call…':'Rendering audio…')
 try{
  const res=await fetch('/take',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({
   action,id,scene,voice:el('voice').value,persona:el('persona').selectedIndex,energy:el('energy').selectedIndex,free:el('free').checked
  })})
  const data=await res.json()
  meter(data.quota)
  if(!res.ok)return notify(data.error)
  if(action==='write'){
   id=data.id
   el('script').textContent=data.text
   el('source').textContent='Gemini • '+el('persona').value+' • '+data.ms+' ms'
   notify('Check the facts before rendering.')
  }else{
   stop()
   addTake(data)
   notify('Take '+n+' ready in the listening room below.')
   el('takes').scrollIntoView({block:'nearest'})
  }
 }catch{notify('Cannot reach the lab. Check the server.')}
 finally{busy=false;update()}
}
el('local').onclick=()=>{
 stop()
 const voices=speech?.getVoices().filter(v=>v.localService&&/^hi\b/i.test(v.lang))||[]
 const voice=voices.find(v=>/Neel/i.test(v.name))||voices[0]
 if(!voice)return notify('No local Hindi voice detected. Check your system voices and retry.')
 const u=new SpeechSynthesisUtterance(el('script').textContent)
 u.voice=voice
 u.lang=voice.lang
 u.rate=[.96,1.06,1.15][el('energy').selectedIndex]
 u.onerror=e=>{if(!['interrupted','canceled'].includes(e.error))notify('Local speech unavailable.')}
 notify('Local preview · '+voice.name)
 speech.speak(u)
}
speech?.getVoices()
el('reset').onclick=()=>select(scene)
el('free').onchange=update
el('write').onclick=()=>run('write')
el('voiceBtn').onclick=()=>run('voice')
window.addEventListener('pagehide',stop)
setup().catch(()=>notify('Lab setup failed. Refresh to retry.'))
el('halt').onclick=stop

window.addEventListener('focus',()=>fetch('/quota').then(r=>r.json()).then(meter).catch(()=>{}))
