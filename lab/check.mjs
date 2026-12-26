import fs from 'node:fs'
import os from 'node:os'
import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {chromium} from 'playwright-core'
import {studio} from './server.mjs'

test('isolated script and voice comparison',async t=>{
 const dir=fs.mkdtempSync(os.tmpdir()+'/lab-budget-')
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}))
 const requests=[]
 let key=''
 const app=studio(async(_,body)=>{
  requests.push(body)
  if(requests.length===4)throw {status:429}
  if(typeof body.input==='string')return [{type:'text',text:'नोवा ने दो को निकाला!'}]
  const wav=Buffer.alloc(4844)
  wav.write('RIFF')
  wav.writeUInt32LE(4836,4)
  wav.write('WAVEfmt ',8)
  wav.writeUInt32LE(16,16)
  wav.writeUInt16LE(1,20)
  wav.writeUInt16LE(1,22)
  wav.writeUInt32LE(24000,24)
  wav.writeUInt32LE(48000,28)
  wav.writeUInt16LE(2,32)
  wav.writeUInt16LE(16,34)
  wav.write('data',36)
  wav.writeUInt32LE(4800,40)
  return [{type:'audio',data:wav.toString('base64')}]
 },()=>key,dir).listen(0,'127.0.0.1')
 t.after(()=>app.close())
 await once(app,'listening')
 const url='http://127.0.0.1:'+app.address().port
 assert.equal((await fetch(url+'/.env.lab')).status,403)
 assert.equal((await fetch(url+'/take',{method:'POST'})).status,403)
 const browser=await chromium.launch({channel:'chrome'})
 t.after(()=>browser.close())
 const p=await browser.newPage()
 p.setDefaultTimeout(5000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url)
 await p.waitForSelector('#events button')
 assert(await p.isDisabled('#write'))
 key='fake-secret'
 await p.reload()
 await p.check('#free')
 await p.click('#write')
 await p.waitForSelector('#source:text("Gemini")')
 await p.click('#voiceBtn')
 await p.waitForFunction(()=>document.querySelector('audio')?.duration>0)
 await p.selectOption('#voice','Orus')
 await p.click('#voiceBtn')
 await p.waitForSelector('#takes article:nth-child(2)')
 assert.equal(requests[1].input[0].content[0].text,requests[2].input[0].content[0].text)
 assert.equal(requests[2].generation_config.speech_config[0].voice,'Orus')
 await p.click('#write')
 await p.waitForSelector('#notice:text("quota")')
 await p.click('#write')
 await p.waitForSelector('#notice:text("Daily text quota")')
 const {voice,text}=await (await fetch(url+'/quota')).json()
 assert.equal(voice.used,2)
 assert.equal(text.blocked,true)
 await p.setViewportSize({width:360,height:780})
 for(const b of await p.locator('#events button').all()){
  await b.click()
  assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
 }
 assert.equal(await p.evaluate(()=>localStorage.length),0)
 assert.deepEqual(errors,[])
 assert.equal(requests.length,4)
})
