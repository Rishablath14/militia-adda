// Shared, local-only data layer. Keep the original roster and TV stores independent.
const careers=(()=>{
 const key='militiaCareer.v1',tv='militiaTV.rounds.v1',snapshot='militiaRecovery.v1'
 const older=snapshot+'.previous',live='militiaTV.pending.v1'
 function pending(){
  const data=read(live,null)
  if(!data)return
  if(Date.now()-data.saved>7200000){try{localStorage.removeItem(live)}catch{};return}
  if(data.version===1&&Number.isFinite(data.saved)&&Array.isArray(data.memory?.round?.players)&&Array.isArray(data.stats)&&Array.isArray(data.calls))return data
 }
 const keys=['miniRoster',tv,key,'militiaVoice','tvDuo','tvCrop']
 const read=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}}
 const empty=()=>({all:[],days:[],ids:[]})
 const db=()=>read(key,empty())
 const id=name=>name.trim().toLowerCase()
 const named=n=>!!n&&!/^(?:you|noobie(?:-[a-f0-9]{4})?|guest|player|unknown|blue|orange|purple|green|yellow)$/i.test(n)
 const day=(at=new Date())=>at.getFullYear()*10000+(at.getMonth()+1)*100+at.getDate()
 function add(list,name,n){
  const pair=list.find(row=>id(row[0])===id(name))
  if(pair)pair[1]+=n
  else list.push([name,n])
 }
 function merge(list,p){
  let row=list.find(r=>id(r.name)===id(p.name))
  if(!row){
   row={name:p.name,games:0,kills:0,deaths:0,self:0,flags:0,revenge:0,best:0,weapons:[],maps:[],duels:[],form:[]}
   list.push(row)
  }
  for(const k of ['games','kills','deaths','self','flags','revenge'])row[k]+=p[k]||0
  row.best=Math.max(row.best,p.best||0)
  for(const k of ['weapons','maps','duels'])for(const [label,count] of p[k]||[])add(row[k],label,count)
  row.form=row.form.concat(p.form||[]).slice(-10)
 }
 function period(range='all',data=db()){
  if(range==='all')return data.all
  const now=new Date()
  if(range==='week')now.setDate(now.getDate()-(now.getDay()+6)%7)
  else now.setDate(1)
  const rows=[]
  for(const d of data.days)if(d.date>=day(now))for(const r of d.rows)merge(rows,r)
  return rows
 }
 function commit(round){
  if(round.demo||!round.complete)return
  // Never replace an unreadable existing career with an empty one.
  const raw=localStorage.getItem(key)
  const data=raw===null?empty():JSON.parse(raw)
  if(![data.all,data.days,data.ids].every(Array.isArray))throw Error('Invalid career')
  if(data.ids.includes(round.at))return
  const cutoff=new Date();cutoff.setDate(cutoff.getDate()-32)
  data.days=data.days.filter(d=>d.date>=day(cutoff))
  const date=day()
  let bucket=data.days.find(d=>d.date===date)
  if(!bucket){bucket={date,rows:[]};data.days.push(bucket)}
  let included=0
  for(const p of round.players){
   if(!named(p.name)||!p.verified)continue
   const row={...p,games:1,maps:round.map?[[round.map,p.kills]]:[],form:[[p.kills,p.deaths]],duels:round.duels.filter(d=>d.a===p.name&&named(d.b)).map(d=>[d.b,d.n])}
   merge(data.all,row);merge(bucket.rows,row);included++
  }
  if(!included)return
  data.ids=[round.at,...data.ids].slice(0,40)
  localStorage.setItem(key,JSON.stringify(data))
 }
 function bundle(){
  return {format:'militia-1',at:Date.now(),stores:Object.fromEntries(keys.map(k=>[k,localStorage.getItem(k)]))}
 }
 function checkpoint(force=false){
  if(!force){
   const r=read('miniRoster',null)
   if(r&&!r.players?.length&&!r.history?.length&&!r.archivedSplits?.length&&
      !keys.slice(1).some(k=>localStorage.getItem(k)!==null))return
  }
  const old=read(snapshot,null)
  if(!force&&old&&day(new Date(old.at))===day())return
  if(localStorage.getItem('miniRoster')||localStorage.getItem(key)){
   const next=JSON.stringify(bundle())
   try{localStorage.setItem(snapshot,next)}catch(error){
    if(error.name!=='QuotaExceededError'||!localStorage.getItem(older))throw error
    localStorage.removeItem(older);localStorage.setItem(snapshot,next)
   }
   if(old)try{validate(old);localStorage.setItem(older,JSON.stringify(old))}catch{}
  }
 }
 // Restore only recognized stores, after checking the entire file. No code or markup.
 function validate(file){
  const fail=()=>{throw Error('Invalid backup')}
  if(file?.format!=='militia-1'||!file.stores)fail()
  const get=k=>{
   const raw=file.stores[k]
   if(raw===null)return null
   if(typeof raw!=='string'||raw.length>5000000)fail()
   return k==='tvDuo'?raw:JSON.parse(raw)
  }
  const roster=get('miniRoster')
  const str=s=>typeof s==='string'&&s.length<=128
  const num=n=>Number.isSafeInteger(n)&&n>=0
  const player=p=>str(p.name)&&num(p.id)&&num(p.t)&&p.t<=2&&num(p.r)&&p.r<=3&&(p.spoken==null||str(p.spoken))
  const safe=v=>/^[\w .-]*$/.test(v)&&str(v)
  if(!roster||!roster.players.every(player)||!roster.pool.every(safe)||!safe(roster.map||'')||!num(roster.teams)||roster.teams>5||roster.teams<2||!['CTF','Normal'].includes(roster.mode))fail()
  const ids=new Set(roster.players.map(p=>p.id))
  if(ids.size!==roster.players.length||!Array.isArray(roster.history)||roster.players.length>5000)fail()
  if(!roster.pairs.every(pair=>Array.isArray(pair)&&ids.has(pair[0])&&ids.has(pair[1])&&typeof pair[2]==='boolean'))fail()
  for(const m of [...roster.history,...(roster.archivedSplits||[])]){
   if(!str(m.date)||!safe(m.mode||'')||!safe(m.map||'')||!m.groups.every(g=>g.length&&g.every(player))||m.groups.length>5)fail()
   if(m.bench&&!m.bench.every(str))fail()
   if(m.mode&&(!['Normal','CTF'].includes(m.mode)||m.labels.length!==m.groups.length||!m.labels.every(str)||!m.groups.every((g,i)=>num(m.captains[i])&&g[m.captains[i]])))fail()
  }
  const d=get(key)
  if(d!==null&&(typeof d!=='object'||!Array.isArray(d.all)||!Array.isArray(d.days)||!Array.isArray(d.ids)))fail()
  if(d){
   if(!d.ids.every(num)||!d.days.every(v=>num(v.date)&&Array.isArray(v.rows)))fail()
   for(const p of [...d.all,...d.days.flatMap(v=>v.rows)]){
    if(!str(p.name)||!['games','kills','deaths','flags','best','self','revenge'].every(k=>num(p[k])))fail()
    for(const k of ['maps','duels','weapons'])if(!p[k].every(([s,n])=>str(s)&&num(n)))fail()
    if(!p.form.every(([a,b])=>num(a)&&num(b)))fail()
   }
  }
  const rounds=get(tv)
  if(rounds!==null&&!Array.isArray(rounds))fail()
  for(const r of rounds||[]){
   if(!num(r.at)||!str(r.result)||!r.players.every(p=>str(p.name)&&num(p.kills)&&num(p.deaths)&&(!p.weapons||p.weapons.every(([name,n])=>str(name)&&num(n))))||!r.duels.every(d=>str(d.a)&&str(d.b)&&num(d.n)))fail()
  }
  const voice=get('militiaVoice'),duo=get('tvDuo'),crop=get('tvCrop')
  if(voice!==null&&(!Number.isFinite(voice.rate)||typeof voice.id!=='string'))fail()
  if(duo!==null&&!['on','off'].includes(duo))fail()
  if(crop!==null&&(!Array.isArray(crop)||crop.length!==4||!crop.every(Number.isFinite)))fail()
  return roster.players.length
 }
 function restore(file,keepLive=false){
  validate(file)
  const before=bundle()
  checkpoint(true)
  const put=(k,v)=>v===null?localStorage.removeItem(k):localStorage.setItem(k,v)
  try{for(const k of keys)put(k,file.stores[k]);if(!keepLive)localStorage.removeItem(live)}
  catch(error){for(const k of keys)put(k,before.stores[k]);throw error}
 }
 function reset(action,target){
  if(action==='factory'){
   // Leave a blank roster so first-run players are never re-imported.
   const blank={players:[],rosterImported: true,teams:2,history:[],pairs:[],mode:'Normal',tiers:true,roles:true,pool:['Outpost','High Tower','Crossfire'],map:'Crossfire'}
   localStorage.setItem('miniRoster',JSON.stringify(blank))
   for(const k of [...keys.slice(1),snapshot,older,live,'mmcJokesV1','militiaTV.style'])localStorage.removeItem(k)
   sessionStorage.removeItem('mmcJokesV1')
   return
  }
  const file=bundle()
  validate(file)
  const stores=file.stores,r=JSON.parse(stores.miniRoster)
  switch(action){
   case 'roster':r.players=[];r.pairs=[];r.sample=false;break
   case 'match':{
    const list=r[target.list]
    if(!['history','archivedSplits'].includes(target.list)||JSON.stringify(list[target.index])!==target.expected)throw Error('History changed')
    list.splice(target.index,1)
    break
   }
   case 'awards':case 'stats':
    for(const m of r.history)m.awardsCleared=true
    break
   case 'history':case 'season':r.history=[];r.archivedSplits=[];break
   case 'hall':case 'tv':break
   default:throw Error('Unknown action')
  }
  if(['hall','stats','season'].includes(action))stores[key]=null
  if(['tv','stats','season'].includes(action))stores[tv]=null
  stores.miniRoster=JSON.stringify(r)
  restore(file,['awards','hall'].includes(action))
 }
 return {older,live,pending,reset,period,commit,add,named,id,read,bundle,checkpoint,restore,validate,snapshot,key,tv}
})()
