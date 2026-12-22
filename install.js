;(()=>{
if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
 const sw=navigator.serviceWorker
 const badge=document.createElement('div')
 badge.id='offlineStatus'
 badge.setAttribute('role','status')
 badge.style.cssText='text-align:center;font:600 12px/1.5 system-ui;padding:3px 10px 6px;letter-spacing:.02em'
 ;(document.querySelector('.tabs')||document.querySelector('header')).after(badge)
 let registration,retry,delay=30000
 function show(state){
  clearTimeout(retry)
  if(registration?.waiting)state='update'
  const [text,color]={
   preparing:['Preparing offline access…','#ffd07a'],
   ready:['Offline ready','#72e7c3'],
   update:['Update ready · Close all app tabs after the match to apply','#92c5ff'],
   retry:['Offline setup incomplete · Will retry automatically','#ffd07a']
  }[state]
  badge.textContent='●  '+text
  badge.style.color=color
  badge.dataset.state=state
  if(state==='retry'){
   retry=setTimeout(connect,delay)
   delay=Math.min(delay*2,600000)
  }else if(state==='ready')delay=30000
 }
 function check(){
  if(registration?.waiting)return show('update')
  if(sw.controller)sw.controller.postMessage('offline-check')
  else if(registration&&!registration.installing&&!registration.active)show('retry')
 }
 function watch(){
  const worker=registration.installing
  if(!worker)return
  worker.addEventListener('statechange',()=>{
   if(worker.state==='installed'&&sw.controller)show('update')
   if(worker.state==='redundant'&&!sw.controller)show('retry')
   else if(worker.state==='redundant'||worker.state==='activated')check()
  })
 }
 async function connect(){
  clearTimeout(retry)
  try{
   const reg=await sw.register('./sw.js',{updateViaCache:'none'})
   if(reg!==registration){
    registration=reg
    reg.addEventListener('updatefound',watch)
    watch()
   }
   check()
   if(!reg.active&&!reg.installing&&!reg.waiting)show('retry')
  }catch{if(!sw.controller)show('retry')}
 }
 sw.addEventListener('message',e=>{
  if(e.source===sw.controller&&['preparing','ready','retry'].includes(e.data?.offlineState))show(e.data.offlineState)
 })
 sw.addEventListener('controllerchange',check)
 window.addEventListener('online',()=>{
  if(!registration?.active)return connect()
  check()
  if(!registration.installing&&!registration.waiting)registration.update().catch(()=>{})
 })
 window.addEventListener('pageshow',check)
 show('preparing')
 if(sw.controller)check()
 connect()
 const button=document.getElementById('install')
 if(button){
  window.addEventListener('beforeinstallprompt',event=>{
   event.preventDefault();button.hidden=false
   button.onclick=async()=>{button.hidden=true;await event.prompt()}
  })
 }
}
})()
