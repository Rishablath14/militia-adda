let audio
function tone(freq,delay=0,length=.16,type='triangle',level=.075,end=freq){
 if(!state.sound||!audio)return
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(end,t+length)
 g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(level,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+length+.01)
}
function unlock(){
 if(!state.sound||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
}
function soundButton(){
 const btn=$('sound')
 btn.innerHTML=icon(state.sound?'Volume2':'VolumeX')
 btn.title=btn.ariaLabel=state.sound?'Mute sound':'Enable arcade sounds'
 btn.setAttribute('aria-pressed',!!state.sound)
}
function animateUI(el,frames,duration=330){
 if(!reduced.matches)return el.animate(frames,{duration,easing:'cubic-bezier(.2,.8,.28,1)'})
}
function victory(){
 tone(155,0,.38,'sine',.18,46)
 ;[392,494,587,784,988,1175].forEach((f,i)=>{
  tone(f,i*.068,.42)
  tone(f*2,i*.068+.095,.28,'sine',.023)
 })
 tone(196,.28,.8,'triangle',.105)
 if(reduced.matches)return
 for(let i=0;i<32;i++){
  const spark=document.createElement('span'),left=i%2
  spark.className='spark';spark.style.left=left?'1%':'99%'
  spark.style.background=['#9b71ff','#58edce','#ffd887','#ff7bad'][i%4]
  modal.append(spark)
  const dx=(left?1:-1)*(20+Math.random()*220),dy=60+Math.random()*135
  spark.animate([{transform:'translate(0,0)'},{transform:`translate(${dx*.6}px,-${dy}px) rotate(160deg)`,offset:.43},{transform:`translate(${dx}px,100px) rotate(400deg)`,opacity:0}],{duration:700+Math.random()*540,easing:'ease-out'}).onfinish=()=>spark.remove()
 }
}
function drawMap(){
 $('mapJoke').textContent=quips[maps.indexOf(state.map)]||'Pick a map or let the group chat argue.'
 $('mapName').textContent=state.map||'No map selected'
 $('mapMenu').innerHTML=state.pool.map((m,i)=>`<div role=option id="option${i}" data-index="${i}" aria-selected="${m===state.map}"><small>${String(maps.indexOf(m)+1).padStart(2,'0')}</small>${m}${m===state.map?icon('Check'):''}</div>`).join('')
}
function revealMap(el){
 el.textContent=state.map
 tone(330,0,.23,'triangle',.08,830);tone(988,.16,.4,'sine')
 animateUI(el,[{transform:'translateY(-10px) scale(.88)',opacity:.1},{transform:'translateY(3px) scale(1.07)',color:'#63ffdd'},{transform:'none'}],490)
}
function initEffects(){
 soundButton()
 $('sound').onclick=()=>{
  state.sound=!state.sound
  if(state.sound){unlock();[392,587,784].forEach((f,i)=>tone(f,i*.08,.32))}
  else{audio?.close();audio=null}
  soundButton();save()
 }
 document.addEventListener('click',e=>{
  unlock()
  const btn=e.target.closest('button')
  if(btn&&!['sound','roll','divide','again','reroll'].includes(btn.id))tone(700,0,.08,'sine',.048,380)
  if(btn?.matches('#plus,#minus'))animateUI($('num'),[{transform:'scale(1.4)',color:'#bc91ff'},{transform:'none'}])
 },true)
 document.addEventListener('change',e=>{
  if(!e.target.matches('input[type=checkbox],input[type=radio]'))return
  unlock()
  const on=e.target.checked
  tone(on?510:640,0,.125,'triangle',.09,on?920:290)
  if(e.target.closest('#list'))animateUI($('count'),[{transform:'scale(1.28)'},{transform:'none'}])
 },true)
 const menu=$('mapMenu'),trigger=$('nextMap')
 let cursor=0
 function place(){
  if(!menu.matches(':popover-open'))return
  const r=trigger.getBoundingClientRect(),above=r.top>innerHeight-r.bottom
  if(r.bottom<0||r.top>innerHeight){menu.hidePopover();return}
  Object.assign(menu.style,{width:r.width+'px',left:r.left+'px',maxHeight:Math.min(280,(above?r.top:innerHeight-r.bottom)-16)+'px',top:above?'auto':r.bottom+6+'px',bottom:above?innerHeight-r.top+6+'px':'auto'})
 }
 function highlight(i){
  cursor=(i+state.pool.length)%state.pool.length
  Array.from(menu.children).forEach((el,j)=>el.classList.toggle('active',j===cursor))
  const current=menu.children[cursor]
  menu.setAttribute('aria-activedescendant',current.id)
  current.scrollIntoView({block:'nearest'})
 }
 function choose(i){
  state.map=state.pool[i];menu.hidePopover();trigger.focus({preventScroll:true})
  drawMap();save();revealMap($('mapName'))
 }
 function syncMenu(){
  const open=menu.matches(':popover-open')
  trigger.setAttribute('aria-expanded',open)
  if(open){place();menu.focus({preventScroll:true});highlight(state.pool.indexOf(state.map))}
 }
 window.addEventListener('resize',place)
 window.addEventListener('scroll',place)
 menu.ontoggle=()=>{
  if(!menu.matches(':popover-open'))trigger.setAttribute('aria-expanded','false')
 }
 function openMenu(){
  menu.showPopover()
  syncMenu()
 }
 trigger.setAttribute('aria-controls','mapMenu')
 trigger.onclick=e=>{e.preventDefault();if(menu.matches(':popover-open'))menu.hidePopover();else openMenu()}
 trigger.onkeydown=e=>{
  if(['ArrowUp','ArrowDown'].includes(e.key)&&!menu.matches(':popover-open')){e.preventDefault();openMenu()}
 }
 menu.onclick=e=>{const item=e.target.closest('[role=option]');if(item)choose(+item.dataset.index)}
 menu.onkeydown=e=>{
  const keys={ArrowDown:cursor+1,ArrowUp:cursor-1,Home:0,End:state.pool.length-1}
  if(e.key in keys){e.preventDefault();highlight(keys[e.key])}
  if(['Enter',' '].includes(e.key)){e.preventDefault();choose(cursor)}
  if(e.key==='Tab'){menu.hidePopover();trigger.focus()}
 }
}
