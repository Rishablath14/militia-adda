const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
  for(const page of ['tv','index']){
   const p=await b.newPage({viewport:{width:375,height:810}})
   await p.addInitScript(()=>{
    localStorage.tvDuo='on'
    localStorage.militiaVoice=JSON.stringify({id:'Neel|hi-IN',rate:1.05})
    window.lines=[]
    window.names=['Lekha','Neel']
    window.speechSynthesis.getVoices=()=>names.map(name=>({name,voiceURI:name,lang:'hi-IN',localService:true}))
    window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
    window.speechSynthesis.speak=u=>{lines.push(u.voice.name);u.onend()}
   })
   await p.goto(pathToFileURL(process.cwd()+'/'+page+'.html').href)
   if(page==='index'){
    await p.click('#fast');await p.click('#startMatch');await p.click('.versus button')
    await p.click('#enableCommentary');await p.waitForSelector('.matchTV #voiceChoice',{state:'attached'})
   }
   const result=await p.evaluate(()=>{
    lines.length=0
    const menu=document.querySelector('#voiceChoice'),duo=document.querySelector('#tvDuo')
    const say=x=>announcer.speak(x,x,false,()=>{},3,true,'जवाब!')
    for(const x of ['पहला! जवाब!','दूसरा!','पहला! जवाब!'])say(x)
    names=['Lekha']
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    say('तीसरा!')
    names=['Neel','Lekha']
    speechSynthesis.dispatchEvent(new Event('voiceschanged'))
    say('चौथा!')
    return [menu.value,duo.disabled,duo.checked,lines]
   })
   assert.deepEqual(result,['Neel|hi-IN',true,false,['Neel','Neel','Neel']])
   console.log(page,'solo selection and voice refresh passed')
  }
 }finally{await b.close()}
})()
