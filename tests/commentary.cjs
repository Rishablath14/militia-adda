// Exercise the live parser and script selection without browser speech voices.
const assert=require('node:assert/strict')
const source=require('node:fs').readFileSync('tv/tv.js','utf8')
const part=(start,end)=>source.slice(source.indexOf(start),source.indexOf(end))
const calls=[]
let scanTime=0
const analyse=new Function('call','performance',`
 const memory={event(){},finish(){}},session='live',careerRows=[],style=0,profiles=new Map(),stats=new Map(),seen=new Map(),names=[],aliases=new Map()
 const announcer={name:n=>n},norm=n=>n.toLowerCase(),findName=()=>null
 let score='',visible=new Set(),clock=Infinity,ctfState={}
 ${part('function record(name)','function call(event')}
 ${part('function actor(value)','function progress(step)')}
 return analyse
`)((...args)=>calls.push(args),{now:()=>scanTime})
analyse('Nova killed Ace [GAS NADE]')
analyse('Nova killed Ace [GA5 NADE]')
assert.equal(calls.length,1)
assert.match(calls[0][0],/GAS NADE/)
assert.match(calls[0][2][0],/गैस/)
analyse('You were killed by Nova [gas grenade]')
assert.match(calls[1][2][0],/गैस/)
assert.notEqual(calls[0][2][0].replace('Ace','भाई'),calls[1][2][0])
analyse('Nova killed Ace [PROXY NADE]')
analyse('Nova killed Ace [FRAG NADE]')
assert.match(calls[2][2][0],/प्रॉक्सी/)
assert.match(calls[3][3],/Frag grenade/)
analyse('Ace killed Nova')
assert.match(calls[4][2][0],/ब्याज|हिसाब|जवाब/)
analyse('') // A later kill after the feed clears.
scanTime+=3000
analyse('Ace killed Nova with gas grenade')
assert.match(calls[5][0],/GAS NADE/)
console.log('Grenade recognition, rotation, deduplication and revenge passed')

// Exercise both chasers, score changes, draw, missed frames and round end.
const state={}
const clockCall=new Function('call','ctfState','confirmed',`
 ${part('const jokeHistory','function roast')}
 ${part('function clockCall','function analyse(text,')}
 return clockCall
`)((...args)=>calls.push(args),state,{mode:'CTF'})
for(const [points,side,hindi] of [[[0,1],'Blue','ब्लू'],[[3,2],'Orange','ऑरेंज'],[[0,3],'Blue','ब्लू']]){
 state.score=points
 for(const n of [60,30,10]){
  clockCall(n,n+1)
  const [,caption,voice]=calls.at(-1)
  for(const line of caption)assert.ok(line.includes(side),line)
  for(const line of voice)assert.ok(line.includes(hindi),line)
  if(n===10&&points[1]===3)assert.doesNotMatch(voice[0],/एक झंडा|एक चोरी/)
 }
}
for(const n of [60,30,10]){
 state.score=[2,2]
 clockCall(n-1,n+1)
 assert.match(calls.at(-1)[2][0],/बराबर|टाई/)
}
const before=calls.length
clockCall(29,30)
clockCall(26,32)
state.done=true
clockCall(10,11)
assert.equal(calls.length,before)
console.log('CTF chase, draw, missed clock ticks and full time passed')

let now=100000
const cache=new Map()
const loadPicker=()=>new Function('Date','sessionStorage',`
 ${part('const banter','function roast')}
 return {banter,pickJoke}
`)({now:()=>now},{getItem:k=>cache.get(k),setItem:(k,v)=>cache.set(k,v)})
const {banter,pickJoke}=loadPicker()
for(const [kind,pool] of Object.entries(banter)){
 const spoken=new Set()
 for(const _ of pool){
  spoken.add(pickJoke(kind,pool,null)[1])
  now+=1000
 }
 assert.equal(spoken.size,pool.length)
 assert.equal(loadPicker().pickJoke(kind,pool,null),null)
 now+=90000
 assert.ok(loadPicker().pickJoke(kind,pool,null))
}
console.log('Unique roast pools, same-tab cooldown and expiry passed')

const weapons=new Function(part('const arsenal','// A missed OCR')+';return {arsenal,killWeapon}')()
let serial=0
for(const [name,hi,family,...aliases] of weapons.arsenal){
 for(const spelling of [name,...aliases]){
  const line='Scout'+(++serial)+' killed Target ['+spelling+']'
  assert.equal(weapons.killWeapon(line),name)
  const before=calls.length
  analyse(line)
  assert.equal(calls.length,before+1,line)
  assert.ok(calls.at(-1)[0].endsWith(name))
  if(!['gas','frag','proxy'].includes(family))assert.ok(calls.at(-1)[2][0].includes(hi),line)
 }
}
for(const line of ['Tom killed himself [Rocket]','Tom killed Tom [Gas Nade]','Tom fell out of bounds','Tom self-eliminated']){
 analyse(line)
 assert.match(calls.at(-1)[0],/^Self elimination/)
}
analyse('Tom killed Scout [M14]')
assert.doesNotMatch(calls.at(-1)[2][0],/डबल/)
console.log(serial,'weapon spellings and self eliminations passed')

analyse('Alpha killed Bravo [M93BA] [HEADSHOT]')
assert.match(calls.at(-1)[2][0],/पट से हेडशॉट.*स्नाइपर/)
const after=calls.length
analyse('Alpha killed Bravo [M93BA]')
assert.equal(calls.length,after)
analyse('Headshot: Delta killed Echo [AK-47]')
assert.match(calls.at(-1)[2][0],/हेडशॉट/)
assert.doesNotMatch(calls.at(-1)[2][0],/पट से/)
analyse('Echo killed Headshot [M14]')
assert.doesNotMatch(calls.at(-1)[0],/· Headshot/)
console.log('Explicit headshot, cooldown and duplicate checks passed')
const personal=[]
const play=new Function('call',`
 const memory={event(){}},profiles=new Map([['Ace',{t:2,r:0}]]),style=0,session='live',careerRows=[]
 const stats=new Map(),seen=new Map(),names=[],aliases=new Map()
 const announcer={name:n=>n},norm=n=>n.toLowerCase(),findName=()=>null
 let score='',visible=new Set(),clock=Infinity,ctfState={}
 ${part('function record(name)','function call(event')}
 ${part('function actor(value)','function progress(step)')}
 return analyse
`)((...args)=>personal.push(args))
play('Nova killed Ace [M4]')
assert.match(personal[0][2][0],/लेजेंड/)
play('Echo killed Ace [M4]')
assert.doesNotMatch(personal[1][2][0],/लेजेंड/)
console.log('Personalised legend call and per-player limit passed')

// The feed can lose a weapon while fading, or reveal it after the first scan.
const prior=calls.length
analyse('Robin killed Fox [M14]')
analyse('Robin killed Fox')
analyse('Robin killed Fox [M14]')
assert.equal(calls.length,prior+1)
analyse('Tiger killed Bear')
analyse('Tiger killed Bear [MP5]')
assert.equal(calls.length,prior+2)
analyse('Tiger killed Bear [M4]')
assert.equal(calls.length,prior+3)
analyse('Blue 2 - 1 Orange')
analyse('Blue 1 - 1 Orange')
analyse('Blue 2 - 1 Orange')
assert.equal(calls.length,prior+4)
console.log('Changing OCR detail, distinct weapons and stale scores passed')
