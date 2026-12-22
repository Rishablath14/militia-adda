const {chromium}=require('playwright-core'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
;(async()=>{
 const b=await chromium.launch({channel:'chrome'})
 try{
 const root=pathToFileURL(process.cwd()+'/').href
 const errors=[]
 for(const mode of ['CTF','Normal']){
  const p=await b.newPage({offline:true})
  p.on('pageerror',e=>errors.push(e.message))
  await p.goto(root+'index.html')
  const names=await p.evaluate(mode=>{
   const r=JSON.parse(localStorage.miniRoster)
   const groups=[[],[]]
   r.players.forEach((v,i)=>{v.off=false;groups[i%2].push(v)})
   r.history=[{mode,confirmedAt:1,groups}]
   localStorage.miniRoster=JSON.stringify(r)
   return r.players.map(p=>p.name)
  },mode)
  await p.goto(root+'tv.html')
  await p.evaluate(()=>{
   const c=document.createElement('canvas');c.width=1280;c.height=720
   const ctx=c.getContext('2d')
   window.draw=text=>{
    ctx.fillStyle='#181825';ctx.fillRect(0,0,c.width,c.height)
    ctx.fillStyle='white';ctx.font='bold 38px Arial';ctx.fillText(text,45,640)
   }
   draw('')
   navigator.mediaDevices.getDisplayMedia=async()=>{setInterval(()=>ctx.fillRect(0,0,1,1),180);return c.captureStream(5)}
  })
  await p.click('#voice');await p.click('#start');await p.click('#begin')
  for(const [i,a] of names.entries()){
   const target=names[(i+1)%names.length]
   await p.evaluate(text=>draw(text),target+' was killed by '+a)
   try{await p.waitForFunction(label=>document.querySelector('#log li small')?.textContent.includes(label),a+' → '+target,{timeout:4000})}
   catch{errors.push([mode,a,target,await p.textContent('#raw')])}
  }
  await p.click('#stop')
  const result=await p.evaluate(()=>[document.querySelectorAll('#log li').length,JSON.parse(localStorage[careers.tv])[0].players])
  console.log(mode,names.length,result[0],errors)
  if(result[0]!==names.length||result[1].length!==names.length||result[1].some(x=>x.kills!==1||x.deaths!==1||!names.includes(x.name)))errors.push('Wrong stats')
  await p.close()
 }
 assert.deepEqual(errors,[])
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)})
