// Pairs are [player ID, player ID, together]. Rules sleep while either player sits out.
function respectsRules(groups,pairs,locks){
 const seats=new Map()
 groups.forEach((g,i)=>g.forEach(p=>seats.set(p.id,i)))
 return pairs.every(([a,b,same])=>!seats.has(a)||!seats.has(b)||(seats.get(a)===seats.get(b))===same)
  && Object.entries(locks).every(([id,i])=>seats.get(+id)===i)
}
function power(g){return g.reduce((s,p)=>s+p.t+1,0)}
function strength(g){return Math.round(power(g)*100/(3*g.length))}
function split(locks={},previous){
 const roster=playing(),k=state.teams,n=roster.length
 if(n<k)return null
 const lo=Math.floor(n/k),hi=Math.ceil(n/k)
 const active=new Set(roster.map(p=>p.id))
 const pairs=state.pairs.filter(([a,b])=>active.has(a)&&active.has(b))
 const linked=new Set([...pairs.flatMap(([a,b])=>[a,b]),...Object.keys(locks).map(Number)])
 const fixed=roster.filter(p=>linked.has(p.id))
 const free=roster.filter(p=>!linked.has(p.id))
 // Place locked players and connected pairs first. Backtrack when a colour is full.
 const degree=p=>pairs.filter(([a,b])=>a===p.id||b===p.id).length
 const reference=previous||state.history[0]
 const recent=(previous?[previous,...state.history]:state.history).slice(0,5).map(m=>{
  const index=new Map()
  m.groups.forEach((g,i)=>g.forEach(p=>index.set(p.name.toLowerCase(),i)))
  return index
 })
 const repeats=new Map(roster.map(p=>[p,recent.map(m=>m.get(p.name.toLowerCase()))]))
 function cost(g){
  const counts=[0,0,0,0],seen=recent.map(()=>new Map())
  let score=0
  for(const p of g){
   counts[p.r]++
   repeats.get(p).forEach((id,r)=>{
    if(id===undefined)return
    const count=seen[r].get(id)||0
    score+=count*(5-r)*.12
    seen[r].set(id,count+1)
   })
  }
  return score+(state.tiers?power(g)**2*3:0)+(state.roles?counts.reduce((s,v)=>s+v*v,0):0)
 }
 let best=null,min=Infinity,budget=30000
 function assess(groups,costs){
  let score=costs.reduce((s,c)=>s+c,0)
  if(recent[0]?.size===n&&reference.groups.length===k&&groups.every(g=>{
   const ids=g.map(p=>repeats.get(p)[0])
   return ids[0]!==undefined&&new Set(ids).size===1
  }))score+=8
  if(score<min){min=score;best=groups.map(g=>[...g])}
 }
 const cycles=Math.min(48,Math.ceil(700/n))
 for(let run=0;run<cycles&&budget>0;run++){
  const groups=Array.from({length:k},()=>[]),seats=new Map()
  shuffle(fixed).sort((a,b)=>Number(b.id in locks)-Number(a.id in locks)||degree(b)-degree(a))
  function place(pos){
   if(pos===fixed.length)return true
   if(--budget<0)return false
   const p=fixed[pos]
   for(const i of p.id in locks?[locks[p.id]]:shuffle(groups.map((_,i)=>i))){
    if(!groups[i]||groups[i].length>=hi)continue
    seats.set(p.id,i)
    if(pairs.every(([a,b,same])=>!seats.has(a)||!seats.has(b)||(seats.get(a)===seats.get(b))===same)){
     groups[i].push(p)
     const need=groups.reduce((s,g)=>s+Math.max(0,lo-g.length),0)
     if(need<=n-pos-1&&place(pos+1))return true
     groups[i].pop()
    }
    seats.delete(p.id)
   }
   return false
  }
  if(!place(0))break
  for(const p of shuffle(free)){
   const shortest=Math.min(...groups.map(g=>g.length))
   shuffle(groups.filter(g=>g.length===shortest))[0].push(p)
  }
  const costs=groups.map(cost)
  assess(groups,costs)
  for(let step=0;step<Math.min(n*8,160);step++){
   const a=Math.floor(Math.random()*k),b=Math.floor(Math.random()*k)
   if(a===b)continue
   const x=groups[a],y=groups[b],i=Math.floor(Math.random()*x.length),j=Math.floor(Math.random()*y.length)
   if(linked.has(x[i].id)||linked.has(y[j].id))continue
   ;[x[i],y[j]]=[y[j],x[i]]
   const u=cost(x),v=cost(y)
   if(u+v>costs[a]+costs[b])[x[i],y[j]]=[y[j],x[i]]
   else {costs[a]=u;costs[b]=v}
  }
  assess(groups,costs)
 }
 return best
}
