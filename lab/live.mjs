import {guarded,liveSlots} from './quota.mjs'

async function gemini(key,body,signal){
 return fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
  method:'POST',headers:{'x-goog-api-key':key,'content-type':'application/json'},
  body:JSON.stringify(body),signal,redirect:'error'
 })
}
export async function serveLive(req,res,secret,dir,stream=gemini){
 res.setHeader('Cache-Control','no-store')
 const reject=code=>{res.writeHead(code);res.end()}
 let raw=''
 for await(const part of req){
  raw+=part.toString('latin1')
  if(raw.length>2000)return reject(413)
 }
 let input
 try{input=JSON.parse(Buffer.from(raw,'latin1').toString())}catch{return reject(400)}
 const {type,text,energy}=input||{}
 const key=secret()
 if(!key)return reject(503)
 if(type==='slots'){
  res.setHeader('Content-Type','application/json')
  return res.end(JSON.stringify(liveSlots(dir)))
 }
 if(!['highlight','result'].includes(type)||typeof text!=='string'||!/[ऀ-ॿ]/u.test(text)||
    text.length>220||/[<>\x00-\x1f]/.test(text)||![0,1,2].includes(energy))return reject(400)
 const delivery=['Lively Delhi friends banter with a playful grin','Clear professional sports broadcast','Relaxed, amused and conversational'][energy]
 const style='Native Indian male Hinglish esports caster. '+delivery+'. '+(type==='result'?'Emphasize the result and finish warmly.':'Fast rising excitement on the play.')+' One connected call, clear names, no long pauses or sound effects.'
 const body={model:'gemini-3.8-flash-lite-tts',store:false,stream:true,
  input:[{type:'user_input',content:[{type:'text',text,annotations:[{type:'speech_metadata',style}]}]}],
  response_format:{type:'audio'},generation_config:{speech_config:[{voice:'Puck'}]}}
 const controller=new AbortController()
 res.on('close',()=>controller.abort())
 const signal=AbortSignal.any([controller.signal,AbortSignal.timeout(12000)])
 let upstream
 try{upstream=await guarded(body,()=>stream(key,body,signal),{dir,live:type})}
 catch(e){return reject(e.localQuota?429:503)}
 if(!upstream.ok)return reject(upstream.status===429?429:502)
 // Relay audio only. Never expose provider responses or project credentials.
 res.setHeader('Content-Type','application/octet-stream')
 // Keep partial audio private until Gemini confirms completion. A clean HTTP
 // close alone can also mean the upstream stopped midway through a sentence.
 const chunks=[]
 let pending='',bytes=0,complete=false
 for await(const chunk of upstream.body.pipeThrough(new TextDecoderStream())){
  const lines=(pending+chunk).split('\n')
  pending=lines.pop()
  if(pending.length>2000000)throw Error('Event limit')
  for(const line of lines){
   if(!line.startsWith('data:')||line.includes('[DONE]'))continue
   const event=JSON.parse(line.slice(5))
   if(event.event_type==='interaction.completed'){
    complete=!event.interaction?.status||event.interaction.status==='completed'
    continue
   }
   if(event.error||event.event_type==='error'||event.event_type==='interaction.failed')return reject(502)
   if(event.delta?.type!=='audio'||!event.delta.data)continue
   const pcm=Buffer.from(event.delta.data,'base64')
   bytes+=pcm.length
   if(bytes>960000)throw Error('Audio limit')
   chunks.push(pcm)
  }
 }
 if(!complete||!bytes||bytes%2)return reject(502)
 res.setHeader('Content-Length',bytes)
 res.end(Buffer.concat(chunks,bytes))
}
