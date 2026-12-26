import fs from 'node:fs'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {root} from './quota.mjs'
const label='local.militia-adda.puck'
const agents=os.homedir()+'/Library/LaunchAgents'
const plist=agents+'/'+label+'.plist'
const domain='gui/'+process.getuid()
const run=(...args)=>execFileSync('/bin/launchctl',args,{stdio:'inherit'})
const library=(cmd)=>execFileSync(process.execPath,['lab/library.mjs',cmd],{stdio:'inherit'})
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;')
const digest=()=>createHash('sha256').update(['batch.mjs','catalog.mjs','library.mjs','quota.mjs','review.html'].map(f=>fs.readFileSync('lab/'+f,'utf8')).join('\n')).update(fs.readFileSync('.env.lab')).digest('hex')
if(process.argv[2]==='stop'){
 library('--pause')
 if(fs.existsSync(plist)){
  run('bootout',domain,plist)
  fs.unlinkSync(plist)
 }
}else if(['start','refresh'].includes(process.argv[2])){
 const refresh=process.argv[2]==='refresh'
 if(refresh&&!fs.existsSync(root+'/enabled.json'))throw Error('No active schedule to refresh.')
 if(!refresh&&fs.existsSync(plist))throw Error('Already installed. Stop the existing schedule first.')
 const cwd=escape(process.cwd())
 const runner="const fs=require('node:fs'),crypto=require('node:crypto');const digest="+digest.toString().replace("createHash(","crypto.createHash(")+";if(digest()==='"+digest()+"')import('./lab/library.mjs').then(async m=>{const result=await m.tick();fs.writeFileSync('"+root+"/status.json',JSON.stringify({time:new Date(),result}))})"
 const xml='<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict>'+
 '<key>Label</key><string>'+label+'</string><key>WorkingDirectory</key><string>'+cwd+'</string>'+
 '<key>ProgramArguments</key><array><string>'+escape(process.execPath)+'</string><string>-e</string><string>'+escape(runner)+'</string></array>'+
 '<key>RunAtLoad</key><true/><key>StartInterval</key><integer>600</integer>'+
 '<key>StandardErrorPath</key><string>'+escape(root)+'/schedule.log</string></dict></plist>'
 fs.mkdirSync(agents,{recursive:true})
 if(refresh){
  const previous=fs.readFileSync(plist)
  run('bootout',domain,plist)
  try{
   fs.writeFileSync(plist,xml)
   run('bootstrap',domain,plist)
  }catch(e){
   fs.writeFileSync(plist,previous)
   run('bootstrap',domain,plist)
   throw e
  }
 }else{
  library('--enable')
  fs.writeFileSync(plist,xml,{flag:'wx',mode:0o600})
  run('bootstrap',domain,plist)
 }
}else throw Error('Choose start or stop')
