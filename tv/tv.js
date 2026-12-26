// MMC uses two fonts. Compare normalized ink densities for the heavy feed
// letters and sample the scoreboard's separate five-by-five digit grid.
const mmcShapes={
 h:'760000990000998886997799990099990099990099770077',
 a:'000000000000688885455699355699995599996799577774',
 r:'000000000000378887899875999100999000999000777000',
 o:'000000000000588885998899990099990099998899577774',
 s:'000000000000688885996553996553455698566798777774',
 e:'000000000000688886996599995599996554997665577776',
 w:'000000000000835628758848679976498895296693173371',
 d:'000057000089588899998799990079990079998899577777',
 '0':'597997997999992289990079990099992289997999597996',
 '3':'888984888988001488777986777998222488888988788973',
 '4':'006994047995087995497495998999997999000496000394',
 '5':'997997997997991221997995997999221299997999997994',
 '6':'689989989989982000988866999899982289989989568866',
 '9':'597996997999990089995699697999121289797999676775',
 'N':'970079995079997379997889997999951899950399740067',
 'O':'697995997999981189970079990099981289997999576774',
 'B':'997995997999980099996897996899981299997999776774',
 'I':'696969696969696969696969797979696969696969595959',
 'E':'899999999999994000998775999774994222999999777777',
 'J':'000498000598000598000598000699122698898898686684',
 'D':'989986989989981189980089990099982289989989868865',
 'T':'898898898898028820008820009920008820008820006620',
 'H':'970069980069980069989989999999980069980069860058',
 'G':'698898898898890000881686992799892298898898586686',
 'A':'699996999999980089999999997799970079970079750067',
 'M':'891089892289894489896689999999878969848939635628',
 'Y':'891079695488298984078960039920028900028900017900',
 'U':'880088990099990099990099990099992299999999599985',
 'W':'916719928829839938869957899997587785486684385583',
 'R':'989986989989981289988889999999980089980089960079',
 'K':'971389983985988960989910999960984983981688971279',
 'L':'894000994000994000994000995000995221999999899998',
 'P':'898987898989890289896889998989880000880000870000',
 C:'699999999999990000990000990000990000999999699999',
 F:'999999999999990000999990999990990000990000990000',
 V:'990099990099880088690096395593199991099990009900',
 X:'990099794497299992049940049940299992794497990099',
 Z:'999999999999000499004990049900499000999999999999',
 2:'999996999999000099899999999998990000999999999999',
 7:'999999999999000399000990003960009900039900099600',
 8:'699996999999990099899998899998990099999999699996'
}
function readMMC({data,width:w,height:h},normal=false,discover=false){
 const lines=[],rows=[]
 let damagedFeed=false
 const range=(start,end,test,min=1)=>{
  const out=[]
  let left=-1
  for(let x=Math.round(start);x<=Math.round(end);x++){
   if(x<Math.round(end)&&test(x)){if(left<0)left=x}
   else if(left>=0){if(x-left>=min)out.push([left,x-left]);left=-1}
  }
  return out
 }
 const bands=(x1,x2,y1,y2,ink,min)=>range(y1,y2,y=>{
  let n=0
  for(let x=Math.floor(x1);x<x2;x+=2)if(ink((y*w+x)*4)&&++n>=min)return true
 },h*.011).filter(([,size])=>size<h*.06)
 function letters(x1,x2,y,size,ink){
  let result='',last=0
  const spans=range(x1,x2,x=>{
   let n=0
   for(let i=(y*w+x)*4,j=0;j<size;j++,i+=w*4)if(ink(i))n++
   return n>=size*.105
  },size*.095)
  for(const [x,width] of spans){
   if(last&&x-last>size*.36)result+=' '
   last=x+width
   const bins=Array(48).fill(0),totals=Array(48).fill(0)
   let n=0
   for(let j=0;j<size;j++)for(let k=0;k<width;k++){
    const cell=Math.floor((j+.5)*8/size)*6+Math.floor((k+.5)*6/width)
    totals[cell]++
    if(ink(((y+j)*w+x+k)*4)){bins[cell]++;n++}
   }
   if(width<size*.5&&n<width*size*.38){result+='-';continue}
   if(width<size*.31){result+='I';continue}
   let best=8,ch='?'
   for(const [key,shape] of Object.entries(mmcShapes)){
    if(key==='I'||key==='0')continue
    let error=0
    for(let i=0;i<48;i++)error+=(bins[i]/(totals[i]||1)-shape[i]/9)**2
    if(error<best){best=error;ch=key}
   }
   result+=ch
  }
  return result.replace(/([a-z])I(?=[a-z])/g,'$1l').replace(/N[OD]{2}[8BO]I[EC][- ]([A-F0-9OIG]{4})\b/g,(_,id)=>'NOOBIE-'+id.replaceAll('G','6').replaceAll('O','0').replaceAll('I','1'))

 }
 for(const c of [0,2,1]){
  // Orange flag notices share the red channel with kills.
  const strength=i=>c===1?Math.min(data[i]-data[i+2],data[i+1]-data[i+2],(data[i]-data[i+1])*2):data[i+c]-Math.max(data[i+1],data[i+2-c])
  for(const [y,size] of bands(w*.07,w*.93,h*.065,h*.34,i=>strength(i)>55,h*.053)){
   let peak=0
   for(let j=y;j<y+size;j+=2)for(let x=0;x<w;x+=4)peak=Math.max(peak,strength((j*w+x)*4))
   const line=letters(w*.04,w*.96,y,size,i=>strength(i)>Math.max(48,peak*.58))
   const clean=line.replace(/^8(?=[a-z])/,'B').replace(/\bNOO8IE\b/g,'NOOBIE').replace(/ I[G6][A4][S5] ?NA[OD]EI$/,' [GAS NADE]').replace(/ I[F][RA]AG NA[OD]EI$/,' [FRAG NADE]').replace(/ IP[RA][OD]XY NA[OD]EI$/,' [PROXY NADE]')
    .replace(/^([B8]LUE|[OD]RANGE) TEAM CAPTURE[OD] THE FLAGI?$/,(_,team)=>(team.endsWith('LUE')?'BLUE':'ORANGE')+' TEAM CAPTURED THE FLAG')
    .replace(/^NEW FLAG [5S]PAWNE[OD]$/,c===1?'Orange flag spawned':c===2?'Blue flag spawned':'').replace(/ KILLE[OD] /,' KILLED ').replace(/^Y[OD]U WE[AR]E KILLED [8B]Y /,'YOU WERE KILLED BY ')
    .replace(/ J[OD]INE[OD] THE G[AR]ME$/,' JOINED THE GAME').replace(/ I([A-Z0-9-]{2,15}(?: [A-Z0-9-]{2,12}){0,2})I$/,' [$1]')
   if(clean.includes('?')&&clean.includes(' KILLED '))damagedFeed=true
   if(/ (?:SELF[- ]ELIMINATE[OD]|FELL|KILLE[OD] (?:HIMSELF|HERSELF|THEMSELVES)|SUICI[OD]E[OD]?)/.test(clean))lines.push(clean)
   else if(clean.endsWith(' flag spawned')||!clean.includes('?')&&/ (KILLED |GAME STARTS IN:? [1-5]$|JOINED THE GAME$|LEFT THE GAME$|CAPTURED |WINS$)/.test(clean))lines.push(clean)
  }
 }
 const red=i=>data[i]>180&&data[i+1]<80&&data[i+2]<80
 const green=i=>data[i+1]>180&&data[i]<90&&data[i+2]<90
 const yellow=i=>data[i]>180&&data[i+1]>180&&data[i+2]<85
 for(const [y,size] of bands(.36*w,.64*w,.16*h,.26*h,yellow,.04*h)){
  if(/^GAME [OD]VER$/.test(letters(.36*w,.64*w,y,size,yellow)))lines.push('GAME OVER')
 }
 const white=i=>Math.min(data[i],data[i+1],data[i+2])>239
 function digits(y,size){
  const has=(x,dy,ink)=>ink((Math.round(x)+(y+Math.floor(size*dy))*w)*4)
  return function number(cx,ink,radius=1.6){
   const spans=range(cx-size*radius,cx+size*radius,x=>{
    let n=0
    for(let j=0;j<size;j++)if(ink(((y+j)*w+x)*4))n++
    return n>=size*.12
   },size*.23)
   let value=''
   for(const [x,d] of spans){
    let shape=''
    for(let j=0;j<5;j++)for(let k=0;k<5;k++)shape+=+has(x+(k+.5)*d/5,(j+.5)/5,ink)
    const digit=['1111110001100011000111111','1110000100001000010011111','1111100001111111000011111','1111100001001110000111111','1000110001111110000100001','1111110000111110000111111','1000010000111111000111111','1111100001000010000100001','1111110001111111000111111','1111110001111110000100001','0010000100111110010000100','0000000000111110000000000'].indexOf(shape)
    if(digit<0)return
    value+='0123456789+-'[digit]
   }
   if(/^[+-]?\d+$/.test(value))return Number(value)
  }

 }
 let time=''
 for(const [y,size] of bands(w*.425,w*.575,0,h*.12,white,h*.009)){
  const number=digits(y,size)
  const nums=[-2.32,-1.08,1.43,2.68].map(offset=>number(w/2+size*offset,white,.61))
  if(nums.every(n=>n>=0&&n<=9)&&nums[2]<6&&white((Math.floor(y+size*.5)*w+Math.round(w/2+size*.125))*4)){
   time=nums.slice(0,2).join('')+':'+nums.slice(2).join('')
   break
  }
 }
 // Locate the paired team badges before decoding their white counters.
 const colour=i=>{
   const r=data[i],g=data[i+1],b=data[i+2]
   if(b>175&&b-r>65&&b-g>25&&g>=r-20)return 'Blue'
   if(r>180&&b<95&&g>=175&&r-g<70)return 'Yellow'
   if(r>185&&g>=55&&r-g>=70&&b<100)return 'Orange'
   if(g>155&&g-r>45&&g-b>45)return 'Green'
   if(b>150&&r>105&&b-g>60&&r-g>40)return 'Purple'
  }
 let ctf=null,watched=null
 const blue=i=>data[i+2]-data[i]>65&&data[i+1]-data[i]>40
 const orange=i=>data[i]-data[i+2]>70&&data[i+1]-data[i+2]>45&&data[i]-data[i+1]>28
 for(const [top,height] of bands(w*.39,w*.49,h*.055,h*.16,blue,h*.013)){
  const y=top+Math.floor(height/2)
  const centers=[]
  for(const side of [-1,1]){
   const ink=side<0?blue:orange
   const cx=w/2+side*height*1.68
   let n=0
   for(let x=Math.round(cx-height);x<cx+height;x++)if(ink((y*w+x)*4))n++
   if(n<height*.8)break
   const bright=i=>Math.min(data[i],data[i+1],data[i+2])>190
   const spans=bands(cx-height*.9,cx+height*.9,top,top+height,bright,1)
   if(spans.length!==1)break
   const [start,size]=spans[0]
   const value=digits(start,size)(cx,bright,1.42)
   if(!(value>=0&&value<=99))break
   centers.push(value)
  }
  if(centers.length===2){ctf=centers;break}
 }
 for(const [y,size] of bands(w*.53,w*.76,h*.25,h*.85,red,h*.0017)){
  const number=digits(y,size)
  const bounds=range(w*.53,w*.76,x=>red(((y+Math.floor(size*.91))*w+x)*4))
  if(!bounds.length)continue
  const center=(bounds[0][0]+bounds.at(-1)[0]+bounds.at(-1)[1])/2
  const kills=number(center-size*3.5,green),deaths=number(center,red),points=number(center+size*3.5,yellow)
  if(points!==kills-deaths)continue
  const name=letters(center-size*16.85,center-size*5.35,y,Math.round(size*1.14),white)
  if(name&&!name.includes('?')){
   const row={name,kills,deaths,points}
   // Look for a solid team marker immediately before the name column.
   // Never sample the green kills or red deaths columns.
   if(discover){
    const votes={}
    let count=0
    for(let j=y;j<y+size;j+=2)for(let x=Math.round(center-size*18);x<center-size*16.85;x+=2){
     const team=colour((j*w+x)*4)
     if(team)votes[team]=(votes[team]||0)+1
     count++
    }
    const marker=Object.keys(votes).find(t=>votes[t]>count*.75)
    // A broad area of coloured scenery isn't an isolated marker.
    const border=dy=>colour(((y+Math.round(size*dy))*w+Math.round(center-size*17.4))*4)
    if(marker&&border(-.5)!==marker&&border(1.5)!==marker)row.team=marker
   }
   rows.push(row)
  }
 }
 // On the results screen the badges move to a vertical stack.
 if(!normal&&lines.includes('GAME OVER')){
  const values=[]
  for(const ink of [blue,orange]){
   for(const [top,height] of bands(w*.73,w*.83,h*.26,h*.81,ink,h*.018)){
    const cx=w/2+height*7.9
    const spans=bands(cx-height*.9,cx+height*.9,top,top+height,white,1)
    if(spans.length!==1)continue
    const [y,size]=spans[0]
    const value=digits(y,size)(cx,white,1.48)
    if(value>=0&&value<=99){values.push(value);break}
   }
  }
  if(values.length===2)ctf=values
 }
 if(ctf){
  // The spectator footer has a separate K/D/points strip.
  for(const [y,size] of bands(w*.51,w*.56,h*.9,h*.99,red,h*.0017)){
   const number=digits(y,size),center=w*.535
   const kills=number(center-size*3.5,green),deaths=number(center,red),points=number(center+size*3.5,yellow)
   if(points===kills-deaths)watched={kills,deaths,points}
  }
 }
 // TDM team totals sit to the right of the player scores. Read only that
 // narrow strip of an existing scoreboard frame; no second OCR pass.
 const totals={}
 if((normal||discover)&&rows.length>=2&&!ctf){
  const cx=w/2+h*.374
  const stripes=bands(cx-h*.05,cx+h*.05,h*.25,h*.85,i=>!!colour(i),h*.018)
  for(const [top,height] of stripes){
   if(height<h*.033||height>h*.055)continue
   const spans=bands(cx-height*.97,cx+height*.97,top,top+height,white,1)
   if(spans.length!==1)continue
   const [y,size]=spans[0]
   if(size<height*.43||size>height*.78)continue
   const votes={}
   for(let j=top;j<top+height;j+=2)for(let x=Math.round(cx-height);x<cx+height;x+=2){
    const c=colour((j*w+x)*4)
    if(c)votes[c]=(votes[c]||0)+1
   }
   const team=Object.keys(votes).find(c=>votes[c]>height*height*.26)
   const value=digits(y,size)(cx,white,1.55)??digits(y,size)(cx,i=>Math.min(data[i],data[i+1],data[i+2])>210,1.55)
   if(!team||!Number.isInteger(value))continue
   totals[team]=team in totals?null:value
  }
 }
 return {lines,rows,time,ctf,watched,totals,damagedFeed}
}

// Track only comparable, complete snapshots from the confirmed normal lineup.
// Net points can fall; individual kills and deaths cannot.
function normalScores(match,colors,badgesOnly=false){
 if(!badgesOnly&&(match?.mode!=='Normal'||!match.confirmedAt||match.groups.length<2||match.groups.length>colors.length))return
 const sides=badgesOnly?colors:colors.slice(0,match.groups.length),members=new Map()
 const key=name=>name.trim().toLowerCase()
 for(const [index,group] of (match?.groups||[]).entries()){
  if(!group.length)return
  for(const player of group){
   const name=key(player.name)
   if(!name||members.has(name))return
   members.set(name,sides[index])
  }
 }
 let source,previous,lastSolo,updated=-Infinity,baseline=new Map()
 const deficit=new Map(),largest={}
 function observe(rows,totals,now){
  const badges=Object.keys(totals)
  const direct=badges.length===sides.length&&sides.every(s=>Number.isSafeInteger(totals[s]))
  let points=Object.fromEntries(sides.map(s=>[s,0]))
  const next=new Map()
  if(direct)points={...totals}
  else{
   if(badgesOnly||source==='badges'||rows.length!==members.size)return
   for(const row of rows){
    const name=key(row.name),side=members.get(name),old=baseline.get(name)
    if(!side||next.has(name)||!Number.isSafeInteger(row.kills)||!Number.isSafeInteger(row.deaths)||
      row.kills<0||row.deaths<0||row.points!==row.kills-row.deaths||
      old&&(old.kills>row.kills||old.deaths>row.deaths))return
    next.set(name,row)
    points[side]+=row.points
   }
   if(badges.some(s=>!sides.includes(s)||totals[s]!==points[s]))return
   baseline=next
  }
  const method=direct?'badges':'net'
  if(method!==source){previous=null;lastSolo=null;deficit.clear();for(const side of sides)largest[side]=0;source=method}
  updated=now
  if(previous&&sides.every(s=>previous.points[s]===points[s]))return previous
  const order=sides.slice().sort((a,b)=>points[b]-points[a])
  const [first,second]=order,top=points[first],gap=top-points[second]
  const leaders=order.filter(s=>points[s]===top)
  const recovered=leaders.slice().sort((a,b)=>(deficit.get(b)||0)-(deficit.get(a)||0))[0]
  const erased=deficit.get(recovered)||0
  const fromTie=previous?.gap===0&&previous.leaders.includes(first)
  const flip=gap>0&&lastSolo&&first!==lastSolo
  const tieChanged=!gap&&leaders.slice().sort().join()!==previous?.leaders.slice().sort().join()
  const change=!previous?'initial':flip?'flip':gap&&!previous.gap?'break':tieChanged?'tie':gap===1&&previous.gap>1?'close':''
  for(const s of sides){
   largest[s]=Math.max(largest[s]||0,top-points[s])
   if(points[s]!==top)deficit.set(s,Math.max(deficit.get(s)||0,top-points[s]))
   else if(gap)deficit.set(s,0)
  }
  if(gap)lastSolo=first
  const summary=order.map(s=>s+' '+points[s]).join(' · ')
  previous={points,source,first,second,gap,leaders,top,summary,deficit:{...largest}}
  return {...previous,change,erased,recovered,fromTie}
 }
 return {observe,save:()=>({source,previous,lastSolo,baseline:[...baseline],deficit:[...deficit],largest}),
 restore(data){
  source=data.source;previous=data.previous;lastSolo=data.lastSolo;baseline=new Map(data.baseline)
  for(const [side,n] of data.deficit)deficit.set(side,n)
  Object.assign(largest,data.largest)
 },recent:now=>now-updated<=7000?previous:null}
}

// Keep only two previous scans. A single dropout is allowed for combat
// messages, never for a winner, countdown or score. Store no pixels.
function frameEvidence(parse,weapon,secondary=false){
 let recent=[],activeUntil=0,quiet=0,retry=false
 function reset(){recent=[];activeUntil=quiet=0;retry=false}
 // Count observations across frames, never duplicate lines within one frame.
 // Optional details can settle later than the participants.
 function accept(lines,now,feedOnly=false){
  retry=false
  const frame=new Map(),accepted=[]
  for(const line of lines){
   const clean=line.replace(/\[head[ -]?shot\]|\(head[ -]?shot\)|^head[ -]?shot[!:]\s*|\s+head[ -]?shot!+$/ig,' ').trim()
   const event=parse(clean)
   if(secondary&&!event)continue
   if(feedOnly&&event?.[0]!=='kill')continue
   const combat=event&&['kill','self','flag'].includes(event[0])
   const key=combat?JSON.stringify(event).toLowerCase():line
   if(frame.has(key))continue
   const entry={gun:combat?weapon(clean):'',head:clean!==line.trim()}
   frame.set(key,entry)
   // The fallback worker may skip identical frames for seconds. An already
   // delivered line is still visible until a subsequent read loses it.
   const last=secondary&&combat&&recent[0]?.frame.get(key)
   if(last?.delivered&&(last.confirmed||!entry.gun||now-recent[0].at>=1100)){
    entry.delivered=true;entry.confirmed=last.confirmed
    continue
   }
   const matches=[]
   for(const [i,prior] of recent.entries()){
    if(now-prior.at>=1100||i&&!combat)continue
    const read=prior.frame.get(key)
    if(read)matches.push(read)
   }
   if(!matches.length){retry=true;continue}
   if(!combat){accepted.push(line);continue}
   // Hold the confirmed label while this entry remains on screen. A changing
   // suffix on a continuous line must never become a second kill.
   const held=matches[0].confirmed
   const gun=held||(matches.some(m=>m.gun===entry.gun)?entry.gun:'')
   entry.confirmed=gun
   if(entry.gun&&!gun)retry=true
   entry.delivered=true
   if(last?.delivered&&!gun)continue
   const head=entry.head&&matches.some(m=>m.head)
   let text=clean
   if(entry.gun!==gun){
    text=clean.replace(/\s*(?:\[[^\]]{1,32}\][!.]?|\([^)]+\)|\s(?:with|using|via)\s+.+)$/i,'').trim()
    if(gun)text+=' ['+gun+']'
   }
   accepted.push(head?text+' [HEADSHOT]':text)
  }
  recent=[{frame,at:now},...recent.slice(0,1)]
  return accepted
 }
 function delay(now,cost,action,playing,urgent){
  if(action)activeUntil=now+1100
  quiet=playing||action?0:quiet+1
  const target=urgent||now<activeUntil?185:quiet>=8?440:260
  return Math.max(100,Math.round(target-Math.min(cost,target/2)))
 }
 return {accept,reset,delay,retry:()=>retry}
}
// Open matches learn only from the current round. A feed's text colour
// describes the event, so it is never used to assign a player to a team.
function spectatorRoom(pool,colors,refresh){
 const sides=new Map()
 let previous='',badges='',lastBadges='',mode='',tracker
 function remember(name){
  if(!name||colors.includes(name)||pool.includes(name)||pool.length>=64)return
  pool.push(name)
 }
 function feed(kind,a,b){
  if(kind==='kill'){remember(a);remember(b)}
  if(['joined','self','flag'].includes(kind))remember(a)
  if(kind==='flag'||kind==='score'&&!tracker)flag()
  if(['joined','kill','self','flag','score'].includes(kind))paint()
 }
 function flag(){
  mode='CTF';tracker=null;badges=''
  for(const [name,side] of sides)if(!colors.slice(0,2).includes(side))sides.delete(name)
 }
 function paint(){
  const known=mode==='CTF'?colors.slice(0,2):badges?badges.split(','):[]
  const labels=known.map(side=>{
   const members=pool.filter(n=>sides.get(n)===side)
   return members.length?side+' · '+members.slice(0,6).join(', ')+(members.length>6?' +'+(members.length-6):''):side
  })
  refresh([mode,pool.length?pool.length+' detected':'',...labels].filter(Boolean).join('  /  '))
 }
 function observe(rows,totals,ctf){
  if(ctf)flag()
  const signature=JSON.stringify(rows.map(r=>[r.name,r.team]).sort())
  if(signature===previous){
   for(const {name,team} of rows){
    if(!name||rows.filter(r=>r.name===name).length!==1)continue
    remember(name)
    if(pool.includes(name)&&colors.includes(team)&&(mode!=='CTF'||colors.indexOf(team)<2)){
     if(!sides.has(name))sides.set(name,team)
     else if(sides.get(name)!==team)sides.set(name,null)
    }
   }
  }
  previous=signature
  if(mode!=='CTF'&&rows.length>=2){
   const keys=colors.filter(c=>Number.isSafeInteger(totals[c]))
   if(keys.length>=2&&keys.length===Object.keys(totals).length){
    const key=keys.join(',')
    const old=badges?badges.split(','):[]
    // A missing badge must never turn a partial frame into a smaller match.
    if(key===lastBadges&&keys.length>old.length&&old.every(c=>keys.includes(c))){
     mode='TDM';badges=key
     tracker=normalScores(null,keys,true)
    }
    lastBadges=key
   }else lastBadges=''
  }else lastBadges=''
  paint()
  return tracker
 }
 function side(name){
  const team=sides.get(name)
  if(team&&(mode==='CTF'||badges.split(',').includes(team)))return team
 }
 // Two distinct rows are stronger evidence than a fuzzy spelling match.
 // Keep the previously known spelling only for the exact name.
 function separate(rows,resolved){
  const counts=new Map()
  for(const {name} of resolved)counts.set(name,(counts.get(name)||0)+1)
  rows.forEach(({name},i)=>{
   const match=resolved[i].name
   if(!match||counts.get(match)<2||name.toLowerCase()===match.toLowerCase())return
   resolved[i].name=/^(?=.{2,24}$)(?=.*[a-z])[a-z0-9_.-]+(?: [a-z0-9_.-]+)?$/i.test(name)?name:''
  })
 }
 return {observe,feed,side,separate,get mode(){return mode}}
}

function mountTV(root,confirmed){
const $=id=>root.querySelector('#'+id),video=root.querySelector('video')
const embedded=!!confirmed
const openRoom=!embedded&&new URLSearchParams(location.search).get('spectator')==='open'
if(openRoom){
 $('squadRoom').removeAttribute('aria-current')
 $('openRoom').setAttribute('aria-current','page')
 $('roomHint').textContent='Auto-detects CTF or TDM. Nothing goes into squad history.'
}
const events=new AbortController()
const diagnostics=document.createElement('section')
diagnostics.className='diagnostics'
diagnostics.innerHTML=`<div><strong id=scanCount>Ready</strong><button id=checkAudio>Test voice</button></div>
<p id=scanNote>Frame the written match messages, including both names. Keep chat outside the box.</p>
<p id=voiceNote role=status></p>
<details><summary>Recent text · this session only</summary><pre id=recentText></pre></details>`
$('raw').parentElement.before(diagnostics)
$('raw').parentElement.open=false
const report=message=>{$('voiceNote').textContent='Voice · '+message}
// Totals only. The panel never retains text, player identities or frames.
const quality=document.createElement('details')
quality.id='matchQuality'
quality.hidden=true
quality.innerHTML='<summary>Match diagnostics</summary><p></p>'
$('info').after(quality)
let meter
function resetQuality(){
 quality.hidden=true;quality.open=false
 meter={hits:0,blocked:0,repeats:0,checked:0,different:0,started:0,delay:0,expired:0,errors:0,assisted:0,next:0}
}
function showQuality(force=false){
 if(quality.hidden||!quality.open)return
 const m=meter,now=performance.now()
 if(!force&&now<m.next)return
 m.next=now+1000
 const board=m.checked?m.different+' of '+m.checked+' final rows differed from feed totals':'No confirmed final board'
 const wait=m.started?Math.round(m.delay/m.started)+' ms average queue delay':'No spoken calls'
 const lines=[m.hits+(m.hits===1?' kill · ':' kills · ')+m.assisted+' board-assisted',m.blocked+' unclear reads · '+m.repeats+' repeats filtered',
  board,wait,m.expired+' expired · '+m.errors+' voice issues']
 const box=quality.querySelector('p')
 box.replaceChildren()
 for(const line of lines){
  const row=document.createElement('span')
  row.textContent=line
  box.append(row,document.createElement('br'))
 }
}
quality.ontoggle=()=>showQuality(true)
function monitorSpeech(m){
 const queued=performance.now()
 return message=>{
  report(message)
  if(message.startsWith('Speaking')){
   m.started++;m.delay+=performance.now()-queued
  }else if(/failed|stalled|unavailable|No local voice/i.test(message))m.errors++
  if(m===meter)showQuality(true)
 }
}
let scans=0,recent=[],lastRead=0
function resetScan(){
 scans=0;recent=[];lastRead=0
 $('recentText').textContent='';$('scanCount').textContent='Ready'
 $('scanNote').textContent='Keep the game visible and chat outside the shared window.'
 $('raw').textContent='Waiting for text…'
}
$('checkAudio').onclick=()=>{if(!voiceOn)$('voice').click();testVoice()}
const options={signal:events.signal}
if(embedded){
 root.addEventListener('close',()=>{events.abort();stop();root.remove()},{once:true})
 $('returnMatch').onclick=()=>root.close()
 $('fixture').textContent=[confirmed.mode,confirmed.map,confirmed.groups.flat().length+' players'].filter(Boolean).join(' · ')
 $('sides').textContent=confirmed.labels.join('  vs  ')
 $('styleSelect').onchange=e=>{style=+e.target.value;rememberStyle();if(!session)$('story').textContent=welcome[style]}
}

let fixture,tdm,lobbyMode,openingTimer
let profiles=new Map(),names=[],lastConfirmation,aliases=new Map()
function syncLineup(){
 if(openRoom)return
 let roster={}
 try{roster=JSON.parse(localStorage.miniRoster)||{}}catch{}
 aliases=new Map((roster.players||[]).map(p=>[p.name,p.spoken]))
 const match=confirmed||roster.history?.find(m=>m.confirmedAt)
 fixture=match
 lobbyMode=roster.mode
 if(embedded)for(const player of confirmed.groups.flat())if(!aliases.has(player.name))aliases.set(player.name,player.spoken)
 const lineup=match?.groups.flat()||roster.players||[]
 profiles=new Map(lineup.map(p=>[p.name,p]))
 names=lineup.map(p=>p.name)
 if(!embedded)$('lineUp').textContent=names.length?(match?'Confirmed lineup':'Roster')+' · '+names.length+' players'+(match?.map?' · '+match.map:''):'Set up your roster in Team Divider for player calls.'
 if(lastConfirmation!==match?.confirmedAt&&session!=='demo'){
  clearRound()
  previous=null
  revision++
 }
 lastConfirmation=match?.confirmedAt
}
if(!embedded&&!openRoom){
 window.addEventListener('storage',e=>{if(e.key==='miniRoster')syncLineup()})
 window.addEventListener('pageshow',syncLineup)
}
const teams=['Blue','Orange','Purple','Yellow','Green']
const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
const sampleNames=['Nova','Blaze','Ace','Viper']
const findName=s=>{
 const pool=session==='demo'&&names.length<4?sampleNames:names
 const exact=pool.find(n=>n.toLowerCase()===s.toLowerCase())
 if(exact)return exact
 const matches=pool.filter(n=>norm(n)&&norm(n)===norm(s))
 return matches.length===1?matches[0]:undefined
}
let style=0,voiceOn=true,session='',timer,stream,worker,epoch=0,reading=false
const broadcast=createBroadcast($,()=>voiceOn)
$('voice').onclick=()=>{
 voiceOn=!voiceOn
 $('voice').textContent=voiceOn?'Voice on':'Muted'
 $('voice').setAttribute('aria-pressed',voiceOn)
 if(!voiceOn){puck.stop();announcer.stop();broadcast.silence()}
 else broadcast.unlock()
 report(voiceOn?'Enabled':'Muted')
}
const welcome=['Mic check! Bhai log, match shuru karein?','Deviyon aur sajjano, swagat hai aapka!','Mic on. Dekhte hain kaun carry karega.']
function testVoice(){
 if(puck.enabled)return puck.preview()
 const hi=['माइक चेक! भाई लोग, मैच शुरू करें?','देवियों और सज्जनों, आपका स्वागत है!','माइक ऑन। देखते हैं कौन कैरी करेगा।']
 const en=['Mic check! Ready to play?','Ladies and gentlemen, welcome to the match!','Mic on. Who’s carrying this round?']
 const played=announcer.speak(hi[style],en[style],true,report)
 $('story').textContent=played?welcome[style]:'No local Hindi or English voice detected.'
 if(embedded&&!played)$('info').textContent='No local Hindi or English voice detected. Text commentary is available.'
}
if(!embedded)$('test').onclick=testVoice
announcer.mount($('voicePanel'),testVoice,events.signal)
const puck=puckDirector($('voicePanel'),report,events.signal)
const styles=embedded?[]:[...$('styles').children]
styles.forEach((btn,i)=>btn.onclick=()=>{
 style=i;rememberStyle();styles.forEach(b=>b.setAttribute('aria-pressed',b===btn))
 if(!session)$('story').textContent=welcome[i]
})
function rememberStyle(){try{localStorage.setItem('militiaTV.style',String(style))}catch{}}
const preferred=careers.read('militiaTV.style',0)
if([1,2].includes(preferred)){
 style=preferred
 if(embedded)$('styleSelect').value=String(style)
 else styles.forEach((b,i)=>b.setAttribute('aria-pressed',i===style))
}
const board=document.createElement('pre')
board.className='mmcBoard'
board.hidden=true
$('stats').before(board)
const memory=tvMemory($,embedded,confirmed?.map,(p,board)=>{
 meter.checked++
 if(p.kills!==board.kills||p.deaths!==board.deaths)meter.different++
 showQuality(true)
},openRoom)
const evidence=frameEvidence(parse,killWeapon)
const fallback=frameEvidence(parse,killWeapon,true)
let ctfState,fallbackAfter,countdown,lastBoard,lastLeader,priorBoard
let stats,seen,visible,count,clock,score,boardKey,careerRows
function clearRound(){
 broadcast.reset()
 clearTimeout(openingTimer);openingTimer=null
 if(session==='live'){memory.finish();if(release)forgetLive()}
 memory.reset()
 boardKey='';careerRows=openRoom?[]:careers.period()
 resetQuality()
 if(openRoom){
  names=[];lobbyMode=null
  $('lineUp').textContent='Waiting for player names and team scores'
 }
 const room=openRoom&&session!=='demo'?spectatorRoom(names,teams,text=>{
  if(text&&$('lineUp').textContent!==text)$('lineUp').textContent=text
 }):null
 ctfState={room,director:liveDirector(fixture,room),meter}
 if(fixture?.confirmedAt&&session!=='demo')ctfState.witness=matchWitness(names)
 tdm=session==='demo'?null:normalScores(fixture,teams)
 ctfState.normal=tdm
 fallbackAfter=0;countdown=false
 board.hidden=true;delete board.dataset.side;board.textContent='';lastBoard=lastLeader=priorBoard='';evidence.reset();fallback.reset()
 puck.reset();announcer.stop();stats=new Map();seen=new Map();visible=new Set();count=0;clock=Infinity;score=''
 $('story').textContent=welcome[style];$('log').replaceChildren();$('total').textContent='0 calls'
 if(!embedded)$('stats').parentElement.hidden=!session
 $('stats').textContent='Kills, streaks and flag captures will appear here.'
}
clearRound()
if(!embedded)$('clearTV').onclick=clearRound
// Round-local direction. Feed it accepted events only, never raw OCR frames.
function liveDirector(match,room){
 const sides=new Map(),players=new Map(),used=new Set()
 match?.groups?.forEach((group,i)=>group.forEach(p=>{
  const key=careers.id(p.name)
  sides.set(key,sides.has(key)?null:teams[i])
 }))
 const saved=typeof openRoom!=='undefined'&&openRoom?[]:careers.read(careers.tv,[])
 const prior=Array.isArray(saved)&&saved.find(r=>r?.complete&&!r.demo&&Array.isArray(r.players))
 let lastCall=performance.now(),lastBridge=-Infinity,lastTick,previousClock
 let previousScore,scoreAt=-Infinity,flagRun=0,flagSide,run=[],lastRun=-Infinity,lastStory=-Infinity
 let callback=null,first=true
 const say=n=>announcer.name(n,aliases.get(n))
 function player(n){
  if(!players.has(n))players.set(n,{kills:0,dry:0,weapons:new Map(),lostTo:new Map()})
  return players.get(n)
 }
 function hit(a,b,gun,now,verified,priority){
  const openingKill=first&&ctfState.kickoff
  first=false
  if(!verified||!careers.named(a)||!careers.named(b)){
   run=[]
   return
  }
  const p=player(a),victim=player(b),dry=p.dry
  p.kills++;p.dry=0;victim.dry++
  const unanswered=p.lostTo.get(b)||0
  p.lostTo.delete(b)
  victim.lostTo.set(a,(victim.lostTo.get(a)||0)+1)
  const side=room?.side(a)||sides.get(careers.id(a)),enemy=room?.side(b)||sides.get(careers.id(b))
  const facts=ctfState.hit?.facts
  if(facts&&side&&enemy&&side!==enemy)Object.assign(facts,{side,enemy,opening:openingKill,duel:unanswered>0&&facts.revenge})
  run=run.filter(x=>now-x.at<=10000&&x.side===side)
  if(side&&enemy&&side!==enemy)run.push({side,at:now})
  else run=[]
  const count=gun?(p.weapons.get(gun.name)||0)+1:0
  if(gun)p.weapons.set(gun.name,count)
  const prev=prior&&prior.players.find(x=>x?.verified&&typeof x.name==='string'&&careers.id(x.name)===careers.id(a))
  if(prev?.kills>=3&&p.kills===prev.kills+1)callback={a,old:prev.kills}
  const who=say(a),other=say(b),tool=gun?' '+gun.name+' se':'',by=gun?' '+gun.hi+' से':''
  if(run.length>=3&&now-lastRun>=18000){
   lastRun=now
   if(facts)facts.teamRun=run.length===3
   const n=run.length,t=say(side)
   run=[]
   if(!priority){
    lastStory=now
    const [intro,hindi]=pickJoke('teamRun',[
     [side+' ke das second mein '+n+' kill!',t+' के दस सेकंड में '+n+' किल!'],
     [side+' ka toofaan! Das second, '+n+' kill!',t+' का तूफ़ान! दस सेकंड, '+n+' किल!'],
     ['Ginte jao! '+side+' ke '+n+' kill das second mein!','गिनते जाओ! '+t+' के '+n+' किल दस सेकंड में!']
    ],null,true)
    return [intro+' '+a+' ne'+tool+' '+b+' ko nikala!',hindi+' '+who+' ने'+by+' '+other+' को निकाला!',
     side+' with '+n+' kills in ten seconds! '+a+' takes down '+b+'!',4,['Momentum shift',side+' · '+n+' kills in 10s','rise',5,side]]
   }
  }
  if(priority||now-lastStory<6500)return
  function story(tag,caption,hi,en){
   const key=a+':'+tag
   if(used.has(key))return
   used.add(key);lastStory=now
   return [caption,hi,en,3]
  }
  if(openingKill)return [a+' ne'+tool+' khaata khola! '+b+' out!',
   who+' ने'+by+' खाता खोला! '+other+' आउट!',a+' opens with a kill on '+b+'!',2]
  if(unanswered>=2)return story('payback',b+' ke '+unanswered+' kill ke baad '+a+' ka jawaab'+tool+'!',
   other+' ने '+unanswered+' बार निकाला था। अब '+who+' ने'+by+' हिसाब चुकाया!',
   a+' gets revenge after '+unanswered+' unanswered kills by '+b+'!')
  if(dry>=3)return story('recovery',a+' ki waapsi! '+dry+' baar out, ab'+tool+' '+b+' ko nikala!',
   who+' की वापसी! '+dry+' बार आउट होने के बाद'+by+' '+other+' को निकाला!',
   a+' is back after '+dry+' deaths, taking down '+b+'!')
  if(count<3)return
  const milestone=count>=6?6:3
  if(used.has(a+':weapon:'+gun.name+milestone))return
  const quips={
   scope:['Door se hi namaste!','दूर से ही नमस्ते!'],
   proxy:['Phir se surprise delivery!','फिर से सरप्राइज़ डिलीवरी!'],
   gas:['Saans toh lene do bhai!','साँस तो लेने दो भाई!'],
   frag:['Bhai, bandook bhi mili thi!','भाई, बंदूक भी मिली थी!'],
   blade:['Goli bachane ka plan hai kya?','गोली बचाने का प्लान है क्या?'],
   fist:['Ye boxing ka match hai kya?','ये बॉक्सिंग का मैच है क्या?'],
   shell:['Paas aana mehenga pada!','पास आना महँगा पड़ा!'],
   blast:['Itna bhi kya gussa tha?','इतना भी क्या गुस्सा था?']
  }
  const [tag,hi]=style===0&&quips[gun.family]?pickJoke('pattern-'+gun.family,[
   quips[gun.family],[b+' bhi list mein!',other+' भी लिस्ट में!'],['Favourite toh yahi hai!','फ़ेवरेट तो यही है!']
  ],null,true):[b+' out!',other+' आउट!']
  return story('weapon:'+gun.name+milestone,a+' ke '+gun.name+' se '+count+' kill! '+tag,
   who+' ने '+gun.hi+' से '+count+' किल कर लिए! '+hi,a+' has '+count+' kills with the '+gun.name+'!')
 }
 // Follow a lead through ties and reversals. Update the existing score call
 // rather than queueing another sentence behind a capture or the clock.
 let race=null
 function follow(points,mode){
  const sides=Object.keys(points).sort((a,b)=>points[b]-points[a])
  if(sides.length<2)return
  const [first,second]=sides,gap=points[first]-points[second]
  const leaders=sides.filter(t=>points[t]===points[first])
  const key=mode+':'+sides.map(t=>t+points[t]).join('/')
  if(race?.key===key)return
  if(!race||race.mode!==mode)race={mode,led:new Set(),behind:new Map(),turns:0}
  const r=race,previous=r.leader,wasTied=r.tied
  r.key=key;r.tied=gap?null:leaders;r.reply=null
  const unit=mode==='CTF'?'झंडे':'पॉइंट',label=mode==='CTF'?'flag':'point'
  const deficit=r.behind.get(first)||0
  if(gap){
   if(previous&&previous!==first){
    r.turns++
    if(r.led.has(first)){
     const quips=[
      ['Lead hai ya musical chairs?', 'बढ़त है या म्यूज़िकल चेयर्स?'],
      ['Iss baar sambhaal ke!', 'इस बार संभाल के रखना!'],
      ['Ab kiski dhadkan badhi?', 'अब किसकी धड़कन बढ़ी?']
     ]
     const [caption,voice]=quips[(r.turns-2)%quips.length]
     r.reply=[first+' wapas aage! '+caption,say(first)+' फिर आगे! '+voice,first+' take back the lead!']
    }else if(wasTied?.includes(first)&&deficit>=2){
     r.reply=[first+' pehle '+deficit+' peeche, phir barabar, ab aage!',
      say(first)+' पहले '+deficit+' '+unit+' पीछे, फिर बराबरी, अब सबसे आगे!',
      first+' trailed by '+deficit+', drew level and now lead!']
    }
   }
   r.leader=first;r.led.add(first);r.behind.delete(first)
  }else if(previous&&!wasTied&&leaders.length===2&&leaders.includes(previous)){
   const other=leaders.find(t=>t!==previous),lost=r.behind.get(other)||0
   if(lost>=2)r.reply=[other+' ne '+lost+' '+label+' ka gap mita diya! Ab barabar!',
    say(other)+' ने '+lost+' '+unit+' का फ़ासला मिटा दिया! अब बराबरी!',
    other+' wipe out a '+lost+'-'+label+' deficit to draw level!']
  }
  for(const side of sides)if(!leaders.includes(side))
   r.behind.set(side,Math.max(r.behind.get(side)||0,points[first]-points[side]))
 }
 function reaction(){
  if(!race?.reply)return
  const reply=race.reply
  race.reply=null
  return reply
 }
 // Match feed and score reports one-to-one so quick captures stay distinct.
 let captures=[]
 function echo(source,name,now){
  const side=teams.includes(name)?name:room?.side(name)||sides.get(careers.id(name))
  captures=captures.filter(c=>now-c.at<1800)
  // Player, team and score can describe one play in any order.
  // Each source may confirm it only once. Another score starts a new play.
  const channel=source==='feed'&&teams.includes(name)?'team':source
  const prior=captures.find(c=>!c.channels.has(channel)&&(!side||!c.side||side===c.side))
  if(prior){
   prior.channels.add(channel)
   prior.side??=side
   return true
  }
  captures.push({channels:new Set([channel]),side,at:now})
  return false
 }
 function flags(pair,now){
  follow({Blue:pair[0],Orange:pair[1]},'CTF')
  scoreAt=now
  const old=previousScore
  previousScore=pair
  if(!old)return
  const diff=pair[0]+pair[1]-old[0]-old[1]
  if(!diff)return
  if(diff!==1){flagSide=null;flagRun=0;return}
  const side=pair[0]>old[0]?'Blue':'Orange'
  flagRun=side===flagSide?flagRun+1:1;flagSide=side
  if(flagRun>=2)return [side+' ke lagataar '+flagRun+' flag!',say(side)+' के लगातार '+flagRun+' फ्लैग!']
  if(pair[0]+pair[1]===1)return [side+' ne pehla jhanda nikaala!',say(side)+' ने पहला झंडा निकाला!']
 }
 // Only a fresh, advancing game clock can trigger an optional short bridge.
 function tick(now,seconds){
  if(!Number.isFinite(seconds)||seconds===previousClock)return
  const running=lastTick!=null&&now-lastTick<3200&&previousClock>seconds&&previousClock-seconds<=3
  previousClock=seconds;lastTick=now
  if(!running||seconds<=35||seconds>=60&&seconds<=66||!ctfState.opened||ctfState.done||
     ctfState.ending||now-lastCall<12500||now-lastBridge<23000||!(puck.enabled?puck:announcer).idle())return
  const pair=now-scoreAt<3500&&previousScore
  const table=!ctfState.score&&!ctfState.flag&&!ctfState.textScore&&ctfState.table?.recent(now)
  function bridge(key,text,hi,en){
   if(used.has(key))return false
   used.add(key);lastBridge=now
   call('Match pulse',Array(3).fill(text),Array(3).fill(hi),en,null,{bridge:true})
   return true
  }
  const leader=pair?(pair[0]===pair[1]?null:pair[0]>pair[1]?'Blue':'Orange'):table?.gap?table.first:null
  if(race?.turns>=2&&leader&&leader===race.leader&&bridge('swings:'+leader,
   race.turns+' baar lead badli! '+leader+', ab sambhaal ke!',
   race.turns+' बार बढ़त बदली है! '+say(leader)+' वालो, अब इसे संभाल के रखना!',
   race.turns+' lead changes! Can '+leader+' hold on?'))return
  if(callback){
   const {a,old}=callback
   callback=null
   if(bridge('personal:'+a,a+' ne pichhle match ke '+old+' kill paar kar liye!',
    say(a)+' ने पिछले मैच के '+old+' किल पार कर लिए!',a+' has beaten last match’s '+old+' kills!'))return
  }
  if(pair){
   const [blue,orange]=pair,gap=Math.abs(blue-orange),lead=blue>orange?'Blue':'Orange',chase=blue>orange?'Orange':'Blue'
   const key='flags:'+(gap?lead+gap:blue?'tie':'zero')
   if(!gap&&bridge(key,blue?'Score barabar! Agli chori kiski?':'Abhi tak koi capture nahi! Pehli chori kaun karega?',
    blue?'स्कोर बराबर! अगली चोरी किसकी?':'अभी तक कोई कैप्चर नहीं! पहली चोरी कौन करेगा?', 'Level on '+blue+' flags. Who scores next?'))return
   if(gap===1&&bridge(key,chase+', bas ek jhanda aur score barabar!',say(chase)+', बस एक झंडा और स्कोर बराबर!',chase+' need one flag to draw level!'))return
   if(gap>1&&bridge(key,lead+' ki '+gap+' flag ki lead! '+chase+', milke rush karo!',
    say(lead)+' की '+gap+' फ्लैग की बढ़त! '+say(chase)+', मिलकर रश करो!',lead+' lead by '+gap+' flags!'))return
  }else if(table){
   const {first,second,gap,top}=table
   if(bridge('tdm:'+(gap?first+second+gap:'tie'),gap?first+' aage! '+second+' ko '+gap+' point ka gap mitaana hai!':'Top pe tie! Agla point kiska?',
    gap?say(first)+' आगे है! '+say(second)+', बराबरी के लिए '+gap+' पॉइंट चाहिए!':'पहले नंबर पर बराबरी! अगला पॉइंट किसका?',
    gap?first+' lead by '+gap+' points!':'Tied at the top on '+top+'!'))return
  }
  const best=[...players].sort((a,b)=>b[1].kills-a[1].kills)[0]
  if(best&&best[1].kills>=3){
   const [a,p]=best
   bridge('form:'+a,a+' ke '+p.kills+' kill! Agla nishaana kaun?',say(a)+' के '+p.kills+' किल! अगला निशाना कौन?',a+' has '+p.kills+' kills already!')
  }
 }
 return {hit,flags,echo,tick,follow,reaction,called:()=>{lastCall=performance.now()},breakRun:()=>{run=[];first=false}}
}

function record(name){
 if(!stats.has(name))stats.set(name,{kills:0,streak:0,best:0,last:-Infinity,combo:0,flags:0})
 return stats.get(name)
}
function renderStats(){
 if(stats.size)$('stats').replaceChildren(...Array.from([...stats].filter(([,d])=>d.kills||d.flags),([name,d])=>{
  const span=document.createElement('span')
  span.textContent=name+' · '+(d.kills?d.kills+(d.kills===1?' kill':' kills')+' · best streak '+d.best+' ':'')+(d.flags?d.flags+(d.flags===1?' flag capture':' flag captures'):'')
  return span
 }))
}
function call(event,lines,hi,en,reply,detail){
 if((ctfState.ending||ctfState.done)&&!detail?.closing)return
 ctfState.opened=true
 ctfState.director.called()
 const scoreCall=/^(CTF · |Blue [0-9]|TDM · )/.test(event)
 const story=scoreCall&&ctfState.director.reaction()
 if(story&&style===0&&clock>30){
  const score=event.startsWith('TDM')?'':event.replace(/^CTF · /,'')
  const pair=ctfState.score||ctfState.textScore
  const stamp=score&&pair?' ब्लू '+pair[0]+', ऑरेंज '+pair[1]+'।':''
  if(score)lines=[story[0]+' '+score,...lines.slice(1)]
  hi=[story[1]+stamp,...hi.slice(1)]
  en=story[2];reply=null
 }
 const text=lines[style]
 $('story').textContent=text
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)$('story').animate([{transform:'translateY(6px)',opacity:.45},{transform:'none',opacity:1}],260)
 const li=document.createElement('li'),tag=document.createElement('small')
 tag.textContent=new Date().toLocaleTimeString()+' · '+event
 li.append(tag,text);$('log').prepend(li)
 if($('log').children.length>60)$('log').lastChild.remove()
 $('total').textContent=++count+(count===1?' call':' calls')
 renderStats()
 if(session){
  let graphic=detail?.graphic
  if(event.includes('→'))graphic=ctfState.hit?.graphic
  if(event.startsWith('Clock')&&clock<=30)graphic=['Final '+clock+'s',event.includes('CTF')?'Capture the flag':'Team deathmatch','time',6]
  broadcast.show(graphic)
 }
 if(voiceOn){
  const scores=ctfState.score||ctfState.textScore
  const ctf=!!(scores||ctfState.flag||confirmed?.mode==='CTF')
  let kind='minor'
  if(/^(Full time|Result)/.test(event))kind='result'
  else if(event.startsWith('Clock'))kind='clock'
  else if(event.includes('→'))kind='kill'
  else if(event.startsWith('CTF ·')||event.startsWith('Blue ')||detail?.capture)kind='objective'
  let extra=detail
  if(kind==='kill')extra=ctfState.hit
  if(kind==='objective'&&scores&&!detail?.capture){
   const [blue,orange]=scores,lead=blue>orange?'ब्लू':'ऑरेंज'
   const gap=Math.abs(blue-orange)
   const summary=gap?lead+' आगे है! ब्लू '+blue+', ऑरेंज '+orange+'।':'बराबरी! दोनों के '+blue+' फ्लैग!'
   extra={...detail,shortHi:detail?.shortHi||summary,shortEn:detail?.shortEn||en,highlight:!gap||detail?.highlight}
  }
  const output=puck.enabled?puck:announcer
  output.cast({kind,personal:session==='live'&&!!fixture?.confirmedAt,ctf:ctf||puck.enabled&&fixture?.mode==='CTF',pair:scores,tdm:!!tdm&&!ctf,seconds:clock,style,hi:hi[style],en,report:session==='live'?monitorSpeech(meter):report,meter,reply:style===0?reply:null,...extra})
 }
}
// Prefer roster spelling. Allow short in-game handles only in explicit kill messages.
function actor(value){
 const clean=value.trim().replace(/^\[[^\]]{1,10}\]\s*/,'').replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi,'')
 // In a confirmed room only the players in the match snapshot can earn credit.
 if(typeof openRoom!=='undefined'&&openRoom&&session==='live'&&/^(spectator|you|unknown|guest|player|game over|blue team|orange team)$/i.test(clean))return
 if(typeof fixture!=='undefined'&&fixture?.confirmedAt&&session==='live'){
  return lineupName(clean,names)
 }
 const known=findName(clean)
 if(known)return known
 const key=norm(clean).replace(/[1il]/g,'i').replace(/[0o]/g,'o')
 const close=names.filter(n=>norm(n).replace(/[1il]/g,'i').replace(/[0o]/g,'o')===key)
 if(key.length>=4&&close.length)return close.length===1?close[0]:undefined
 if(clean===clean.toUpperCase()&&key.length>=3&&!clean.startsWith('NOOBIE-')){
  const fold=n=>norm(n).replace(/[1il]/g,'i').replace(/[0od]/g,'o').replace(/[b8]/g,'b').replace(/[s5]/g,'s').replace(/[g6]/g,'g').replace(/[a4r]/g,'a').replace(/[z2]/g,'z')
  const matches=names.filter(n=>fold(n)===fold(clean))
  if(matches.length)return matches.length===1?matches[0]:undefined
 }
 if(key.length>=6&&!/^noobie/i.test(clean)){
  const near=names.filter(n=>{
   const other=norm(n).replace(/[1il]/g,'i').replace(/[0o]/g,'o')
   return other.length===key.length&&[...key].filter((v,i)=>v!==other[i]).length===1
  })
  if(near.length)return near.length===1?near[0]:undefined
 }
 if(/^(?:and|the|player|was|by|has|is|team|himself|herself|itself)$/i.test(clean))return
 if(/^(?=.{2,24}$)(?=.*[a-z])[a-z0-9_.-]+(?: [a-z0-9_.-]+)?$/i.test(clean))return clean
}
// Compare only plausible OCR errors. Small margins are inconclusive,
// especially for short handles. Never use the first roster entry as a tie-breaker.
function lineupName(raw,pool){
 const exact=pool.filter(name=>name.toLowerCase()===raw.toLowerCase())
 if(exact.length)return exact.length===1?exact[0]:undefined
 const input=norm(raw)
 if(!input)return
 const direct=pool.filter(name=>norm(name)===input)
 if(direct.length)return direct.length===1?direct[0]:undefined
 if(input.length<3||/^(you|noobie|player|unknown|guest)$/.test(input))return
 let best=Infinity,second=Infinity,winner
 for(const name of pool){
  const target=norm(name),length=target.length
  if(length<3||Math.abs(length-input.length)>1)continue
  let cost=0
  if(length!==input.length){
   // One omitted or split glyph, with the rest of the handle intact.
   if(Math.max(length,input.length)<5)continue
   const [long,short]=length>input.length?[target,input]:[input,target]
   let i=0
   while(i<short.length&&long[i]===short[i])i++
   if(long.slice(i+1)!==short.slice(i))continue
   cost=3
  }else{
   for(let i=0;i<length&&cost<=3;i++){
    const a=target[i],b=input[i]
    if(a===b)continue
    if(['il1','o0','s5','b8','g6','a4','z2'].some(pair=>pair.includes(a)&&pair.includes(b)))cost++
    else if(['op','do','d0','ar'].some(pair=>pair.includes(a)&&pair.includes(b)))cost+=2
    else cost+=length>=6?3:5
   }
  }
  if(cost<best){second=best;best=cost;winner=name}
  else second=Math.min(second,cost)
 }
 const limit=input.length===3?1:input.length===4&&norm(winner||"").length===4?2:3
 return best<=limit&&second-best>=2?winner:undefined
}
// A scoreboard can corroborate a feed message, never create a kill by itself.
function matchWitness(lineup){
 const exact=new Map(lineup.map(n=>[n.toLowerCase(),n]))
 const learned=new Map()
 const glyphs=s=>norm(s).replace(/[3e]/g,'e').replace(/[7t]/g,'t').replace(/[1il]/g,'i').replace(/[0o]/g,'o').replace(/[5s]/g,'s')
 let last,baseline,proof,changedAt=0
 function observe(rows,now){
  if(!lineup.length||exact.size!==lineup.length||rows.length!==lineup.length){
   last=null;proof=null;return
  }
  const board=new Map()
  for(const {name,kills,deaths,points} of rows){
   const who=exact.get(name.trim().toLowerCase())
   if(!who||board.has(who)||![kills,deaths].every(n=>Number.isSafeInteger(n)&&n>=0)||kills-deaths!==points){
    last=null;proof=null;return
   }
   board.set(who,{kills,deaths})
  }
  const same=last&&now-last.at<1100&&lineup.every(n=>{
   const a=last.board.get(n),b=board.get(n)
   return a.kills===b.kills&&a.deaths===b.deaths
  })
  last={board,at:now}
  if(!same){changedAt=now;proof=null;return}
  const old=baseline
  baseline=last
  if(!old||now-old.at>2000)return
  let killer,victim
  for(const [name,row] of board){
   const prior=old.board.get(name)
   const k=row.kills-prior.kills,d=row.deaths-prior.deaths
   if(k<0||d<0||k>1||d>1||(k&&killer)||(d&&victim)){proof=null;return}
   if(k)killer=name
   if(d)victim=name
  }
  if(killer||victim)proof=killer&&victim&&killer!==victim?{killer,victim,at:changedAt}:null
 }
 function resolve(rawA,rawB,a,b,now){
  if(Boolean(a)===Boolean(b))return
  const raw=a?rawB:rawA,key=norm(raw)
  const other=a||b
  if((a?rawA:rawB).toLowerCase()!==other.toLowerCase()||key.length<3)return
  const target=a?proof?.victim:proof?.killer
  if(proof&&now-proof.at<=1800){
   if((a?proof.killer:proof.victim)!==other)return
   const unique=key.length>=4&&glyphs(raw)===glyphs(target)&&lineup.filter(n=>glyphs(n)===glyphs(raw)).length===1
   if(!unique&&lineupName(raw,[target])!==target)return
   // Tied spellings are safe only for this single scoreboard change.
   return {pair:[proof.killer,proof.victim],remember:unique?{key,target}:null}
  }
  const known=learned.get(key)
  if(known&&known!==other)return {pair:[a||known,b||known]}
 }
 function remember({key,target}){
  if(learned.size<32)learned.set(key,target)
 }
 return {observe,resolve,remember}
}
function parse(line,assist){
 const s=line.replace(/\s*\[[^\]]{1,32}\]\s*[!.]?\s*$/,'').replace(/\s+/g,' ').trim().replace(/^\[?\d{1,2}:\d\d\]?\s+(?=\D)/,'').replace(/^[^a-z0-9]+|[^a-z0-9]+$/gi,'')
 if(/^game starts in:? [1-5]$/i.test(s))return ['countdown',Number(s.at(-1))]
 const feed=s.replace(/\s+(?:with|using|via)\s+.+$/i,'').replace(/\s+\([^)]*$/,'')
 const own=feed.match(/^(.+?) (fell(?: off the map| out of bounds| to (?:his|her|their) death)?|went out of bounds|self[- ]eliminated|suicided?|(?:killed|blew up) (?:himself|herself|themselves|yourself)|blew (?:himself|herself|themselves|yourself) up)$/i)
 if(own&&actor(own[1]))return ['self',actor(own[1]),/fell|bounds/i.test(own[2])?'fall':'self']
 let m=feed.match(/^(.+?)\s+(?:(?:was|were|got|is|has been)\s+)?(?:k[il1|]{3}ed|eliminated|fragged|shot|taken out|sniped|blown up|destroyed)\s+by\s+(.+)$/i)
 const passive=!!m
 if(!m)m=feed.match(/^(.+?)\s+(?:(?:has|just|has just)\s+)?(?:k[il1|]{3}ed|kills|eliminated|fragged|shot|took out|sniped|blew up|destroyed)\s+(.+)$/i)
 if(m){
  const rawA=m[passive?2:1],rawB=m[passive?1:2]
  const a=actor(rawA),b=actor(rawB)
  if((!a||!b)&&typeof ctfState!=='undefined'&&session==='live'&&ctfState.witness){
   const help=ctfState.witness.resolve(rawA,rawB,a,b,performance.now())
   if(help){
    if(assist)assist.help=help
    return ['kill',...help.pair]
   }
  }
  // Two distinct readings collapsing onto one player do not establish a suicide.
  if(a&&a===b&&norm(m[1])!==norm(m[2]))return
  if(a&&b)return a.toLowerCase()===b.toLowerCase()?['self',a,'self']:['kill',a,b]
 }
 m=s.match(/^(.+?) (joined|left) the game$/i)
 if(m&&actor(m[1]))return [m[2].toLowerCase(),actor(m[1])]
 m=s.match(/^(blue|orange) team captured the flag$/i)
 if(m)return ['flag',teams.find(t=>norm(t)===norm(m[1]))]
 m=s.match(/^(.+?)\s+(?:has )?captured (?:the |a |blue |orange )?flag$/i)
 if(m){
  const a=teams.find(t=>norm(t)===norm(m[1]))||actor(m[1])
  if(a)return ['flag',a]
 }
 m=s.match(/^(\d{1,2}):([0-5]\d)$/)
 if(m)return ['time',Number(m[1])*60+Number(m[2])]
 m=s.match(/^blue\s+(\d+)\s*[-:]\s*(\d+)\s+orange$/i)
 if(m)return ['score',Number(m[1]),Number(m[2])]
 m=s.match(/^(blue|orange|purple|yellow|green)(?: team)? (?:won|wins)(?: the match)?$/i)
 if(m)return ['win',m[1]]
}
// Rotate short paired captions and speech so even rapid kills get fresh calls.
const banter={
 gas:[
  ['{a} ki gas! {b}, ab toh khidki khol!','{a} की गैस! {b}, अब तो खिड़की खोल!'],
  ['{a} ne gas chhodi! {b} ka rent waste, area khaali!','{a} ने गैस छोड़ी! {b} का रेंट वेस्ट, एरिया खाली!'],
  ['{a} ki gas! {b}, ye perfume ka sample nahi tha!','{a} की गैस! {b}, ये परफ्यूम का सैंपल नहीं था!'],
  ["{a} ki gas! {b}, saans rokni thi, joystick nahi!", "{a} की गैस! {b}, साँस रोकनी थी, जॉयस्टिक नहीं!"],
  ["{a} ki gas! {b}, wahan plot le rakha tha kya?", "{a} की गैस! {b}, वहाँ प्लॉट ले रखा था क्या?"],
  ["{a} ki gas! {b}, smoke samajh ke ghus gaya?", "{a} की गैस! {b}, स्मोक समझ के घुस गया?"],
  ["{a} ki gas! {b}, jetpack EMI pe hai kya?", "{a} की गैस! {b}, जेटपैक ई एम आई पे है क्या?"]
 ],
 proxy:[
  ['{a} ki proxy! {b}, pair rakha, game khatam!','{a} की प्रॉक्सी! {b}, पैर रखा, गेम ख़त्म!'],
  ['{a} ki proxy pe {b} ki attendance lag gayi!','{a} की प्रॉक्सी पे {b} की अटेंडेंस लग गई!'],
  ['{a} ki proxy! {b}, welcome mat samajh liya?','{a} की प्रॉक्सी! {b}, वेलकम मैट समझ लिया?'],
  ["{a} ki proxy! {b}, neeche bhi dekh le mere sher!", "{a} की प्रॉक्सी! {b}, नीचे भी देख ले मेरे शेर!"],
  ["{b}, woh coin nahi tha! {a} ki proxy thi!", "{b}, वो कॉइन नहीं था! {a} की प्रॉक्सी थी!"],
  ["{a} ki proxy! {b} ne pair se defuse kar di!", "{a} की प्रॉक्सी! {b} ने पैर से डिफ्यूज़ कर दी!"],
  ["{a} ki proxy! {b}, itni bhi kya jaldi thi?", "{a} की प्रॉक्सी! {b}, इतनी भी क्या जल्दी थी?"]
 ],
 frag:[
  ['{a} ka frag! {b}, catch karne ko kisne bola?','{a} का फ्रैग! {b}, कैच करने को किसने बोला?'],
  ['{a} ka grenade! Seedha {b} ke tiffin mein!','{a} का ग्रेनेड! सीधा {b} के टिफ़िन में!'],
  ['{a} ki delivery! {b}, parcel khulte hi boom!','{a} की डिलिवरी! {b}, पार्सल खुलते ही बूम!'],
  ["{a} ka grenade! {b}, return gift toh de deta!", "{a} का ग्रेनेड! {b}, रिटर्न गिफ़्ट तो दे देता!"],
  ["{a} ka frag! {b}, photo khinchwa raha tha kya?", "{a} का फ्रैग! {b}, फोटो खिंचवा रहा था क्या?"],
  ["{b}, bhaagna tha! {a} ka grenade tha, autograph nahi!", "{b}, भागना था! {a} का ग्रेनेड था, ऑटोग्राफ नहीं!"],
  ["{a} ka grenade! {b} seedha agli life mein!", "{a} का ग्रेनेड! {b} सीधा अगली लाइफ़ में!"]
 ],
 revenge:[
  ['{a} ne {b} ko lautaya, byaaj samet!','{a} ने {b} को लौटाया, ब्याज समेत!'],
  ['{b}, yaad aaya? {a} hisaab karne aaya!','{b}, याद आया? {a} हिसाब करने आया!'],
  ["{b}, ab has na! {a} ne hisaab barabar kar diya!", "{b}, अब हँस ना! {a} ने हिसाब बराबर कर दिया!"],
  ["{a} ne {b} se hisaab le liya! Ab dono dost phir se?", "{a} ने {b} से हिसाब ले लिया! अब दोनों दोस्त फिर से?"],
  ["{b}, hisaab yaad tha {a} ko. Screenshot nahi chahiye!", "{b}, हिसाब याद था {a} को। स्क्रीनशॉट नहीं चाहिए!"],
  ["{a} ka reply! {b}, ab teri baari!", "{a} का जवाब! {b}, अब तेरी बारी!"]
 ],
 repeat:[
  ['{a} ne phir {b} ko uda diya! Personal hai kya?','{a} ने फिर {b} को उड़ा दिया! पर्सनल है क्या?'],
  ['{b}, route badal! {a} phir mil gaya!','{b}, रूट बदल! {a} फिर मिल गया!'],
  ["{b}, {a} ko kill donate karna band kar!", "{b}, {a} को किल डोनेट करना बंद कर!"],
  ["{a} aur {b} phir se! Private room mein private match?", "{a} और {b} फिर से! प्राइवेट रूम में प्राइवेट मैच?"],
  ["{a} ne phir maara! {b}, dosti mein itna bhi nahi!", "{a} ने फिर मारा! {b}, दोस्ती में इतना भी नहीं!"],
  ["{b}, {a} ko live location bhej rakhi hai kya?", "{b}, {a} को लाइव लोकेशन भेज रखी है क्या?"]
 ],
 streak:[
  ['{a}! {feat}! Arre koi toh rok lo!','{a}! {feat}! अरे कोई तो रोक लो!'],
  ['{a} ka {feat}! Baaki sab spectator hain kya?','{a} का {feat}! बाकी सब स्पेक्टेटर हैं क्या?'],
  ['{a}! {feat}! Lobby mein sannata!','{a}! {feat}! लॉबी में सन्नाटा!'],
  ["{a} ka {feat}! Team baanti thi na humne?", "{a} का {feat}! टीम बाँटी थी ना हमने?"],
  ["{a}! {feat}! Isko meri team mein lo bhai!", "{a}! {feat}! इसको मेरी टीम में लो भाई!"],
  ["{a} ka {feat}! Agli baar isko akele khilao!", "{a} का {feat}! अगली बार इसको अकेले खिलाओ!"],
  ["{a}! {feat}! Iska phone check karo yaar!", "{a}! {feat}! इसका फ़ोन चेक करो यार!"],
  ["{a} ka {feat}! Captain, plan B hai na?", "{a} का {feat}! कैप्टन, प्लान बी है ना?"],
  ["{a}! {feat}! Ab team shuffle ki demand aayegi!", "{a}! {feat}! अब टीम शफ़ल की डिमांड आएगी!"]
 ],
 shot:[
  ['{a} ne {b} ko uda diya! Ab bol, lag tha?','{a} ने {b} को उड़ा दिया! अब बोल, लैग था?'],
  ['{b}, cover le! Arey, late ho gaya. {a} ka kill!','{b}, कवर ले! अरे, लेट हो गया। {a} का किल!'],
  ['{a} ka shot! {b}, screen saaf kar, phir aa!','{a} का शॉट! {b}, स्क्रीन साफ़ कर, फिर आ!'],
  ['{a} ne {b} ko seedha ghar drop kar diya!','{a} ने {b} को सीधा घर ड्रॉप कर दिया!'],
  ["{a} ne {b} ko uda diya! Group pe itna toh bolta hai tu!", "{a} ने {b} को उड़ा दिया! ग्रुप पे इतना तो बोलता है तू!"],
  ["{a} ka kill! {b}, aim assist ko bhi help chahiye!", "{a} का किल! {b}, ऐम असिस्ट को भी हेल्प चाहिए!"],
  ["{b}, fire button idhar hai! {a} ko mil gaya!", "{b}, फ़ायर बटन इधर है! {a} को मिल गया!"],
  ["{a} ne {b} ko maara! Warm-up kab khatam hoga bhai?", "{a} ने {b} को मारा! वॉर्म अप कब ख़त्म होगा भाई?"],
  ["{b}, tune bhi dekha? {a} ne toh dekh liya tha!", "{b}, तूने भी देखा? {a} ने तो देख लिया था!"],
  ["{a} ka shot! {b}, ab phone chhote bhai ko de!", "{a} का शॉट! {b}, अब फ़ोन छोटे भाई को दे!"]
 ]
}
// Store only script indices and timestamps, never names or captured text.
const jokeHistory=new Map()
for(const store of ['sessionStorage','localStorage'])try{
 const source=store==='sessionStorage'?sessionStorage:localStorage
 for(const [id,at] of JSON.parse(source.getItem('mmcJokesV1')||'[]')){
  if(Number.isFinite(at)&&at>(jokeHistory.get(id)??-Infinity))jokeHistory.set(id,at)
 }
}catch{}
function pickJoke(category,choices,fallback,cycle=false){
 const now=Date.now()
 const candidates=choices.map((pair,i)=>({pair,id:category+':'+i}))
 const available=cycle?candidates:candidates.filter(({id})=>!jokeHistory.has(id)||now-jokeHistory.get(id)>=90000)
 if(!available.length)return fallback
 // Use every line before recycling one, even across rematches.
 const oldest=Math.min(...available.map(({id})=>jokeHistory.get(id)||0))
 const fresh=available.filter(({id})=>(jokeHistory.get(id)||0)===oldest)
 const {id,pair}=fresh[Math.floor(Math.random()*fresh.length)]
 jokeHistory.delete(id)
 jokeHistory.set(id,now)
 if(typeof openRoom!=='undefined'&&openRoom)return pair
 const saved=JSON.stringify([...jokeHistory].slice(-160))
 try{sessionStorage.setItem('mmcJokesV1',saved)}catch{}
 try{localStorage.setItem('mmcJokesV1',saved)}catch{}
 return pair
}
function roast(kind,caption,spoken){
 const pair=pickJoke(kind,banter[kind],null)
 if(!pair)return []
 const fill=(line,words)=>line.replace(/\{(a|b|feat)\}/g,(_,key)=>words[key])
 return [fill(pair[0],caption),fill(pair[1],spoken)]
}
// Feed label, spoken Hindi, family and alternate spellings. Keep model numbers distinct.
const arsenal=[
 ['Desert Eagle','डेज़र्ट ईगल','pistol','Mini Eagle','Deagle'],
 ['Golden Eagle','गोल्डन ईगल','pistol','Golden Desert Eagle'],
 ['Magnum','मैग्नम','pistol'],['Hunting Pistol','हंटिंग पिस्टल','pistol'],
 ['Uzi','ऊज़ी','burst'],['MP5','एम पी फाइव','burst'],['Tec-9','टेक नाइन','burst'],
 ['AK-47','ए के फ़ोर्टी सेवन','rifle'],['M4','एम फोर','rifle'],['M16','एम सिक्सटीन','rifle'],['AR-15','ए आर फ़िफ़्टीन','rifle'],
 ['Tavor','टैवोर','rifle','Tavor X95','X95'],['XM8','एक्स एम एट','rifle'],
 ['M14','एम फ़ोर्टीन','scope'],['Sniper','स्नाइपर','scope','Sniper Rifle','M93BA'],
 ['Shotgun','शॉटगन','shell','SPAS-12'],['AA-20','ए ए ट्वेंटी','shell','AA-20 Shotgun'],['AA-12','ए ए ट्वेल्व','shell','AA-12 Shotgun'],['M1881','एम अठारह इक्यासी','shell'],
 ['Minigun','मिनी गन','burst','M134','M134 Minigun'],
 ['Rocket','रॉकेट','blast','Rocket Launcher','SMAW'],['Mortar','मोर्टार','blast','RG6','Grenade Launcher'],
 ['Flamethrower','फ्लेम थ्रोअर','fire'],['Laser','लेज़र','beam','Phasr'],['Saw Gun','सॉ गन','saw','Cutter'],
 ['EMP Gun','ई एम पी गन','emp','EMP'],['Machete','मशेटी','blade','Knife'],['Punch','पंच','fist','Melee'],
 ['FRAG NADE','फ्रैग ग्रेनेड','frag','Frag grenade','Grenade','Nade','Frag'],
 ['GAS NADE','गैस ग्रेनेड','gas','Gas grenade','Gas'],['PROXY NADE','प्रॉक्सी माइन','proxy','Proxy Mine','Proxy grenade','Proxy'],
 ['EMP NADE','ई एम पी ग्रेनेड','emp','EMP grenade']
]
const weaponIndex=new Map()
const weaponKey=s=>s.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/[5S]/g,'S').replace(/[1IL]/g,'I').replace(/[0OD]/g,'O').replace(/[B8]/g,'B').replace(/[G6]/g,'G')
for(const [name,hi,family,...aliases] of arsenal){
 const item={name,hi,family}
 for(const label of [name,...aliases])weaponIndex.set(weaponKey(label),item)
}
function killWeapon(line){
 const raw=(line.match(/\[([^\]]{1,32})\]\s*[!.]?\s*$/)?.[1]||line.match(/\s(?:with|using|via)\s+(?:an? |the )?(.+)$/i)?.[1]||line.match(/\(([^)]+)\)$/)?.[1]||'').trim()
 return weaponIndex.get(weaponKey(raw))?.name||raw.toUpperCase()
}
const flavour={
 pistol:[['Sidearm se seedha respawn!','साइड आर्म से सीधा रीस्पॉन!'],['Badi gun kis ko chahiye?','बड़ी गन किसको चाहिए?']],
 burst:[['Bhai, kuch goliyan bacha le!','भाई, कुछ गोलियाँ बचा ले!'],['Reload ka mauka bhi nahi diya!','रीलोड का मौका भी नहीं दिया!'],['Ruk ja bhai, reload toh karne de!','रुक जा भाई, रीलोड तो करने दे!']],
 rifle:[['Aim dekha bande ka?','ऐम देखा बंदे का?'],['Ab bol, recoil kahan gaya?','अब बोल, रीकॉइल कहाँ गया?'],['Arey bhai bhai bhai!','अरे भाई भाई भाई!']],
 scope:[['Scope khula, chapter band!','स्कोप खुला, चैप्टर बंद!'],['Bhai, zoom meeting khatam!','भाई, ज़ूम मीटिंग ख़त्म!'],['Patt se! Seedha respawn!','पट से! सीधा रीस्पॉन!']],
 shell:[['Itna paas? Gale milna tha kya?','इतना पास? गले मिलना था क्या?'],['Doori bana ke rakho bhai!','दूरी बना के रखो भाई!'],['Oye hoye! Kya timing hai!','ओए होए! क्या टाइमिंग है!']],
 blast:[['Ek ko maarna tha, poora map nahi!','एक को मारना था, पूरा मैप नहीं!'],['Bhai, building bhi gira dega kya?','भाई, बिल्डिंग भी गिरा देगा क्या?'],['Ye kya kar diya bhai!','ये क्या कर दिया भाई!']],
 fire:[['Roast toh main kar raha tha!','रोस्ट तो मैं कर रहा था!'],['Bhai, medium rare bola tha!','भाई, मीडियम रेयर बोला था!']],
 beam:[['Laser show ka ticket mehenga pada!','लेज़र शो का टिकट महँगा पड़ा!'],['Light gayi, life gayi!','लाइट गई, लाइफ़ गई!']],
 saw:[['Seedha highlight cut!','सीधा हाइलाइट कट!'],['Editing bhi khud karega?','एडिटिंग भी खुद करेगा?']],
 emp:[['Switch off!','स्विच ऑफ़!'],['Ab restart kar bhai!','अब रीस्टार्ट कर भाई!']],
 blade:[['Gun leke aaye the na bhai?','गन लेके आए थे ना भाई?'],['Ammo bacha liya bande ne!','एमो बचा लिया बंदे ने!']],
 fist:[['Gun ka budget bach gaya!','गन का बजट बच गया!'],['Boxing ka room kisne banaya?','बॉक्सिंग का रूम किसने बनाया?'],['Dhai kilo ka haath!','ढाई किलो का हाथ!']]
}
// A missed OCR frame should not cost a countdown call. Never replay old
// milestones after a pause, or announce a lead from an unconfirmed badge.
function clockCall(seconds,previous){
 const mark=[60,30,10].find(n=>previous>n&&seconds<=n&&seconds>=n-2)
 if(!mark||ctfState.done)return
 const table=ctfState.table?.recent(performance.now())
 if(table&&!ctfState.score&&!ctfState.textScore&&!ctfState.flag){
  teamCall(table,seconds,true)
  return
 }
 const stamp=seconds===60?['Ek minute','एक मिनट']:[seconds+' second',seconds+' सेकंड']
 const [t,h]=stamp
 const scores=ctfState.score||ctfState.textScore
 if(!scores&&confirmed?.mode!=='CTF'&&!ctfState.previous&&!ctfState.flag){
  const lines=pickJoke('normal',[
   [t+'! Ab aim pe bharosa rakho, Wi-Fi pe nahi!',h+'! अब ऐम पे भरोसा रखो, वाई फाई पे नहीं!'],
   [t+'! Ab toh warm-up khatam kar lo!',h+'! अब तो वॉर्म अप ख़त्म कर लो!'],
   [t+'! Captain, ab plan bhi bata do!',h+'! कैप्टन, अब प्लान भी बता दो!']
  ],[t+' baaki!',h+' बाकी!'])
  call('Clock',[lines[0],t+' baaki! Har kill zaroori hai!',t+' aur. Aaram se.'],
   [lines[1],h+' बाकी! हर किल ज़रूरी है!',h+' और। आराम से।'],seconds+' seconds left.')
  return
 }
 const [blue,orange]=scores||[]
 const gap=Math.abs(blue-orange)
 const team=blue<orange?'Blue':'Orange',side=blue<orange?'ब्लू':'ऑरेंज'
 const time=[t+'!',h+'!']
 let choices,ipl,chill,en
 if(!scores){
  choices=[['Bhai jaldi karo, jhanda chori karo!','भाई जल्दी करो, झंडा चोरी करो!']]
  ipl=['Flag pe nazar rakho!','फ़्लैग पे नज़र रखो!']
  chill=['Jhanda yaad hai na?','झंडा याद है ना?']
  en='Go for the flag!'
 }else if(!gap){
  choices=mark===60?[
   ['Score barabar! Bhai jaldi karo, jhanda chori karo!','स्कोर बराबर! भाई जल्दी करो, झंडा चोरी करो!'],
   ['Dono barabar! Jhanda lene kaun jayega, main?','दोनों बराबर! झंडा लेने कौन जाएगा, मैं?']
  ]:mark===30?[
   ['Tie hai! Kills ka achaar daaloge? Jhanda lao!','टाई है! किल्स का अचार डालोगे? झंडा लाओ!'],
   ['Barabari! Ek banda jhanda lao, baaki cover do!','बराबरी! एक बंदा झंडा लाओ, बाकी कवर दो!']
  ]:[
   ['Tie hai! Jhanda uthao, hero ban jao!','टाई है! झंडा उठाओ, हीरो बन जाओ!'],
   ['Barabar hai! Kaun churaayega match?','बराबर है! कौन चुराएगा मैच?']
  ]
  ipl=['Score barabar! Agla flag kiska?','स्कोर बराबर! अगला फ़्लैग किसका?']
  chill=['Tie hai. Koi toh pehel karo.','टाई है। कोई तो पहल करो।']
  en='All level! Who’s going for the flag?'
 }else{
  choices=mark===60?[
   [team+' waalo, peeche ho! Bhai jaldi karo, chori karo!',side+' वालो, पीछे हो! भाई जल्दी करो, चोरी करो!'],
   [team+' waalo, kuch karo! Jhanda khud chal ke aayega kya?',side+' वालो, कुछ करो! झंडा खुद चल के आएगा क्या?']
  ]:mark===30?[
   [team+' waalo, '+gap+' flag peeche! Ab toh chorra bhejo!',side+' वालो, '+gap+' फ़्लैग पीछे! अब तो छोर्रा भेजो!'],
   [team+' waalo, jaldi karo! Jhanda churao, izzat bachao!',side+' वालो, जल्दी करो! झंडा चुराओ, इज़्ज़त बचाओ!']
  ]:gap===1?[
   [team+' waalo, bas ek jhanda! Draw toh kara lo!',side+' वालो, बस एक झंडा! ड्रॉ तो करा लो!'],
   [team+' waalo, ek chori aur barabari! Bhaago!',side+' वालो, एक चोरी और बराबरी! भागो!']
  ]:[
   [team+' waalo, '+gap+' peeche! Ab toh kuch bhi karo!',side+' वालो, '+gap+' पीछे! अब तो कुछ भी करो!']
  ]
  ipl=[team+' ko barabari ke liye '+gap+' flag chahiye!',side+' को बराबरी के लिए '+gap+' फ़्लैग चाहिए!']
  chill=[team+', peeche ho. Thodi raftaar badhao.',side+', पीछे हो। थोड़ी रफ़्तार बढ़ाओ।']
  en=team+' trails by '+gap+'. Go for the flag!'
 }
 const key='clock'+mark+(!scores?'unknown':!gap?'tie':mark===10&&gap>1?'multi':'chase')
 const scripts=[pickJoke(key,choices,ipl),ipl,chill]
 const render=lang=>scripts.map(pair=>time[lang]+' '+pair[lang])
 call('Clock · CTF'+(scores?' · '+blue+'–'+orange:''),render(0),render(1),seconds+' seconds left. '+en)
}
function leadCall({team,late,gap},a,b){
 const who=announcer.name(team)
 const tag=late?'Clutch! ':gap>=2?'Comeback! ':'Lead change! '
 const hi=(late?'आख़िरी पलों में! ':'')+who+(gap?' ने '+gap+' पीछे से वापसी की और बढ़त ले ली!':' ने बराबरी तोड़ी!')+' ब्लू '+a+', ऑरेंज '+b+'।'
 const text=tag+team+' takes the lead! '+a+'–'+b
 call('CTF · '+a+'–'+b,[text,text,text],[hi,hi,hi],text,null,{
  side:team,graphic:[gap>=2?'Comeback':late?'Clutch lead':'Lead change',team+' · '+(team==='Blue'?a+'–'+b:b+'–'+a),'flag',8,team],
  highlight:true,shortHi:(gap>=2?'क्या वापसी है! ':late?'आख़िरी पलों में ':'')+who+' आगे! ब्लू '+a+', ऑरेंज '+b+'।',shortEn:text
 })
}
// One opening per round. A short join window lets the HUD settle before picking a mode.
function playUnderway(){
 const points=ctfState.table?.recent(performance.now())?.points||{}
 return clock<=60||stats.size>0||ctfState.score?.some(Boolean)||Object.values(points).some(Boolean)
}
function matchOpening(){
 if(ctfState.opened||ctfState.done||session!=='live'||memory.finished()||playUnderway())return
 ctfState.opened=true
 const ctf=!!(ctfState.score||ctfState.flag||ctfState.previous||ctfState.textScore||fixture?.mode==='CTF'||(!fixture&&lobbyMode==='CTF'))
 const teamsLive=ctf?'CTF':'TDM'
 const choices=ctf?[
  ['Khiladi maidaan mein hain! Seeti baj gayi, ab jhanda kaun udaayega?','खिलाड़ी मैदान में हैं! सीटी बज गई, अब झंडा कौन उड़ाएगा?'],
  ['Blue aur Orange, khel shuru! Ek nazar dushman pe, doosri jhande pe!','ब्लू और ऑरेंज, खेल शुरू! एक नज़र दुश्मन पे, दूसरी झंडे पे!'],
  ['Lo ji, match shuru! Sab rush karoge toh jhanda kaun sambhaalega?','लो जी, मैच शुरू! सब रश करोगे तो झंडा कौन सँभालेगा?'],
  ['Jhanda taiyaar, dono teamein taiyaar! Chalo, chori shuru!','झंडा तैयार, दोनों टीमें तैयार! चलो, चोरी शुरू!'],
  ['Aur ye mukaabla shuru! Kill baad mein gin lena, pehle jhanda lao!','और ये मुक़ाबला शुरू! किल बाद में गिन लेना, पहले झंडा लाओ!'],
  ['Maidaan saj gaya hai! Dekhein pehli chori Blue karegi ya Orange!','मैदान सज गया है! देखें पहली चोरी ब्लू करेगी या ऑरेंज!']
 ]:[
  ['Khiladi maidaan mein aa chuke hain! Match shuru, pehla kill kiska?','खिलाड़ी मैदान में आ चुके हैं! मैच शुरू, पहला किल किसका?'],
  ['Dono taraf nishaane taiyaar! Pehla point kis team ka?','दोनों तरफ़ निशाने तैयार! पहला पॉइंट किस टीम का?'],
  ['Team deathmatch shuru! Aim dikhao bhai, bahaane baad mein!','टीम डेथमैच शुरू! ऐम दिखाओ भाई, बहाने बाद में!'],
  ['Lo ji, mukaabla shuru! Kaun kholega apni team ka khaata?','लो जी, मुक़ाबला शुरू! कौन खोलेगा अपनी टीम का खाता?'],
  ['Aaj kiski chalegi? Maidaan khula hai, pehla shot maaro!','आज किसकी चलेगी? मैदान खुला है, पहला शॉट मारो!'],
  ['Aur ye khel shuru! Dekhte hain pehli streak kaun banaata hai!','और ये खेल शुरू! देखते हैं पहली स्ट्रीक कौन बनाता है!']
 ]
 // Match exact lineup names or observed joins. Never infer a win from a draft.
 const active=new Map((fixture?names:[...(ctfState.arrivals||[])]).map(n=>[n.toLowerCase(),n]))
 const saved=typeof openRoom!=='undefined'&&openRoom?[]:careers.read(careers.tv,[])
 const previous=Array.isArray(saved)&&saved.find(r=>r?.complete&&!r.demo&&Array.isArray(r.players))
 const stat=ctf?'flags':'kills'
 const star=previous&&previous.players.filter(p=>p?.verified&&typeof p.name==='string'&&p[stat]>0&&active.has(p.name.toLowerCase()))
  .sort((a,b)=>b[stat]-a[stat])[0]
 let personal
 if(star){
  const n=active.get(star.name.toLowerCase()),h=announcer.name(n,aliases.get(n)),k=star[stat]
  personal=ctf?[
   [n+' ne pichhli baar jhanda udaaya tha! Aaj guard kaun hai bhai?',h+' ने पिछली बार झंडा उड़ाया था! आज गार्ड कौन है भाई?'],
   ['Match shuru! '+n+', pichhli chori yaad hai? Ek aur ho jaaye!','मैच शुरू! '+h+', पिछली चोरी याद है? एक और हो जाए!'],
   ['Jhanda sambhaalo! Pichhli baar '+n+' le gaye the!','झंडा सँभालो! पिछली बार '+h+' ले गए थे!']
  ]:[
   [n+' ke pichhle match mein '+k+' kill! Aaj kitne honge?',h+' के पिछले मैच में '+k+' किल! आज कितने होंगे?'],
   ['Khel shuru! '+n+', pichhli baar '+k+' kill. Aaj usse zyada?','खेल शुरू! '+h+', पिछली बार '+k+' किल। आज उससे ज़्यादा?'],
   ['Pichhli baar '+k+' kill! '+n+', aaj pehla shot tumhaara?','पिछली बार '+k+' किल! '+h+', आज पहला शॉट तुम्हारा?']
  ]
 }
 const category='opening-'+teamsLive
 const latest=(key,pool)=>Math.max(...pool.map((_,i)=>jokeHistory.get(key+':'+i)||0))
 const special=personal&&latest(category+'-player',personal)<=latest(category,choices)&&pickJoke(category+'-player',personal,null)
 const [line,hi]=special||pickJoke(category,choices,null,true)
 ctfState.kickoff=true
 call(teamsLive+' kickoff',Array(3).fill(line),Array(3).fill(hi),
  ctf?'The teams are ready! Who will steal the first flag?':'Team deathmatch is on! Who gets the first kill?',null,{opening:true,ctf})
}
// Keep the result and the player call in one utterance. Only rank verified observations.
function closingStar(players,ctf,flags){
 const eligible=players.filter(p=>p.verified&&careers.named(p.name))
 const leaders=field=>{
  const best=Math.max(0,...eligible.map(p=>p[field]))
  return best?eligible.filter(p=>p[field]===best):[]
 }
 const captures=ctf&&eligible.reduce((sum,p)=>sum+p.flags,0)<=flags?leaders('flags'):[]
 const best=captures.length?captures:leaders('kills')
 if(!best.length||best.length>2)return null
 const n=best[0][captures.length?'flags':'kills']
 const names=best.map(p=>p.name),spoken=names.map(name=>announcer.name(name,aliases.get(name)))
 const unit=captures.length?'capture':'kill',hiUnit=captures.length?'फ्लैग':'किल'
 if(best.length===2)return [
  names.join(' aur ')+', dono ke '+n+' '+unit+'!',
  spoken.join(' और ')+', दोनों के '+n+' '+hiUnit+'!',
  names.join(' and ')+', '+n+' '+unit+' each!'
 ]
 const [txt,hi]=pickJoke('final-star-'+unit,[
  [names[0]+' ke '+n+' '+unit+'!',spoken[0]+' के '+n+' '+hiUnit+'!'],
  [n+' '+unit+'! Kya khele '+names[0]+'!',n+' '+hiUnit+'! क्या खेले '+spoken[0]+'!'],
  [names[0]+', '+n+' '+unit+'! Kya baat!',spoken[0]+', '+n+' '+hiUnit+'! क्या बात!']
 ],null,true)
 return [txt,hi,names[0]+' with '+n+' '+unit+(n===1?'':'s')+'!']
}

function closingPunch(mode,kind){
 const pools={
  comeback:[
   ['Jeet ka screenshot jaldi le liya tha kya?','जीत का स्क्रीनशॉट जल्दी ले लिया था क्या?'],
   ['Party toh doosri team ne book ki thi!','पार्टी तो दूसरी टीम ने बुक की थी!'],
   ['Haar maani nahi, game palat diya!','हार मानी नहीं, गेम पलट दिया!']
  ],
  draw:[
   ['Itna shor, aur hisaab barabar!','इतना शोर, और हिसाब बराबर!'],
   ['Ab dono captain bolenge, hum jeete the!','अब दोनों कप्तान बोलेंगे, हम जीते थे!'],
   ['Rematch pakka! Ab koi offline mat hona!','रीमैच पक्का! अब कोई ऑफ़लाइन मत होना!']
  ],
  close:mode==='CTF'?[
   ['Bas ek jhanda! Guard ki meeting bulao!','बस एक झंडा! गार्ड की मीटिंग बुलाओ!'],
   ['Ek jhanda mehenga pad gaya bhai!','एक झंडा महँगा पड़ गया भाई!'],
   ['Ek chori, aur poora game gaya!','एक चोरी, और पूरा गेम गया!']
  ]:[
   ['Ek point! Ab kaun bolega lag tha?','एक पॉइंट! अब कौन बोलेगा लैग था?'],
   ['Ek point se! Saans le lo bhai!','एक पॉइंट से! साँस ले लो भाई!'],
   ['Bas ek point! Ab replay maangenge!','बस एक पॉइंट! अब रीप्ले माँगेंगे!']
  ],
  win:mode==='CTF'?[
   ['Jhanda tha ya free sample?','झंडा था या फ्री सैंपल?'],
   ['Agli baar guard bhi rakh lena!','अगली बार गार्ड भी रख लेना!'],
   ['Choron ki team ko salaam!','चोरों की टीम को सलाम!']
  ]:[
   ['Ab kaun bolega practice match tha?','अब कौन बोलेगा प्रैक्टिस मैच था?'],
   ['Haarne waalo, ab best of three?','हारने वालो, अब बेस्ट ऑफ़ थ्री?'],
   ['Ab bolo, teams kisne banaayi thi?','अब बोलो, टीम किसने बनाई थी?']
  ]
 }
 return pickJoke('final-'+mode+'-'+kind,pools[kind],null,true)
}

function finishMatch({table,winner,flags}={}){
 if(ctfState.done||memory.finished())return
 ctfState.done=true
 clearTimeout(openingTimer)
 const mode=!table&&(flags||ctfState.flag||fixture?.mode==='CTF'||(!fixture&&lobbyMode==='CTF'))?'CTF':'TDM'
 const ctf=mode==='CTF'
 // An explicit winner can arrive before the score has caught up. Never invent a margin.
 const points=flags?{Blue:flags[0],Orange:flags[1]}:table?.points
 const order=points?Object.keys(points).sort((a,b)=>points[b]-points[a]):[]
 const gap=points?points[order[0]]-points[order[1]]:null
 const leaders=points?order.filter(t=>points[t]===points[order[0]]):[]
 const reliable=points&&(!winner||gap&&winner===order[0])
 const won=winner||(reliable&&gap?order[0]:'')
 const draw=reliable&&!gap
 const summary=reliable?(flags?'Blue '+flags[0]+' – '+flags[1]+' Orange':'TDM · '+table.summary):won?won+' wins':'Game over'
 const label=reliable?'Full time · '+(flags?flags.join('–'):table.summary):'Result'
 const round=memory.finish(summary,session==='demo')
 const star=closingStar(round?.players||[],ctf,reliable&&flags?flags[0]+flags[1]:Infinity)
 const deficit=won&&reliable?(flags?memory.deficit(won):table.deficit?.[won])||0:0
 const comeback=deficit>=2
 const team=won&&announcer.name(won)
 const leads=won?[
  [won+' jeet gayi!',team+' जीत गई!'],
  ['Aur baazi '+won+' ke naam!','और बाज़ी '+team+' के नाम!'],
  [won+' ne maar li baazi!',team+' ने मार ली बाज़ी!']
 ]:draw?[
  ['Match draw!','मैच बराबर!'],
  ['Kya takkar thi! Hisaab barabar!','क्या टक्कर थी! हिसाब बराबर!'],
  ['Aakhri seeti, score barabar!','आख़िरी सीटी, स्कोर बराबर!']
 ]:[
  ['Match khatam!','मैच ख़त्म!'],
  ['Aur ye aakhri seeti!','और ये आख़िरी सीटी!'],
  ['Bas bhai, time up!','बस भाई, टाइम अप!']
 ]
 const [lead,spoken]=pickJoke('finish-'+(won?'winner':draw?'tie':'unknown'),leads,null,true)
 const english=won?won+' wins!':draw?'Draw!':'Full time!'
 const words=[lead,spoken,english]
 function add(a,b,c){words[0]+=' '+a;words[1]+=' '+b;words[2]+=' '+c}
 if(reliable){
  // Read every team in two-way games. For larger rooms keep the full table in the log.
  const sides=flags?['Blue','Orange']:draw?leaders:order.length<=3?order:order.slice(0,2)
  const number=n=>n<0?'माइनस '+Math.abs(n):n
  const score=sides.map(t=>t+' '+points[t]).join(', ')+'.'
  const hindi=sides.map(t=>announcer.name(t)+' '+number(points[t])).join(', ')+'।'
  add(score,hindi,score)
 }
 if(comeback){
  const unit=ctf?'flag':'point'
  add(deficit+' '+unit+' peeche se kya waapsi!',deficit+(ctf?' फ्लैग':' पॉइंट')+' पीछे से क्या वापसी!','Back from '+deficit+' '+unit+'s down!')
 }
 if(star)add(...star)
 if((won||draw)&&style===0&&words[1].length<128){
  const kind=comeback?'comeback':draw?'draw':reliable&&gap===1?'close':'win'
  const [caption,hi]=closingPunch(mode,kind)
  add(caption,hi,'')
 }
 call(label,Array(3).fill(words[0]),Array(3).fill(words[1]),words[2].trim(),null,{closing:true,outcome:won?(comeback?'comeback-win':'win'):draw?'draw':null,kind:'result',ctf,tdm:!ctf,
  graphic:[won?won+' wins':draw?'Match drawn':'Full time',reliable?summary:mode+' · Full time','crown',10,won]})
}

function analyse(text,verified=true,secondary=false){
 let winner
 let countdownFrame=false,clockFrame=false
 const joined=[],next=new Set(),now=performance.now()
 for(const rawLine of text.split('\n')){
  // Require an explicit marker. A scope or a player called Headshot is not evidence.
  const line=rawLine.replace(/\[head[ -]?shot\]|\(head[ -]?shot\)|^head[ -]?shot[!:]\s*|\s+head[ -]?shot!+$/ig,' ').trim()
  const headshot=line!==rawLine.trim()
  const assist={}
  const event=parse(line,assist)
  if(!event)continue
  const [kind,a,b]=event
  const weapon=kind==='kill'||kind==='self'?killWeapon(line):''
  const gun=weaponIndex.get(weaponKey(weapon))
  // Retain the first kill key as the weapon tag fades or comes into focus.
  let key=JSON.stringify([...event,weapon]).toLowerCase()
  if(kind==='kill'||kind==='self'){
   const pair=JSON.stringify(event).toLowerCase()
   const tags=ctfState.tags??=new Map()
   const prior=tags.get(pair)
   // Both readers can see the same fading line with conflicting weapon labels.
   // Keep the original credit when handing off between readers or resuming.
   const handoff=prior&&prior.secondary!==secondary
   if(prior&&(next.has(prior.key)||visible.has(prior.key)||now-prior.at<1800)
      &&(handoff||!weapon||!prior.weapon||prior.weapon===weapon)){
    key=prior.key
    // A later confirmed weapon can update the recap without another call.
    if(kind==='kill'&&!prior.weapon&&gun&&verified)memory.addWeapon?.(a,gun.name)
    prior.weapon||=weapon
    prior.at=now
   }else tags.set(pair,{key,weapon,at:now,secondary})
  }
  if(kind==='flag'&&ctfState.score&&/^(blue|orange)$/i.test(a))continue
  if(kind==='win'&&ctfState.done)continue
  if(next.has(key))continue
  next.add(key)
  const elapsed=now-(seen.get(key)??-Infinity)
  if(seen.size>128){
   for(const [id,t] of seen)if(now-t>3000&&!visible.has(id))seen.delete(id)
   for(const [pair,tag] of ctfState.tags||[])if(now-tag.at>3000&&!visible.has(tag.key))ctfState.tags.delete(pair)
  }
  seen.set(key,now)
  if(visible.has(key)||elapsed<1800&&!(kind==='score'&&ctfState.normal)){
   if(ctfState.meter&&['kill','flag','self'].includes(kind))ctfState.meter.repeats++
   continue
  }
  if(kind==='kill'&&ctfState.meter){
   ctfState.meter.hits++
   if(assist.help){
    ctfState.meter.assisted++
    if(verified&&assist.help.remember)ctfState.witness.remember(assist.help.remember)
   }
  }
  if(['kill','self','flag','win'].includes(kind))ctfState.opened=true
  if(verified&&session==='live'&&ctfState.room){
   ctfState.room.feed(kind,a,b)
   if(ctfState.room.mode==='CTF'){
    lobbyMode='CTF'
    tdm=ctfState.normal=ctfState.table=null
   }
  }
  const rivalry=memory.event(kind,a,b,session==='demo',gun?.name,verified)
  const who=typeof a==='string'?announcer.name(a,aliases.get(a)):''
  if(kind==='time')clockFrame=true
  if(kind==='countdown'){
   countdownFrame=countdown=true
   clearTimeout(openingTimer)
   if(session==='live'&&!ctfState.opened)openingTimer=setTimeout(matchOpening,a*1000+250)
  }else if(kind==='joined')joined.push(a)
  else if(kind==='left')call('Exit',[a+' nikal gaya!',a+' left the game.',a+' offline.'],[who+' निकल गए।',who+' बाहर हो गए।',who+' ऑफलाइन।'],a+' left the game.')
  else if(kind==='self'){
   ctfState.director?.breakRun()
   const d=record(a)
   d.streak=d.combo=0;d.killedBy=d.lastVictim=null
   const fall=b==='fall',tool=gun?' · '+gun.name:''
   const [quip,quipHi]=fall?pickJoke('fall',[
    [' Jetpack bhool gaye?',' जेटपैक भूल गए?'],[' Bhai, boundary udhar thi!',' भाई, बाउंड्री उधर थी!']
   ],['','']):pickJoke('self',[
    [' Apna hi wicket!',' अपना ही विकेट!'],[' Bhai, doosri team udhar hai!',' भाई, दूसरी टीम उधर है!']
   ],['',''])
   const text=(fall?a+' map se bahar!':a+tool+' khud out!')+quip
   const hi=(fall?who+' मैप से बाहर!':who+(gun?' अपनी ही '+gun.hi+' से आउट!':' खुद आउट!'))+quipHi
   call('Self elimination'+tool,[text,text,text],[hi,hi,hi],fall?a+' fell off the map!':a+' eliminated themselves'+(gun?' with '+gun.name:'')+'!',null,{self:true,grenade:['FRAG NADE','GAS NADE','EMP NADE'].includes(gun?.name)})
  }else if(kind==='kill'){
   const d=record(a)
   d.kills++;d.streak++;d.best=Math.max(d.streak,d.best)
   const recentKill=now-d.last<9000&&(!Number.isFinite(clock)||!Number.isFinite(d.lastClock)||d.lastClock>=clock&&d.lastClock-clock<9)
   d.lastClock=clock
   d.combo=recentKill?d.combo+1:1;d.last=now
   const victim=stats.get(b),ended=victim?.streak>=3?victim.streak:0;if(victim){victim.streak=0;victim.combo=0}
   const feat=d.combo===2?'Double kill':d.combo===3?'Triple kill':d.streak>=3?d.streak+' kill streak':''
   const other=announcer.name(b,aliases.get(b))
   const highlight=d.combo===2?'डबल किल':d.combo===3?'ट्रिपल किल':'लगातार '+d.streak+' किल'
   const self=/^you$/i.test(b),target=self?'you':b,spoken=self?'आप':other
   const nade={'GAS NADE':['Gas','गैस'],'PROXY NADE':['Proxy','प्रॉक्सी'],'FRAG NADE':['Frag','फ्रैग']}[weapon]
   const kind=nade?nade[0].toLowerCase():feat?'streak':d.killedBy===b?'revenge':d.lastVictim===b?'repeat':'shot'
   const recovery=d.dry>=3
   const revenge=d.killedBy===b
   d.killedBy=null;d.lastVictim=b
   record(b).killedBy=a
   record(b).dry=(record(b).dry||0)+1;d.dry=0
   const label=a+' → '+(self?'You':b)+(weapon?' · '+weapon:'')+(headshot?' · Headshot':'')
   const run=rivalry?.run||0
   const rank=ended||d.combo>=3?5:headshot||run>=3?4:feat||revenge||rivalry?3:1
   const by=gun?' '+gun.hi+' से':''
   const shortHi=ended?who+' ने '+other+' की '+ended+' किल की स्ट्रीक तोड़ी!':
    d.combo===3?who+' का ट्रिपल किल!':headshot?who+' का हेडशॉट!':
    run>=3?who+' ने '+other+' को '+run+' बार निकाला!':
    d.combo===2?who+' का डबल किल!':feat?who+' के लगातार '+d.streak+' किल!':revenge?who+' ने '+other+' से बदला लिया!':
    who+' ने'+by+' '+other+' को निकाला!'
   const shortEn=ended?a+' ends '+b+'’s streak!':feat?a+' gets a '+feat+'!':a+' takes out '+b+'!'
   const graphic=ended?['Streak ended',a+' stopped '+b+' · '+ended+' kills','hit',5]:
    d.combo===3?['Triple kill',a,'flash',5]:
    d.combo===2?['Double kill',a,'flash',3]:
    d.streak>=3?['On fire',a+' · '+d.streak+' kill streak','flash',4]:
    revenge?['Revenge',a+' vs '+b,'hit',3]:
    headshot?['Headshot',a+(gun?' · '+gun.name:''),'hit',2]:null
   ctfState.hit={actor:a,victim:b,who,rank,shortHi,shortEn,graphic,
    facts:verified?{ended,headshot,revenge,recovery,combo:d.combo,streak:d.streak,gun:gun?.name}:null}
   const story=session==='live'&&ctfState.director?.hit(a,b,gun,now,verified,rank>=4||!!rivalry?.n)
   if(story){
    const [text,voice,en,weight]=story
    if(weight===4)ctfState.hit.graphic=story[4]
    Object.assign(ctfState.hit,{rank:weight,shortHi:voice,shortEn:en,story:true})
    call(label,Array(3).fill(text),Array(3).fill(voice),en)
    continue
   }
   // Pick one call per kill, keeping the weapon in the same sentence.
   if(style===0&&!headshot&&verified){
    const moment=ended?'king':run>=3?'dominance':revenge?'revenge':''
    if(moment){
     const pair=ended&&revenge?['Badle mein streak bhi gayi!','हिसाब बराबर, स्ट्रीक भी गई!']:moment==='king'?pickJoke('king',[
      ['King slayer!','किंग स्लेयर!'],['Streak pe full stop!','स्ट्रीक पे फुल स्टॉप!']
     ],['Game palat gaya!','गेम पलट गया!']):moment==='dominance'?pickJoke('dominance',[
      ['Bhai, route toh badal!','भाई, रूट तो बदल!'],['Personal chal raha hai kya?','पर्सनल चल रहा है क्या?']
     ],['Phir wahi shikaar!','फिर वही शिकार!']):pickJoke('instantRevenge',[
      ['Badla poora!','बदला पूरा!'],['Hisaab barabar!','हिसाब बराबर!']
     ],['Seedha jawaab!','सीधा जवाब!'])
     const weaponName=gun?' · '+gun.name:''
     const weaponHi=gun?' '+gun.hi+' से':''
     const en=ended?a+' ended '+b+'’s '+ended+' kill streak':run>=3?a+' vs '+b+' · '+run+' unanswered':a+' got revenge on '+b
     const hi=ended?who+' ने'+weaponHi+' '+other+' की '+ended+' किल की स्ट्रीक तोड़ी!':run>=3?who+' ने'+weaponHi+' '+other+' को '+run+' बार मारा, एक भी जवाब नहीं!':who+' ने'+weaponHi+' '+other+' से बदला लिया!'
     call(label,[en+weaponName+'! '+pair[0]],[hi+' '+pair[1]],en+weaponName+'!',pair[1])
     continue
    }
   }
   const profile=profiles.get(b)
   const upset=profiles.get(a)?.t===0&&profile?.t===2
   if(!headshot&&!feat&&!rivalry&&style===0&&!nade&&(record(b).dry===5||upset)){
    const pair=upset?pickJoke('upset',[['Normal ne Legend ko hara diya! Rating kisne di?','नॉर्मल ने लेजेंड को हरा दिया! रेटिंग किसने दी?']],null):
     pickJoke('dry',[['Paanch baar out! Ab badla banta hai!','पाँच बार आउट! अब बदला बनता है!']],null)
    if(pair){
     call(label,[a+' ka '+(gun?.name||'')+' kill! '+b+', '+pair[0]],[who+' का '+(gun?.hi||'')+' किल! '+other+', '+pair[1]],a+' takes down '+b+'!',pair[1])
     continue
    }
   }
   const career=careerRows.find(r=>r.name.toLowerCase()===a.toLowerCase())
   const favourite=career?.weapons.slice().sort((a,b)=>b[1]-a[1])[0]
   if(style===0&&session==='live'&&!headshot&&!feat&&!rivalry&&gun&&favourite?.[0]===gun.name&&favourite[1]>=5&&!ctfState.signature){
    ctfState.signature=true
    const line=a+' ki favourite '+gun.name+'! '+b+' out. Isse pehle '+favourite[1]+' kills!'
    const hi=who+' की फ़ेवरेट '+gun.hi+'! '+other+' आउट! इससे पहले '+favourite[1]+' किल!'
    call(label,[line],[hi],a+' gets another kill with the '+gun.name+'!')
    continue
   }
   if(!rivalry&&!headshot&&!feat&&style===0&&profile&&!nade&&(profile.t===2||profile.r===2)&&!ctfState.teased?.has(b)){
    const legend=profile.t===2
    const quip=pickJoke(legend?'legend':'rusher',legend?[
     ['Legend, ab comeback dikha!','लेजेंड, अब कमबैक दिखा!'],
     ['Legend ka trial phir se lo!','लेजेंड का ट्रायल फिर से लो!']
    ]:[
     ['Chorra, brake bhi hota hai!','छोर्रे, ब्रेक भी होता है!'],
     ['Bhai, rush karna tha, donate nahi!','भाई, रश करना था, डोनेट नहीं!']
    ],null)
    if(quip){
     ctfState.teased??=new Set();ctfState.teased.add(b)
     const text=a+' ka '+(gun?.name||'')+' kill! '+b+', '+quip[0]
     const voice=who+' का '+(gun?.hi||'')+' किल! '+other+', '+quip[1]
     call(label,[text],[voice],a+' takes down '+b+'!',quip[1])
     continue
    }
   }
   if(rivalry?.n&&!headshot&&!feat&&style===0){
    const quip=rivalry.reverse?['Ab hisaab ulta!','अब हिसाब उल्टा!']:['Route badal bhai!','रूट बदल भाई!']
    const lead=rivalry.reverse?b+' ne '+a+' ko':a+' ne '+b+' ko'
    const hindi=rivalry.reverse?other+' ने '+who+' को':who+' ने '+other+' को'
    const text=a+' ka '+(gun?.name||'')+' kill! '+lead+' pehle '+rivalry.n+' baar maara tha. '+quip[0]
    const spokenLine=who+' का '+(gun?.hi||'')+' किल! '+hindi+' पहले '+rivalry.n+' बार मारा था। '+quip[1]
    call(label,[text],[spokenLine],a+' takes down '+b+'! The rivalry continues!',quip[1])
    continue
   }
   if(headshot){
    const [punch,hi]=pickJoke('patt',[['Patt se headshot!','पट से हेडशॉट!']],['Headshot!','हेडशॉट!'])
    const hit=a+' ka '+(gun?gun.name+' ':'')+'headshot!'
    const hitHi=who+' का '+(gun?gun.hi+' ':'')+'हेडशॉट!'
    const by=a+(gun?' · '+gun.name:'')+'!'
    const byHi=who+(gun?' की '+gun.hi:'')+'!'
    call(label,[punch+' '+by+' '+feat,hit+' '+feat,hit],
     [hi+' '+byHi+(feat?' '+highlight:'') ,hitHi+(feat?' '+highlight:''),hitHi],a+' lands a headshot on '+target+(gun?' with '+gun.name:'')+'!')
    continue
   }
   if(gun&&!nade){
    const [tag,tagHi]=feat?[feat+'!',highlight+'!']:ended?pickJoke('shutdown',[
     ['Bas! '+ended+' pe full stop!', 'बस! '+ended+' पे फुल स्टॉप!'],
     ['Khatam, tata, bye-bye streak!','ख़त्म, टाटा, बाय बाय स्ट्रीक!']
    ],[ended+' streak over!',ended+' की स्ट्रीक ख़त्म!']):kind==='revenge'?pickJoke('payback',[
     ['Ab aaya na maza!', 'अब आया ना मज़ा!'],
     ['Ye le, instant karma!','ये ले, इंस्टेंट कर्मा!'],
     ['Picture abhi baaki thi, mere dost!','पिक्चर अभी बाकी थी, मेरे दोस्त!']
    ],['Badla poora!','बदला पूरा!']):kind==='repeat'?pickJoke('again',[
     ['Arey, phir se tum?', 'अरे, फिर से तुम?'],
     ['Bhai, ye replay nahi hai!', 'भाई, ये रीप्ले नहीं है!'],
     ['Tu phir aa gaya?', 'तू फिर आ गया?']
    ],['Phir se!','फिर से!']):pickJoke(gun.family,flavour[gun.family],['',''])
    // Shorten multi-kills so the next event can land while it is relevant.
    const leads=[
     [a+' ne '+gun.name+' se '+(self?'aapko':target+' ko')+' uda diya!',who+' ने '+gun.hi+' से '+(self?'आपको':spoken+' को')+' उड़ा दिया!'],
     [a+' ka '+gun.name+' kill! '+target+' out!',who+' का '+gun.hi+' किल! '+spoken+' आउट!'],
     [target+' out! '+a+' ki '+gun.name+'!',spoken+' आउट! '+who+' की '+gun.hi+'!']
    ]
    const [lead,spokenLead]=feat?[a+' ka '+gun.name+' kill!',who+' का '+gun.hi+' किल!']:pickJoke('weapon-lead',leads,null,true)
    call(label,[lead+' '+tag,a+' ka '+gun.name+' kill! '+tag,target+' out. '+a+' · '+gun.name+' '+feat],
     [spokenLead+' '+tagHi,who+' का '+gun.hi+' किल! '+tagHi,spokenLead+(feat?' '+highlight:'')],a+' takes down '+target+' with '+gun.name+'! '+feat)
    continue
   }
   const [joke,voice]=roast(kind,{a,b:self?'bhai':b,feat},{a:who,b:self?'भाई':other,feat:highlight})
   const title=nade?nade[0]+' grenade':'shot'
   const hindi=nade?nade[1]+' ग्रेनेड':'शॉट'
   const extra=feat&&nade?' '+feat+'!':''
   const more=feat&&nade?' '+highlight+'!':''
   const recap=feat?a+'! '+feat+(nade?' · '+title:'')+'!':a+' takes down '+target+'! '+title+'!'
   const recapHi=feat?who+'! '+highlight+(nade?'! '+hindi:'')+'!':who+' का '+hindi+'! '+spoken+' आउट!'
   call(label,[joke?joke+extra:recap,a+' ka '+title+'! '+(feat||target+' out')+'!',target+' out. '+a+' ka '+title+'.'+extra],
    [voice?voice+more:recapHi,who+' का '+hindi+'! '+(feat?highlight:spoken+' आउट')+'!',spoken+' आउट। '+who+' का '+hindi+'।'+more],
    a+' takes down '+target+(nade?' with a '+title:'')+'!'+(feat?' '+feat+'!':''))
  }else if(kind==='flag'){
   ctfState.flag=true
   record(a).flags++
   if(ctfState.director?.echo('feed',a,now))continue
   const [flag,flagHi]=pickJoke('flag',[
    ['Defence kidhar hai?','डिफ़ेंस किधर है?'],
    ['Guard bhi saath bhaag gaya kya?','गार्ड भी साथ भाग गया क्या?'],
    ['Kisne bola tha sabko rush karne?','किसने बोला था सबको रश करने?']
   ],['',''])
   call('CTF',[a+' jhanda le gaya! '+flag,a+' ne flag capture kar liya! Shaandaar!',a+' ka flag capture. Kaam ho gaya.'],
    [who+' ने झंडा ले लिया! '+flagHi,who+' ने झंडा अपने नाम कर लिया! शानदार!',who+' ने झंडा ले लिया। काम हो गया।'],a+' captured the flag!',null,{graphic:['Flag captured',a,'flag',7,a],capture:true,scorer:verified&&names.includes(a)?who:null,shortHi:who+' ने झंडा चुरा लिया!',shortEn:a+' scores!'})
  }else if(kind==='time'&&a<clock){
   const previous=clock
   clock=a
   ctfState.firstClock??=a
   if(ctfState.firstClock-a>15)ctfState.opened=true
   clockCall(a,previous)
  }else if(kind==='score'&&score!==key){
   if(ctfState.normal&&!ctfState.flag&&!ctfState.score){
    const table=ctfState.normal.observe([],{Blue:a,Orange:b},now)
    if(table)ctfState.director?.follow(table.points,'TDM')
    if(table?.change){
     ctfState.table=ctfState.normal
     if(table.change==='initial'&&!a&&!b)continue
     teamCall(table,clock)
     memory.teamMoment(table,clock)
    }
    continue
   }
   const prior=ctfState.textScore
   if(ctfState.score||prior&&(a<prior[0]||b<prior[1]))continue
   const sameCapture=prior&&a+b===prior[0]+prior[1]+1&&ctfState.director?.echo('score',a>prior[0]?'Blue':'Orange',now)
   const shift=memory.score?.(a,b,clock)
   ctfState.textScore=[a,b]
   const flagSequence=ctfState.director?.flags(ctfState.textScore,now)
   score=key
   if(sameCapture||!a&&!b)continue
   if(shift){
    leadCall(shift,a,b)
    continue
   }
   const result=a===b?'Score barabar!':(a>b?'Blue':'Orange')+' aage hai!'
   const lead=a===b?'स्कोर बराबर है। ':(a>b?'ब्लू':'ऑरेंज')+' आगे है। '
   call('Blue '+a+' – '+b+' Orange',[flagSequence?flagSequence[0]+' '+a+'–'+b:result+' Ab maza aayega!',result+' Blue '+a+', Orange '+b,result+' Dekhte hain.'],
    [flagSequence?flagSequence[1]+' ब्लू '+a+', ऑरेंज '+b+'।':lead+'अब मज़ा आएगा!',lead+'ब्लू '+a+', ऑरेंज '+b+'।',lead+'देखते हैं।'],'Blue '+a+', Orange '+b+'.',null,{
     side:prior&&a+b===prior[0]+prior[1]+1?(a>prior[0]?'Blue':'Orange'):null,
     graphic:prior&&a+b===prior[0]+prior[1]+1?['Flag captured','Blue '+a+' : '+b+' Orange','flag',7,a>prior[0]?'Blue':'Orange']:null
    })
  }else if(kind==='win')winner=teams.find(t=>norm(t)===norm(a))
 }
 if(winner)ctfState.winner=winner
 if(!ctfState.settlingEnd&&(ctfState.winner||ctfState.ending)){
  const table=ctfState.finalTable||(!ctfState.unsettled&&ctfState.table?.recent(now))
  const flags=!ctfState.unsettled&&(ctfState.score||ctfState.textScore)
  finishMatch({winner:ctfState.winner,table:flags?null:table,flags})
 }
 if(session==='live'&&!ctfState.opened){
  ctfState.arrivals??=new Set()
  for(const n of joined)ctfState.arrivals.add(n)
  if(playUnderway())ctfState.opened=true
  else if(!countdownFrame&&(countdown&&clockFrame||ctfState.arrivals.size&&!countdown)){
   if(clockFrame&&countdown){clearTimeout(openingTimer);matchOpening()}
   else if(!openingTimer)openingTimer=setTimeout(matchOpening,1200)
  }
 }
 visible=next
 return next.size
}
function progress(step){
 if(!embedded)return
 root.dataset.step=step
 if(step===3)root.querySelector('#tools').after(root.querySelector('.liveCalls'))
 $('steps').querySelectorAll('li').forEach((el,i)=>{
  if(i+1===step)el.setAttribute('aria-current','step')
  else el.removeAttribute('aria-current')
  el.classList.toggle('done',i+1<step)
 })
 $('returnMatch').textContent=step>1?'Stop & return to teams':'Back to teams'
 updateArea()
 root.scrollTop=0
}
function controls(){
 const active=!!session,live=session==='live'
 if(active)resume.hidden=true
 if(!embedded){
  const other=$(openRoom?'squadRoom':'openRoom')
  if(active)other.removeAttribute('href')
  else other.href=openRoom?'tv.html':'tv.html?spectator=open'
  $(openRoom?'openRoom':'squadRoom').removeAttribute('href')
 }
 $('welcome').hidden=active
 if(!embedded){$('demo').hidden=session!=='demo';$('stats').parentElement.hidden=!active&&!count}
 $('stop').hidden=!active;$('start').hidden=active
 if(!embedded)$('practice').hidden=active
 $('tools').hidden=video.hidden=$('zone').hidden=!live
 progress(live?2:1)
 $('status').textContent=live?'Ready':active?'Demo':'Standby'
}
function stop(reason){
 const interrupted=reason==='lost'||reason?.type==='pagehide'
 if(session==='live'&&interrupted&&(reading||lastSave||count))saveLive(true)
 if(session==='live'&&!interrupted&&release)forgetLive()
 release?.();release=null
 broadcast.stop()
 clearTimeout(openingTimer);openingTimer=null
 if(session==='live'&&!interrupted)memory.finish()
 if(session==='demo'){memory.reset();if(!embedded)$('stats').parentElement.hidden=true}
 epoch++;clearTimeout(timer);session='';reading=false
 stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null
 worker?.terminate();worker=null;puck.stop();announcer.stop();controls()
 $('begin').disabled=false;$('begin').textContent='Start commentary'
 if(notice.textContent.startsWith('No fresh'))notice.hidden=true
 $('info').textContent=interrupted?'Sharing disconnected. Share the game window again.':'Stopped. Window sharing is off.'
 offerRecovery()
 showQuality(true)
 resetScan()
 $('voiceNote').textContent=''
}
$('stop').onclick=stop
window.addEventListener('pagehide',stop,options)
if(!embedded)$('practice').onclick=async()=>{
 const token=++epoch
 $('practice').disabled=$('start').disabled=resume.disabled=true
 const acquired=await claim(token)
 $('practice').disabled=$('start').disabled=resume.disabled=false
 if(token!==epoch)return
 if(!acquired){
  $('info').textContent='Militia TV is active in another tab. Stop that broadcast before trying the demo.'
  return
 }
 broadcast.unlock();clearRound();session='demo';ctfState.textScore=[1,2];controls()
 $('info').textContent='Practice only · Simulated events, no capture or OCR.'
 const [a,b,c,d]=names.length>=4?names:sampleNames
 const sample=[a+' killed '+b+' [M93BA] [HEADSHOT]',a+' killed '+c+' [AK-47]',a+' killed '+d+' [EMP NADE]','01:00','Blue 3 - 2 Orange','00:30',b+' killed '+a,'Orange captured the flag','Blue 3 - 3 Orange','00:10','Blue 4 - 3 Orange','Blue wins']
 let i=0
 function step(){
  $('clock').textContent=['01:15','01:11','01:07','01:00','00:48','00:30','00:24','00:17','00:15','00:10','00:03','00:00'][i]
  $('play').textContent=sample[i]
  analyse(sample[i++])
  if(i<sample.length)timer=setTimeout(step,3600)
  else $('status').textContent='Demo over'
 }
 step()
}
let box=[.54,0,.46,.31],drag,previous,revision=0
try{
 const saved=JSON.parse(localStorage.tvCrop)
 if(Array.isArray(saved)&&saved.length===4&&saved.every(v=>Number.isFinite(v)&&v>=0&&v<=1)&&saved[2]>0&&saved[3]>0)box=saved
}catch{}
let full=true
const area=document.createElement('div')
area.className='scanArea'
area.setAttribute('role','group')
area.setAttribute('aria-label','Scan area')
area.innerHTML='<button id=whole>Full game window</button><button id=focusFeed>Feed only</button>'
const troubleshoot=$('raw').parentElement
troubleshoot.querySelector('summary').textContent='Troubleshooting'
$('raw').before(area,diagnostics)
const notice=document.createElement('p')
notice.className='feedNotice';notice.hidden=true;notice.setAttribute('role','status')
$('info').after(notice)
$('info').after($('voiceNote'))
function updateArea(){
 $('whole').ariaPressed=String(full)
 $('focusFeed').ariaPressed=String(!full)
 $('zone').hidden=full||session!=='live'
 $('reset').hidden=full
 video.style.cursor=full?'default':'crosshair'
 video.style.touchAction=full?'auto':'none'
 $('liveHelp').textContent=full?'Share the full game window. Keep the clock, messages and score panel visible.':'Drag a box around the written match messages, including both names.'
}
function selectArea(whole){
 full=whole;drag=null;paintBox();updateArea()
 $('raw').textContent='Waiting for text…'
 $('scanNote').textContent=full?'Full window selected.':'Reading inside the highlighted box.'
}
$('whole').onclick=()=>selectArea(true)
$('focusFeed').onclick=()=>selectArea(false)
function paintBox(){
 const [x,y,w,h]=box
 Object.assign($('zone').style,{left:x*100+'%',top:y*100+'%',width:w*100+'%',height:h*100+'%'})
 previous=null;evidence.reset();fallback.reset();priorBoard="";revision++
}
function position(e){
 const r=video.getBoundingClientRect(),clamp=v=>Math.min(1,Math.max(0,v))
 return [clamp((e.clientX-r.left)/r.width),clamp((e.clientY-r.top)/r.height)]
}
video.onpointerdown=e=>{if(full)return;video.setPointerCapture(e.pointerId);drag=position(e)}
video.onpointermove=e=>{
 if(!drag)return
 const [x,y]=position(e),[a,b]=drag
 if(Math.abs(x-a)<.04||Math.abs(y-b)<.025)return
 box=[Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b)]
 paintBox()
}
video.onlostpointercapture=()=>{drag=null;try{localStorage.tvCrop=JSON.stringify(box)}catch{}}
$('reset').onclick=()=>{box=[.54,0,.46,.31];paintBox();try{localStorage.removeItem("tvCrop")}catch{}}
$('start').onclick=async()=>{
 if(!navigator.mediaDevices?.getDisplayMedia){
  $('info').textContent='Screen sharing requires a supported desktop browser on HTTPS or localhost.';return
 }
 const saved=resuming?careers.pending():null
 resuming=false
 const token=++epoch
 $('info').textContent='Choose the game window in the browser’s share picker.'
 resume.disabled=true;$('start').disabled=true;if(!embedded)$('practice').disabled=true
 try{
  const feed=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:8}},audio:false})
  if(token!==epoch){feed.getTracks().forEach(t=>t.stop());return}
  if(!await claim(token)||token!==epoch){
   feed.getTracks().forEach(t=>t.stop())
   $('info').textContent='Militia TV is active in another tab. Stop that broadcast first.'
   return
  }
  stream=feed;session='live';full=true;controls();updateArea();$('begin').disabled=true;paintBox();stream.getVideoTracks()[0].onended=()=>stop('lost')
  video.srcObject=feed;await video.play()
  if(token!==epoch)return
  session='';clearRound();session='live';resetScan();$('begin').disabled=false
  lastSave=0;lastFrame=lastChange=performance.now();frameTime=-1;notice.hidden=true;resume.hidden=true
  if(saved&&saved.saved===careers.pending()?.saved&&sameMatch(saved)){
   try{restoreLive(saved);lastSave=saved.saved;$('begin').click();return}
   catch{stop('lost');$('info').textContent='Recovery unavailable. Share again to start fresh.';return}
  }
  if(!openRoom&&careers.pending()&&!confirm('Start a fresh broadcast? This replaces the interrupted match. Cancel to keep it.')){
   stop('lost');return
  }
  forgetLive()
  $('info').textContent='Sharing locally. Start commentary when ready.'
 }catch(e){
  if(token===epoch){stop('lost');$('info').textContent='Sharing cancelled or blocked. Try again and allow screen recording in your browser and system settings.'}
 }finally{resume.disabled=false;$('start').disabled=false;if(!embedded)$('practice').disabled=false}
}
async function loadOCR(){
 if(!window.ocrAssets)await new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='tv/ocr.js';script.onload=resolve;script.onerror=reject;document.head.append(script)
 })
 // Tesseract 6 loads inline language data but expects a language code at initialization.
 const initCode="self.addEventListener('message',({data})=>{if(data.action==='initialize')data.payload.langs='eng'});\n"
 const url=URL.createObjectURL(new Blob([initCode,ocrAssets.worker],{type:'text/javascript'}))
 try{
  const data=Uint8Array.from(atob(ocrAssets.model),c=>c.charCodeAt(0))
  return await Tesseract.createWorker([{code:'eng',data}],1,{workerPath:url,workerBlobURL:false,cacheMethod:'none',errorHandler:console.error})
 }finally{URL.revokeObjectURL(url)}
}
const crop=document.createElement('canvas'),ctx=crop.getContext('2d',{willReadFrequently:true})
function changed(){
 const [x,y,w,h]=feedCrop||(full?[0,0,1,1]:box),W=video.videoWidth,H=video.videoHeight
 const scale=full?Math.min(1.5,1920/W,1080/H):Math.min(3,1440/(w*W),680/(h*H))
 crop.width=Math.max(1,Math.round(w*W*scale));crop.height=Math.max(1,Math.round(h*H*scale))
 ctx.drawImage(video,x*W,y*H,w*W,h*H,0,0,crop.width,crop.height)
 const pixels=ctx.getImageData(0,0,crop.width,crop.height).data
 let diff=0,light=0
 for(let i=0;i<pixels.length;i+=16){
  light+=pixels[i+1]
  if(previous&&Math.abs(previous[i+1]-pixels[i+1])>38)diff++
 }
 if(previous&&diff<Math.max(3,pixels.length/32000)&&performance.now()-lastRead<2200)return false
 lastRead=performance.now()
 previous=pixels
 if(light*16/pixels.length<125){
  ctx.globalCompositeOperation='difference';ctx.fillStyle='white';ctx.fillRect(0,0,crop.width,crop.height)
 }
 return true
}
// Snapshots never increment the kill feed counters. Show only repeatable
// readings where the signed score agrees with kills minus deaths.
function teamCall(s,seconds,tick=false){
 const {first,second,gap,leaders,top,change,erased,recovered}=s
 const who=announcer.name(first),chaser=announcer.name(second)
 const late=seconds>0&&seconds<=30
 const points=gap===1?'एक पॉइंट':gap+' पॉइंट'
 const tied=leaders.length===2?leaders.join(' and '):leaders.length+' teams'
 const both=leaders.length===2?leaders.map(t=>announcer.name(t)).join(' और '):leaders.length+' टीमें'
 const move=change==='flip'||change==='break'||change==='tie'
 const comeback=move&&erased>=2&&!(s.fromTie&&gap)
 let text,hi
 if(comeback){
  text=recovered+' came back from '+erased+' down to '+(gap?'take the lead!':'tie for first!')
  hi=announcer.name(recovered)+' ने '+erased+' पॉइंट का फ़ासला मिटा दिया! '+(gap?'अब सबसे आगे!':'अब स्कोर बराबर!')
 }else if(!gap){
  text=tied+' level on '+top+'! '+(late?'One clean finish could decide it!':'Who breaks the tie?')
  hi=both+' बराबर हैं! '+(late?'अब एक भी गलती भारी पड़ेगी!':'पहले बढ़त कौन लेगा?')
 }else if(move){
  text=first+' takes the lead by '+gap+'!'
  hi=(late?'क्या टाइमिंग है! ':'')+who+' ने '+points+' की बढ़त ले ली!'
 }else if(gap===1){
  text=second+' trails '+first+' by one! Cover each other!'
  hi=chaser+' वालो, सिर्फ़ एक पॉइंट पीछे हो! '+(late?'साथ निकलो, कवर दो!':'अकेले मत भागो!')
 }else{
  text=first+' leads by '+gap+'! '+second+', push together!'
  hi=who+' '+points+' आगे है! '+chaser+' वालो, मिलकर अटैक करो!'
 }
 if(tick){
  text=seconds+' seconds left! '+text
  hi=seconds+' सेकंड बाकी! '+hi
 }
 const label=tick?'Clock · TDM':'TDM'
 call(label+' · '+s.summary,[text,text,text],[hi,hi,hi],text,null,
  {graphic:!tick&&move?[comeback?'Comeback':!gap?'All square':late?'Clutch lead':'Lead change',gap?first+' leads by '+gap:leaders.join(' · '),'rise',7,gap?first:null]:null,
   tdm:true,margin:gap,change,recoveredTie:comeback&&!gap,kind:tick?'clock':'objective',seconds,highlight:late||move,shortHi:hi,shortEn:text})
}

function showBoard(rows,team){

 const key=JSON.stringify(rows.map(r=>[r.name,r.kills,r.deaths,r.points]).sort()),stable=key===priorBoard
 priorBoard=key
 if(!stable||key===lastBoard&&(!team||!team.change)||rows.length<2||new Set(rows.map(r=>r.name)).size!==rows.length)return
 lastBoard=key
 board.hidden=false
 board.textContent='Last scoreboard · K / D / Pts\n'+rows.map(r=>r.name+'   '+r.kills+' / '+r.deaths+' / '+(r.points>0?'+':'')+r.points).join('\n')
 if(team){
  board.dataset.side=team.gap?team.first.toLowerCase():'tie'
  board.textContent+='\n'+(team.source==='net'?'Team net points':'Team scores')+' · '+team.summary
  return
 }
 const top=rows[0]
 if(top.points<=0||rows.slice(1).some(r=>r.points>=top.points))return
 const name=actor(top.name)||top.name,leader=name+' '+top.points
 if(lastLeader===leader)return
 lastLeader=leader
 const pts=top.points+(top.points===1?' point':' points')
 const hi=announcer.name(name,aliases.get(name))+' के '+top.points+' पॉइंट। बढ़िया!'
 call('Scoreboard',[name+' ke '+pts+'!',name+' · '+pts+'!',name+' has '+pts+'.'],[hi,hi,hi],name+' has '+pts+'.')
}
const frame=document.createElement('canvas'),camera=frame.getContext('2d',{willReadFrequently:true})
// The top badges count flags. The footer follows whichever player is
// selected by the spectator and must never award a team capture.
function updateCTF(ctf,watched,stable){
 const key=ctf?.join('-')
 const confirmed=key&&key===ctfState.previous
 ctfState.previous=key
 const old=ctfState.score
 if(confirmed&&!ctfState.done){
  const [blue,orange]=ctf
  if(!old||blue>=old[0]&&orange>=old[1]){
   ctfState.score=ctf
   const sequence=ctfState.director.flags(ctf,performance.now())
   const shift=memory.score(blue,orange,clock)
   const single=old&&blue+orange===old[0]+old[1]+1
   const echo=single&&ctfState.director.echo('score',blue>old[0]?'Blue':'Orange',performance.now())
   if(shift&&!echo)leadCall(shift,blue,orange)
   if(single){
    const team=blue>old[0]?'Blue':'Orange'
    record(team).flags++
    memory.event('flag',team)
    const gap=Math.abs(blue-orange)
    const deficit=ctfState.deficit||0
    ctfState.deficit=gap?Math.max(deficit,gap):0
    const chasing=team==='Blue'?blue<orange:orange<blue
    const [punch,reaction]=chasing?['Gap kam hua! Ab '+gap+' aur chahiye!','फ़ासला घटा! अब '+gap+' और चाहिए!']:
     !gap?pickJoke('equaliser',[
      ['Ab bol, easy tha?','अब बोल, ईज़ी था?'],
      ['Barabari! Kaun bol raha tha jeet gaye?','बराबरी! कौन बोल रहा था जीत गए?'],
      ['Tie! Victory dance cancel!','टाई! विक्ट्री डांस कैंसल!'],
      ['Score barabar! Ab asli match hai!','स्कोर बराबर! अब असली मैच है!']
     ],['Score barabar!','स्कोर बराबर!']):
     gap===1?pickJoke('lead',[
      ['Defenders, autograph le rahe the kya?','डिफ़ेंडर्स, ऑटोग्राफ ले रहे थे क्या?'],
      ['Jhanda gaya! Guard kiski duty thi?','झंडा गया! गार्ड किसकी ड्यूटी थी?'],
      ['Team mein sab rusher bharti kar liye?','टीम में सब रशर भर्ती कर लिये?'],
      ['Bhai, flag bachana tha, ammo nahi!','भाई, फ़्लैग बचाना था, एमो नहीं!'],
      ['Chor pakadna tha, raasta kyun bataya?','चोर पकड़ना था, रास्ता क्यों बताया?']
     ],['Ek flag ki lead!','एक फ़्लैग की लीड!']):[team+' ab '+gap+' aage!',announcer.name(team)+' अब '+gap+' आगे!']
    const comeback=!gap&&deficit>=2
    const text=(sequence?sequence[0]:team+' ka flag capture!')+' '+(comeback?deficit+' peeche se barabari!':punch)+' '+blue+'–'+orange
    const capture=sequence?.[1]||announcer.name(team)+' का फ्लैग कैप्चर!'
    const hi=capture+' ब्लू '+blue+', ऑरेंज '+orange+'।'
    const roastHi=capture+' ब्लू '+blue+', ऑरेंज '+orange+'। '+(comeback?deficit+' पीछे से बराबरी! क्या वापसी है!':reaction)
    if(!shift&&!echo)call('CTF · '+blue+'–'+orange,[text,team+' scores! '+blue+'–'+orange,team+' ka flag. '+blue+'–'+orange],[roastHi,hi,hi],team+' captured the flag! Blue '+blue+', Orange '+orange+'.',reaction,{
     side:team,graphic:[comeback?'Comeback':!gap?'Equaliser':'Flag captured',team+' · '+(team==='Blue'?blue+'–'+orange:orange+'–'+blue),'flag',7,team],
     shortHi:!gap?announcer.name(team)+' ने बराबरी की! दोनों के '+blue+' फ्लैग!':
      announcer.name(team)+' ने झंडा निकाल लिया! ब्लू '+blue+', ऑरेंज '+orange+'।',
     shortEn:team+' scores! Blue '+blue+', Orange '+orange+'.'
    })
   }
  }
 }
 if(!ctfState.score)return
 const [a,b]=ctfState.score
 const footer=watched?'Watching · '+watched.kills+' K / '+watched.deaths+' D / '+(watched.points>0?'+':'')+watched.points+' pts':''
 if(footer&&footer===ctfState.lastFooter)ctfState.footer=footer
 ctfState.lastFooter=footer
 if(!ctfState.spawn&&stable.some(s=>s.endsWith(' flag spawned'))&&!a&&!b){
  ctfState.spawn=true
  const [spawn,hi]=pickJoke('spawn',[
   ['Jhanda aa gaya! Kaun le jayega?','झंडा आ गया! कौन ले जाएगा?'],
   ['Jhanda live! Chorron, kaam pe lago!','झंडा आ गया! छोर्रों, काम पे लगो!'],
   ['Flag ready! Captain, ek defender chhod dena!','फ़्लैग तैयार! कैप्टन, एक डिफ़ेंडर छोड़ देना!']
  ],['Flag live!','झंडा आ गया!'])
  call('CTF',[spawn,'Flag live! Attack karo!','Flag aa gaya. Chalo!'],[hi,'झंडा आ गया! हमला करो!','झंडा आ गया। चलो।'],'Flag spawned!')
 }
 const ended=stable.includes('GAME OVER')
 if(ended&&!ctfState.ending)finishMatch({flags:ctfState.score})
 board.hidden=false
 const display=(ended||ctfState.done?'Final':'CTF')+' · Blue '+a+' – '+b+' Orange'+(ctfState.footer?'\n'+(ended||ctfState.done?'Last watched'+ctfState.footer.slice(8):ctfState.footer):'')
 if(display!==board.textContent){
  board.textContent=display
  board.dataset.side=a===b?'tie':a>b?'blue':'orange'
 }
}

function inspectWindow(){
 const scale=Math.min(1,2200/video.videoWidth,1700/video.videoHeight)
 const w=Math.round(video.videoWidth*scale),h=Math.round(video.videoHeight*scale)
 if(frame.width!==w||frame.height!==h){frame.width=w;frame.height=h}
 camera.drawImage(video,0,0,w,h)
 // Ignore symmetric black bars around mirrored gameplay.
 const pixels=camera.getImageData(0,0,w,h)
 // Reuse the readback. A mirror can keep delivering frames of a frozen phone.
 let hash=0
 for(let i=0;i<pixels.data.length;i+=Math.max(4,Math.floor(w*h/512)*4))
  hash=Math.imul(hash^pixels.data[i]^pixels.data[i+1]<<8,16777619)
 if(hash!==lastHash){lastHash=hash;lastChange=performance.now()}
 const dark=(x,y)=>{const i=(y*w+x)*4;return pixels.data[i]+pixels.data[i+1]+pixels.data[i+2]<28}
 const edge=(size,span,vertical,reverse)=>{
  for(let d=0;d<size*.29;d++){
   const pos=reverse?size-1-d:d
   for(let j=1;j<30;j++){
    const at=Math.floor(span*j/30)
    if(!(vertical?dark(pos,at):dark(at,pos)))return d
   }
  }
  return 0
 }
 const x=Math.min(edge(w,h,true,false),edge(w,h,true,true))
 const y=Math.min(edge(h,w,false,false),edge(h,w,false,true))
 const trim=x>w*.025||y>h*.025
 const area=trim?camera.getImageData(x,y,w-2*x,h-2*y):pixels
 const result=readMMC(area,!!tdm&&!ctfState.score&&!ctfState.flag,openRoom)
 // Only retry a damaged feed above a legible HUD. Keep the clock and badges
 // on the fast path. A partial kill must not enable arbitrary chat parsing.
 if(fixture?.confirmedAt&&(result.ctf||result.rows.length>=2||result.lines.length)&&
    (result.damagedFeed||result.lines.some(line=>line.includes(' KILLED ')&&!parse(line)))){
  result.region=[(trim?x:0)/w,((trim?y:0)+area.height*.055)/h,area.width/w,area.height*.3/h]
 }
 return result
}
function displayRead(text,matched,before){
 if(count>before)$('status').textContent='On air'
 $('scanCount').textContent=scans+' scans · '+count+' calls'
 $('raw').textContent=text||'No readable text in this frame.'
 if(text&&recent[0]!==text){
  recent.unshift(text.slice(0,320));recent.length=Math.min(8,recent.length)
  $('recentText').textContent=recent.join('\n––––\n')
 }
 $('scanNote').textContent=count>before?'Event recognised. Check the call log below.':
  matched?'Game detected. Watching for new events.':
  !text?'Waiting for readable game messages. Keep the game visible.':'Text found. Waiting for a match event.'
}
// Keep the colour reader running while a slower general OCR job is pending.
let pending,feedCrop
function scan(token){
 if(epoch!==token||!reading)return
 try{
  const started=performance.now()
  let action=false,playing=false
  monitorFrames()
  if(!drag&&video.readyState>=2){
   const before=count
   const {lines,rows,time,ctf,watched,totals={},region}=full?inspectWindow():{lines:[],rows:[],time:''}
   action=lines.length>0||!!ctf&&ctf.join('-')!==ctfState.previous
   playing=!!(time||ctf||rows.length)
   scans++
   quality.hidden=false
   showQuality()
   // As text fades, a single rounded glyph can flip between D and O.
   // Resolve it only against a unique handle seen in the current match.
   const handles=new Set([...rows.map(r=>r.name),...stats.keys()])
   if(full)ctfState.witness?.observe(rows,started)
   if(region)meter.blocked++
   let stable=evidence.accept(lines,started).map(line=>line.replace(/NOOBIE-[A-F0-9]{4}/g,id=>{
    if(handles.has(id))return id
    const similar=[...handles].filter(n=>n.replaceAll('D','0')===id.replaceAll('D','0'))
    return similar.length===1?similar[0]:id
   }))
   // A new running clock after the result starts the next recorded round.
   const seconds=time?parse(time)?.[1]:null
   // A frozen result screen is not another match. Wait for a running
   // countdown or a confirmed clock reset after the end banner disappears.
   const banner=lines.some(line=>line==='GAME OVER'||parse(line)?.[0]==='win')
   const restarted=seconds>clock+15&&clock<=10&&seconds>=30
   if((memory.finished()||restarted)&&seconds>5&&!banner){
    const prior=ctfState.restartClock
    const moving=prior>seconds&&prior-seconds<=3
    const reset=seconds>clock+5&&prior===seconds
    ctfState.restartClock=seconds
    if(moving||reset){
     if(!memory.finished()&&clock===0)memory.finish('Time up')
     clearRound();revision++;stable=[]
    }
   }else ctfState.restartClock=null
   let table
   // Compare by identity so reordered scoreboard rows can settle.
   const resolved=rows.map(r=>({...r,name:actor(r.name)||''}))
   if(ctfState.room)ctfState.room.separate(rows,resolved)
   if(full&&ctfState.room){
    const room=ctfState.room
    tdm=room.observe(resolved,totals,!!(ctf&&ctf.join('-')===ctfState.previous||ctfState.score||ctfState.flag))
    lobbyMode=room.mode
    ctfState.normal=tdm
    if(!tdm)ctfState.table=null
   }
   const signature=JSON.stringify([resolved.map(r=>[r.name,r.kills,r.deaths,r.points]).sort(),Object.entries(totals).sort()])
   const settling=tdm&&rows.length>=2&&signature!==boardKey&&!ctf
   if(full&&rows.length>1&&signature===boardKey){
    memory.reconcile(resolved.filter(r=>r.name),stable.includes('GAME OVER'),names)
    if(tdm&&!ctf&&!ctfState.flag&&!ctfState.score&&!ctfState.textScore&&!memory.finished()){
     table=tdm.observe(resolved,totals,performance.now())
     ctfState.table=table?tdm:null
     if(table)ctfState.director.follow(table.points,'TDM')
    }
   }
   boardKey=signature
   if(full){
    // Give a changing final scoreboard two more scans to settle. A winner
    // banner, the timer and GAME OVER can arrive on separate frames.
    const ending=stable.includes('GAME OVER')||stable.some(line=>parse(line)?.[0]==='win')
    ctfState.ending=ending||ctfState.ending
    const changing=settling||ctf&&ctf.join('-')!==ctfState.previous
    ctfState.endScans=ctfState.ending?(ctfState.endScans||0)+1:0
    ctfState.unsettled=ctfState.ending&&changing
    ctfState.settlingEnd=ctfState.endScans===1||ctfState.unsettled&&ctfState.endScans<=2
    ctfState.finalTable=ctfState.ending?table:null
    updateCTF(ctf,watched,stable)
    if(!ctfState.score)showBoard(resolved.every(r=>r.name)?resolved:[],table)
    if(table){
     const remaining=seconds??clock
     const final=stable.includes('GAME OVER')
     const milestone=[60,30,10].some(n=>clock>n&&remaining<=n&&remaining>=n-2)
     if(!final&&!milestone&&table.change&&table.change!=='initial'){
      teamCall(table,remaining)
     }
     if(table.change&&table.change!=='initial')memory.teamMoment(table,remaining)
    }
   }
   if(ctf||lines.length||rows.length>=2||time||ctfState.ending){
    const feed=stable.filter(l=>!(ctf||ctfState.score)||!l.includes('TEAM CAPTURED'))
    // Wait one scan for a changed score to settle before calling the clock.
    const tick=settling||ctf&&ctf.join('-')!==ctfState.score?.join('-')?'':time
    const matched=memory.finished()?false:analyse([tick,...feed].join('\n'))
    if(session==='live'&&tick&&seconds===clock&&!memory.finished()&&!banner&&!drag)
     ctfState.director.tick(performance.now(),seconds)
    displayRead([...lines,time].filter(Boolean).join('\n'),matched||rows.length>=2,before)
   }
   // A fading coloured line can remain readable to general OCR with
   // garbled names. Give the feed time to clear before switching engines.
   if(Boolean(feedCrop)!==Boolean(region)){
    previous=null;revision++;fallback.reset()
   }
   feedCrop=region
   if(!region&&(ctf||lines.length||rows.length>=2)){
    fallback.reset();revision++;fallbackAfter=performance.now()+1800
   }else if(!memory.finished()&&(region||!full||performance.now()>=fallbackAfter)&&pending!==worker&&changed()){
    const rev=revision,engine=pending=worker
    engine.recognize(crop,{tessedit_pageseg_mode:full?'11':'6'}).then(({data})=>{
     if(token!==epoch||!reading||rev!==revision||drag||memory.finished())return
     const text=data.text.trim(),start=count
     let repeated=fallback.accept(text.split('\n'),started,!!region)
     if(fallback.retry())previous=null
     if(region){
      // Don't let the slower crop reinterpret a kill already read in colour.
      const fast=new Set(lines.map(line=>JSON.stringify(parse(line))))
      repeated=repeated.filter(line=>!fast.has(JSON.stringify(parse(line))))
      if(!repeated.length)return
     }
     if(time&&!repeated.some(l=>parse(l)?.[0]!=='time'))return
     displayRead(text,analyse(repeated.join('\n'),true,true),start)
    }).catch(()=>{if(token===epoch)$('scanNote').textContent='General text scan failed. Retrying…'})
     .finally(()=>{if(pending===engine)pending=null})
   }
  }
  if(video.readyState<2)$('scanNote').textContent='No video frames. Keep the shared window open and visible.'
  saveLive();const now=performance.now()
  const delay=evidence.delay(now,now-started,action,playing,playing&&clock<=30&&!memory.finished())
  timer=setTimeout(()=>scan(token),delay)
 }catch(e){if(token===epoch){console.error(e);stop('lost');$('info').textContent='Reading failed. Share the game window again.'}}
}
$('begin').onclick=async()=>{
 if(reading){
  clearTimeout(openingTimer);openingTimer=null
  broadcast.stop();reading=false;epoch++;clearTimeout(timer);puck.stop();announcer.stop()
  $('info').textContent='Commentary paused. Window sharing is still active.'; $('begin').textContent='Resume commentary';$('status').textContent='Paused';return
 }
 broadcast.unlock()
 const token=++epoch
 $('begin').disabled=true
 $('status').textContent='Loading OCR'
 if(puck.enabled)puck.unlock()
 if(voiceOn&&!puck.enabled&&!worker&&!count)announcer.speak('हम लाइव हैं!','We’re live!',true,report)
 else if(!voiceOn)report('Muted')
 try{
  if(!worker){
   const engine=await loadOCR()
   if(token!==epoch){engine.terminate();return}
   worker=engine

  }
  if(token!==epoch)return
  previous=null;evidence.reset();fallback.reset();reading=true;$('begin').disabled=false;$('begin').textContent='Pause commentary'
  if(embedded&&!count)$('story').textContent='Watching for match events…'
  progress(3);$('status').textContent='Scanning';$('info').textContent='Reading locally. Stop ends screen sharing.'
  scan(token)
 }catch(e){if(token===epoch){console.error(e);stop('lost');$('info').textContent='OCR could not load. Check that tv/ocr.js is available and workers are allowed.'}}
}

// Hold one broadcast per origin. Release the screen and lock together.
let refreshOffer,release,resuming=false,lastSave=0,lastFrame=0,frameTime=-1,lastHash,lastChange=0
function claim(token){
 if(!navigator.locks){release=()=>{};return true}
 return new Promise(resolve=>{
  navigator.locks.request('militia-live',{ifAvailable:true},lock=>{
   if(!lock||token!==epoch)return resolve(false)
   return new Promise(done=>{release=done;resolve(true)})
  }).catch(()=>resolve(false))
 })
}
const resume=document.createElement('button')
resume.id='resumeLive';resume.className='accent';resume.hidden=true
$('start').parentElement.before(resume)
resume.onclick=()=>{resuming=true;$('start').click()}
function sameMatch(data){
 return data&&data.fixture===JSON.stringify([fixture?.confirmedAt,fixture?.mode,fixture?.map,names])
}
window.addEventListener('storage',event=>{
 if(!openRoom&&!session&&event.key===careers.live){
  // Recheck after the writing tab has had time to release its capture lock.
  clearTimeout(refreshOffer)
  refreshOffer=setTimeout(async()=>{
   if(events.signal.aborted||session)return
   const locks=await navigator.locks?.query?.().catch(()=>null)
   if(!locks?.held.some(l=>l.name==='militia-live'))offerRecovery()
   else resume.hidden=true
  },300)
 }
},options)
function offerRecovery(){
 resume.hidden=true
 if(openRoom)return
 if(session)return
 const data=careers.pending()
 if(!sameMatch(data))return
 resume.hidden=false
 resume.textContent='Resume broadcast · '+(fixture?.map||'Live match')+' · '+new Date(data.saved).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'})
}
function forgetLive(){if(openRoom)return;try{localStorage.removeItem(careers.live)}catch{}}
function saveLive(force=false){
 if(openRoom)return
 if(!release||session!=='live')return
 if(memory.finished()){if(lastSave)forgetLive();lastSave=0;return}
 if(!count&&!stats.size&&!Number.isFinite(clock)&&!memory.save().round.players.length)return
 const saved=Date.now()
 if(!force&&saved-lastSave<2000)return
 lastSave=saved
 try{
  const calls=[...$('log').children].slice(0,12).map(li=>[li.firstChild.textContent,li.lastChild.textContent])
  const state={}
  for(const k of ['score','textScore','flag','opened','firstClock','deficit','signature'])state[k]=ctfState[k]
  const data={version:1,saved,fixture:JSON.stringify([fixture?.confirmedAt,fixture?.mode,fixture?.map,names]),
   calls,count,clock,score,state,stats:[...stats],visible:[...visible],tags:[...(ctfState.tags||[])]
    .filter(([,v])=>visible.has(v.key)).map(([id,{key,weapon,at}])=>[id,{key,weapon,at}]),
   memory:memory.save(),table:tdm?.save(),voiceOn}
  localStorage.setItem(careers.live,JSON.stringify(data))
 }catch{notice.hidden=false;notice.textContent='Auto-save unavailable. Keep this tab open and check browser storage.'}
}
function restoreLive(data){
 memory.restore(data.memory)
 if(data.table)tdm?.restore(data.table)
 Object.assign(ctfState,data.state,{opened:true})
 stats=new Map(data.stats)
 for(const s of stats.values()){s.last=-Infinity;s.combo=0}
 clock=data.clock??Infinity;score=data.score;count=data.count
 visible=new Set(data.visible)
 const now=performance.now()
 seen=new Map(data.visible.map(key=>[key,now]))
 ctfState.tags=new Map(data.tags.map(([key,v])=>[key,{...v,at:now}]))
 for(const [label,text] of data.calls){
  const li=document.createElement('li'),tag=document.createElement('small')
  tag.textContent=label;li.append(tag,text);$('log').append(li)
 }
 $('total').textContent=count+(count===1?' call':' calls')
 renderStats()
 $('story').textContent='Broadcast resumed · Waiting for the next play'
 if(voiceOn!==data.voiceOn)$('voice').click()
}
function monitorFrames(){
 const frame=video.getVideoPlaybackQuality?.().totalVideoFrames||video.currentTime
 if(frame!==frameTime&&video.readyState>=2){frameTime=frame;lastFrame=performance.now()}
 const stale=full&&performance.now()-lastChange>12000&&!memory.finished()||performance.now()-lastFrame>8000||stream?.getVideoTracks()[0]?.muted
 if(stale&&!notice.hidden)return
 if(stale){notice.hidden=false;notice.textContent='No fresh action detected. Check the spectator window or reconnect your phone.'}
 else if(notice.textContent.startsWith('No fresh'))notice.hidden=true
}
syncLineup()
offerRecovery()
if(!embedded&&location.hash==='#recaps'){
 const cards=$('recaps')
 if(cards.hidden)$('info').textContent='No TV recaps yet. Complete a broadcast to save one here.'
 else{cards.open=true;cards.scrollIntoView()}
}
if(embedded&&!navigator.mediaDevices?.getDisplayMedia){
 $('start').disabled=true
 $('info').textContent='Window sharing is unavailable here. Use desktop Chrome on HTTPS or localhost with the spectator window on the same computer.'
}
}
if(document.querySelector('#screen'))mountTV(document)

window.openMatchTV=function(match){
 const panel=document.createElement('dialog')
 panel.className='matchTV'
 panel.setAttribute('aria-labelledby','tvTitle')
 panel.innerHTML=`
 <div class=head><h2 id=tvTitle>Match commentary</h2><strong id=status>Standby</strong></div>
 <div class=tvBody>
  <small id=fixture></small><h3 id=sides></h3>
  <ol id=steps><li>1 · Share</li><li>2 · Preview</li><li>3 · On air</li></ol>
  <section id=welcome>
   <h3>Open your spectator view</h3>
   <p>Join this Play Local room as a spectator in Mini Militia Classic. Use the Mac game window or mirror a spectator phone to this computer.</p>
   <p>Choose <em>Window</em> in the share picker, then select the game or mirror. Keep your other windows private.</p>
  </section>
  <div id=screen><video muted autoplay playsinline hidden></video><div id=zone hidden></div></div>
  <div id=tools hidden>
   <p id=liveHelp></p>
   <div class=tvBtns><button id=begin class=accent>Start commentary</button><button id=reset>Reset box</button></div>
   <details><summary>Text detected</summary><pre id=raw>Waiting for commentary to start…</pre></details>
  </div>
  <div id=desk>
   <div class=tvBtns><label for=styleSelect>Style</label><select id=styleSelect><option value=0>Gully</option><option value=1>IPL</option><option value=2>Chill</option></select><button id=voice aria-pressed=true>Voice on</button></div>
   <details><summary>Voice & speed</summary><div id=voicePanel></div></details>
  </div>
  <div class=tvBtns><button id=start class=accent>Share game window</button><button hidden id=stop>Stop sharing</button></div>
  <p id=info role=status>Processed on this device. No microphone, recording or upload.</p>
  <div class=liveCalls>
   <small id=total>0 calls</small><div id=story aria-live=polite></div>
   <ol id=log></ol><div id=stats></div>
  </div>
  <p class=betaNote>Beta · Icon-only events and unclear text may be missed. TV awards use detected events only. Last 20 recaps stay on this device.</p>
  <button id=returnMatch>Back to teams</button>

 </div>`
 document.body.append(panel)
 try{
  mountTV(panel,match)
  panel.dataset.step='1'
  panel.querySelector('li').setAttribute('aria-current','step')
  panel.showModal()
 }catch(e){panel.remove();throw e}
}

// Match memory is local and independent of the draft roster and lobby awards.
function tvAwards(round){
 const awards=[]
 function top(title,rows,unit,min=1){
  const value=Math.max(...rows.map(r=>r[1]))
  if(value<min)return
  const winners=rows.filter(r=>r[1]===value)
  awards.push([title,winners.length>2?winners.length+' tied':winners.map(r=>r[0]).join(' & '),value+' '+(unit==='flags'&&value===1?'flag':unit)])
 }
 for(const [title,key,unit,min] of [
  ['One Man Army','kills','K',1],['Unstoppable','best','streak',2],['Hisab Barabar','revenge','revenge',1],
  ['Jhanda Chor','flags','flags',1],['Udta Teer','self','self KO',1],['Respawn Maharaj','deaths','D',1]
 ])top(title,round.players.map(p=>[p.name,p[key]]),unit,min)
 top('Personal Dushmani',round.duels.map(d=>[d.a+' → '+d.b,d.n]),'K',2)
 return awards
}
// Retain highlights, never a frame-by-frame timeline. Scores are Blue first.
function scoreRun(){
 let previous,leader=0
 const behind=[0,0],out={},largest={Blue:0,Orange:0}
 function observe(a,b,seconds){
  if(![a,b].every(n=>Number.isInteger(n)&&n>=0&&n<=99))return
  if(previous&&(a<previous[0]||b<previous[1]||a+b===previous[0]+previous[1]))return
  largest.Blue=Math.max(largest.Blue,b-a)
  largest.Orange=Math.max(largest.Orange,a-b)
  const side=Math.sign(a-b),gap=Math.abs(a-b)
  const i=side>0?0:1
  const team=side>0?'Blue':'Orange'
  const at=a+'–'+b
  const late=seconds>=0&&seconds<=30
  let change
  if(side){
   if(leader&&leader!==side){
    out.turn=team+' took the lead at '+at+(late?' with '+seconds+'s left':'')
    if(behind[i]>=(out.gap||0)){
     out.gap=behind[i]
     out.comeback=team+' came from '+behind[i]+' down to lead '+at
    }
    change={team,late,gap:behind[i]}
   }else if(previous&&late&&previous[0]===previous[1]){
    out.turn=team+' broke the tie at '+at+' with '+seconds+'s left'
    change={team,late,gap:0}
   }
   behind[i]=0
   behind[1-i]=Math.max(behind[1-i],gap)
   leader=side
  }else if(leader){
   const chasing=leader>0?1:0
   if(behind[chasing]>=2&&behind[chasing]>(out.gap||0)){
    out.gap=behind[chasing]
    out.comeback=(chasing?'Orange':'Blue')+' erased a '+out.gap+'-flag deficit at '+at
   }
  }
  previous=[a,b]
  return change
 }
 return {observe,out,save:()=>({previous,leader,behind,largest,out}),restore(data){
  previous=data.previous;leader=data.leader;Object.assign(behind,data.behind);Object.assign(largest,data.largest);Object.assign(out,data.out)
 },deficit:team=>largest[team]}
}
function matchStory(r){
 const s=r.highlights||{},lines=[]
 const add=(label,value)=>{if(typeof value==='string'&&value)lines.push([label,value])}
 add('First kill seen',s.open)
 add('Streak breaker',s.shutdown)
 add('Turning point',s.turn)
 add('Comeback',s.comeback)
 const weapons=new Map(),pairs=new Map()
 for(const p of r.players)for(const [w,n] of p.weapons||[])weapons.set(w,(weapons.get(w)||0)+n)
 for(const {a,b,n} of r.duels){
  if(!careers.named(a)||!careers.named(b))continue
  const names=[a,b].sort(),key=JSON.stringify(names)
  if(!pairs.has(key))pairs.set(key,{names,score:[0,0]})
  pairs.get(key).score[Number(a!==names[0])]+=n
 }
 const duels=[...pairs.values()].map(({names,score})=>[names[0]+' '+score.join('–')+' '+names[1],score[0]+score[1]])
 const top=(label,values,min,unit)=>{
  const n=Math.max(...values.map(x=>x[1]))
  if(n<min)return
  const tied=values.filter(x=>x[1]===n)
  add(label,(tied.length>1?tied.length+' tied':tied[0][0])+(unit?' · '+n+' '+unit:''))
 }
 top('Biggest rivalry',duels,2,'')
 top('Deadliest weapon',[...weapons],1,'K')
 top('Longest streak',r.players.map(p=>[p.name,p.best||0]),2,'K')
 return lines
}
function tvMemory($,embedded,map,compare,temporary=false){
 const key='militiaTV.rounds.v1'
 function read(){
  if(temporary)return []
  try{
   const list=JSON.parse(localStorage.getItem(key)||'[]')
   return list.filter(r=>r&&Array.isArray(r.players)&&Array.isArray(r.duels)&&!r.demo).slice(0,20)
  }catch{return []}
 }
 const box=document.createElement('details')
 box.className='tvRecap'
 if(!embedded)box.id='recaps'
 box.innerHTML='<summary>Match stories &amp; rivalries</summary><div class="cardBody"><small></small><h3></h3><div class="matchStory"></div><div class="honours"></div><p></p><details class="armory"><summary>Weapon breakdown</summary><pre></pre></details><div class="cardTools"><button>Share card</button><button>Save PNG</button><button>Older</button><button>Newer</button></div><small role="status"></small><details class="memoryTools"><summary>Manage saved cards</summary><button class="forget">Clear TV memory</button></details></div>'
 if(embedded)$('returnMatch').before(box)
 else $('stats').parentNode.after(box)
 const el=s=>box.querySelector(s)
 const [share,save,older,newer,forget]=box.querySelectorAll('button')
 try{share.hidden=!navigator.canShare?.({files:[new File([''],'match.png',{type:'image/png'})]})}catch{share.hidden=true}
 let run,scores,round,history=read(),items=history,current,index=0,awards,note='',last=new Map(),used=new Set()
 function reset(){
  note='';history=read();items=history;last.clear();used.clear()
  run=new Map();scores=scoreRun()
  let at=Date.now()
  // Recaps expire sooner than the career deduplication window.
  const ids=temporary?null:careers.read(careers.key,null)?.ids
  while(history.some(r=>r.at===at)||Array.isArray(ids)&&ids.includes(at))at++
  round={at,highlights:scores.out,map,players:[],duels:[],result:'',done:false}
  box.open=false;render(0)
 }
 function person(name){
  let p=round.players.find(p=>p.name===name)
  if(!p){p={name,kills:0,deaths:0,self:0,revenge:0,flags:0,best:0,streak:0};round.players.push(p)}
  return p
 }
 function event(kind,a,b,demo,weapon,verified=true){
  if(round.done||!['kill','flag','self'].includes(kind))return
  const p=person(a)
  p.verified=(p.verified??true)&&verified
  if(kind==='flag'){p.flags++;return}
  if(kind==='self'){p.streak=0;p.deaths++;p.self++;last.delete(a);return}
  const victim=person(b)
  victim.verified=(victim.verified??true)&&verified
  if(weapon)careers.add(p.weapons??=[],weapon,1)
  if(verified){
   scores.out.open??=a+' → '+b+(weapon?' · '+weapon:'')
   if(victim.streak>=3&&victim.streak>(scores.out.broken||0)){
    scores.out.broken=victim.streak
    scores.out.shutdown=a+' ended '+b+'’s '+victim.streak+'-kill run'
   }
  }
  victim.deaths++;victim.streak=0;p.kills++;p.best=Math.max(p.best,++p.streak)
  if(last.get(a)===b)p.revenge++
  last.delete(a);last.set(b,a)
  // First-person and anonymous names cannot identify a person across sessions.
  if([a,b].some(n=>/^(you|noobie(?:-[a-f0-9]{4})?|player|guest|unknown)$/i.test(n)))return
  let duel=round.duels.find(d=>d.a===a&&d.b===b)
  if(!duel){duel={a,b,n:0};round.duels.push(duel)}
  duel.n++
  if(demo||!verified)return
  const key=JSON.stringify([a,b])
  run.delete(JSON.stringify([b,a]))
  const n=(run.get(key)||0)+1
  run.set(key,n)
  if(n===3||n===5)return {run:n}
  if(used.has(a)||duel.n>1)return
  const wins=(x,y)=>history.filter(r=>r.complete&&r.players.some(p=>p.name===x&&p.verified)).reduce((n,r)=>n+(r.duels.find(d=>d.a===x&&d.b===y)?.n||0),0)
  const forward=wins(a,b),back=wins(b,a)
  if(Math.max(forward,back)<2)return
  used.add(a)
  return {reverse:back>forward,n:Math.max(forward,back)}
 }
 function reconcile(rows,final,roster=[]){
  if(round.done||rows.length<2)return
  for(const r of rows){
   if(!careers.named(r.name)||rows.filter(other=>careers.id(other.name)===careers.id(r.name)).length!==1)continue
   let p=round.players.find(x=>careers.id(x.name)===careers.id(r.name))
   if(!p&&final&&roster.includes(r.name)&&(r.kills||r.deaths)){
    p=person(r.name);p.verified=true
   }
   if(p)p.board={kills:r.kills,deaths:r.deaths,final}
  }
 }
 function finish(result,demo=false){
  if(round.done||(!round.players.length&&!result))return
  round.done=true;round.result=result||'Partial session';round.demo=demo
  note=''
  round.complete=!!result&&!demo
  for(const p of round.players){
   if(!p.board)continue
   if(p.board.final)compare?.(p,p.board)
   if(p.board.final&&(p.board.kills<p.kills||p.board.deaths<p.deaths))p.verified=false
   if(p.board.kills>p.kills||p.board.deaths>p.deaths)round.corrected=true
   p.kills=Math.max(p.kills,p.board.kills)
   p.deaths=Math.max(p.deaths,p.board.deaths)
  }
  if(!demo&&!temporary){
   try{careers.checkpoint()}catch{}
   history=[round,...read().filter(r=>r.at!==round.at)].slice(0,20)
   try{
    const existing=JSON.parse(localStorage.getItem(key)??'[]')
    if(!Array.isArray(existing)||existing.some(r=>!Array.isArray(r?.players)||!Array.isArray(r.duels)))throw Error('Invalid recaps')
    const before=localStorage.getItem(careers.key)
    careers.commit(round)
    try{localStorage.setItem(key,JSON.stringify(history))}
    catch(error){
     // A full store must not award a match whose recap was never saved.
     if(before===null)localStorage.removeItem(careers.key)
     else if(localStorage.getItem(careers.key)!==before)localStorage.setItem(careers.key,before)
     throw error
    }
   }catch{
    note='Match save failed. Save the PNG before leaving and check storage or recovery.'
   }
  }
  items=temporary?[round]:demo?[round,...history]:history
  render(0);box.open=true
  return round
 }
 function render(i){
  index=i;current=items[i];box.hidden=!current
  if(!current)return
  awards=tvAwards(current)
  const ranked=current.players.filter(p=>careers.named(p.name)&&p.verified&&p.kills).sort((a,b)=>(b.kills-b.deaths)-(a.kills-a.deaths))
  if(current.complete&&ranked.length&&(!ranked[1]||ranked[0].kills-ranked[0].deaths>ranked[1].kills-ranked[1].deaths)){
   const m=ranked[0]
   awards.unshift(['MVP · net kills',m.name,m.kills+' K / '+m.deaths+' D'])
  }
  el('small').textContent=(current.demo?'PRACTICE':temporary?'OPEN · UNSAVED':'MILITIA TV')+'  /  '+new Date(current.at).toLocaleString()
  el('h3').textContent=current.result
  const story=el('.matchStory'),lines=matchStory(current)
  story.hidden=!lines.length
  story.replaceChildren(...lines.map(([label,text])=>{
   const line=document.createElement('div'),title=document.createElement('strong')
   title.textContent=label
   line.append(title,document.createTextNode(text))
   return line
  }))
  // Keep individual numbers behind one disclosure, including on older cards.
  const breakdown=el('.armory')
  let sheet=el('.roundSheet')
  if(!sheet){
   sheet=document.createElement('details');sheet.className='roundSheet'
   breakdown.before(sheet)
  }
  sheet.open=false
  const players=current.players.filter(p=>careers.named(p.name)&&p.verified)
   .sort((a,b)=>b.kills-b.deaths-(a.kills-a.deaths)||b.kills-a.kills)
  sheet.hidden=!players.length
  const label=document.createElement('summary')
  label.textContent='Player stats · '+players.length
  const table=document.createElement('table')
  const flags=players.some(p=>p.flags)||/^Blue \d+ [–-] \d+ Orange$/.test(current.result)
  const row=table.createTHead().insertRow()
  for(const name of ['Player','Kills','Deaths',flags?'Flags':'Net']){
   const th=document.createElement('th');th.scope='col';th.textContent=name;row.append(th)
  }
  const body=table.createTBody()
  for(const p of players){
   const line=body.insertRow()
   for(const value of [p.name,p.kills,p.deaths,flags?p.flags||0:p.kills-p.deaths])line.insertCell().textContent=value
  }
  sheet.replaceChildren(label,table)
  breakdown.open=false
  breakdown.hidden=!current.players.some(p=>p.weapons?.length)
  breakdown.lastElementChild.textContent=current.players.filter(p=>p.weapons?.length).map(p=>p.name+' · '+p.weapons.map(([w,k])=>w+' × '+k).join(', ')).join('\n')
  el('.honours').replaceChildren(...awards.map(([title,name,value],j)=>{
   const row=document.createElement('div')
   for(const text of [title,name,value]){
    const span=document.createElement('span');span.textContent=text;row.append(span)
   }
   row.style.animationDelay=j*55+'ms';return row
  }))
  const honours=el('.honours')
  if(awards.length>2){
   const more=document.createElement('details'),summary=document.createElement('summary')
   summary.textContent='More awards ('+(awards.length-1)+')'
   more.append(summary,...Array.from(honours.children).slice(1))
   honours.append(more)
  }
  const pairs=current.duels.map(({a,b})=>{
   const total=(x,y)=>items.slice(i).filter(r=>r.demo===current.demo).reduce((sum,r)=>sum+(r.duels.find(d=>d.a===x&&d.b===y)?.n||0),0)
   return [a,b,total(a,b),total(b,a)]
  }).sort((a,b)=>b[2]+b[3]-a[2]-a[3])
  const pair=pairs[0]
  const previousDuel=pair&&items.slice(i+1).some(r=>r.demo===current.demo&&r.duels.some(d=>
   d.a===pair[0]&&d.b===pair[1]||d.a===pair[1]&&d.b===pair[0]))
  el('p').textContent=previousDuel&&pair[2]+pair[3]>1?'Rivalry · '+pair[0]+'  '+pair[2]+'–'+pair[3]+'  '+pair[1]+' · through this session':''
  older.hidden=i>=items.length-1;newer.hidden=!i
  el('[role=status]').textContent=note||(current.corrected?'Scoreboard reconciled · ':'Detected events only · ')+'Last 20 sessions on this device'
  el('.memoryTools').hidden=!history.length
  el('.memoryTools').open=false
 }
 function png(){
  const c=document.createElement('canvas');c.width=1080;c.height=1350
  const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,1080,1350)
  g.addColorStop(0,'#4921a3');g.addColorStop(.42,'#191332');g.addColorStop(1,'#0b0c18')
  ctx.fillStyle=g;ctx.fillRect(0,0,1080,1350)
  function write(t,x,y,size,color='#fff',width=940){
   ctx.fillStyle=color;ctx.font='bold '+size+'px sans-serif';ctx.fillText(t,x,y,width)
  }
  write('MILITIA TV    /    '+(current.demo?'PRACTICE':'MATCH STORY'),64,90,36,'#70ffda')
  write(current.result,64,202,76)
  write([current.map,new Date(current.at).toLocaleString()].filter(Boolean).join('    /    '),64,263,31,'#d1c1ff')
  const moments=matchStory(current)
  if(moments.length){
   const highlights=awards.filter(([title])=>/MVP|Jhanda Chor|One Man Army/.test(title)&&!(title==='One Man Army'&&awards[0][0].startsWith('MVP'))).slice(0,2)
   const lines=[...highlights.map(([title,name,value])=>[title,name+' · '+value]),...moments]
   const step=Math.min(178,924/lines.length)
   lines.forEach(([label,text],j)=>{
    const y=320+step*j
    ctx.fillStyle=j===0?'#7038df':'#ffffff12';ctx.fillRect(64,y,952,step-10)
    write(label.toUpperCase(),92,y+35,24,'#77ffe1')
    write(text,92,y+step*.72,Math.min(50,step*.36),'white',890)
   })
  }else{
  awards.forEach(([title,name,value],j)=>{
   const y=308+j*(awards.length>7?109:122)
   ctx.fillStyle='#ffffff18';ctx.fillRect(64,y,952,awards.length>7?103:111)
   write(title.toUpperCase(),88,y+37,25,'#c5a6ff')
   write(name,88,y+88,43,'white',675);write(value,790,y+83,31,'#70ffda',204)
  })
  if(awards.length<6){
   const y=355+awards.length*122
   write('FEED TOTALS',64,y,28,'#70ffda')
   const sum=k=>current.players.reduce((n,p)=>n+p[k],0)
   write(sum('kills')+' kills    /    '+sum('flags')+' captures    /    '+sum('self')+' self KO',64,y+72,44)
   if(awards.length<4)write('GG, squad!',64,1060,110,'#a78bfa')
  }
  }
  if(!moments.length)write(el('p').textContent,64,1225,30,'#70ffda')
  write('Based on visible gameplay events • Militia TV Beta',64,1300,26,'#c5a6ff')
  return new Promise(resolve=>c.toBlob(resolve))
 }
 async function exportCard(send){
  try{
   const file=new File([await png()],'militia-match.png',{type:'image/png'})
   if(send&&navigator.canShare?.({files:[file]}))return await navigator.share({files:[file]})
   const link=document.createElement('a')
   link.href=URL.createObjectURL(file);link.download=file.name;link.click()
   setTimeout(()=>URL.revokeObjectURL(link.href),30000)
   el('[role=status]').textContent='PNG downloaded. Attach it in WhatsApp.'
  }catch(e){if(e.name!=='AbortError')el('[role=status]').textContent='Could not share. Try Save PNG.'}
 }
 share.onclick=()=>exportCard(true);save.onclick=()=>exportCard(false)
 older.onclick=()=>render(index+1);newer.onclick=()=>render(index-1)
 forget.onclick=()=>{
  if(temporary)return
  if(!confirm('Remove all saved TV cards and rivalries from this browser? Your roster and draft history stay intact.'))return
  try{careers.checkpoint(true);localStorage.removeItem(key);history=items=[];render(0)}catch{el('[role=status]').textContent='Cannot clear storage in this browser.'}
 }
 function teamMoment(s,seconds){
  if(round.done||!['flip','break','tie'].includes(s.change))return
  const h=round.highlights
  const at=seconds>0&&seconds<=30?' with '+seconds+'s left':''
  if(s.gap)h.turn=s.first+' took the lead by '+s.gap+at
  if(s.erased>=2&&s.erased>=(h.gap||0)){
   h.gap=s.erased
   h.comeback=s.recovered+' erased a '+s.erased+'-point deficit'+at
  }
 }
 return {save:()=>({round,scores:scores.save(),last:[...last],run:[...run],used:[...used]}),
 restore(data){
  scores.restore(data.scores);round={...data.round,highlights:scores.out}
  last=new Map(data.last);run=new Map(data.run);used=new Set(data.used)
 },addWeapon(name,gun){
  const p=round.players.find(p=>p.name===name)
  if(p?.kills&&!round.done)careers.add(p.weapons??=[],gun,1)
 },teamMoment,deficit:team=>scores.deficit(team),score:(a,b,t)=>!round.done&&scores.observe(a,b,t),event,finish,reset,reconcile,finished:()=>round.done}
}

// One transient lower third. Video and OCR both use the original video element.
function createBroadcast($,audible){
 const bar=document.createElement('div')
 bar.className='castBanner'
 bar.hidden=true
 bar.setAttribute('aria-hidden','true')
 bar.innerHTML='<div class=castMark><svg viewBox="0 0 24 24"><path/></svg></div><div class=castCopy><b></b><span></span></div><i></i>'
 $('screen').append(bar)
 const path=bar.querySelector('path'),title=bar.querySelector('b'),sub=bar.querySelector('span')
 const glyphs={
  flash:'M13 1 3 14h7l-1 9 12-14h-8z',
  flag:'M4 2h2v1h6l2 2h7v11h-8l-2-2H6v8H4z',
  time:'M9 1h6v2H9zM12 5a9 9 0 1 0 .01 0M11 8h2v5l3 2-1 2-4-3z',
  crown:'M2 5l5 4 5-7 5 7 5-4-3 12H5zm3 14h14v2H5z',
  rise:'M2 17l7-7 4 4 6-7h-5V4h9v9h-3V10l-7 8-4-4-5 5z',
  hit:'M10 1h4v4h-4zm0 18h4v4h-4zM1 10h4v4H1zm18 0h4v4h-4zM12 4a8 8 0 1 0 .01 0M12 6a6 6 0 1 1-.01 0M10 10h4v4h-4z'
 }
 const colors={Blue:'#65c0ff',Orange:'#ffa858',Green:'#6cf5ac',Purple:'#c8a0ff',Yellow:'#ffe36a'}
 const palette={flag:'#69efd2',time:'#ff8e82',crown:'#ffdc77',rise:'#64f4cf',hit:'#fd91ae',flash:'#bc9aff'}
 const panel=document.createElement('div')
 panel.className='castSettings'
 panel.innerHTML='<label><input type=checkbox checked>Highlight banners</label><label><input type=checkbox>Event sounds</label>'
 $('voicePanel').after(panel)
 const [graphics,sound]=panel.querySelectorAll('input')
 sound.checked=careers.read('miniRoster',{})?.sound!==false
 let context,bus,hideTimer,flushTimer,pending,shown=0,priority=0,lastTone=-Infinity
 function unlock(){
  if(!sound.checked||!audible()||!window.AudioContext)return
  try{
   if(!context){
    context=new AudioContext()
    bus=context.createGain()
    bus.gain.value=.032
    bus.connect(context.destination)
   }
   if(context.state==='suspended')context.resume().catch(()=>{})
  }catch{silence()}
 }
 function silence(){
  if(context){
   bus?.disconnect()
   context.close().catch(()=>{})
   context=bus=null
  }
 }
 function cue(icon,now){
  if(!audible()||!sound.checked||context?.state!=='running'||now-lastTone<2200&&icon!=='crown')return
  lastTone=now
  const notes={flash:[523,784],hit:[659,494],flag:[523,659,784],rise:[440,660,880],time:[440,440],crown:[523,659,784,1047]}
  try{
   notes[icon].forEach((freq,i)=>{
    const t=context.currentTime+i*.07,o=context.createOscillator(),g=context.createGain()
    o.frequency.value=freq
    g.gain.setValueAtTime(0,t)
    g.gain.linearRampToValueAtTime(1,t+.009)
    g.gain.exponentialRampToValueAtTime(.001,t+.12)
    o.connect(g);g.connect(bus);o.start(t);o.stop(t+.13)
   })
  }catch{silence()}
 }
 function reset(){
  clearTimeout(hideTimer);clearTimeout(flushTimer)
  pending=null;bar.hidden=true;priority=0;lastTone=-Infinity
 }
 function flush(){
  const [headline,caption,icon,rank,team]=pending
  pending=null
  const now=performance.now()
  if(!bar.hidden&&rank<priority&&now-shown<1400)return
  if(!bar.hidden&&rank===priority&&now-shown<850&&rank<6)return
  cue(icon,now)
  if(!graphics.checked)return
  clearTimeout(hideTimer)
  title.textContent=headline;sub.textContent=caption
  path.setAttribute('d',glyphs[icon])
  bar.style.setProperty('--cast-color',Object.hasOwn(colors,team)?colors[team]:palette[icon])
  const duration=icon==='crown'?4200:rank>=6?2500:2100
  bar.style.setProperty('--cast-duration',duration+'ms')
  bar.hidden=false;shown=now;priority=rank
  for(const animation of bar.getAnimations?.({subtree:true})||[]){animation.cancel();animation.play()}
  hideTimer=setTimeout(()=>{bar.hidden=true;priority=0},duration)
 }
 function show(item){
  if(!item||!graphics.checked&&!sound.checked)return
  if(!pending)flushTimer=setTimeout(flush,110)
  if(!pending||item[3]>=pending[3])pending=item
 }
 graphics.onchange=()=>{if(!graphics.checked)bar.hidden=true}
 sound.onchange=()=>sound.checked?unlock():silence()
 return {show,unlock,silence,reset,stop(){reset();silence()}}
}

// A private library belongs to this TV session only. Read one clip on demand.
function puckDirector(panel,report,signal){
 const button=document.createElement('button'),note=document.createElement('small')
 button.type='button'
 button.textContent='Use local Puck library'
 note.setAttribute('role','status')
 const box=panel.querySelector('.voiceBox')
 const filePicker=document.createElement('input')
 filePicker.type='file';filePicker.webkitdirectory=true;filePicker.hidden=true
 panel.append(button,note,filePicker)
 const link=window.open?puckLink(panel,signal,report):null
 let library,context,active,wake,queued,ended=false,last=-Infinity,first=true,previous
 const played=new Map(),phrases=new Map(),failed=new Set()
 const tail=r=>r.text.split(/[!?।]\s+/).at(-1)
 function stop(){
  link?.cancel()
  clearTimeout(wake);clearTimeout(active?.timeout)
  queued=null;ended=false;previous=null
  if(active?.source){active.source.onended=null;active.source.stop()}
  active=null
 }
 function reset(){stop();first=true}
 function detach(){
  stop();link?.hide();library=null;failed.clear()
  context?.close().catch(()=>{});context=null
  box.hidden=false;box.style.display=''
  button.textContent='Use local Puck library'
  note.textContent=''
 }
 signal.addEventListener('abort',detach,{once:true})
 function unlock(){
  if(!context||context.state==='closed')context=new AudioContext()
  if(context.state!=='running')context.resume().catch(()=>report('Puck unavailable · tap Test voice'))
 }
 async function attach(read,clip){
  const file=await read()
  if(file.size>4000000)throw Error()
  const {rows}=JSON.parse(await file.text())
  if(!Array.isArray(rows)||!rows.length||rows.length>2500)throw Error()
  const index=new Map(),ids=new Set()
  for(const row of rows){
   if(!/^p\d{4}$/.test(row.id)||row.file!=='clips/'+row.id+'.m4a'||ids.has(row.id)||
    !['both','ctf','tdm'].includes(row.mode)||typeof row.text!=='string'||typeof row.event!=='string')throw Error()
   ids.add(row.id)
   if(!index.has(row.event))index.set(row.event,[])
   index.get(row.event).push(row)
  }
  if(signal.aborted)return
  announcer.stop();reset()
  library={index,clip,rows}
  link?.show()
  box.hidden=true;box.style.display='none'
  button.textContent='Switch to device voice'
  note.textContent='Puck · '+rows.length+' local clips · Captions for unmatched plays'
  report('Puck ready · Test voice to preview')
 }
 async function load(open){
  button.disabled=true
  try{await open()}catch(e){
   if(e.name!=='AbortError')note.textContent='Choose the puck-library folder containing manifest.json and clips.'
  }finally{button.disabled=false}
 }
 button.onclick=()=>{
  if(library){detach();report('Device voice selected');return}
  unlock()
  if(!window.showDirectoryPicker)return filePicker.click()
  load(async()=>{
   const dir=await window.showDirectoryPicker({mode:'read'})
   const clips=await dir.getDirectoryHandle('clips')
   await attach(async()=>(await dir.getFileHandle('manifest.json')).getFile(),
    async row=>(await clips.getFileHandle(row.id+'.m4a')).getFile())
  })
 }
 filePicker.onchange=()=>load(async()=>{
  const files=new Map(Array.from(filePicker.files,f=>[f.webkitRelativePath.split('/').slice(1).join('/'),f]))
  filePicker.value=''
  await attach(()=>files.get('manifest.json'),row=>files.get(row.file))
 })
 function choose(job,now){
  for(const key of job.keys){
   const available=job.preview?library.rows:library.index.get(key)||[]
   const choices=available.filter(r=>{
    if(failed.has(r.id)||(!job.preview&&r.mode!=='both'&&r.mode!==job.mode))return false
    if(job.preview)return true
    return now-(phrases.get(tail(r))??-Infinity)>24000&&now-(played.get(r.text)??-Infinity)>90000&&now-(phrases.get(r.family)??-Infinity)>35000
   })
   if(choices.length){
    const fresh=choices.filter(r=>!played.has(r.text))
    const pool=fresh.length?fresh:choices
    return pool[Math.floor(Math.random()*pool.length)]
   }
  }
 }
 function finish(job){
  if(active!==job)return
  clearTimeout(job.timeout)
  active=null;last=performance.now()
  drain()
 }
 async function drain(){
  clearTimeout(wake)
  if(!library||active||!queued)return
  const now=performance.now(),job=queued
  if(job.ready>now){wake=setTimeout(drain,job.ready-now);return}
  queued=null
  if(now>job.until){if(job.meter)job.meter.expired++;return}
  const clip=choose(job,now)
  active=job
  if(job.personal&&context?.state==='running'&&job.until-now>1400){
   const playedLive=await link.play(job,context,()=>active===job,()=>finish(job))
   if(playedLive||active!==job)return
  }
  if(!clip||performance.now()>job.until)return finish(job)
  job.timeout=setTimeout(()=>{
   if(active!==job)return
   job.report('Puck file stalled · continuing with fresh plays')
   finish(job)
  },Math.min(2500,job.until-performance.now()))
  try{
   const file=await library.clip(clip)
   if(active!==job)return
   if(!file||file.size>500000)throw Error()
   const buffer=await context.decodeAudioData(await file.arrayBuffer())
   if(active!==job)return
   if(context.state!=='running'||buffer.duration>10||buffer.duration<.5)throw Error()
   clearTimeout(job.timeout)
   if(performance.now()>job.until||queued?.priority>job.priority||ended&&job.priority!==10&&!job.preview)return finish(job)
   const source=context.createBufferSource()
   job.source=source;source.buffer=buffer
   source.playbackRate.value=job.rate
   source.connect(context.destination)
   source.onended=()=>{if(active===job){job.report('Played · Puck');finish(job)}}
   source.start()
   if(!job.preview){
    phrases.set(tail(clip),performance.now())
    played.set(clip.text,performance.now())
    phrases.set(clip.family,performance.now())
   }
   job.report('Speaking · Puck')
  }catch{
   if(active!==job)return
   if(context?.state==='running')failed.add(clip.id)
   job.report('Puck unavailable · check folder or tap Test voice')
   finish(job)
  }
 }
 function cast(item){
  if(ended||!library)return
  const now=performance.now(),mode=item.ctf?'ctf':'tdm'
  const keys=[],late=item.seconds>0&&item.seconds<=30
  let priority=1,ttl=2400
  if(item.kind==='result'){
   ended=true;queued=null
   keys.push(item.outcome)
   if(item.outcome==='comeback-win')keys.push('win')
   priority=10;ttl=12000
  }else if(item.kind==='objective'||item.kind==='clock'){
   priority=item.kind==='objective'?8:7;ttl=3200
   if(queued?.priority>=7&&queued.priority<=priority)queued=null
   if(item.kind==='clock'){
    if(item.seconds===10||item.seconds===60){
     keys.push(item.seconds===10?'ten':'minute')
     ttl=950
    }
   }
   if(item.ctf){
    const [blue,orange]=item.pair||[]
    if(item.side)keys.push(item.side.toLowerCase()+'-capture')
    if(item.capture||item.side)keys.push('capture')
    if(late&&blue!=null)keys.push(blue===orange?'tied-late':blue<orange?'blue-trails-late':'orange-trails-late')
   }else if(item.margin!=null){
    if(!item.margin)keys.push(item.recoveredTie&&'comeback','equal')
    if(item.change==='flip')keys.push('lead-swap')
    if(item.margin===1)keys.push('one-behind')
    if(item.margin&&['break','flip'].includes(item.change))keys.push('lead')
    if(late&&item.margin)keys.push('trailing-late')
   }
  }else if(item.kind==='kill'&&item.facts){
   const f=item.facts
   priority=item.rank||1
   if(f.ended)keys.push('shutdown')
   if(f.streak===4)keys.push('four')
   if(f.combo===3)keys.push('triple')
   if(f.headshot)keys.push(first&&f.opening&&'first-headshot','headshot',item.style===0&&'headshot-joke')
   if(f.combo===2)keys.push('double',item.style===0&&'double-joke')
   if(f.revenge)keys.push('revenge')
   if(f.teamRun)keys.push('team-run')
   if(previous&&now-previous.at<5000&&now-previous.at>200&&previous.actor===item.victim&&
    previous.victim!==item.actor&&f.side!=null&&f.side===previous.enemy&&f.enemy===previous.side)keys.push('trade')
   if(f.recovery)keys.push('recovery')
   if(f.duel)keys.push('duel')
   if(f.gun)keys.push('weapon:'+f.gun)
   if(item.style===0&&f.gun==='PROXY NADE')keys.push('proxy-joke')
   if(item.style===0&&f.gun==='Punch')keys.push('punch-joke')
   if(first&&f.opening)keys.push('first')
   keys.push('kill',item.style===0&&'kill-joke')
   first=false;previous={actor:item.actor,victim:item.victim,side:f.side,enemy:f.enemy,at:now}
  }else if(item.opening)keys.push(mode+'-open')
  else if(item.self)keys.push(item.grenade&&'self-grenade','self')
  // Only a confirmed lineup in a real round can request speech.
  const personal=item.personal&&link?.select(item)
  if(!personal&&!keys.some(k=>library.index.has(k)))return
  if(queued&&queued.until>now&&queued.priority>priority)return
  if(active&&!active.source&&(priority>active.priority||priority===8&&active.priority===8)){
   link?.cancel();clearTimeout(active.timeout);active=null
  }
  const ready=Math.min(queued?.ready??Infinity,now+(priority===10?0:priority>=7?110:260))
  queued={keys,mode,personal,priority,until:now+ttl,ready,report:item.report,meter:item.meter,
   rate:item.style===2?1:late||priority>=4?1.06:1.015}
  drain()
 }
 return {get enabled(){return !!library},cast,stop,reset,unlock,
  idle:()=>!active&&!queued&&performance.now()-last>6500,
  preview(){
   if(active||queued)return
   unlock()
   queued={keys:['preview'],preview:true,ready:0,until:Infinity,report,rate:1}
   drain()
  }}
}

// A dedicated channel keeps the API key in the loopback lab. No saved consent.
function puckLink(panel,signal,report){
 const origin='http://127.0.0.1:4186'
 const control=document.createElement('button')
 control.type='button';control.hidden=true
 panel.append(control)
 let popup,port,timer,slots,current,sequence=0
 function standby(){
  control.textContent='Connect live Puck · optional'
 }
 standby()
 function close(){
  clearTimeout(timer)
  port?.postMessage({stop:true});port?.close()
  port=null;popup=null;slots=null;standby()
  current?.stop()
 }
 signal.addEventListener('abort',close,{once:true})
 window.addEventListener('pagehide',close,{signal})
 control.onclick=()=>{
  if(popup){close();return}
  popup=window.open(origin+'/connect.html','_blank','popup,width=510,height=630')
  if(!popup)return report('Allow the local lab popup to connect Puck')
  control.textContent='Waiting for approval · Cancel'
  timer=setTimeout(()=>{close();report('Local lab unavailable · cached Puck only')},60000)
 }
 function display(){
  if(!slots)return
  control.textContent='Live Puck · '+(Number(slots.highlight)+Number(slots.result))+' left · Disconnect'
 }
 window.addEventListener('message',e=>{
  if(!popup||e.source!==popup||e.origin!==origin||e.data!=='puck-ready'||port)return
  const pair=new MessageChannel()
  port=pair.port1
  port.onmessage=({data})=>{
   if(data.state==='off')return close()
   if(data.state==='ready'){
    clearTimeout(timer);slots=data.slots;display()
    report(slots.result||slots.highlight?'Live Puck connected':'Daily allocation used · cached Puck only')
   }else if(data.id===current?.id)current?.receive(data)
  }
  popup.postMessage('puck-link',origin,[pair.port2])
 },{signal})
 function select(item){
  if(!slots||popup?.closed){if(popup?.closed)close();return}
  const type=item.kind==='result'?'result':'highlight'
  if(!slots[type])return
  let text
  if(type==='result'&&item.outcome)text=item.hi
  else if(item.kind==='objective'&&item.scorer){
   const who=item.scorer
   const variants=item.seconds<=30?
    [who+' झंडा ले आए! आख़िरी पलों में क्या टाइमिंग है!', 'वक़्त कम था, लेकिन '+who+' ने झंडा पहुँचा दिया!']:
    [who+' झंडा लेकर घर पहुँच गए! ये हुई ना बात!', 'और ये झंडा पहुँचा दिया '+who+' ने! क्या खेला है!']
   text=item.style===2?who+' का फ़्लैग कैप्चर। बढ़िया खेला।':variants[Math.floor(Math.random()*variants.length)]
  }else if(item.kind==='kill'&&item.facts?.side&&item.facts.enemy){
   const f=item.facts
   if(f.ended||f.combo===3||f.streak===4){
    text=item.shortHi
    if(item.style===0)text+=f.ended?' चलो, किसी ने तो रोका!':f.combo===3?' भाई, थोड़ी साँस ले लो!':' अब पाँच पे नज़र है!'
   }
  }else if(item.kind==='objective'&&item.tdm&&item.recoveredTie)text=item.shortHi
  if(text&&text.length<=220&&!/[<>\x00-\x1f]/.test(text))return {type,text,energy:item.style}
 }
 function play(job,ctx,valid,finish){
  const data=job.personal
  if(!port||!slots?.[data.type]||current||popup.closed)return false
  slots[data.type]=false;display()
  return new Promise(resolve=>{
   const id=++sequence
   const limit=setTimeout(stop,Math.min(data.type==='result'?3800:1700,job.until-performance.now()-180))
   function stop(){
    clearTimeout(limit)
    port?.postMessage({cancel:true})
    current=null
    resolve(false)
   }
   function receive(part){
    if(!valid()||ctx.state!=='running'||performance.now()>job.until||
       !part.bytes||part.bytes.byteLength<24000||part.bytes.byteLength%2)return stop()
    // One complete line per source. Network stalls cannot split a sentence.
    const pcm=new DataView(part.bytes),n=pcm.byteLength/2
    const buffer=ctx.createBuffer(1,n,24000),samples=buffer.getChannelData(0)
    for(let i=0;i<n;i++)samples[i]=pcm.getInt16(i*2,true)/32768
    const node=ctx.createBufferSource()
    node.buffer=buffer;node.connect(ctx.destination)
    node.onended=()=>{if(valid()){job.report('Played · Puck live');finish()}}
    node.start()
    job.source=node
    clearTimeout(limit)
    current=null
    job.report('Speaking · Puck live')
    resolve(true)
   }
   current={id,receive,stop}
   port.postMessage({...data,id})
  })
 }
 return {select,play,cancel:()=>current?.stop(),show(){control.hidden=false},hide(){close();control.hidden=true}}
}
