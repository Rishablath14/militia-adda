const $=id=>document.getElementById(id),modal=document.querySelector('dialog')
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
document.querySelectorAll('i').forEach(el=>el.outerHTML=icon(el.textContent))
const escapeText=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const tier=['Normal','Pro','Legend'],role=['Attacker','Defender','Rusher','Mid']
const maps=['Outpost','High Tower','Crossfire','Catacombs','Sub Division','Suspension','No Escape','Bottle Neck','Junkyard','Death 2','Lunarcy','Cliffhanger','Undermine','Pyramid']
const defaultNames=new Map()
const initial=[
 ['Nova',2,0],['Blaze',2,2],['Viper',1,1],['Ghost',1,3],
 ['Ace',1,0],['Rocket',0,2],['Pixel',0,3],['Echo',0,1]
]
let state={players:[],teams:2,history:[],tiers:true,roles:true}
let savedRoster=null,existingRoster=false,protectRoster=false
try{
 const raw=savedRoster=localStorage.getItem('miniRoster')
 if(raw!==null){
  const stored=JSON.parse(raw)
  if(!Array.isArray(stored?.players))throw Error('Missing roster')
  state=stored;existingRoster=true
 }
}catch{protectRoster=true}
state.history??=[]
state.teams??=2
if(existingRoster&&!state.rosterImported){
 state.rosterImported=true
 state.pool??=maps.slice(0,3)
 state.map??=state.pool[0]||''
}
state.desi??=true
const players=state.players
for(const p of players)p.spoken??=defaultNames.get(p.name)||'' 
try{if(!protectRoster)careers.checkpoint()}catch{}
function save(){
 if(protectRoster){$('estimate').textContent='Saved roster unavailable. Saving paused. Open Roster tools for recovery.';return false}
 try{
  if(savedRoster!==localStorage.getItem('miniRoster')){$('estimate').textContent='Roster changed in another tab. Reload before editing.';return false}
  const raw=JSON.stringify(state)
  localStorage.miniRoster=raw;savedRoster=raw;return true}catch{$('estimate').textContent='Storage unavailable. Changes last until reload.'}}
if(!state.rosterImported){
 const samples=['Shadow','Viper','Blaze','Ghost','Nova','Titan','Raven','Ace']
 if(players.length===8&&players.every((p,i)=>p.name===samples[i]&&p.t===[2,1,0,1,2,0,1,0][i]&&p.r===[0,1,2,0,2,1,1,0][i]))players.length=0
 let id=Math.max(-1,...players.map(p=>p.id))+1
 for(const [name,t,r] of initial){
  if(!players.some(p=>p.name.toLowerCase()===name.toLowerCase()))players.push({name,t,r,spoken:defaultNames.get(name)||"",id:id++,off:false})
 }
 Object.assign(state,{sample:players.length===initial.length,rosterImported:true,pool:maps.slice(0,3),map:'Crossfire'})
}
const renameMap=name=>name==='Cross Field'?'Crossfire':name
state.pool=[...new Set(state.pool.map(renameMap))]
state.map=renameMap(state.map)
for(const match of state.history)match.map=renameMap(match.map)
// Old splits cannot establish whether anyone actually started a game.
state.archivedSplits=[...state.history.filter(m=>!m.confirmedAt),...(state.archivedSplits||[])].slice(0,15)
state.history=state.history.filter(m=>m.confirmedAt)
const playing=()=>players.filter(p=>!p.off)
function setPlayers(off){
 players.forEach(p=>p.off=off)
 render()
}
$('everyone').onclick=()=>setPlayers(false)
$('nobody').onclick=()=>setPlayers(true)
function updatePool(pool){
 $('poolSize').textContent=pool.length+' of '+maps.length
 state.pool=pool
 if(!pool.includes(state.map))state.map=pool[0]||''
 $('pool').innerHTML=maps.map((m,i)=>`<label><input type=checkbox value="${i}" ${pool.includes(m)?'checked':''}>${m}</label>`).join('')
 drawMap()
 $('nextMap').disabled=!pool.length
 $('roll').disabled=pool.length<2
 save()
}
$('pool').onchange=e=>{
 const i=e.target.value
 updatePool([...$('pool').querySelectorAll(':checked')].map(el=>maps[el.value]))
 $('pool').querySelectorAll('input')[i].focus({preventScroll:true})
}

$('allMaps').onclick=()=>updatePool([...maps])
$('noMaps').onclick=()=>updatePool([])
function roll(){
 const choices=state.pool.filter(m=>m!==state.map)
 if(!choices.length)return
 state.map=choices[Math.floor(Math.random()*choices.length)]
 drawMap();save()
 slotMap(modal.open?modal.querySelector('.mapResult em'):$('mapName'))
}
$('roll').onclick=roll
const quips=[
 'Outpost. Everyone meet at the usual spot. Which spot?',
 'High Tower. First one up gets the penthouse.',
 'Crossfire. Look both ways. Then blame lag.',
 'Catacombs. If you see daylight, wrong map.',
 'Sub Division. Even the squad is divided.',
 'Suspension. Trust issues included.',
 'No Escape. Suddenly everyone has a phone call.',
 'Bottle Neck. Peak traffic, zero indicators.',
 'Junkyard. Somewhere in here is my old phone.',
 'Death 2. Apparently the first one needed a sequel.',
 'Lunarcy. One small step, one very long fall.',
 'Cliffhanger. Bhai, jetpack mein petrol hai na?',
 'Undermine. Neeche milte hain. Network aaya toh call karna.',
 'Pyramid. Mummy se bachke, bhai. Homework abhi bhi pending hai.'
]
const excuses=[
 '“Bhai, main toh map dekh raha tha.”',
 '“Main toh bas controls check kar raha tha.”',
 '“Main AFK nahi tha, mummy ke paas tha.”',
 '“Wi-Fi full tha. Talent buffering pe tha.”',
 '“Arre woh practice round tha na?”',
 '“My thumb slipped. Both of them.”',
 '“Bro, I was still typing ‘ready’.”',
 '“My ping is higher than my battery percentage.”',
 '“Mummy called. That outranks the squad.”',
 '“I was testing if gravity still works.”',
 '“I said one last game six games ago.”',
 '“I thought we were warming up.”',
 '“My phone switched to the neighbour’s Wi-Fi.”',
 '“I was giving you a comeback arc.”',
 '“The screen protector has trust issues.”'
]
let excuseIndex=0,toastTimer
function excuse(){
 $('line').textContent=excuses[excuseIndex]
 const face=document.querySelector('.excuse img')
 face.src=portrait(excuseIndex)
 animateUI(face,[{transform:'rotate(-18deg) scale(.65)'},{transform:'rotate(8deg) scale(1.2)'},{transform:'none'}])
}
$('spin').onclick=()=>{
 excuseIndex=(excuseIndex+1+Math.floor(Math.random()*(excuses.length-1)))%excuses.length
 excuse();tone(620,0,.2,'triangle',.085,220)
}
excuse()
function announce(text){
 clearTimeout(toastTimer)
 $('toast').textContent=text
 $('toast').classList.add('visible')
 toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2300)
}
function togglePlayer(index,checked){
 const player=players[index]
 player.off=!checked
 $('list').children[index].classList.toggle('benched',!checked)
 resetDraw()
 setup()
}
updatePool(state.pool)
initEffects()
const colours=[
 ['Blue','#69b4ff','🔵'],['Orange','#ffa34d','🟠'],['Purple','#c397ff','🟣'],
 ['Yellow','#ffdb57','🟡'],['Green','#5ae3a0','🟢']
]
state.mode??='Normal'
state.pairs??=[]
function changeMode(mode){
 if(mode===state.mode)return
 if(mode==='CTF')state.normalCount=state.teams
 else state.teams=state.normalCount||2
 state.mode=mode
 setup()
 animateUI($('palette'),[{opacity:.3,transform:'translateY(-4px)'},{opacity:1,transform:'none'}])
}
$('normal').onclick=()=>changeMode('Normal')
$('ctf').onclick=()=>changeMode('CTF')
function summarizeRules(){
 const rules=[state.tiers&&'Tiers',state.roles&&'Roles',state.pairs.length&&'Pairs',state.chaos&&'Challenge'].filter(Boolean)
 $('ruleState').textContent=rules.join(' · ')||'Off'
}
function setup(){
 summarizeRules()
 const active=playing().length
 $('count').textContent=active+'/'+players.length
 $('attendance').textContent=active+' playing'+(active<players.length?' · '+(players.length-active)+' benched':'')
 const ctf=state.mode==='CTF'
 const n=playing().length,limit=ctf?2:Math.min(n,5)
 const k=state.teams=Math.max(2,Math.min(limit,state.teams))
 $('normal').setAttribute('aria-pressed',!ctf)
 $('ctf').setAttribute('aria-pressed',ctf)
 $('palette').innerHTML=(ctf?'Capture the flag':'Team colours')+colours.slice(0,k).map(([name,hex])=>`<span role=img aria-label="${name}" title="${name}" style="background:${hex}"></span>`).join('')
 document.querySelector('.step').hidden=ctf;document.querySelector('.settings>label').hidden=ctf;
 $('num').textContent=k;$('minus').disabled=k<=2;$('plus').disabled=k>=limit
 $('summary').textContent=state.mode+' · '+k+' teams'
 $('fast').disabled=n<2
 $('divide').disabled=n<2;$('clear').disabled=!players.length
 $('estimate').textContent=n<2?'Enable at least 2 players':n===k?'1 player per team':Math.floor(n/k)+(n%k?'–'+Math.ceil(n/k):'')+' players per team'
 save()
}
for(const key of ['tiers','roles','chaos']){
 $(key).checked=state[key];$(key).onchange=()=>{state[key]=$(key).checked;summarizeRules();save()}
}
$('minus').onclick=()=>{state.teams--;setup();tone(330)}
$('plus').onclick=()=>{state.teams++;setup();tone(440)}
function render(){
 state.pairs=state.pairs.filter(([a,b])=>[a,b].every(id=>players.some(p=>p.id===id)))
 $('pairing').innerHTML=icon('Users')+'Pairing rules'+(state.pairs.length?' · '+state.pairs.length:'')
 $('sample').hidden=!state.sample||players.length!==initial.length||players.some((p,i)=>p.name!==initial[i][0]||p.t!==initial[i][1]||p.r!==initial[i][2])
 refreshFun()
 $('list').innerHTML=players.map(({name,id,t,r,off},i)=>`<div class="row ${off?'benched':''}"><label class=player for="playing-${i}"><img alt="" src="${portrait(id)}"><span title="${escapeText(name)}">${escapeText(name)}</span></label><span class="badge ${tier[t]}">${icon(['Star','Zap','Crown'][t])}${nickname(tier,t)}</span><span class=role><span class="${role[r]}" style="display:flex">${icon(['Swords','Shield','ChevronsRight','Crosshair'][r])}</span>${nickname(role,r)}</span><input type=checkbox id="playing-${i}" aria-label="Include ${escapeText(name)}" ${off?'':'checked'} onchange="togglePlayer(${i},this.checked)"><button onclick="edit(${i})" aria-label="Edit ${escapeText(name)}">${icon('Ellipsis')}</button></div>`).join('')||'<p style="padding:24px">Add your first player to get started.</p>'
 setup()
}
function show(title,html){
 modal.classList.remove("matchView")
 modal.querySelectorAll(".spark").forEach(el=>el.remove())
 $('title').textContent=title;$('content').innerHTML=html
 if(!modal.open)modal.showModal()
 else (modal.querySelector('[autofocus]')||modal.querySelector('.head button')).focus({preventScroll:true})
 modal.scrollTop=0
}
function edit(i){
 const old=players[i],p=old||{name:'',id:Math.max(-1,...players.map(p=>p.id))+1,t:0,r:0}
 const choices=(key,label,values,index,symbols)=>`<fieldset><legend>${label}</legend>${values.map((v,j)=>`<label class="${v}"><input type=radio name="${key}" value="${j}" ${index===j?'checked':''}>${icon(symbols[j])}${nickname(values,j)}</label>`).join('')}</fieldset>`
 show(old?'Edit player':'Add player',`<form><label>Player name<input autofocus id=playerName required maxlength=32 value="${escapeText(p.name)}" placeholder="Naam toh suna hoga…"></label><details class=pronounce><summary>Hindi pronunciation (optional)</summary><input id=spokenName lang=hi aria-label="Hindi pronunciation" maxlength=60 placeholder="जैसे, अर्जुन" value="${escapeText(p.spoken||'')}"><button type=button id=tryName>Hear name</button><p class=voiceHint id=nameHint>Write the name in Hindi for Hindi voices. The roster keeps its original spelling.</p></details>${choices('t','Tier',tier,p.t,['Star','Zap','Crown'])}${choices('r','Role',role,p.r,['Swords','Shield','ChevronsRight','Crosshair'])}<button class=accent>${old?'Save changes':'Add player'}</button></form>`+(old?'<button id=remove>Remove player</button>':''))
 if(old)$('remove').onclick=()=>{
 show('Remove player?', '<p>Remove '+escapeText(old.name)+' and their pairing rules from the roster?</p><button id=confirmRemove>Remove player</button>')
 $('confirmRemove').onclick=()=>{players.splice(i,1);modal.close();render()}
}
 const input=$('playerName')
 const spoken=$('spokenName')
 input.oninput=()=>{input.setCustomValidity('');if(input.value.trim()!==p.name&&spoken.value===p.spoken)spoken.value=''}
 $('tryName').onclick=()=>{
  const name=input.value.trim()||'Captain'
  const played=announcer.speak(announcer.name(name,spoken.value.trim())+' की टीम तैयार है!',name+' is ready!',true)
  if(!played)$('nameHint').textContent='No local Hindi or English voice detected.'
 }
 document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const name=input.value.trim()
 if(!name||players.some(q=>q!==old&&q.name.toLowerCase()===name.toLowerCase())){
 input.setCustomValidity(name?'Choose a unique name':'Enter a name');input.reportValidity();return}
 players[i??players.length]={name,spoken:spoken.value.trim(),off:p.off,id:p.id,t:+e.target.elements.t.value,r:+e.target.elements.r.value}
 modal.close();render();tone(650)
 const row=$('list').children[i??players.length-1]
 row.scrollIntoView({block:'nearest'})
 if(!reduced.matches)row.animate([{background:'#7542c888',transform:'translateX(-10px)'},{background:'transparent',transform:'none'}],{duration:550})
 }
}
$('add').onclick=()=>edit()
$('fresh').onclick=()=>{
 show('Start your roster?','<p>Remove the sample players and their pairing rules. Your confirmed matches will stay in history.</p><button class=accent id=beginRoster>Add my first player</button>')
 $('beginRoster').onclick=()=>{players.length=0;state.sample=false;render();edit()}
}
$('clear').onclick=()=>{
 show('Clear roster?', '<p>Removes all players and pairing rules. History and stats stay. Replaces the local recovery copy.</p><button id=confirmClear>Clear all players</button>')
 $('confirmClear').onclick=()=>applyDataChange('roster')
}
function shuffle(a){
 for(let i=a.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a
}
const squadNames=['Gully Ke Goats','Respawn Royals','Bade Miyan','Chhote Miyan','Excuse Brigade','Jugaad United','Flag Bandits','Lag Gaye Guru','Lag Legends','Friendly Fire','Wi-Fi Warriors','Spawn Campers','Ping Kings','Respawn Rajas','Buffering Bros','Jetpack Jokers','The Last 2%','AFK All-Stars','Panic Pilots','Thumb Ninjas','Low Battery Club','Lobby Legends','Potato Patrol','Missed Shots']
// Freeze the pre-match line when the fixture is confirmed, including on reload.
function scoutingLine(match){
 const last=careers.read('militiaTV.rounds.v1',[])?.find?.(r=>r?.complete&&!r.demo)
 if(!last)return
 const players=match.groups.flat()
 const pool=last.players.filter(p=>p.verified&&careers.named(p.name)&&p.kills>=2&&players.some(x=>careers.id(x.name)===careers.id(p.name)))
 const star=pool.sort((a,b)=>b.kills-a.kills)[0]
 if(!star)return
 const player=players.find(x=>careers.id(x.name)===careers.id(star.name))
 const name=player.name,who=announcer.name(name,player.spoken)
 const lines=[
  [name+' ke pichhle match mein '+star.kills+' kills. Aaj kaun rokega?',who+' के पिछले मैच में '+star.kills+' किल! आज कौन रोकेगा?'],
  [name+' ne last time '+star.kills+' udaaye. Aaj guard double!',who+' ने पिछली बार '+star.kills+' उड़ाए। आज गार्ड डबल!']
 ]
 const [text,hi]=lines[state.history.length%2]
 return {text,hi,en:name+' had '+star.kills+' kills last time. Who can stop them?'}
}
function intro(match,desi=state.desi){
 const {groups,mode,captains,map}=match
 const first=groups[0][captains[0]].name,second=groups[1][captains[1]].name
 const where=map?map+'! ':''
 const duel=groups.length===2?first+' vs '+second:groups.length+' squads'
 const jokes=mode==='CTF'
  ? ['Flag leke aana, selfie nahi!','Apna flag sambhalo, doosre ka utha lo!','Sab rush karoge toh guard kaun hai?']
  : ['Lobby mein dosti, match mein dushmani!','Lag ka bahana abhi se ready rakho!','Pehle plan bana lo. Phir sab apni marzi karna!']
 const classic=mode==='CTF'?['Grab the flag. Skip the sightseeing!','All rushers? Who’s guarding the flag?']:['May the best Wi-Fi win!','Last chance to blame the warm-up!']
 if(match.scout)return where+duel+'. '+(desi?match.scout.text:match.scout.en)
 return where+duel+'. '+(desi?jokes[match.line%jokes.length]:classic[match.line%classic.length])
}
announcer.setDefault(()=>state.desi)
function hush(){announcer.stop()}
modal.addEventListener('close',hush)
const mapSpeech=['आउटपोस्ट','हाई टावर','क्रॉसफ़ायर','कैटाकॉम्ब्स','सब डिविज़न','सस्पेंशन','नो एस्केप','बॉटल नेक','जंकयार्ड','डेथ टू','लूनरसी','क्लिफ़ हैंगर','अंडरमाइन','पिरामिड']
function narrate(match){
 if(!state.sound)return
 const {map,mode,groups,captains}=match
 const capt=groups.map((g,i)=>announcer.name(g[captains[i]].name,g[captains[i]].spoken))
 const teams=groups.length===2?capt[0]+' और '+capt[1]+' आमने सामने हैं। ':groups.length+' टीमें तैयार हैं। '
 const lines=mode==='CTF'
  ? ['झंडा लेकर आना, सेल्फ़ी नहीं!','अपना झंडा संभालो, और उनका उठा लो!','सब रश करोगे तो गार्ड कौन है?']
  : ['लॉबी में दोस्ती, मैच में दुश्मनी!','लैग का बहाना अभी से तैयार रखो!','पहले प्लान बना लो। फिर सब अपनी मर्ज़ी करना!']
 const location=map?'आज का मैदान है, '+(mapSpeech[maps.indexOf(map)]||map)+'। ':''
 announcer.speak(location+teams+(match.scout?.hi||lines[match.line%lines.length]),intro(match,false).replace(' vs ',' versus '),true)
}
function results(match,past=false,quiet=false){
 const {groups,labels=[],mode,captains}=match
 let map=match.map
 const badge=i=>mode&&colours[i]?`<span class=colourTag>${colours[i][0]}</span>`:''
 const captain=(i,j)=>captains?.[i]===j
 const booth=mode&&past?`<section class=booth><small>${mode==='CTF'?'CTF · Capture the flag':'Normal'} · Pre-match</small><p id=banter>${escapeText(intro(match))}</p></section>`:''

 const label=i=>labels[i]||'Team '+(i+1)
 const names=(g,i)=>g.map((p,j)=>p.name+(captain(i,j)?' (C)':'')).join(', ')
 show(past?(match.confirmedAt?'Confirmed lineup':'Archived split'):'Squad preview',booth+(map?`<div class=mapResult>Map <em>${escapeText(map)}</em>${!past&&state.pool.length>1?'<button id=reroll>Reroll map</button>':''}<p id=resultJoke hidden>${quips[maps.indexOf(map)]||''}</p></div>`:'')+groups.map((g,i)=>`<div class="team ${mode?'painted':''}" style="--squad:${colours[i]?.[1]||'#ad8aff'};animation-delay:${Math.min(i*90,500)}ms">${badge(i)}<em>${escapeText(label(i))}</em> · ${g.length} playing<div class=stats>${role.map((name,r)=>g.some(p=>p.r===r)?`<span class="${name}">${state.desi?desiRoles[r]:name} ${g.filter(p=>p.r===r).length}</span>`:'').join('')}</div><div class="members">${g.map((p,j)=>`<div class="player" style="animation-delay:${Math.min(100+i*90+j*65,800)}ms"><img alt="" src="${portrait(p.id)}"><span>${escapeText(p.name)}${captain(i,j)?'<sup title="Captain" aria-label="Captain">C</sup>':''}</span>${icon(['Swords','Shield','ChevronsRight','Crosshair'][p.r])}<small class="${tier[p.t]}">${state.desi?desiTiers[p.t]:tier[p.t]}</small></div>`).join('')}</div></div>`).join('')+'<div class=shareRow><button id=copy>'+icon('Copy')+'Copy teams</button>'+(navigator.share?'<button id=share>Share squads</button>':'')+'</div>'+(past?'':'<button class=accent id=again>'+icon('Shuffle')+'Reshuffle squads</button>'))
 enhanceMatch(match,past)
 if(past&&match.confirmedAt){
  const offer=document.createElement('div')
  offer.className='tvOffer'
  offer.innerHTML='<div><small>Militia TV · Beta</small><p>Live Hinglish calls for this lineup</p></div><button class="accent" id="enableCommentary">Enable commentary</button>'
  $('content').prepend(offer)
  $('enableCommentary').onclick=async e=>{
   const button=e.currentTarget
   button.disabled=true
   hush()
   try{
    if(!window.openMatchTV)await new Promise((resolve,reject)=>{
     const script=document.createElement('script')
     script.src='tv/tv.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
    })
    if(button.isConnected&&modal.open)window.openMatchTV(match)
   }catch{offer.querySelector('p').textContent='Could not load commentary. Reconnect and try again.'}
   finally{button.disabled=false}
  }
 }
 if(!past&&!quiet)tone(560)
 if($('reroll'))$('reroll').onclick=()=>{
  roll();$('copy').innerHTML=icon('Copy')+'Copy teams';map=state.map;$('resultJoke').textContent=quips[maps.indexOf(map)];match.map=map;match.line++;save()
 }
 if(!past){
  const sharing=document.createElement('details')
  sharing.className='shareFold'
  sharing.innerHTML='<summary>Share or preview VS</summary>'
  const tools=$('poster').parentElement
  tools.before(sharing)
  sharing.append(tools,$('copy').parentElement)
  const actions=document.createElement('div')
  actions.className='matchActions'
  actions.innerHTML='<button class=accent id=startMatch>Start Match</button>'
  $('again').replaceWith(actions)
  const again=document.createElement('button')
  again.id='reshuffle'
  again.innerHTML=icon('Shuffle')+'Reshuffle'
  again.onclick=()=>divide(match.locks,match)
  actions.prepend(again)
  $('startMatch').onclick=()=>{
   if(match.confirmedAt)return
   match.scout=scoutingLine(match)
   match.confirmedAt=Date.now()
   match.date=new Date(match.confirmedAt).toLocaleString()
   state.history.unshift(structuredClone(match))
   const expired=state.history.length>15?state.history.pop():null
   const stored=save()
   results(match,true)
   $('title').textContent='Match started!'
   $('content').insertAdjacentHTML('afterbegin',stored?
    '<p class="notice">Lineup saved. Commentary is optional.</p>':
    '<p class="notice">Storage unavailable. This match is only saved in this tab.</p>')
   const undo=document.createElement('button')
   undo.id='undoStart';undo.textContent='Undo start'
   $('content').append(undo)
   undo.onclick=()=>{
    if(state.history[0]?.confirmedAt!==match.confirmedAt)return
    state.history.shift()
    if(expired)state.history.push(expired)
    delete match.scout
    delete match.confirmedAt
    hush();save();results(match)
   }
   narrate(match);showdown(match)
  }
 }
 const matchText=()=>(match.challenge?'Challenge · '+match.challenge+'\n':'')+(mode?mode+' · (C) Captain\n':'')+(map?'Map: '+map+'\n':'')+groups.map((g,i)=>(mode?colours[i][2]+' '+colours[i][0]+' · ':'')+label(i)+': '+names(g,i)).join('\n')
 if($('share'))$('share').onclick=async()=>{
  try{await navigator.share({text:matchText()})}catch(err){if(err.name!=='AbortError')$('copy').click()}
 }
 $('copy').onclick=async()=>{
 const text=matchText()
 try{await navigator.clipboard.writeText(text);$('copy').textContent='Copied. Send it to the gang!'}catch{show('Select and copy','<textarea readonly style="width:100%;height:160px">'+escapeText(text)+'</textarea>');document.querySelector('textarea').select()}
 }
}
function divide(locks={},previous){
 const groups=split(locks,previous)
 if(!groups){
  if($('moveNote')){$('moveNote').hidden=false;$('moveNote').textContent='No valid split found. Unlock a player or change the pairings.'}
  else openPairs('No valid split found. Review the pairs or change the team count.')
  return
 }
 const deck=shuffle([...squadNames])
 const labels=groups.map((_,i)=>deck[i%deck.length]+(i<deck.length?'':' #'+(1+Math.floor(i/deck.length))))
 const captains=groups.map(g=>Math.floor(Math.random()*g.length))
 const challenge=state.chaos?shuffle([...challenges])[0]:null
 const preview={locks:{...locks},challenge,bench:players.filter(p=>p.off).map(p=>p.name),mode:state.mode,captains,line:Math.floor(Math.random()*6),labels,groups:structuredClone(groups),map:state.map,date:new Date().toLocaleString()}
 results(preview)
}
$('divide').onclick=()=>divide()
$('fast').onclick=()=>divide()
$('rules').onclick=()=>document.querySelector('aside').scrollIntoView({behavior:reduced.matches?'instant':'smooth'})
$('historyBtn').onclick=(notice)=>{
 const rows=items=>items.map(({date,groups,mode},i)=>`<button data-index="${i}">${escapeText(date)} · ${mode||'Classic'} · ${groups.length} teams</button>`).join('')
 const archive=state.archivedSplits.length?`<details><summary>Earlier splits (${state.archivedSplits.length})</summary><p>These were created before match confirmation and are excluded from awards.</p>${rows(state.archivedSplits)}</details>`:''
 show('Match history','<a class=hallLink href="tv.html#recaps">TV recaps &amp; highlights →</a><p>Confirmed lineups · Results are tracked separately in Militia TV.</p>'+(notice===true?'<p role=status class=successLine>Match deleted</p>':'')+(rows(state.history)||'<p>Tap Start Match to save a lineup here. The last 15 confirmed matches are kept.</p>')+archive)
 $('content').querySelectorAll('[data-index]').forEach(button=>button.onclick=()=>{
  const items=button.closest('details')?state.archivedSplits:state.history
  const index=Number(button.dataset.index),match=items[index]
  const target={index,list:items===state.history?'history':'archivedSplits',expected:JSON.stringify(match)}
  results(match,true)
  $('content').insertAdjacentHTML('beforeend','<button class=dataDanger id=deleteMatch>Delete this match</button>')
  $('deleteMatch').onclick=()=>reviewData('match',target,match.date+' · '+(match.map||'Classic'))
 })
}
initArena()
render()

if(location.hash==='#matches')$('historyBtn').click()
if(location.hash==='#stats')$('awards').click()
if(careers.pending()){
 const link=document.createElement('a')
 link.className='hallLink resumeLink';link.href='tv.html';link.textContent='Interrupted broadcast · Open Militia TV →'
 document.querySelector('aside').prepend(link)
 navigator.locks?.query?.().then(({held})=>{
  if(held.some(l=>l.name==='militia-live'))link.remove()
 }).catch(()=>{})
}
