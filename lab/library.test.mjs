import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import {catalog,batches} from './catalog.mjs'
import {day,claim,block,snapshot,guarded} from './quota.mjs'
import {tick,build} from './library.mjs'
import {createHash} from 'node:crypto'
const now=Date.parse('2026-12-26T09:00:00Z')
function temp(t){
 const dir=fs.mkdtempSync(os.tmpdir()+'/puck-')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 return dir
}
function enable(dir){
 fs.writeFileSync(dir+'/enabled.json',JSON.stringify({start:day(now),until:now+86400000,version:createHash('sha256').update(JSON.stringify(catalog)).digest('hex')}))
}
test('all scripts are scheduled once',()=>{
 assert.deepEqual(batches.flat(),catalog)
 assert.ok(batches.every(b=>b.length>=15&&b.length<=25))
 assert.equal(new Set(catalog.filter(r=>r.category==='weapon').map(r=>r.event)).size,32)
 assert.equal(catalog.filter(r=>r.mode==='ctf').length,225)
 assert.equal(catalog.filter(r=>r.mode==='tdm').length,175)
})
test('Pacific reset, spacing, cap and quota rejection',t=>{
 const dir=temp(t)
 const reserve=(dir,time)=>!claim(dir,time,'voice',true,2000)
 assert.equal(day(Date.parse('2026-07-02T06:59Z')),'2026-07-01')
 assert.equal(day(Date.parse('2026-12-02T07:59Z')),'2026-12-01')
 for(let i=0;i<8;i++){
  assert.ok(reserve(dir,now+i*140000))
  assert.ok(!reserve(dir,now+i*140000+5000))
 }
 assert.ok(!reserve(dir,now+3600000))
 assert.ok(reserve(dir,now+86400000))
 block(dir,now+86400000)
 assert.ok(!reserve(dir,now+86500000))
})
test('pause, resume, avoid duplicate requests, stop on provider failure',async t=>{
 const dir=temp(t)
 let n=0
 const request=async file=>{if(++n===2)throw Error('HTTP 429');fs.writeFileSync(file,'damaged')}
 assert.equal(await tick(dir,request,now),'paused')
 enable(dir)
 assert.match(await tick(dir,request,now-86400000),/outside/)
 assert.deepEqual((await tick(dir,request,now)).review,['p0001'])
 await tick(dir,request,now+140000)
 await tick(dir,request,now+140000)
 await tick(dir,request,now+86400000)
 assert.equal(n,2)
 assert.deepEqual(build(dir).review,['p0001'])
})
test('manual and scheduled requests share a voice limit independent of scripts',async t=>{
 const dir=temp(t)
 const voice={model:'gemini-3.8-flash-lite-tts'}
 const text={model:'gemini-3.5-flash-lite'}
 let count=0
 const send=async()=>{count++}
 for(let i=0;i<8;i++)await guarded(voice,send,{dir,now:now+i*600000,batch:true})
 const at={dir,now:now+6000000}
 await assert.rejects(guarded(voice,send,{...at,batch:true}),/Library daily/)
 await guarded(voice,send,at)
 await guarded(voice,send,at)
 await assert.rejects(guarded(voice,send,at),/Daily voice/)
 assert.equal(count,10)
 await guarded(text,send,at)
 assert.equal(snapshot(dir,at.now).text.remaining,499)
 assert.equal(snapshot(dir,at.now).voice.remaining,0)
 assert.equal(snapshot(dir,at.now+86400000).voice.remaining,10)
})
test('minute rates, input size and failure stops',async t=>{
 const dir=temp(t)
 for(const [model,max] of [['text',15],['voice',3]]){
  for(let i=0;i<max;i++)assert.equal(claim(dir,now,model,false,100),'')
  assert.match(claim(dir,now,model,false,100),/Minute quota/)
  assert.equal(claim(dir,now+62000,model,false,100),'')
 }
 assert.match(claim(dir,now+62000,'voice',false,8999),/input budget/)
 await guarded({model:'gemini-3.8-flash-lite-tts'},async()=>({status:429}),{dir,now:now+130000})
 assert.equal(snapshot(dir,now+130000).voice.blocked,true)
 assert.equal(snapshot(dir,now+130000).text.blocked,false)
 assert.match(claim(dir,Date.parse('2026-12-27T07:59Z'),'text',false,100),/reset/)
})
test('legacy reservations count and damaged counters fail closed',t=>{
 const dir=temp(t),path=dir+'/usage/'+day(now)
 fs.mkdirSync(path,{recursive:true})
 fs.writeFileSync(path+'/0',String(now))
 assert.equal(snapshot(dir,now).voice.used,1)
 fs.writeFileSync(path+'/1','')
 assert.match(claim(dir,now+180000,'voice',false,2000),/paused/)
})
test('independent processes cannot share the last voice slot',async t=>{
 const {execFile}=await import('node:child_process')
 const {promisify}=await import('node:util')
 const dir=temp(t)
 for(let i=0;i<9;i++)assert.equal(claim(dir,now+i*70000,'voice',false,100),'')
 const at=now+720000
 const script="import {claim} from './lab/quota.mjs';console.log(claim(process.argv[1],Number(process.argv[2]),'voice',false,100)||'reserved')"
 const attempts=await Promise.all(Array.from({length:5},()=>promisify(execFile)(process.execPath,['--input-type=module','-e',script,dir,String(at)])))
 assert.equal(attempts.filter(a=>a.stdout.trim()==='reserved').length,1)
 assert.equal(snapshot(dir,at).voice.used,10)
})
