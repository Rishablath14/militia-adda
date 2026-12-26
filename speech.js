// Only use installed voices. The display text stays independent of pronunciation.
const announcer=(()=>{
 const engine=window.speechSynthesis,key='militiaVoice'
 const localHost=/^http:\/\/(127\.0\.0\.1|localhost):4174$/.test(window.location?.origin)
 const hosted=window.location?.origin==='https://mini-team-divider.netlify.app'
 const endpoint=hosted?'http://127.0.0.1:4174/voice':'/voice'
 const speakers=['hm_omega','hf_beta'].map(code=>({code,name:code==='hm_omega'?'Kokoro · Omega':'Kokoro · Beta',
   voiceURI:'kokoro:'+code,lang:'hi-IN',localService:true}))
 let kokoro=localHost?speakers:[]
 const lang=v=>v.lang.replace('_','-').toLowerCase()
 const hindi=v=>lang(v).startsWith('hi')
 const id=v=>v.voiceURI+'|'+v.lang
 let duo=false,turn=0
 const recent=new Map()
 try{duo=localStorage.getItem('tvDuo')==='on'}catch{}
 function partner(v){
  return v&&!v.code&&list().find(other=>!other.code&&id(other)!==id(v)&&lang(other)===lang(v)&&other.name!==v.name)
 }
 let selected='',rate=.96,preferHindi=()=>true
 const bridgeKey='militiaKokoro'
 function preferenceKey(){return hosted&&kokoro.length?bridgeKey:key}
 function read(){
  selected='';rate=.96
  try{
   const saved=JSON.parse(localStorage.getItem(preferenceKey()))
   selected=saved?.id||''
   rate=Math.max(.7,Math.min(1.25,Number(saved?.rate)||.96))
  }catch{}
 }
 read()
 function list(){
  if(kokoro.length)return kokoro
  const local=(engine?.getVoices()||[]).filter(v=>v.localService)
  const indian=local.filter(v=>hindi(v)||lang(v)==='en-in')
  if(!indian.some(v=>!hindi(v))){
   const fallback=local.find(v=>lang(v).startsWith('en'))
   if(fallback)indian.push(fallback)
  }
  return indian
 }
 function current(){
  const all=list()
  if(kokoro.length)return all.find(v=>id(v)===selected)||all[0]
  const hi=all.find(v=>hindi(v)&&/neel/i.test(v.name))||all.find(v=>hindi(v)&&/lekha/i.test(v.name))||all.find(hindi)
  const en=all.find(v=>lang(v)==='en-in')||all.find(v=>!hindi(v))
  return selected?all.find(v=>id(v)===selected):(preferHindi()?hi||en:en||hi)
 }
 function update(){
  const menu=document.getElementById('voiceChoice')
  if(!menu)return
  const all=list(),v=current()
  const co=!selected&&partner(v)
  const row=menu.parentElement?.querySelector?.('.duoSwitch')
  if(row)row.style.display=kokoro.length?'none':''
  document.getElementById('tvDuo').checked=!!co&&duo
  document.getElementById('tvDuo').disabled=!co
  document.getElementById('duoInfo').textContent=selected?'Solo · Choose Automatic to enable Duo':co?'Duo with '+co.name:'Duo needs a second local voice in this language'
  menu.replaceChildren()
  if(!kokoro.length)menu.add(new Option('Automatic',''))
  for(const item of all)menu.add(new Option(item.name+' · '+item.lang,id(item)))
  if(selected&&!v)menu.add(new Option('Selected voice unavailable',selected))
  menu.value=kokoro.length?id(v):selected
  document.getElementById('voiceRate').value=rate
  document.getElementById('speedValue').textContent=rate.toFixed(2)+'×'
  document.getElementById('voiceInfo').textContent=v?
   v.name+' · '+(hindi(v)?'Hindi':'English')+(preferHindi()&&!all.some(hindi)?' · No local Hindi voice detected. Install one and reopen the browser.':''):
   selected?'Selected voice unavailable. Waiting for it to load or choose another voice.': 'No local Hindi or English voice detected. Commentary will appear as text.'
  document.getElementById('listen').disabled=!v
 }
 function save(){
  try{localStorage.setItem(preferenceKey(),JSON.stringify({id:selected,rate}))}catch{}
 }
 // Keep facts until the voice is free. Bound both backlog and age, independently
 // of the full event log. No additional OCR.
 let active=null,next=null,alarm,wake,idleCheck,ended=false,lastEnd=-Infinity
 function idle(){
  return !ended&&!active&&!next&&!fight.length&&!Object.keys(pending).length&&performance.now()-lastEnd>6500
 }
 let pending={},fight=[],traffic=[],rushUntil=0
 function stop(){
  clearTimeout(wake);clearTimeout(alarm);clearTimeout(idleCheck);idleCheck=null
  pending={};fight=[];traffic=[];rushUntil=0;ended=false
  active?.cancel?.()
  active=next=null;recent.clear();turn=0
  engine?.cancel()
 }
 function cast(item){
  if(ended||item.bridge&&!idle())return
  const now=performance.now()
  item.at=now
  const {kind}=item
  if(kind==='result'){
   ended=true;pending={result:item};fight=[];next=null
  }else{
   traffic=traffic.filter(t=>now-t<2400)
   if(kind==='kill'||kind==='objective')traffic.push(now)
   if(traffic.length>=3)rushUntil=now+3200
   if(kind==='kill'){
    delete pending.minor
    fight.push(item)
    if(fight.length>12){
     const low=Math.min(...fight.map(x=>x.rank))
     fight.splice(fight.findIndex(k=>k.rank===low),1)
    }
   }else{
    // Only the most recent scoreboard and clock can still be true.
    if(kind==='objective'||kind==='clock')delete pending.minor
    pending[kind]=item
   }
  }
  drain()
 }
 function sprint(group){
  const tally=new Map()
  for(const hit of group)tally.set(hit.actor,(tally.get(hit.actor)||0)+1)
  const best=group.reduce((a,b)=>b.rank>=a.rank?b:a)
  const multi=[...tally].sort((a,b)=>b[1]-a[1])[0]
  if(best.rank>=4||best.story&&group.length===1)return [best.shortHi,best.shortEn]
  // Only link confirmed events where the first attacker is taken out.
  if(group.length===2&&group[0].actor===group[1].victim&&group[0].actor!==group[1].actor){
   const [first,last]=group
   if(first.victim===last.actor)return [last.who+' ने तुरंत हिसाब बराबर किया! '+first.who+' भी आउट!',last.actor+' fires back! '+first.actor+' is out too!']
   return [first.who+' को किल मिला, लेकिन '+last.who+' ने वहीं रोक दिया!',first.actor+' gets one, then '+last.actor+' shuts it down!']
  }
  if(multi[1]>=2){
   const [actor,n]=multi,who=group.find(k=>k.actor===actor).who
   return [who+' ने '+n+' निकाल दिए!',actor+' takes down '+n+'!']
  }
  if(group.length===1)return [best.shortHi,best.shortEn]
  const [a,b]=group
  return group.length===2?[a.who+' और '+b.who+' को एक एक किल!',a.actor+' and '+b.actor+' get one each!']:
   [a.who+' और '+b.who+' भी चमके, कुल '+group.length+' किल!',group.length+' kills in quick succession!']
 }
 // A few speech drivers go idle without firing end. Only check while a
 // follow-up is waiting. Require sustained idle after a confirmed start.
 function watchIdle(job){
  if(job.u.voice.code||idleCheck!=null||!job.started||typeof engine.speaking!=='boolean')return
  let idleSince=null
  function check(){
   idleCheck=null
   if(active!==job)return
   const now=performance.now()
   if(engine.speaking||engine.pending||engine.paused)idleSince=null
   else if(idleSince===null)idleSince=now
   else if(now-idleSince>=400){job.finish();return}
   idleCheck=setTimeout(check,200)
   idleCheck.unref?.()
  }
  check()
 }
 function drain(){
  clearTimeout(wake)
  if(active){watchIdle(active);return}
  const now=performance.now()
  fight=fight.filter(x=>{
   if(now-x.at<3600)return true
   if(x.meter)x.meter.expired++
   return false
  })
  for(const kind of ['clock','objective','minor']){
   const x=pending[kind]
   if(x&&now-x.at>({clock:5800,objective:5800,minor:1600})[kind]){
    if(x.meter)x.meter.expired++
    delete pending[kind]
   }
  }
  const {result,objective,clock,minor}=pending
  const item=result||objective||clock||fight.at(-1)||minor
  if(!item)return false
  const seconds=Math.min(item.seconds,clock?.seconds??Infinity)
  const clutch=(item.ctf||item.tdm)&&seconds>0&&seconds<=30
  const chaos=now<rushUntil||fight.length>1
  // Briefly group neighbouring frames without pushing the deadline forward.
  const first=Math.min(item.at,clock?.at??Infinity,fight[0]?.at??Infinity)
  const wait=result?0:first+(objective||clock?140:chaos?240:330)-now
  if(wait>0){wake=setTimeout(drain,wait);return true}
  let {hi,en,reply}=item
  const busy=chaos||clutch
  let pace=item.opening?1.08:1.02,pitch=item.opening?1.04:1
  if(result){
   delete pending.result
   pace=1.04;pitch=1.03
  }else if(objective||clock){
   // A finishing call may take several seconds. Keep the latest warning,
   // but speak the remaining time rather than the original scan timestamp.
   const elapsed=clock?Math.floor((now-clock.at)/1000):0
   if(clock&&!objective&&elapsed){
    const left=clock.seconds-elapsed
    if(left<=0){delete pending.clock;return drain()}
    hi=hi.replace(/^(?:[0-9]+ सेकंड|एक मिनट)/,left+' सेकंड')
    en=en.replace(/^[0-9]+ seconds/,left+' seconds')
   }
   const urgent=clutch||objective?.highlight
   pace=urgent?1.18:objective?1.16:1.12;pitch=urgent?1.09:1.06
   if(objective&&(clock||busy||fight.length)){
    hi=objective.shortHi||hi;en=objective.shortEn||en;reply=null
    if(clock){
     const left=Math.min(seconds,clock.seconds-elapsed)
     if(left>0){
      hi=left+' सेकंड बाकी! '+hi
      en=left+' seconds left! '+en
     }
    }else if(fight.length&&now-fight.at(-1).at<1400&&!clutch){
     const [h,e]=sprint(fight)
     if(h.length+hi.length<105){hi=h+' और उधर '+hi;en=e+' '+en;fight=[]}
    }
   }
   if(clutch)fight=fight.filter(k=>k.rank>=3)
   pending={}
  }else if(fight.length){
   const highlight=fight.some(x=>x.rank>=3)
   const surge=busy&&highlight||item.story
   pace=surge?1.18:busy||highlight?1.14:1.08;pitch=surge?1.09:highlight?1.07:1.03
   if(busy){
    const rush=sprint(fight)
    hi=rush[0];en=rush[1]
    reply=null
   }
   fight=[];delete pending.minor
  }else{
   delete pending.minor
   if(busy)return false
   if(item.bridge){pace=1;pitch=.99}
  }
  if(item.style===2){pace=1+(pace-1)*.45;pitch=1}
  const stage=item.style===2?'chill':result?'finish':clutch||clock?'pressure':
   objective||pitch>=1.07?'swing':item.kind==='kill'||pace>=1.08?'attack':'score'
  const ok=speak(hi,en,false,item.report,1,true,reply,{pace,pitch,stage})
  if(!ok)return drain()
  return true
 }
 function play(job){
  active=job
  const {u,report}=job
  const finish=()=>{
   if(active!==job)return
   clearTimeout(alarm);clearTimeout(idleCheck);idleCheck=null
   active=null;lastEnd=performance.now()
   // A queued echo can outlive the start-time cooldown on a long call.
   if(job.liveLine&&job.started)recent.set(job.liveLine,lastEnd)
   const queued=next
   next=null
   if(drain())return
   const follow=queued||(duo&&job.reply)
   if(follow&&performance.now()-follow.at<7000)play(follow)
  }
  job.finish=finish
  // A missing end event must not freeze the rest of a match.
  const guard=ms=>{
   clearTimeout(alarm)
   alarm=setTimeout(()=>{
    if(active!==job)return
    u.onstart=u.onend=u.onerror=null
    job.reply=null
    if(job.cancel){job.cancel();if(!job.started)bridgeLost?.()}
    else engine.cancel()
    report('Speech stalled · continuing with live events')
    finish()
   },ms)
   alarm.unref?.()
  }
  const limit=Math.max(10000,4000+u.text.length*175/u.rate)
  guard(6000)
  u.onstart=()=>{
   if(active!==job)return
   // A slow Hindi call may be longer than the text estimate.
   guard(Math.max(limit,job.audioLimit||0))
   job.started=true
   if(fight.length||pending.clock||pending.objective||pending.result||pending.minor)watchIdle(job)
   report('Speaking · '+u.voice.name)
  }
  u.onend=()=>{if(active===job)report('Played · '+u.voice.name);finish()}
  u.onerror=e=>{
   if(active===job&&!['canceled','interrupted'].includes(e.error))report('Playback failed · '+e.error+'. Try Test voice.')
   job.reply=null;finish()
  }
  if(u.voice.code){
   const controller=new AbortController(),audio=new Audio()
   let url
   job.cancel=()=>{
    controller.abort()
    audio.onplaying=audio.onended=audio.onerror=null
    audio.pause()
    if(url)URL.revokeObjectURL(url)
   }
   const fail=()=>{
    if(active!==job)return
    job.cancel()
    u.onerror?.({error:'Kokoro unavailable. Check the local voice server'})
   }
   audio.onplaying=()=>{
    if(Number.isFinite(audio.duration))job.audioLimit=audio.duration*1000+3000
    if(!job.started)u.onstart?.()
   }
   audio.onended=()=>{job.cancel();u.onend?.()}
   audio.onerror=fail
   fetch(endpoint,{redirect:'error',credentials:'omit',method:'POST',signal:controller.signal,headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text:u.text,voice:u.voice.code,stage:u.stage,rate:u.rate})})
    .then(r=>{
     if(!r.ok)throw Error()
     return r.blob()
    }).catch(error=>{
     if(active===job&&!controller.signal.aborted)bridgeLost?.()
     throw error
    })
    .then(blob=>{
     if(active!==job)return
     audio.src=url=URL.createObjectURL(blob)
     return audio.play()
    }).catch(fail)
   return
  }
  try{engine.speak(u)}catch{u.onerror({error:'unavailable'})}
 }
 function speak(hi,en,replace=false,report=()=>{},priority=1,live=false,reply=null,delivery=null){
  const primary=current(),alternate=live&&!selected&&duo&&partner(primary)
  if(selected&&!primary){report('Selected voice unavailable · text only');return false}
  let liveLine
  if(live&&primary){
   const line=(hindi(primary)?hi:en).trim().replace(/\s+/g,' ')
   const now=performance.now()
   for(const [text,time] of recent)if(now-time>=3000)recent.delete(text)
   if(active?.liveLine===line||next?.liveLine===line||recent.has(line))return false
   liveLine=line
   recent.set(line,now)
  }
  const v=alternate&&turn++%2?alternate:primary
  if(!v||(!v.code&&!window.SpeechSynthesisUtterance)){report('No local voice. Install a Hindi or English system voice.');return false}
  if(replace)stop()
  const split=alternate&&hindi(v)&&reply&&hi.endsWith(reply)
  const text=hindi(v)?(split?hi.slice(0,-reply.length).trim():hi):en
  const u=v.code?{text,stage:delivery?.stage||'score'}:new SpeechSynthesisUtterance(text)
  u.lang=v.lang;u.voice=v;u.rate=delivery&&!v.code?Math.min(1.35,rate*delivery.pace):rate
  if(delivery)u.pitch=delivery.pitch
  report('Queued · '+v.name)
  const job={u,report,priority,liveLine,at:performance.now()}
  if(split){
   const answer=new SpeechSynthesisUtterance(reply)
   answer.voice=v===primary?alternate:primary
   answer.lang=answer.voice.lang;answer.rate=u.rate;answer.pitch=u.pitch
   job.reply={u:answer,report,priority:0,at:job.at}
  }
  if(active){
   if(!next||priority>=next.priority||job.at-next.at>4000)next=job
  }else{next=null;play(job)}
  return true
 }
 let disconnectPanel,bridgeLost
 function connectPanel(container,signal){
  disconnectPanel?.()
  const flag='militiaKokoroEnabled'
  const panel=document.createElement('div')
  panel.className='voiceBridge'
  panel.innerHTML='<button type="button"></button><small role="status"></small>'
  container.querySelector('.voiceBox').prepend(panel)
  const button=panel.querySelector('button'),note=panel.querySelector('small')
  let enabled=false,timer,probe,closed=false
  try{enabled=localStorage.getItem(flag)==='on'}catch{}
  function display(){
   button.textContent=enabled?'Use device voices':'Connect Mac voice'
   note.textContent=!enabled?'Optional · Run Militia Voice on this Mac':kokoro.length?
    '● Kokoro connected':'Waiting for Militia Voice · Allow local network access'
  }
  function switchEngine(connected){
   if(connected!==!!kokoro.length){
    kokoro=connected?speakers:[]
    read();update()
   }
   display()
  }
  async function check(){
   if(closed||!enabled||probe)return
   clearTimeout(timer)
   const request=probe=new AbortController()
   const timeout=setTimeout(()=>request.abort(),kokoro.length?3000:10000)
   let connected=false
   try{
    const res=await fetch(endpoint+'/status',{cache:'no-store',credentials:'omit',redirect:'error',signal:request.signal})
    connected=res.ok&&await res.text()==='militia-kokoro-v1'
   }catch{}
   clearTimeout(timeout)
   if(closed||probe!==request)return
   probe=null
   switchEngine(connected)
   timer=setTimeout(check,connected?15000:6000)
  }
  // Switch future calls promptly if the server stops between health checks.
  // Never replay a line that might already have started.
  bridgeLost=()=>{
   if(!enabled||closed)return
   clearTimeout(timer);probe?.abort();probe=null
   switchEngine(false)
   timer=setTimeout(check,6000)
  }
  button.onclick=()=>{
   enabled=!enabled
   try{if(enabled)localStorage.setItem(flag,'on');else localStorage.removeItem(flag)}catch{}
   if(enabled){display();check()}
   else{
    clearTimeout(timer);probe?.abort();probe=null
    if(kokoro.length)stop()
    switchEngine(false)
   }
  }
  const refresh=()=>{if(!document.hidden)check()}
  window.addEventListener('online',refresh)
  document.addEventListener('visibilitychange',refresh)
  disconnectPanel=()=>{
   closed=true;bridgeLost=null;probe?.abort();clearTimeout(timer)
   document.removeEventListener('visibilitychange',refresh)
   window.removeEventListener('online',refresh)
  }
  signal?.addEventListener('abort',disconnectPanel,{once:true})
  display();check()
 }
 function mount(container,test,signal){
  container.innerHTML=`<div class="voiceBox">
  <label for="voiceChoice">Commentary voice</label><select id="voiceChoice"></select>
  <span id="voiceInfo" role="status"></span>
  <label for="voiceRate">Speed <output id="speedValue" for="voiceRate"></output></label>
  <input type="range" id="voiceRate" min=".70" max="1.25" step=".01">
  <button type="button" id="listen">Preview voice</button>
  <label class="duoSwitch"><input type="checkbox" id="tvDuo"> <span id="duoInfo"></span></label></div>`
  const toggle=container.querySelector('#tvDuo')
  if(kokoro.length)toggle.parentElement.style.display='none'
  toggle.checked=!selected&&duo
  toggle.onchange=()=>{stop();duo=!selected&&toggle.checked;try{localStorage.setItem('tvDuo',duo?'on':'off')}catch{}}
  container.querySelector('select').onchange=e=>{selected=e.target.value
   if(kokoro.length)stop()
   else{toggle.checked=false;toggle.onchange()}
   save();update()}
  container.querySelector('#voiceRate').oninput=e=>{
   rate=Number(e.target.value)
   document.getElementById('speedValue').textContent=rate.toFixed(2)+'×'
   save()
  }
  container.querySelector('button').onclick=()=>test()
  if(hosted){kokoro=[];read();connectPanel(container,signal)}
  update()
 }
 engine?.addEventListener('voiceschanged',update)
 window.addEventListener('storage',e=>{if(e.key===preferenceKey()||e.key==='tvDuo'){stop();read();try{duo=localStorage.getItem('tvDuo')==='on'}catch{}update()}})
 window.addEventListener('pagehide',stop)
 const words=new Map(Object.entries({
  blue:'ब्लू',orange:'ऑरेंज',purple:'पर्पल',green:'ग्रीन',yellow:'येलो',
  nova:'नोवा',blaze:'ब्लेज़',viper:'वाइपर',ghost:'घोस्ट',ace:'ऐस',rocket:'रॉकेट',pixel:'पिक्सल',echo:'एको'
 }))
 const name=(text,alias)=>alias||words.get(text.toLowerCase())||text
 return {mount,speak,cast,name,idle,setDefault(fn){preferHindi=fn;update()},stop}
})()
