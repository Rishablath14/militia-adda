import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
export const root=fileURLToPath(new URL('../private/puck-library',import.meta.url))
const pacific=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'})
export const day=t=>pacific.format(t)
const models={
 voice:{daily:10,minute:3,bytes:9000},
 text:{daily:500,minute:15,bytes:210000}
}
function folder(dir,now,model){
 return dir+(model==='voice'?'/usage/':'/text-usage/')+day(now)
}
function read(dir,now,model){
 const path=folder(dir,now,model)
 const names=fs.existsSync(path)?fs.readdirSync(path):[]
 let blocked=names.includes('blocked')
 const records=[]
 for(const name of names){
  if(name==='blocked')continue
  try{
   const value=JSON.parse(fs.readFileSync(path+'/'+name,'utf8'))
   // Numeric entries are reservations made by the original batch scheduler.
   const record=typeof value==='number'?{at:value,batch:true,bytes:9000}:value
   if(!Number.isSafeInteger(record.at)||record.at>now||day(record.at)!==day(now)||
    !Number.isSafeInteger(record.bytes)||record.bytes<=0||typeof record.batch!=='boolean')throw Error()
   records.push(record)
  }catch{blocked=true}
 }
 return {records,blocked,path}
}
export function status(dir=root,now=Date.now(),model='voice'){
 const {records,blocked}=read(dir,now,model)
 const {daily,minute}=models[model]
 const recent=records.filter(r=>now-r.at<61000)
 return {daily,minute,used:records.length,remaining:blocked?0:Math.max(0,daily-records.length),
  blocked,recent:recent.length,day:day(now)}
}
export function liveSlots(dir=root,now=Date.now()){
 const {records,blocked}=read(dir,now,'voice')
 const left=blocked?0:models.voice.daily-records.length
 const result=left>0&&!records.some(r=>r.live==='result')
 return {result,highlight:left>Number(result)&&!records.some(r=>r.live==='highlight')}
}
export function snapshot(dir=root,now=Date.now()){
 return {voice:status(dir,now),text:status(dir,now,'text')}
}
export function block(dir=root,now=Date.now(),model='voice'){
 const path=folder(dir,now,model)
 fs.mkdirSync(path,{recursive:true})
 fs.writeFileSync(path+'/blocked','quota')
}
// Claim the next numbered slot exclusively before sending. Failed attempts count.
// An incomplete or unreadable record prevents further calls for this model.
export function claim(dir,now,model,batch,bytes,live){
 const {daily,minute,bytes:budget}=models[model]
 const {records,blocked,path}=read(dir,now,model)
 if(blocked||records.length>=daily)return 'Daily '+model+' quota paused until Pacific midnight.'
 if(day(now+120000)!==day(now))return 'Waiting for the Pacific daily reset.'
 if(live&&(!['result','highlight'].includes(live)||model!=='voice'||!liveSlots(dir,now)[live]))return 'Live allocation reserved or spent.'
 if(batch&&records.filter(r=>r.batch).length>=8)return 'Library daily budget reached.'
 if(batch&&records.some(r=>r.batch&&now-r.at<125000))return 'A library batch may still be running.'
 const recent=records.filter(r=>now-r.at<61000)
 if(recent.length>=minute)return 'Minute quota reached. Wait a minute before trying again.'
 if(!Number.isSafeInteger(bytes)||bytes<=0||bytes>budget)return 'Request too large for the local budget.'
 if(recent.reduce((sum,r)=>sum+r.bytes,bytes)>budget)return 'Minute input budget reached. Try later.'
 fs.mkdirSync(path,{recursive:true})
 try{
  fs.writeFileSync(path+'/'+records.length,JSON.stringify({at:now,bytes,batch,live}),{flag:'wx'})
 }catch(e){if(e.code==='EEXIST')return 'Quota busy. Check usage again.';throw e}
 return ''
}
export async function guarded(body,send,{dir=root,now=Date.now(),batch=false,live}={}){
 const model=body.model==='gemini-3.8-flash-lite-tts'?'voice':body.model==='gemini-3.5-flash-lite'?'text':null
 if(!model)throw Error('Unknown Gemini model')
 const reason=claim(dir,now,model,batch,Buffer.byteLength(JSON.stringify(body))+64,live)
 if(reason)throw Object.assign(Error(reason),{localQuota:true})
 try{
  const result=await send()
  if(result?.status===429)block(dir,now,model)
  return result
 }catch(e){
  if(e.status===429||batch)block(dir,now,model)
  throw e
 }
}
