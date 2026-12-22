const fs=require('node:fs'),assert=require('node:assert/strict')
const source=fs.readFileSync('tv/tv.js','utf8')
const tracker=new Function(source.slice(source.indexOf('function normalScores('),source.indexOf('function mountTV('))+';return normalScores')()
const colors=['Blue','Orange','Purple','Yellow','Green']
const group=(n,t)=>Array.from({length:n},(_,i)=>({name:'P'+t+'_'+i}))
const calls=[]
const teamCall=new Function('announcer','call',source.slice(source.indexOf('function teamCall('),source.indexOf('function showBoard('))+';return teamCall')({name:n=>n},(...args)=>calls.push(args))
const finish=new Function('announcer','call',`
 const memory={finish:()=>({players:[]}),finished:()=>false},session='live',style=0,openingTimer=null
 const pickJoke=(_,pool)=>pool[0],careers={},ctfState={}
 ${source.slice(source.indexOf('function closingStar('),source.indexOf('function analyse('))}
 return table=>{ctfState.done=false;finishMatch({table})}
`)({name:n=>n},(...args)=>calls.push(args))
let count=0
for(let k=2;k<=5;k++)for(let size=1;size<=32;size++)for(let extra=0;extra<k;extra++){
 const groups=Array.from({length:k},(_,i)=>group(size+(i<extra?1:0),i))
 const match={groups,mode:'Normal',confirmedAt:1}
 const rows=groups.flat().map(p=>({...p,kills:0,deaths:0,points:0}))
 const m=tracker(match,colors)
 assert(!tracker({...match,mode:'CTF'},colors))
 assert(!tracker({...match,confirmedAt:0},colors))
 assert(!m.observe(rows.slice(1),{},0))
 assert(!m.observe([...rows.slice(1),rows[1]],{},0))
 assert(!m.observe([{...rows[0],name:'Guest'},...rows.slice(1)],{},0))
 const score=(team,n)=>{
  const a=rows.find(x=>x.name===groups[team][0].name)
  const b=rows.find(x=>x.name===groups[team===0?k-1:0][0].name)
  a.kills+=n;a.points+=n;b.deaths+=n;b.points-=n
  return m.observe(rows.map(x=>({...x})).reverse(),{},100)
 }
 let s=score(0,2)
 assert.equal(s.first,'Blue')
 assert.equal(s.points[colors[k-1]],-2)
 assert(!score(0,0).change)
 s=score(k-1,2);assert.equal(s.change,'tie')
 assert.equal(s.leaders.length,k)
 s=score(k-1,1);assert.equal(s.change,'flip')
 assert.equal(s.erased,4)
 assert.equal(s.first,colors[k-1])
 assert(!m.recent(7200))
 const badges=tracker(match,colors)
 const raw=Object.fromEntries(colors.slice(0,k).map(x=>[x,0]))
 raw.Blue=4
 assert.equal(badges.observe([],raw,0).first,'Blue')
 raw[colors[k-1]]=5
 const comeback=badges.observe([],raw,500)
 assert.equal(comeback.change,'flip');assert.equal(comeback.erased,4)
 calls.length=0
 teamCall(comeback,23)
 teamCall(badges.recent(600),10,true)
 finish(badges.recent(800))
 assert.match(calls[0][3],/came back from 4 down/)
 assert.match(calls[1][3],/10 seconds left/)
 assert.match(calls[2][0],/^Full time/)
 assert.equal(calls[2][5].kind,'result')
 assert.match(calls[2][3],/Back from 4 points down/)
 for(const call of calls)assert(!call[3].includes('flag'))
 assert(!badges.observe(rows,{},750))
 count++
}
console.log(count,'balanced and uneven Normal layouts passed, 2–5 teams, 1–32 per team')
