const desiRoles=['Dabangg','Deewar','Chorra','Jugaadu']
const desiTiers=['Khiladi','Ustaad','Sikandar']
function nickname(values,i){
 if(!state.desi)return values[i]
 return `<span class=alias>${(values===role?desiRoles:desiTiers)[i]}<span>${values[i]}</span></span>`
}
let duty=0,spinTimer,lastWinner
const prompts=['Spin to pick today’s host.','Who gets the mic?','One player. One silly dare.']
const dares=['Do your best IPL intro for the other squad.','Say “ji captain” after every call for one round.','Give a victory speech before the match starts.','Explain the last loss in three words.','Give your squad a Bollywood entrance song.']
function resetDraw(){
 clearTimeout(spinTimer)
 $('face').src=portrait(playing()[0]?.id??0)
 $('pick').disabled=!playing().length
 $('winner').textContent=$('pick').disabled?'Sab spectator hain? Enable a player first.':prompts[duty]
}
function refreshFun(){
 resetDraw()
 $('desi').setAttribute('aria-pressed',state.desi)
 document.querySelector('.intro small').lastChild.textContent=state.desi?'APNI GANG • APNE RULES':'YOUR SQUAD • YOUR RULES'
 document.querySelector('.intro p').textContent=state.desi?'Gang chuno. Teams hum banayenge.':'Pick who’s playing. We’ll split the teams.'
}
document.getElementById('desi').onclick=()=>{
 state.desi=!state.desi;render()
 announce(state.desi?'Desi mode on. Rusher ab Chorra hai!':'Classic role and tier names restored.')
 animateUI($('list'),[{opacity:.5,transform:'translateY(5px)'},{opacity:1,transform:'none'}])
}
document.querySelectorAll('#duties button').forEach((btn,i)=>btn.onclick=()=>{
 duty=i
 document.querySelectorAll('#duties button').forEach(b=>b.setAttribute('aria-pressed',b===btn))
 resetDraw()
})
document.getElementById('pick').onclick=()=>{
 const active=playing()
 if(!active.length)return
 const candidates=active.length>1?active.filter(p=>p.id!==lastWinner):active
 const winner=candidates[Math.floor(Math.random()*candidates.length)]
 $('pick').disabled=true
 $('winner').textContent='Dhol bajao…'
 let i=0
 function tick(){
  if(!reduced.matches&&i<11){
   $('face').src=portrait(active[i%active.length].id)
   tone(280+i*38,0,.07)
   animateUI($('face'),[{transform:'translateY(-6px)'},{transform:'none'}],70)
   spinTimer=setTimeout(tick,40+i++*10)
   return
  }
  lastWinner=winner.id
  $('face').src=portrait(winner.id)
  $('winner').textContent=winner.name+[' hosts! Room code bhej, boss.',' is on the mic. Full IPL energy, please!','! '+dares[Math.floor(Math.random()*dares.length)]][duty]
  $('pick').disabled=false
  animateUI($('face'),[{transform:'scale(.6)'},{transform:'scale(1.18) rotate(9deg)'},{transform:'none'}],480)
  ;[523,659,784].forEach((f,j)=>tone(f,j*.085,.32))
 }
 tick()
}
document.getElementById('backup').onclick=()=>{
 const link=document.createElement('a')
 link.download='mini-militia-roster.json'
 link.href=URL.createObjectURL(new Blob([JSON.stringify({players})],{type:'application/json'}))
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),10000)
}
document.getElementById('restore').onclick=()=>$('file').click()
document.getElementById('file').onchange=async e=>{
 const file=e.target.files[0]
 e.target.value=''
 if(!file)return
 try{
  if(file.size>1000000)throw Error()
  const data=JSON.parse(await file.text()).players
  if(!Array.isArray(data)||!data.length||data.length>500)throw Error()
  const seen=new Set()
  const roster=data.map(({name,t,r,off,spoken},id)=>{
   if(typeof name!=='string'||!name.trim()||name.length>32||!Number.isInteger(t)||!tier[t]||!Number.isInteger(r)||!role[r])throw Error()
   const key=name.trim().toLowerCase()
   if(seen.has(key))throw Error()
   seen.add(key)
   return {name:name.trim(),id,t,r,spoken:typeof spoken==="string"?spoken.trim().slice(0,60):"",off:off===true}
  })
  show('Import roster?',`<p>Replace your ${players.length} current players with ${roster.length} from the file? Pairing rules will reset. Match history stays here.</p><button id=applyRoster>Replace roster</button>`)
  $('applyRoster').onclick=()=>{
   state.pairs=[]
   players.splice(0,players.length,...roster)
   modal.close();render();announce('Gang imported!')
  }
 }catch{announce('Choose a valid roster export with 1–500 unique players.')}
}
