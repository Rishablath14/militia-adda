import fs from 'node:fs'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {core} from './assets.mjs'
const read=f=>fs.readFileSync('dist/'+f,'utf8')
assert.deepEqual(read('sw.js').match(/const core=\[(.*)\]/)[1].replaceAll("'","").split(','),core)
assert.match(read('app.js'),/const defaultNames=new Map\(\)/)
assert.equal((read('app.js').split('const initial=[')[1].split('let state')[0].match(/\['\w+',\d,\d\]/g)||[]).length,8)
let bytes=0
for(const f of fs.readdirSync('dist',{recursive:true})){
 if(f==='tv')continue
 assert(core.includes(f)||['sw.js','LICENSE','tv/LICENSE.txt','tv/BUNDLE-NOTICES.txt','barlow-condensed-LICENSE','space-grotesk-LICENSE','lucide-LICENSE'].includes(f),f)
 bytes+=fs.statSync('dist/'+f).size
 if(f.endsWith('.js'))execFileSync(process.execPath,['--check','dist/'+f])
 if(/\.(html|css|js)$/.test(f)&&f!=='tv/ocr.js')assert.doesNotMatch(read(f),/(?:src|href)=["']https?:|\/Users\/|BEGIN PRIVATE KEY|github_pat_/)
}
for(const f of core)fs.accessSync('dist/'+f)
assert(bytes<10*1024**2)
// The public defaults are the only roster allowed in a new release.
const roster=read('app.js').split('const initial=[')[1].split('let state')[0]
assert.deepEqual([...roster.matchAll(/\['(\w+)',/g)].map(m=>m[1]),['Nova','Blaze','Viper','Ghost','Ace','Rocket','Pixel','Echo'])
// Check documentation and repository metadata alongside the deployable files.
if(fs.existsSync('.git')){
 const privatePaths=execFileSync('git',['ls-files','--','.env*','private/','*.wav','*.m4a','*.key'],{encoding:'utf8'})
 assert(!privatePaths.trim(),'Remove local secrets or recordings from the Git index before release')
}
const privatePatterns = [
 /AIza[0-9A-Za-z_-]{35}/,
 /GEMINI_API_KEY\s*=\s*["']?[A-Za-z0-9_-]{20,}/,
 /\/(?:Users|home|private|var\/folders)\/[a-zA-Z0-9._-]+\//,
 /(?:gh[pousr]_|github_pat_|sk_live_|sk-proj-)[\w-]{20,}/,
 /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
 /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/,
 /["']miniRoster["']\s*:\s*["']\{/
]
function checkSource(dir) {
 for (const entry of fs.readdirSync(dir,{withFileTypes:true})) {
  if (['.git','node_modules','dist','.netlify'].includes(entry.name)) continue
  if(dir==='.'&&(entry.name==='private'||entry.name.startsWith('.env')))continue
  const file=dir+'/'+entry.name
  assert(!entry.isSymbolicLink(),'Unexpected link at '+file)
  if (entry.isDirectory()) {
   checkSource(file)
   continue
  }
  if (/\.(?:png|woff2)$/.test(file)) {
   assert(file==='./docs/play.png'||core.includes(file.slice(2)), 'Unexpected asset '+file)
   continue
  }
  const source=fs.readFileSync(file,'utf8')
  if (privatePatterns.some(pattern=>pattern.test(source))) throw Error('Check for private data in '+file)
 }
}
checkSource('.')
console.log('Release audit passed',bytes,'bytes')
