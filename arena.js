const challenges=[
 'Gandhi mode • No grenades this round.',
 'Bodyguard • Keep your captain alive for the first minute.',
 'Chappal challenge • Melee only for the first 30 seconds.',
 'Hawa Hawai • First kill has to be airborne.',
 'Radio silence • Only the captain can give directions.',
 'Bambai special • Call every elimination like an IPL wicket.',
 'Budget battle • Starting weapons only for one minute.'
]
const skins=['Neon Warfare','Army Cantonment','Laal Aatank','Goa Lobby','Purane Din','Royal Lobby']
const swatches=['#a87cff','#b2dc74','#ff6177','#45dfd6','#ff9d65','#f6ce68']
function initArena(){
 modal.addEventListener('close',()=>{undoData=null})
 document.body.dataset.skin=state.skin||0
 $('pairing').onclick=()=>openPairs()
 $('awards').onclick=awards
 $('themes').onclick=()=>{
  show('Settings','<details class=voiceDrawer><summary>Commentary voice & speed</summary><div id=voicePanel></div></details><label class=toggle>Sound & commentary<input type=checkbox id=audioSwitch '+(state.sound?'checked':'')+'></label><h2 class=panelCaption>Lobby theme</h2><div class=skins>'+skins.map((name,i)=>`<button style="--tint:${swatches[i]}" aria-pressed="${i===(state.skin||0)}">${name}</button>`).join('')+'</div><label class=toggle>Play VS intro<input type=checkbox id=introToggle '+(state.skipIntro?'':'checked')+'></label>')
  $('audioSwitch').parentElement.insertAdjacentHTML('afterend','<label class=toggle>Desi names & banter<input type=checkbox id=desiSwitch '+(state.desi?'checked':'')+'></label>')
  $('desiSwitch').onchange=()=>$('desi').click()
  $('audioSwitch').onchange=()=>$('sound').click()
  announcer.mount($('voicePanel'),()=>announcer.speak('भाई लोग, मैच शुरू करें? झंडा लेकर आना, सेल्फ़ी नहीं!','Ready for the match? Bring back the flag, not a selfie!',true))
  document.querySelectorAll('.skins button').forEach((b,i)=>b.onclick=()=>{
   document.body.dataset.skin=state.skin=i
   b.parentElement.querySelectorAll('button').forEach(opt=>opt.setAttribute('aria-pressed',opt===b))
   animateUI($('hero'),[{opacity:.55},{opacity:1}],550)
   save()
  })
  $('content').insertAdjacentHTML('afterbegin','<button id=manageData>'+icon('Layers')+'<span>Data management<small>Season, history & backups</small></span>'+icon('ChevronDown')+'</button>')
  $('manageData').onclick=openData
  $('introToggle').onchange=e=>{state.skipIntro=!e.target.checked;save()}
 }
}
function openPairs(message=''){
 let first
 const name=id=>escapeText(players.find(p=>p.id===id).name)
 show('Pairing rules',`<p id=pairNote role=status>${message||'Pick two players, then choose a rule. Rules pause when either player sits out.'}</p>
 <div class=pairList>${players.map(p=>`<button data-id="${p.id}" aria-pressed=false>${name(p.id)}</button>`).join('')}</div>
 <div class=shareRow><button disabled id=together>Bhai-Bhai · Together</button><button disabled id=apart>Dushmani · Apart</button></div>
 <div id=existing>${state.pairs.map(([a,b,same],i)=>`<button data-remove="${i}" title="Remove rule">${name(a)} ${same?' + ':' vs '} ${name(b)} ${icon('X')}</button>`).join('')}</div>
 <button class=accent id=done>Done</button>`)
 const picked=()=>Array.from(document.querySelectorAll('.pairList [aria-pressed=true]'),el=>+el.dataset.id)
 document.querySelectorAll('.pairList button').forEach(btn=>btn.onclick=()=>{
  if(picked().length===2&&btn.ariaPressed!=='true')first.ariaPressed='false'
  btn.ariaPressed=btn.ariaPressed==='true'?'false':'true'
  first=document.querySelector('.pairList [aria-pressed=true]')
  $('together').disabled=$('apart').disabled=picked().length!==2
 })
 function add(same){
  const [a,b]=picked()
  state.pairs=state.pairs.filter(([x,y])=>![x,y].includes(a)||![x,y].includes(b))
  state.pairs.push([a,b,same]);render();openPairs()
 }
 $('together').onclick=()=>add(true)
 $('apart').onclick=()=>add(false)
 document.querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{state.pairs.splice(+el.dataset.remove,1);render();openPairs()})
 $('done').onclick=()=>modal.close()
}
function awards(){
 const cards=['Fevicol Jodi','Khandaani Dushman','Bench Captain','Permanent Resident','Map Ka Maharaja','Captain Saab']
 const tables=cards.map(()=>new Map())
 function hit(i,key){tables[i].set(key,(tables[i].get(key)||0)+1)}
 const eligible=state.history.filter(m=>!m.awardsCleared)
 for(const m of eligible){
  if(m.map)hit(4,m.map)
  m.bench?.forEach(n=>hit(2,n))
  const all=[]
  m.groups.forEach((g,i)=>g.forEach((p,j)=>{
   hit(3,p.name)
   if(m.captains?.[i]===j)hit(5,p.name)
   for(const [name,t] of all)hit(t===i?0:1,[name,p.name].sort().join(t===i?' + ':' vs '))
   all.push([p.name,i])
  }))
 }
 const hall='<a class=hallLink href="hall.html">Performance · Hall of Fame →</a>'
 if(!eligible.length){
  show('Squad insights','<div class=emptyAwards>'+icon('Crown')+'<h3>Who plays together?</h3><p>Preview your teams and select Start Match. Lineups reveal teammates, rivals, captains and maps across your last 15 eligible matches.</p></div>'+hall)
  return
 }
 show('Squad insights',`<p>Lineup patterns only · ${eligible.length} confirmed ${eligible.length===1?'match':'matches'} (up to 15). Ties show the first leader.</p>`+hall+tables.map((table,i)=>{
  const leader=[...table].sort((a,b)=>b[1]-a[1])[0]
  return `<div class=trophy><small>${cards[i]}</small>${leader?escapeText(leader[0])+' · '+leader[1]+'×':'No entries yet'}</div>`
 }).join(''))
}
function slotMap(el){
 revealMap(el)
 if(reduced.matches)return
 el.querySelector('.reel')?.remove()
 const reel=document.createElement('span')
 reel.className='reel';reel.setAttribute('aria-hidden','true')
 const options=Array.from({length:10},(_,i)=>state.pool[i%state.pool.length]).concat(state.map)
 reel.innerHTML='<span>'+options.map(m=>'<span>'+m+'</span>').join('')+'</span>'
 el.append(reel)
 reel.firstChild.animate([{transform:'translateY(0)'},{transform:'translateY(-20em)'}],{duration:950,easing:'cubic-bezier(.1,.55,.28,1)',fill:'forwards'}).onfinish=()=>reel.remove()
 ;[0,.08,.18,.3,.46,.72].forEach((t,i)=>tone(480+50*i,t,.07))
}
function showdown(match,force=false){
 if(!force&&(state.skipIntro||reduced.matches)){victory();return}
 const stage=document.createElement('dialog')
 stage.className='versus';stage.ariaLabel='Squad showdown'
 stage.innerHTML=`<div><small>${match.mode} · ${match.map||'Free choice'}</small><div class=duel>${match.groups.map((g,i)=>{
  const c=g[match.captains[i]]
  return `<section style="--squad:${colours[i][1]};--from:${i%2?100:-100}%"><img alt="" src="${portrait(c.id)}"><small>${colours[i][0]}</small><h2>${escapeText(match.labels[i])}</h2><p>Captain · ${escapeText(c.name)}</p></section>`
 }).join('<em>VS</em>')}</div><button>Show lineups</button></div>`
 document.body.append(stage);stage.showModal()
 tone(180,0,.52,'triangle',.13,44);tone(360,.3,.3,'sine',.08,740)
 const timeout=setTimeout(()=>stage.close(),match.groups.length>2?3100:2200)
 stage.querySelector('button').onclick=()=>stage.close()
 stage.onclose=()=>{clearTimeout(timeout);stage.remove();if(modal.open)victory()}
}
function wheel(match,i){
 const group=match.groups[i],n=group.length
 const panel=document.createElement('dialog')
 panel.className='spinPanel';panel.ariaLabel='Captain roulette'
 panel.innerHTML=`<small>${colours[i][0]} · Captain roulette</small><div class=disc><canvas width=640 height=640></canvas></div><h2 role=status>Kaun banega captain?</h2><button>Back to squads</button>`
 document.body.append(panel);panel.showModal()
 const disk=panel.querySelector('canvas'),c=disk.getContext('2d'),step=2*Math.PI/n
 c.translate(320,320)
 for(let j=0;j<n;j++){
  c.fillStyle=j%2?'#29223e':colours[i][1]
  c.beginPath();c.moveTo(0,0);c.arc(0,0,310,-step/2,step/2);c.fill()
  c.fillStyle=j%2?'white':'#121222';c.font='700 '+Math.min(32,Math.max(10,1000/n))+'px space'
  c.textAlign='right';c.fillText(group[j].name,288,9,225);c.rotate(step)
 }
 const target=Math.floor(Math.random()*n),duration=reduced.matches?0:2380
 const spin=disk.animate([{transform:'rotate(0deg)'},{transform:'rotate('+(1710-target*360/n)+'deg)'}],{duration,easing:'cubic-bezier(.1,.58,.18,1)',fill:'forwards'})
 if(duration)for(let j=0;j<12;j++)tone(480+j*25,j*j*.015,.06)
 spin.onfinish=()=>{
  if(!panel.open)return
  match.captains[i]=target;save()
  panel.querySelector('h2').textContent=group[target].name+' takes charge!'
  tone(880,0,.4);tone(1108,.1,.35)
 }
 panel.querySelector('button').onclick=()=>panel.close()
 panel.onclose=()=>{panel.remove();redrawMatch(match)}
}
function redrawMatch(match){
 const top=modal.scrollTop
 results(match,false,true)
 $('editTeams').click()
 modal.scrollTop=top
}
function enhanceMatch(match,past){
 const {groups,mode}=match
 if(!mode)return
 modal.classList.add('matchView')
 const locks=(match.locks??={})
 const content=$('content'),teams=[...content.querySelectorAll('.team')]
 const grid=document.createElement('div')
 grid.className='squadGrid'
 teams[0].before(grid);grid.append(...teams)
 if(match.challenge){
  const box=document.createElement('div')
  box.className='challenge';box.textContent='Bakchodi mode · '+match.challenge
  grid.before(box)
 }
 const instructions=document.createElement('p')
 instructions.id='moveNote';instructions.setAttribute('role','status')
 instructions.textContent=past?'Power measures average tier out of 3.':'Tap two players or drag to swap. Lock players to keep their colours on reshuffle. Power is average tier out of 3.'
 if(!past){
  const edit=document.createElement('button')
  edit.id='editTeams';edit.textContent='Edit squads'
  edit.setAttribute('aria-expanded','false')
  edit.onclick=()=>{
   const active=grid.classList.toggle('editing')
   instructions.hidden=!active
   edit.textContent=active?'Done editing':'Edit squads'
   edit.setAttribute('aria-expanded',active)
   grid.querySelectorAll('.player').forEach(row=>row.tabIndex=active?0:-1)
  }
  instructions.hidden=true
  const top=document.createElement('div')
  top.className='editBar'
  top.innerHTML='<span>Only started matches count.</span>'
  top.append(edit)
  grid.before(top)
 }else instructions.hidden=true
 grid.before(instructions)
 let selected=null
 function pick(row,i,j){
  const p=groups[i][j]
  if(p.id in locks){instructions.textContent='Unlock '+p.name+' to swap.';return}
  if(!selected){
   selected={row,i,j};row.classList.add('picked');instructions.textContent='Swap '+p.name+' with someone on another squad.';return
  }
  const other=selected
  other.row.classList.remove('picked');selected=null
  if(other.i===i){instructions.textContent='Selection cleared.';return}
  const swap=()=>{const x=groups[other.i];[x[other.j],groups[i][j]]=[groups[i][j],x[other.j]]}
  swap()
  if(!respectsRules(groups,state.pairs,locks)){swap();instructions.textContent='That swap breaks a pairing rule.';return}
  save();redrawMatch(match);tone(640)
 }
 teams.forEach((team,i)=>{
  const g=groups[i],pct=strength(g)
  const count=team.querySelector('em').nextSibling
  count.textContent=g.length+' playing'
  const bar=document.createElement('div')
  bar.className='power';bar.innerHTML=`<span>Power ${pct}%</span><div><div style="width:${pct}%"></div></div>`
  team.querySelector('.stats').before(bar)
  if(past)return
  const spin=document.createElement('button')
  spin.className='captainSpin';spin.innerHTML=icon('RotateCcw')+'Spin captain';spin.disabled=g.length<2
  spin.onclick=()=>wheel(match,i);team.append(spin)
  team.querySelectorAll('.player').forEach((row,j)=>{
   const p=g[j],lock=document.createElement('button')
   lock.className='lock'
   function sync(){
    const pinned=p.id in locks
    lock.textContent=pinned?'Locked':'Lock';lock.ariaPressed=String(pinned)
    lock.ariaLabel=(pinned?'Unlock ':'Lock ')+p.name
    row.draggable=!pinned
   }
   lock.onclick=e=>{
    e.stopPropagation()
    selected?.row.classList.remove('picked');selected=null
    if(p.id in locks)delete locks[p.id];else locks[p.id]=i
    sync();save();instructions.textContent=p.name+(p.id in locks?' stays on '+colours[i][0]+'.':' unlocked.')
   }
   sync();row.append(lock)
   row.querySelector('img').draggable=false
   row.tabIndex=-1
   row.onclick=()=>{if(grid.classList.contains('editing'))pick(row,i,j)}
   row.onkeydown=e=>{if(e.target===row&&['Enter',' '].includes(e.key)){e.preventDefault();pick(row,i,j)}}
   row.ondragstart=e=>{
    if(!grid.classList.contains('editing')){e.preventDefault();return}
    selected?.row.classList.remove('picked');selected=null
    e.dataTransfer.setData('text/plain',String(p.id));pick(row,i,j)
   }
   row.ondragover=e=>{if(selected)e.preventDefault()}
   row.ondrop=e=>{e.preventDefault();if(selected)pick(row,i,j)}
   row.ondragend=()=>{selected?.row.classList.remove('picked');selected=null}
  })
 })
 const tools=document.createElement('div')
 tools.className='shareRow'
 tools.innerHTML='<button id=replay>Replay VS</button><button id=poster>Match poster</button>'
 grid.after(tools)
 $('replay').onclick=()=>showdown(match,true)
 $('poster').onclick=async e=>{
  const btn=e.currentTarget;btn.disabled=true
  try{
   if(!window.makePoster)await new Promise((resolve,reject)=>{
    const script=document.createElement('script');script.src='poster.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
   })
   if(btn.isConnected)await makePoster(match)
  }catch{instructions.textContent='Poster unavailable. Copy teams instead.'}
  finally{btn.disabled=false}
 }
}

const dataActions={
 season:['Start new season','Clear lineups, earlier splits, awards, Hall of Fame and TV stories. Keep players, ratings, roles, pairing rules, maps and settings.'],
 awards:['Clear squad insights','Exclude existing matches from awards. Keep lineups and TV stats. Future matches count automatically.'],
 history:['Clear match history','Remove confirmed lineups, earlier splits and their squad insights. Keep TV stories and Hall of Fame.'],
 hall:['Reset Hall of Fame','Clear career totals, profiles, leaderboards and weekly stats. Keep lineups, squad insights and TV stories.'],
 tv:['Clear Militia TV','Remove saved round stories and their rivalry summaries. Keep Hall of Fame and match history.'],
 stats:['Reset all stats','Clear squad insights, Hall of Fame and TV stories. Keep all lineups, players and settings.'],
 factory:['Factory reset','Erase players, ratings, rules, settings, matches, stats, TV stories and recovery copies on this browser.'],
 match:['Delete this match','Remove this lineup and its contribution to squad insights. TV stories and career totals stay.']
}
const dataRows=[
 ['awards','Star','Squad insights','match','matches'],
 ['history','History','Match history','lineup','lineups'],
 ['hall','Crown','Hall of Fame','profile','profiles'],
 ['tv','Zap','Militia TV','story','stories']
]
const dataFeedback={season:'New season started',awards:'Squad insights cleared',history:'Match history cleared',hall:'Hall of Fame reset',tv:'TV stories cleared',stats:'All stats reset'}
let undoData=null
function openData(message='',focusKey){
 if(typeof message!=='string'){message='';undoData=null}
 const counts={
  awards:state.history.filter(m=>!m.awardsCleared).length,
  history:state.history.length+state.archivedSplits.length,
  hall:careers.read(careers.key,null)?.all?.length||0,
  tv:careers.read(careers.tv,[])?.length||0
 }
 const arrow=icon('ChevronDown')
 const rows=dataRows.map(([key,symbol,label,one,many])=>{
  const n=counts[key]
  return '<button data-reset="'+key+'" aria-label="'+dataActions[key][0]+'" '+(!n&&(key!=='hall'||!careers.read(careers.key,null)?.ids?.length)?'disabled':'')+'>'+icon(symbol)+label+'<small>'+n+' '+(n===1?one:many)+'</small>'+arrow+'</button>'
 }).join('')
 show('Data management','<div class=dataHub><div class=hubNav><button id=backSettings>‹ Settings</button><a href="hall.html#backup">Backup & recovery ↗</a></div>'+
 (message?'<div class=successLine role=status>'+icon('Check')+message+(undoData?'<button id=undoData>Undo</button>':'')+'</div>':'')+
 '<button data-reset=season>'+icon('Swords')+'<span>Start new season<small>Keep your '+players.length+' players, ratings & settings</small></span>'+arrow+'</button>'+
 '<h3 class=panelCaption>Clear by category</h3><div class=dataRows>'+rows+'</div>'+
 '<div class=resetPair><button data-reset=stats>Reset all stats</button><button class=dataDanger data-reset=factory>Factory reset</button></div>'+
 '<p>Saved on this browser. Finish live rounds and close other tabs before clearing data.</p></div>')
 $('backSettings').onclick=$('themes').onclick
 for(const b of $('content').querySelectorAll('[data-reset]'))b.onclick=()=>reviewData(b.dataset.reset)
 if($('undoData'))$('undoData').onclick=()=>applyDataChange('undo')
 const focus=$('undoData')||$('content').querySelector('[data-reset="'+focusKey+'"]:enabled')||$('backSettings')
 focus.focus({preventScroll:true})
 animateUI($('content'),[{opacity:.4,transform:'translateY(6px)'},{opacity:1,transform:'none'}],180)
}
function reviewData(key,target,description='',final=false){
 const [label,scope]=dataActions[key],factory=key==='factory'
 show(final?'Erase everything?':label+'?',(description?'<strong>'+escapeText(description)+'</strong>':'')+
 '<p>'+scope+'</p><p>'+(factory?'This cannot be undone. Download a backup first if you want to keep a copy.':'This replaces the last recovery copy. You can recover this change until the next reset or backup.')+
 '</p><div class=dataMenu><button autofocus id=dataCancel>Cancel</button><button class=dataDanger id=dataConfirm>'+(factory?(final?'Erase all app data':'Review factory reset'):label)+'</button></div>')
 $('dataCancel').onclick=target?$('historyBtn').onclick:()=>openData(undoData?dataFeedback[undoData.key]:'',key)
 $('dataConfirm').onclick=()=>factory&&!final?reviewData(key,null,'',true):applyDataChange(key,target)
}
function applyDataChange(key,target){
 try{
  if(protectRoster||savedRoster!==localStorage.getItem('miniRoster'))throw Error()
  if(key==='undo'){
   const copy=localStorage.getItem(careers.snapshot)
   if(!undoData||copy!==undoData.copy||JSON.stringify(careers.bundle().stores)!==undoData.after)throw Error()
   careers.restore(JSON.parse(copy))
  }else careers.reset(key,target)
  if(key==='factory'){location.reload();return}
  savedRoster=localStorage.getItem('miniRoster')
  const current=JSON.parse(savedRoster)
  state.history=current.history
  state.archivedSplits=current.archivedSplits||[]
  if(key==='roster'){
   players.length=0;state.sample=false;state.pairs=[]
   render();modal.close();announce('Roster cleared');return
  }
  if(key==='match'){
   $('historyBtn').onclick(true)
   if(target.list==='archivedSplits'&&$('content').querySelector('details'))$('content').querySelector('details').open=true
   return
  }
  undoData=key==='undo'?null:{key,copy:localStorage.getItem(careers.snapshot),after:JSON.stringify(careers.bundle().stores)}
  openData(key==='undo'?'Change undone':dataFeedback[key],key)
 }catch{
  show('Could not complete change','<p>Reload to check your latest data. Check storage space and download a backup before retrying.</p><a class=hallLink href="hall.html#backup">Full backup & recovery →</a>')
 }
}

