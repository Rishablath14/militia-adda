'use strict'
const $=id=>document.getElementById(id)
const {read,id}=careers
const build=(tag,text)=>{const node=document.createElement(tag);node.textContent=text;return node}
const net=r=>r.kills-r.deaths
const kd=r=>r.deaths?(r.kills/r.deaths).toFixed(2):r.kills?'Perfect':'—'
const sum=(arr,fn)=>arr.reduce((n,item)=>n+fn(item),0)
const topPair=arr=>arr.slice().sort((a,b)=>b[1]-a[1])[0]
const best=arr=>topPair(arr)?.[1]?topPair(arr)[0]:'—'
const count=(p,rx)=>sum(p.weapons,([w,n])=>rx.test(w)?n:0)
const against=(p,q)=>p.duels.find(([name])=>id(name)===id(q.name))?.[1]||0
const recent=p=>p.form.map(([k,d])=>k-d)
function gain(p){
 const f=recent(p)
 if(f.length<4)return 0
 const n=Math.floor(f.length/2)
 return sum(f.slice(-n),Number)-sum(f.slice(0,n),Number)
}
let rows=[],selected,range='all'
function awardsExpanded(open){
 $('titles').classList.toggle('expanded',open)
 $('more').setAttribute('aria-expanded',String(open))
 $('more').textContent=open?'Show fewer awards':'All awards ('+$('titles').childElementCount+')'
}
$('more').onclick=()=>awardsExpanded(!$('titles').classList.contains('expanded'))
function render(){
 const data=careers.period(range)
 rows=data.sort((a,b)=>net(b)-net(a)||b.kills-a.kills||a.name.localeCompare(b.name))
 $('empty').hidden=!!rows.length
 $('results').hidden=!rows.length
 for(const b of $('ranges').children)b.setAttribute('aria-pressed',String(b.dataset.range===range))
 if(!rows.length)return
 $('titles').replaceChildren()
 for(const [badge,score] of [['Top gun',p=>p.kills],['Best streak',p=>p.best],['Most improved',gain],['Sniper specialist',p=>count(p,/Sniper|M14/)],['Grenade Maharaj',p=>count(p,/NADE/)],['Jhanda Chor',p=>p.flags],['Respawn champ',p=>p.deaths],['Rivalry',p=>topPair(p.duels)?.[1]||0]]){
  const n=Math.max(...rows.map(score))
  if(!n)continue
  const leaders=rows.filter(p=>score(p)===n)
  const card=build('div','')
  card.append(build('small',badge.toUpperCase()),build('strong',leaders.length>1?leaders.length+' tied':leaders[0].name),build('span',badge==='Rivalry'&&leaders.length===1?n+' vs '+best(leaders[0].duels):String(n)))
  $('titles').append(card)
 }
 $('more').hidden=$('titles').childElementCount<=2
 awardsExpanded(false)
 $('rank').replaceChildren(...rows.map((p,i)=>{
  const button=build('button','')
  button.append(build('span',(i+1)+'  '+p.name),build('span',p.kills+' K · '+p.deaths+' D'))
  button.onclick=()=>{profile(p);if(matchMedia('(max-width:720px)').matches)$('profile').focus()}
  return button
 }))
 profile(rows.find(p=>p.name===selected?.name)||rows[0])
}
function wrapped(p){
 const monday=new Date()
 monday.setDate(monday.getDate()-(monday.getDay()+6)%7)
 const date=monday.toLocaleDateString('en-IN',{day:'numeric',month:'short'})
 const incoming=rows.map(r=>[r.name,against(r,p)])
 const leader=list=>{
  const top=topPair(list)
  if(!top?.[1])return ''
  const n=list.filter(x=>x[1]===top[1]).length
  return (n>1?n+' tied':top[0])+' × '+top[1]
 }
 const title=p.flags>=2?'Jhanda Chor':p.best>=5?'Aaj Mood Mein Hai':
  p.revenge>=3?'Badla Unlimited':count(p,/Sniper|M14/)>=3?'Gully Ka Sharpshooter':
  count(p,/NADE|Grenade|Mine/i)>=3?'Patakha Factory':p.kills>=10?'Double Digits':'Squad Regular'
 const facts=[['Go-to weapon',leader(p.weapons)],['Favourite target',leader(p.duels)],['Toughest rival',leader(incoming)],
  ['Revenge kills',p.revenge||'']].filter(([,v])=>v)
 return {title,date,facts}
}
function weekCard(p){
 const {title,date,facts}=wrapped(p)
 $('wrap').replaceChildren(build('small','WEEKLY WRAPPED   /   FROM '+date.toUpperCase()),build('strong',title),
  ...facts.map(([k,v])=>build('div',k+' · '+v)))
}
function profile(p){
 selected=p
 $('wrap').hidden=range!=='week'
 if(range==='week')weekCard(p)
 $('download').textContent=range==='week'?'Save Weekly Wrapped':'Save player card'
 Array.from($('rank').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(rows[i]===p)))
 $('name').textContent=p.name
 $('metrics').replaceChildren()
 for(const [text,n] of [['Matches',p.games],['Kills',p.kills],['Deaths',p.deaths],['K/D',kd(p)],['Best streak',p.best],['Captures',p.flags]]){
  const box=build('div',text);box.prepend(build('strong',n));$('metrics').append(box)
 }
 const form=recent(p).slice(-5).map(n=>n>0?'+'+n:String(n)).join('  ·  ')
 const lines=['Net kills · '+form,'Top map · '+best(p.maps),'Top opponent · '+best(p.duels),'Weapons · '+(p.weapons.slice().sort((a,b)=>b[1]-a[1]).map(([w,n])=>w+' × '+n).join(', ')||'—')]
 if(range==='week'){
  // Wrapped already identifies the target and the favourite weapon.
  lines.splice(2,1)
  if(p.weapons.length<=1)lines.pop()
 }
 const player=read('miniRoster',{})?.players?.find(row=>id(row.name)===id(p.name))
 if(player&&range==='all'){
  const kills=sum(p.form,x=>x[0]),deaths=sum(p.form,x=>x[1])
  const ratio=kills/Math.max(1,deaths)
  const rec=ratio>=1.8?2:ratio>=1.15?1:ratio<.65?0:player.t
  lines.push(p.form.length<10||kills+deaths<30?'Tier review · Needs 10 matches and 30 combined kills and deaths.':
   (rec===player.t?'Keep ':'Consider ')+['Normal','Pro','Legend'][rec]+' · '+kills+' K / '+deaths+' D over 10 matches')
 }
 $('insights').replaceChildren(...lines.map(t=>build('p',t)))
 const rivals=rows.filter(r=>r!==p).sort((a,b)=>against(p,b)+against(b,p)-against(p,a)-against(a,p))
 $('opponent').replaceChildren(...rivals.map((r,i)=>new Option(r.name,i)))
 $('opponent').disabled=!rivals.length
 $('opponent').onchange=()=>{
  const q=rivals[$('opponent').value]
  $('duel').textContent=q?p.name+'  '+against(p,q)+' – '+against(q,p)+'  '+q.name:'No named opponent yet'
 }
 $('opponent').onchange()
}
function download(blob,filename){
 const link=build('a','')
 link.href=URL.createObjectURL(blob);link.download=filename;link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
$('download').onclick=()=>{
 const canvas=document.createElement('canvas');canvas.width=1080;canvas.height=1080
 const ctx=canvas.getContext('2d'),p=selected
 const g=ctx.createLinearGradient(0,0,960,1080)
 g.addColorStop(0,'#53259d');g.addColorStop(1,'#10111d')
 ctx.fillStyle=g;ctx.fillRect(0,0,1080,1080)
 function line(text,y,size,color='white'){
  ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.fillText(text,64,y,940)
 }
 line('MILITIA TV   /   '+document.querySelector('#ranges [aria-pressed=true]').textContent.toUpperCase(),100,38,'#79ffe4')
 line(p.name,295,115)
 const tally=p.games+(p.games===1?' match':' matches')+'     '+p.kills+' K     '+p.deaths+' D'
 if(range==='week'){
  const {date,title,facts}=wrapped(p)
  line(title+'   /   From '+date,358,38,'#79ffe4')
  ctx.fillStyle='#ffffff12';ctx.fillRect(64,400,952,184)
  for(const [i,[label,value]] of [['MATCHES',p.games],['KILLS',p.kills],['DEATHS',p.deaths],['STREAK',p.best],['FLAGS',p.flags]].entries()){
   ctx.fillStyle='#cbb6ff';ctx.font='bold 24px sans-serif';ctx.fillText(label,96+185*i,460)
   ctx.fillStyle='white';ctx.font='bold 68px sans-serif';ctx.fillText(value,96+185*i,545,150)
  }
  facts.forEach(([k,v],i)=>line(k+'   /   '+v,670+i*78,42,'#cbb6ff'))
  line('Detected gameplay   /   Militia TV',1000,30,'#79ffe4')
  canvas.toBlob(blob=>download(blob,'militia-weekly.png'))
  return
 }
 line(tally,435,58)
 line('Best streak   '+p.best+'     ·     K/D   '+kd(p),548,48)
 line('Favourite weapon   /   '+best(p.weapons),660,42)
 line($('duel').textContent,825,56,'#79ffe4')
 line('Detected gameplay   /   Hall of Fame',1000,31,'#ccb9ff')
 canvas.toBlob(blob=>download(blob,'militia-player.png'))
}
for(const button of $('ranges').children)button.onclick=()=>{range=button.dataset.range;render()}
window.addEventListener('storage',render)
window.addEventListener('pageshow',render)
render()
const msg=text=>$('notice').textContent=text
function restore(bundle){
 try{
  const count=careers.validate(bundle)
  if(!confirm('Replace roster, history, TV data and settings with this backup of '+count+' players? A local recovery copy will be kept.'))return
  careers.restore(bundle)
  location.reload()
 }catch{msg('Restore failed. Check the file format and available browser storage.')}
}
$('importAll').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 try{
  if(file.size>12000000)throw Error()
  restore(JSON.parse(await file.text()))
 }catch{msg('Choose a complete Militia backup file.')}
}
$('exportAll').onclick=()=>{
 try{
  const data=careers.bundle()
  careers.validate(data)
  download(new Blob([JSON.stringify(data)],{type:'application/json'}),'militia-full-'+Date.now()+'.json')
  msg('Backup created. Save it somewhere private.')
 }catch{msg('Open Team Divider to initialise your roster before backing up.')}
}
const previousCopy=document.createElement('button')
$('recover').after(previousCopy)
function refreshRecovery(){
 const previous=read(careers.older,null)
 previousCopy.hidden=!previous
 previousCopy.textContent=previous?'Earlier copy · '+new Date(previous.at).toLocaleString():''
 previousCopy.onclick=()=>{
  const latest=read(careers.older,null)
  if(latest&&latest.at===previous?.at)restore(latest)
  else refreshRecovery()
 }
 const saved=read(careers.snapshot,null)
 $('recover').hidden=!saved
 $('recover').textContent=saved?'Recover '+new Date(saved.at).toLocaleString():''
 $('recover').onclick=saved?()=>{
  const latest=read(careers.snapshot,null)
  if(latest?.at!==saved.at){
   refreshRecovery()
   msg('Recovery copy changed. Review the latest date before restoring.')
   return
  }
  restore(latest)
 }:null
}
window.addEventListener('storage',e=>{if(!e.key||e.key===careers.snapshot||e.key===careers.older)refreshRecovery()})
window.addEventListener('pageshow',refreshRecovery)
refreshRecovery()
if(location.hash==='#backup'){$('backup').open=true;$('backup').scrollIntoView()}
