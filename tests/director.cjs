// Deterministic busy-room and missing speech callback tests, independent of installed voices.
const assert=require('node:assert/strict'),fs=require('node:fs')
const played=[],timers=new Map()
let now=0,seq=0,cancels=0
function later(fn,wait){timers.set(++seq,{fn,t:now+wait});return seq}
function advance(ms){
 const end=now+ms
 while(true){
  const pair=[...timers].sort((a,b)=>a[1].t-b[1].t)[0]
  if(!pair||pair[1].t>end)break
  timers.delete(pair[0]);now=pair[1].t;pair[1].fn()
 }
 now=end
}
const engine={getVoices:()=>['Lekha','Neel'].map(name=>({name,voiceURI:name,lang:'hi-IN',localService:true})),
 addEventListener(){},speak(u){played.push(u);u.onstart()},cancel(){cancels++}}
const a=new Function('window','SpeechSynthesisUtterance','setTimeout','clearTimeout','localStorage','performance',
 fs.readFileSync('speech.js','utf8')+';return announcer')(
 {speechSynthesis:engine,SpeechSynthesisUtterance:true,addEventListener(){}},class{constructor(text){this.text=text}},
 later,id=>timers.delete(id),{getItem:k=>k==='tvDuo'?'on':JSON.stringify({id:'Neel|hi-IN',rate:1})},{now:()=>now})
const cast=(kind,hi,info={})=>a.cast({kind,ctf:true,seconds:90,style:0,hi,en:hi,report(){},...info})
const kill=(who,rank=1)=>cast('kill',who+' ने कमाल किया!',{actor:who,who,shortHi:who+' का शॉट!',rank})
const end=()=>played.at(-1).onend()
kill('नोवा');advance(400)
assert.equal(played[0].rate,1.08)
kill('ब्लेज़');kill('रॉकेट');kill('पिक्सेल')
cast('objective','ऑरेंज का फ्लैग!',{seconds:30})
cast('clock','पुराना स्कोर',{seconds:30})
cast('objective','ब्लू की बराबरी!',{seconds:30,highlight:true})
for(const name of ['घोस्ट','ऐस','स्काई','इको'])kill(name)
advance(600)
assert.equal(played.length,1)
end()
assert.equal(played[1].text,'30 सेकंड बाकी! ब्लू की बराबरी!')
assert.equal(played[1].rate,1.18);assert(played[1].pitch>1)
end();advance(500)
assert.equal(played.length,2)
kill('नोवा');kill('ब्लेज़');advance(400)
assert.match(played.at(-1).text,/नोवा और ब्लेज़/)
kill('स्काई',5);kill('नोवा');advance(500);end()
assert.match(played.at(-1).text,/स्काई/)
cast('clock','दस सेकंड!',{seconds:10})
cast('result','ऑरेंज जीत गई!')
kill('नोवा');cast('result','दोबारा')
advance(1000);end()
assert.equal(played.at(-1).text,'ऑरेंज जीत गई!')
end();advance(4000);assert.equal(played.length,5)
assert.equal(cancels,0)
a.stop();kill('रॉकेट');a.stop();advance(3000);assert.equal(played.length,5)
kill('घोस्ट');advance(400)
cast('minor','बासी');advance(9200)
cast('objective','झंडा मिल गया!')
advance(1000)
assert.equal(played.at(-1).text,'झंडा मिल गया!')
assert.equal(cancels,3)
end()
assert(played.every(u=>u.voice.name==='Neel'))
assert.equal(timers.size,0)
console.log('Busy 4v4, clock + equaliser, grouped kills, priorities, expiry, final result, Neel and stall recovery passed')

// When Web Speech finishes silently, queued play must continue without
// waiting for the hard timeout. Brief idle reports must not cut a sentence.
for(const tdm of [false,true]){
 a.stop()
 engine.speaking=true;engine.pending=false;engine.paused=false
 kill('रॉकेट');advance(400)
 const lost=played.at(-1),oldEnd=lost.onend,baseline=played.length
 cast('objective','बढ़त मिल गई!',{tdm,ctf:!tdm,seconds:14})
 advance(900)
 assert.equal(played.length,baseline)
 engine.speaking=false;advance(230);engine.speaking=true;advance(550)
 assert.equal(played.length,baseline)
 engine.speaking=false;advance(850)
 assert.equal(played.length,baseline+1)
 assert.equal(played.at(-1).text,'बढ़त मिल गई!')
 oldEnd()
 assert.equal(played.length,baseline+1)
 end();assert.equal(timers.size,0)
}
console.log('CTF and TDM silent completion, transient idle and late callbacks passed')
for(const tdm of [true,false]){
 a.stop();engine.speaking=true
 cast('clock','30 सेकंड बाकी! स्कोर बराबर!',{tdm,ctf:!tdm,seconds:30})
 advance(200)
 cast('clock','10 सेकंड बाकी! ब्लू आगे!',{tdm,ctf:!tdm,seconds:10})
 advance(4200);end()
 assert.equal(played.at(-1).text,'6 सेकंड बाकी! ब्लू आगे!')
 end()
}
console.log('Delayed ten-second calls survive a long sentence with corrected time')
for(const tdm of [true,false]){
 a.stop();advance(7000)
 const baseline=played.length
 const bridge=()=>cast('minor','शांत अपडेट',{tdm,ctf:!tdm,bridge:true})
 assert(a.idle())
 bridge();advance(100)
 cast('kill','अगला शॉट!',{tdm,ctf:!tdm,who:'नोवा',actor:'Talon',rank:1})
 advance(450)
 assert.equal(played.at(-1).text,'अगला शॉट!')
 bridge();end();advance(6000);bridge();advance(1100)
 assert.equal(played.length,baseline+1)
 assert(a.idle());bridge();advance(400)
 assert.equal(played.at(-1).text,'शांत अपडेट')
 assert.equal(played.at(-1).rate,1)
 cast('result','फाइनल!',{tdm,ctf:!tdm})
 end();assert.equal(played.at(-1).text,'फाइनल!')
 end();advance(8000);bridge();advance(500)
 assert.equal(played.length,baseline+3)
}
console.log('Quiet calls yield to live play and stay silent after the result')
for(const ctf of [true,false]){
 a.stop()
 const trade=(actor,victim)=>cast('kill','किल!',{actor,who:actor,victim,rank:1,ctf,tdm:!ctf})
 const n=played.length
 trade('नोवा','रॉकेट');trade('ब्लेज़','नोवा');advance(400)
 assert.equal(played.length,n+1)
 assert.match(played.at(-1).text,/नोवा.*ब्लेज़.*रोक/)
 end();advance(4500)
 trade('नोवा','रॉकेट');trade('रॉकेट','नोवा');advance(400)
 assert.match(played.at(-1).text,/हिसाब बराबर/)
 end()
}
console.log('CTF and TDM grouped counter-kills passed')
// A repeat waiting behind a long line must not speak immediately on completion.
for(const ctf of [true,false]){
 a.stop();engine.speaking=true
 const n=played.length
 const score=()=>cast('objective','ब्लू ने बढ़त ले ली!',{ctf,tdm:!ctf})
 score();advance(300);advance(3400);score();advance(250);end();advance(500)
 assert.equal(played.length,n+1)
}
console.log('Long utterance repeat guard passed in both modes')

// Grouping keeps live events together. Only items past their deadline expire.
for(const tdm of [false,true]){
 a.stop()
 engine.speaking=true
 const meter={expired:0}
 cast('objective','पहला पॉइंट!',{tdm,ctf:!tdm,meter})
 advance(200)
 cast('kill','दूसरा!',{tdm,ctf:!tdm,actor:'Nova',rank:1,meter})
 advance(3800)
 end()
 assert.equal(meter.expired,1)
}
console.log('CTF and TDM speech expiry counters passed')
