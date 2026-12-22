import './build.mjs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {core} from './assets.mjs'
const types={html:'text/html',js:'text/javascript',css:'text/css',woff2:'font/woff2',svg:'image/svg+xml',png:'image/png',webmanifest:'application/manifest+json'}
createServer(async(req,res)=>{
 let f=req.url.split('?')[0].slice(1)||'index.html'
 if(core.includes(f+'.html'))f+='.html'
 if(core.includes(f)||f==='sw.js'){
  const data=await readFile('dist/'+f).catch(()=>null)
  if(data){
   res.writeHead(200,{'Content-Type':types[f.split('.').pop()],'Cache-Control':'no-cache'})
   return res.end(data)
  }
 }
 res.writeHead(404).end()
}).listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173'))
