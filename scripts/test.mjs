import './build.mjs'
import './audit.mjs'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {spawnSync} from 'node:child_process'
const groups={
 ocr:'scoreboard-pixels recognition lineup-ocr lineup-all feed-benchmark match-context', benchmark:'feed-benchmark',
 commentary:'puck commentary broadcast opening closing director live-director voice-queue ctf-burst tdm match-context',
 offline:'offline tdm-offline recovery open-spectator', upgrade:'upgrade', native:'native-flow'
}
const group=process.argv[2]
const names=group==='all'?fs.readdirSync('tests').filter(x=>x.endsWith('.cjs')&&x!=='native-flow.cjs').map(x=>x.slice(0,-4)):groups[group].split(' ')
for(const name of names){
 console.log('Testing',name)
 const args=[]
 let tmp
 if(name==='upgrade'){
  let old=process.env.PREVIOUS_DIST
  if(!old){
   tmp=old=fs.mkdtempSync(path.join(os.tmpdir(),'adda-'))
   fs.cpSync('dist',old,{recursive:true})
   fs.writeFileSync(old+'/sw.js',fs.readFileSync('sw.js'))
  }
  args.push(path.resolve(old),path.resolve('dist'))
 }
 const run=spawnSync(process.execPath,[path.resolve('tests/'+name+'.cjs'),...args],{cwd:'dist',stdio:'inherit',timeout:180000})
 if(tmp)fs.rmSync(tmp,{recursive:true})
 if(run.status!==0)throw run.error||Error(name+' failed')
}
console.log('Passed',names.length,'suites')
