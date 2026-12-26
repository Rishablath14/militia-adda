const button=document.getElementById('allow'),note=document.getElementById('status')
let channel,controller,allowed=false
function disconnect(){
 controller?.abort()
 channel?.postMessage({state:'off'})
 channel?.close()
 window.close()
}
window.addEventListener('pagehide',()=>{controller?.abort();channel?.postMessage({state:'off'})})
function receive(event){
 if(event.source!==window.opener||!window.opener||event.data!=='puck-link'||!event.ports[0])return
 if(!/^https:\/\//.test(event.origin)&&!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(event.origin))return
 window.removeEventListener('message',receive)
 channel=event.ports[0]
 const origin=event.origin
 document.getElementById('site').textContent='Request from '+origin
 button.disabled=false
 button.onclick=async()=>{
  if(allowed)return disconnect()
  button.disabled=true
  try{
   const slots=await post({type:'slots'}).then(r=>r.json())
   allowed=true
   channel.postMessage({state:'ready',slots})
   button.textContent='Disconnect'
   note.textContent=slots.result||slots.highlight?'Connected. Leave this window open.':'No live quota left today. Cached audio stays active.'
  }catch{note.textContent='Check your local lab key and try again.'}
  button.disabled=false
 }
 channel.onmessage=async({data})=>{
  if(data.stop)return disconnect()
  if(data.cancel){controller?.abort();controller=null;return}
  const {id,type,text,energy}=data
  if(!allowed||controller||!['highlight','result'].includes(type))return channel.postMessage({id,error:true})
  const task=controller=new AbortController()
  try{
   const res=await post({type,text,energy},task.signal)
   if(!res.ok)throw Error()
   const bytes=await res.arrayBuffer()
   if(!task.signal.aborted)channel.postMessage({id,bytes},[bytes])
  }catch{channel.postMessage({id,error:true})}
  finally{if(controller===task)controller=null}
 }
}
function post(data,signal){
 return fetch('/live',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),signal})
}
window.addEventListener('message',receive)
window.opener?.postMessage('puck-ready','*')
