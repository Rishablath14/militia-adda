import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {batches,catalog} from './catalog.mjs'
import {split,generate} from './batch.mjs'
import {root,guarded,block,day} from './quota.mjs'

const save=(path,data)=>{
 const tmp=path+'.'+process.pid
 fs.writeFileSync(tmp,typeof data==='string'?data:JSON.stringify(data))
 fs.renameSync(tmp,path)
}
export function build(dir=root,encode=compress){
 fs.mkdirSync(dir+'/clips',{recursive:true})
 const rows=[],review=[]
 for(const batch of batches){
  const name=batch[0].id
  const path=dir+'/'+name+'.wav'
  if(!fs.existsSync(path))continue
  const manifest=dir+'/'+name+'.json'
  const hash=createHash('sha256').update(JSON.stringify(batch)).digest('hex')
  if(fs.existsSync(manifest)){
   const previous=JSON.parse(fs.readFileSync(manifest))
   if(hash!==previous.hash)throw Error('Catalog changed. Review '+name)
   if(previous.rows.every(r=>fs.existsSync(dir+'/'+r.file))){
    rows.push(...previous.rows)
    continue
   }
  }
  let clips
  try{clips=split(fs.readFileSync(path),batch.length)}
  catch{review.push(name);continue}
  const entries=clips.map(({startMs,endMs,wav},i)=>{
   const file='clips/'+batch[i].id+'.m4a'
   encode(dir+'/'+file,wav)
   return {...batch[i],file,startMs,endMs,batch:name,bytes:fs.statSync(dir+'/'+file).size}
  })
  save(manifest,{hash,rows:entries})
  rows.push(...entries)
 }
 const summary={planned:catalog.length,rendered:rows.length,review,bytes:rows.reduce((n,r)=>n+r.bytes,0)}
 save(dir+'/manifest.json',{...summary,rows})
 const view=fs.readFileSync(new URL('./review.html',import.meta.url),'utf8')
 save(dir+'/index.html',view.replace('/*DATA*/',()=>JSON.stringify({...summary,rows}).replaceAll('<','\\u003c')))
 return summary
}
function compress(file,pcm){
 const tmp=file+'.'+process.pid
 try{
  fs.writeFileSync(tmp+'.wav',pcm)
  execFileSync('/usr/bin/afconvert',['-f','m4af','-d','aac','-b','48000',tmp+'.wav',tmp+'.m4a'])
  fs.renameSync(tmp+'.m4a',file)
 }finally{for(const ext of ['.wav','.m4a'])fs.rmSync(tmp+ext,{force:true})}
}
export async function tick(dir=root,request=generate,now=Date.now(),encode=compress){
 const config=dir+'/enabled.json'
 if(!fs.existsSync(config))return 'paused'
 const {start,until,version}=JSON.parse(fs.readFileSync(config))
 if(version!==digest()||day(now)<start||now>=until)return 'outside scheduled window or catalog changed'
 const batch=batches.find(b=>!fs.existsSync(dir+'/'+b[0].id+'.wav'))
 if(!batch)return 'complete'
 const path=dir+'/'+batch[0].id+'.wav'
 const scripts=batch.map(row=>row.text)
 try{
  const run=()=>request(path+'.part',scripts,{dir,now})
  if(request===generate)await run()
  else await guarded({model:'gemini-3.8-flash-lite-tts',input:scripts},run,{dir,now,batch:true})
  fs.renameSync(path+'.part',path)
 }catch(e){
  if(e.localQuota)return e.message
  block(dir,now)
  if(/HTTP 40[0134]/.test(e.message))fs.renameSync(config,dir+'/paused.json')
  return 'request stopped for today'
 }
 return build(dir,encode)
}
function digest(){return createHash('sha256').update(JSON.stringify(catalog)).digest('hex')}
async function main(){
 fs.mkdirSync(root,{recursive:true})
 const cmd=process.argv[2]
 if(cmd==='--pause'){fs.rmSync(root+'/enabled.json',{force:true});return}
 if(cmd==='--enable'){
  const start=day(Date.now()+86400000)
  save(root+'/enabled.json',{start,until:Date.now()+30*86400000,version:digest()})
  console.log('First eligible Pacific date',start)
  return
 }
 if(cmd==='--tick'){
  const result=await tick()
  save(root+'/status.json',{time:new Date(),result})
  console.log(result)
  return
 }
 if(!fs.existsSync(root+'/p0001.wav')&&fs.existsSync('private/puck-batch/source.wav')){
  const expected=JSON.parse(fs.readFileSync('private/puck-batch/review.json'))
  if(batches[0].every((row,i)=>row.text===expected[i]?.expected))
   fs.copyFileSync('private/puck-batch/source.wav',root+'/p0001.wav')
 }
 save(root+'/scripts.json',catalog)
 console.log(build())
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
