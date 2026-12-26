const assert=require('node:assert/strict'),fs=require('node:fs')
const src=fs.readFileSync('tv/tv.js','utf8')
const rows=['kill','triple','trade','headshot','orange-capture','blue-trails-late','orange-trails-late','tied-late','lead-swap','one-behind','equal','comeback-win','draw','ten','tdm-open','ctf-open','weapon:Sniper','kill'].map((event,i)=>{
 const id='p'+String(i).padStart(4,'0')
 return {id,event,text:id,family:event,mode:'both',file:'clips/'+id+'.m4a'}
})
let now=0,seq=0,playing,button
const queue=new Map(),played=[]
function schedule(fn,ms){queue.set(++seq,{fn,when:now+ms});return seq}
async function advance(ms){
 await new Promise(r=>setImmediate(r))
 const end=now+ms
 while(true){
  const pair=[...queue].sort((a,b)=>a[1].when-b[1].when)[0]
  if(!pair||pair[1].when>end)break
  queue.delete(pair[0]);now=pair[1].when
  pair[1].fn()
  await new Promise(r=>setImmediate(r))
 }
 now=end
}
const panel={querySelector:()=>({style:{}}),append:b=>button=b}
let stalled=false
const folder={getDirectoryHandle:()=>folder,getFileHandle:name=>({getFile:()=>stalled?new Promise(()=>{}):({
 size:2000,text:()=>JSON.stringify({rows}),arrayBuffer:()=>rows.find(r=>r.file==='clips/'+name)
})})}
class Context{
 state='running'
 decodeAudioData(row){return {...row,duration:2}}
 createBufferSource(){
  return {playbackRate:{},start(){
   if(playing)played.push('overlap')
   playing=this
   played.push(this.buffer.event)
   this.timer=schedule(()=>{playing=null;this.onended?.()},2000)
  },stop(){queue.delete(this.timer);playing=null},connect(){}}
 }
}
const puck=new Function('document','window','performance','setTimeout','clearTimeout','AudioContext','announcer',
 src.slice(src.indexOf('function puckDirector('))+';return puckDirector')(
 {createElement:()=>({setAttribute(){}})},{showDirectoryPicker:()=>folder},{now:()=>now},schedule,id=>queue.delete(id),Context,{stop(){}})
const d=puck(panel,()=>{},new AbortController().signal)
function cast(kind,extra={}){d.cast({kind,style:0,report(){},...extra})}
;(async()=>{
 button.onclick()
 await new Promise(r=>setImmediate(r))
 assert(d.enabled)
 for(const ctf of [true,false]){
  d.reset()
  cast('minor',{ctf,opening:true})
  await advance(2500)
  assert.equal(played.at(-1),ctf?'ctf-open':'tdm-open')
  cast('kill',{ctf,rank:5,facts:{combo:3}})
  await advance(400)
  cast('kill',{ctf,facts:{}})
  cast('objective',ctf?{ctf,side:'Orange'}:{change:'flip',margin:1})
  await advance(4200)
  assert.deepEqual(played.slice(-2),['triple',ctf?'orange-capture':'lead-swap'])
  cast('clock',{ctf,seconds:10})
  await advance(300)
  cast('kill',{ctf,facts:{gun:'Sniper'}})
  cast('result',{ctf,outcome:ctf?'comeback-win':'draw'})
  cast('result',{ctf,outcome:'draw'})
  await advance(5000)
  assert.deepEqual(played.slice(-2),['ten',ctf?'comeback-win':'draw'])
  await advance(95000)
 }
 d.reset()
 for(const pair of [[2,3],[4,3],[4,4]]){
  cast('clock',{ctf:true,pair,seconds:30})
  await advance(2500)
 }
 assert.deepEqual(played.slice(-3),['blue-trails-late','orange-trails-late','tied-late'])
 cast('kill',{facts:{side:'Blue',enemy:'Orange',gun:'Sniper'},actor:'Nova',victim:'Ace'})
 await advance(900)
 cast('kill',{facts:{side:'Orange',enemy:'Blue'},actor:'Ghost',victim:'Nova'})
 await advance(4400)
 assert.deepEqual(played.slice(-2),['weapon:Sniper','trade'])
 const n=played.length
 for(let i=0;i<3;i++){cast('kill',{facts:{}});await advance(3000)}
 assert.equal(played.length,n+1)
 cast('kill',{facts:{headshot:true}})
 d.stop()
 await advance(3000)
 assert.equal(played.length,n+1)
 stalled=true
 cast('kill',{facts:{headshot:true}})
 await advance(3000)
 stalled=false
 cast('result',{outcome:'draw'})
 await advance(3000)
 assert.equal(played.at(-1),'draw')
 assert.equal(played.length,n+2)
 assert(!played.includes('overlap'))
 console.log('Puck CTF/TDM priority, trades, clock, endings, no overlaps, phrase cooldown and stop passed')
})().catch(e=>{console.error(e);process.exitCode=1})
