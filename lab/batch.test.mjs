import assert from 'node:assert/strict'
import test from 'node:test'
import {split} from './batch.mjs'
for(const n of [15,16,25])test('lossless separation of '+n+' clips',()=>{
 const parts=[]
 for(let i=0;i<n;i++){
  if(i)parts.push(Buffer.alloc(48000))
  const voice=Buffer.alloc(96000,i+1)
  voice.fill(0,24000,38400)
  parts.push(voice)
 }
 const pcm=Buffer.concat(parts)
 const h=Buffer.from('524946460000000057415645666d74201000000001000100c05d000080bb0000020010006461746100000000','hex')
 h.writeUInt32LE(pcm.length+36,4)
 h.writeUInt32LE(pcm.length,40)
 const wav=Buffer.concat([h,pcm])
 const clips=split(wav,n)
 assert.equal(clips.length,n)
 clips.forEach(({wav},i)=>assert.deepEqual(wav.subarray(44+(i?5760:0),44+(i?5760:0)+96000),parts[i*2]))
 assert.throws(()=>split(wav,n-1),/pauses/)
 assert.throws(()=>split(wav,n+1),/pauses/)
 assert.throws(()=>split(wav.subarray(0,-10),n),/Truncated/)
})
