const assert=require('node:assert/strict')
const played=[]
let cancelled=0
const engine={
 speaking:false,getVoices:()=>[{localService:true,name:'Neel',lang:'hi-IN'}],
 speak(u){played.push(u);this.speaking=true},
 cancel(){cancelled++;this.speaking=false},addEventListener(){}
}
const voice=new Function('window','SpeechSynthesisUtterance',require('fs').readFileSync('speech.js','utf8')+';return announcer')({speechSynthesis:engine,SpeechSynthesisUtterance:true,addEventListener(){}},class{constructor(text){this.text=text}})
for(const [text,priority] of [['first',2],['second',2],['streak',2],['clock',1]])voice.speak(text,text,false,()=>{},priority)
assert.equal(cancelled,0)
assert.equal(played.length,1)
played[0].onend()
assert.equal(played[1].text,'streak')
voice.speak('last','last')
voice.stop()
played[1].onend()
assert.equal(played.length,2)
console.log('Burst playback and stop passed')
engine.getVoices=()=>['Neel','Lekha'].map(name=>({localService:true,name,lang:'hi-IN',voiceURI:name}))
voice.speak('पहला! जवाब!', 'first',false,()=>{},3,true,'जवाब!')
assert.equal(played.at(-1).text,'पहला! जवाब!')
assert.equal(played.at(-1).voice.name,'Neel')
const size=played.length
played.at(-1).onend()
voice.speak('पहला! जवाब!', 'first',false,()=>{},3,true,'जवाब!')
assert.equal(played.length,size)
voice.speak('दूसरा!', 'second',false,()=>{},3,true)
assert.equal(played.at(-1).voice.name,'Neel')
voice.stop()
console.log('Solo default and duplicate suppression passed')
global.localStorage={getItem:k=>k==='tvDuo'?'on':null}
const duoVoice=new Function('window','SpeechSynthesisUtterance',require('fs').readFileSync('speech.js','utf8')+';return announcer')({speechSynthesis:engine,SpeechSynthesisUtterance:true,addEventListener(){}},class{constructor(text){this.text=text}})
duoVoice.speak('पहला! जवाब!', 'first',false,()=>{},3,true,'जवाब!')
assert.equal(played.at(-1).text,'पहला!')
played.at(-1).onend()
assert.equal(played.at(-1).voice.name,'Lekha')
assert.equal(played.at(-1).text,'जवाब!')
played.at(-1).onend()
duoVoice.speak('दूसरा! जवाब!', 'second',false,()=>{},3,true,'जवाब!')
duoVoice.speak('किल!', 'kill',false,()=>{},2,true)
played.at(-1).onend()
assert.equal(played.at(-1).text,'किल!')
duoVoice.stop()
engine.getVoices=()=>[{localService:true,name:'Neel',lang:'hi-IN'}]
duoVoice.speak('पहला! जवाब!', 'first',false,()=>{},3,true,'जवाब!')
assert.equal(played.at(-1).text,'पहला! जवाब!')
console.log('Duo reply, new event priority and single voice fallback passed')

// A named choice must win even when upgrading a browser with Duo already on.
global.localStorage={getItem:k=>k==='tvDuo'?'on':JSON.stringify({id:'Neel|hi-IN',rate:1.05})}
engine.getVoices=()=>['Lekha','Neel'].map(name=>({localService:true,name,lang:'hi-IN',voiceURI:name}))
const upgraded=new Function('window','SpeechSynthesisUtterance',require('fs').readFileSync('speech.js','utf8')+';return announcer')({speechSynthesis:engine,SpeechSynthesisUtterance:true,addEventListener(){}},class{constructor(text){this.text=text}})
const start=played.length
for(const text of ['पहला! जवाब!','दूसरा!','पहला! जवाब!']){
 if(upgraded.speak(text,text,false,()=>{},3,true,'जवाब!'))played.at(-1).onend()
}
assert.deepEqual(played.slice(start).map(u=>[u.voice.name,u.text]),[['Neel','पहला! जवाब!'],['Neel','दूसरा!']])
engine.getVoices=()=>[{localService:true,name:'Lekha',voiceURI:'Lekha',lang:'hi-IN'}]
assert.equal(upgraded.speak('तीसरा!','third',false,()=>{},2,true),false)
assert.equal(played.length,start+2)
console.log('Saved Duo with Neel, interleaved repeats and unavailable Neel passed')
