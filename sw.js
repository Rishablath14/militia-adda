const scopePrefix='militia-'+self.registration.scope
const prefix=scopePrefix+'-public'
const version=prefix+'-52'
const core=['notices.html','index.html','manifest.webmanifest','style.css','arena.css','badge.svg','icon192.png','icon512.png','title.woff2','space-grotesk-latin-500-normal.woff2','space-grotesk-latin-700-normal.woff2','career.js','hall.html','hall.css','hall.js','speech.js','app.js','art.js','icons.js','fun.js','effects.js','draft.js','arena.js','tv/tv.js','install.js','poster.js','tv.html','tv/tv.css','tv/ocr.js']
// Install a complete release atomically. Never replace a running match's worker.
const download=(cache,files)=>cache.addAll(files.map(file=>new Request(new URL(file,self.registration.scope),{cache:'reload'})))
self.addEventListener('install',event=>event.waitUntil(caches.open(version).then(cache=>download(cache,core))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys()){
  if(key.startsWith(scopePrefix)&&key!==version&&/^-(?:(?:personal|public)-)?\d+$/.test(key.slice(scopePrefix.length)))await caches.delete(key)
 }
 await self.clients.claim()
})()))

let repair
self.addEventListener('message',event=>{
 if(event.data!=='offline-check')return
 const reply=state=>event.source?.postMessage({offlineState:state})
 event.waitUntil((async()=>{
  const cache=await caches.open(version)
  const keys=new Set((await cache.keys()).map(r=>r.url))
  const missing=core.filter(file=>!keys.has(new URL(file,self.registration.scope).href))
  if(missing.length){
   reply('preparing')
   repair??=download(cache,missing).finally(()=>{repair=null})
   await repair
  }
  reply('ready')
 })().catch(()=>reply('retry')))
})

self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 const path=new URL(req.url).pathname.slice(new URL(self.registration.scope).pathname.length)
 const file=({'':'index.html',index:'index.html',tv:'tv.html',hall:'hall.html',notices:'notices.html'})[path]||path
 if(!core.includes(file))return
 event.respondWith((async()=>{
  const cache=await caches.open(version)
  const saved=await cache.match(file)
  if(saved){
   // Static hosts can redirect .html requests to extensionless routes.
   if(saved.redirected&&req.mode==='navigate')return new Response(saved.body,{headers:saved.headers})
   return saved
  }
  const response=await fetch(req)
  if(response.ok)await cache.put(file,response.clone()).catch(()=>{})
  return response
 })())
})
