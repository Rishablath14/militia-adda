import {studio} from './server.mjs'
import {liveSlots,claim} from './quota.mjs'
import fs from 'node:fs'
import os from 'node:os'
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
test('live voice protects the last slot for results',t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/live-slots-')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const now=Date.parse('2026-12-26T12:00Z')
 for(let i=0;i<9;i++)assert.equal(claim(dir,now+i*70000,'voice',false,100),'')
 assert.deepEqual(liveSlots(dir,now+700000),{result:true,highlight:false})
})
test('Puck relay uses one slot per type and ignores unauthorized traffic',async t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/live-slots-')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const sent=[]
 const server=studio(undefined,()=> 'fixture',dir,async(_,body)=>{
  sent.push(body)
  return new Response('data: {"delta":{"type":"audio","data":"AQI="}}\n\ndata: {"delta":{"type":"audio","data":"AwQ="}}\n\ndata: {"event_type":"interaction.completed"}\n\n')
 }).listen(0,'127.0.0.1')
 t.after(()=>server.close())
 await once(server,'listening')
 const url='http://127.0.0.1:'+server.address().port
 const call=(type,origin=url,text='नोवा का ट्रिपल किल!')=>fetch(url+'/live',{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify({type,text,energy:0})})
 assert.equal((await call('highlight','https://example.org')).status,403)
 assert.equal((await call('highlight',url,'<tag> अ')).status,400)
 for(const type of ['highlight','result']){
  assert.deepEqual([...new Uint8Array(await (await call(type)).arrayBuffer())],[1,2,3,4])
  assert.equal((await call(type)).status,429)
 }
 assert.equal(sent.length,2)
 assert.equal(sent[0].generation_config.speech_config[0].voice,'Puck')
 assert.equal(sent[0].store,false)
 assert.equal(sent[0].input[0].content[0].text,'नोवा का ट्रिपल किल!')
 assert.deepEqual(await (await call('slots')).json(),{result:false,highlight:false})
})
