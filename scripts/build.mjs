import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {core} from './assets.mjs'
const licenses = ['barlow-condensed-LICENSE','space-grotesk-LICENSE','lucide-LICENSE','tv/LICENSE.txt','tv/BUNDLE-NOTICES.txt','LICENSE']
const files = new Map([...core,...licenses,'sw.js'].map(f=>[f,fs.readFileSync(f)]))
const credit = i=>files.get(licenses[i]).toString()
const escape = s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
let html = files.get('notices.html').toString()
for(const [i,label] of ['Barlow Condensed','Space Grotesk','Lucide icons','Tesseract OCR'].entries()){
 const text=credit(i)+(i===3?'\n'+credit(4):'')
 html+='<details><summary>'+label+'</summary><pre>'+escape(text)+'</pre></details>'
}
files.set('notices.html',html+'<h2>Militia Adda</h2><pre>'+escape(credit(5))+'</pre></main>')
const hash=createHash('sha256')
for(const [name,data] of files) hash.update(name).update(data)
const id=BigInt('0x'+hash.digest('hex').slice(0,16))
const worker=files.get('sw.js').toString()
if(!worker.includes("prefix+'-52'")) throw Error('Missing cache placeholder')
files.set('sw.js',worker.replace("prefix+'-52'","prefix+'-"+id+"'"))
fs.rmSync('dist',{recursive:true,force:true})
fs.mkdirSync('dist/tv',{recursive:true})
for(const [name,data] of files) fs.writeFileSync('dist/'+name,data)
console.log('Built public cache',String(id))
