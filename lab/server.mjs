import {serveLive} from './live.mjs'
import {guarded,root,snapshot} from './quota.mjs'
import {createServer} from 'node:http'
import {readFileSync} from 'node:fs'
import {parseEnv} from 'node:util'
import {pathToFileURL} from 'node:url'

const scenes=[
 ['CTF','Last minute','45 seconds left. Nova just got two eliminations. Ace captured a flag for Orange. Blue leads 4–3.','नोवा ने दो को निकाला, और ऐस झंडा ले आया! ब्लू वालों, अब बस एक झंडे की बढ़त है। पैंतालीस सेकंड बचे हैं!'],
 ['CTF','Equaliser','Blue led 3–0. Orange just tied it 3–3 with 18 seconds left.','तीन शून्य से तीन तीन! अठारह सेकंड बचे हैं। ब्लू वालों, जीत का मैसेज अभी ग्रुप में मत डालना!'],
 ['TDM','Payback','Blaze eliminated Nova three times. Nova just eliminated Blaze with a sniper. No headshot confirmed.','तीन बार ब्लेज़ ने नोवा को भेजा था वापस। इस बार नोवा ने स्नाइपर से जवाब दिया!'],
 ['TDM','Final point','Blue beat Orange 25–24 after trailing 19–23. Ace scored the winning point.','उन्नीस तेईस से पीछे थे ब्लू वाले। और ऐस ने आख़िरी पॉइंट निकाल लिया! पच्चीस चौबीस से ब्लू जीत गई!'],
 ['CTF','Full broadcast','About 60 seconds, 110–130 words. Follow these beats in order, as one condensed live broadcast. Opening Blue vs Orange. Blaze eliminates Nova twice. Nova answers with a sniper kill on Blaze. Blue leads 4–2. Nova gets a double kill and Ace captures for Orange at 45 seconds, 4–3. Orange ties at 12 seconds. Ace captures at the buzzer. Orange wins 5–4.',
 'मैदान तैयार है, और आज आमने सामने हैं ब्लू और ऑरेंज! अरे, शुरुआत में ही ब्लेज़ ने नोवा को निकाल दिया। और ये दूसरी बार! नोवा भाई, कुछ तो जवाब दो। ओहो, स्नाइपर से सीधा ब्लेज़ को ही जवाब दे दिया! ब्लू चार दो से आगे है। अब देखो नोवा को, एक गया, दूसरा भी गया! और इधर ऐस झंडा लेकर आ गया। चार तीन! पैंतालीस सेकंड बाकी हैं। ब्लू वालों, ये मैच अभी ख़त्म नहीं हुआ। अरे ये क्या! बारह सेकंड बचे हैं और ऑरेंज ने बराबरी कर ली! चार चार! आख़िरी मौके पर ऐस फिर झंडा ले आया! पाँच चार से ऑरेंज जीत गई! ब्लू वालों, जीत की पार्टी किसने बुक की थी?']
]
const voices=['Puck','Fenrir','Orus','Charon']
const energies=['Relaxed, warm and conversational','Excited, playful with a rising finish','Intense, fast and urgent with a controlled celebratory peak']
const personas=['Gully: witty friendly teasing between friends','Arena: polished live sports play-by-play','Chill: subtle dry humour']
const textModel='gemini-3.5-flash-lite', voiceModel='gemini-3.8-flash-lite-tts'
function getKey(){
 try{return parseEnv(readFileSync('.env.lab','utf8')).GEMINI_API_KEY?.trim()}catch{return process.env.GEMINI_API_KEY?.trim()}
}
async function generate(key,body){
 const res=await fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{
  method:'POST',headers:{'x-goog-api-key':key,'content-type':'application/json'},
  body:JSON.stringify({...body,store:false}),signal:AbortSignal.timeout(90000),redirect:'error'
 })
 if(!res.ok)throw Object.assign(new Error(),{status:res.status})
 const data=await res.json()
 return data.steps?.filter(s=>s.type==='model_output').flatMap(s=>s.content)||[]
}
const files={'/connect.html':['connect.html','text/html'],'/connect.js':['connect.js','text/javascript'],'/':['index.html','text/html'],'/lab.js':['lab.js','text/javascript'],'/lab.css':['lab.css','text/css'],'/font':['../space-grotesk-latin-500-normal.woff2','font/woff2'],'/title':['../title.woff2','font/woff2']}
export function studio(sendRequest=generate,secret=getKey,dir=root,stream){
 const request=(key,body)=>guarded(body,()=>sendRequest(key,body),{dir})
 let busy=false, calls=0
 const lines=new Map(scenes.map((s,i)=>['sample'+i,{scene:i,text:s[3]}]))
 return createServer(async(req,res)=>{
  const host='127.0.0.1:'+res.socket.localPort
  function send(status,data,type='application/json'){
   res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; media-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",'X-Content-Type-Options':'nosniff'})
   res.end(Buffer.isBuffer(data)?data:JSON.stringify(data))
  }
  const fail=(code,error)=>send(code,{error,calls,quota:snapshot(dir)})
  if(req.method==='GET'&&req.url==='/quota')return send(200,snapshot(dir))
  if(req.headers.host!==host)return fail(403,'Local access only')
  if(req.url==='/live'&&req.method==='POST'&&req.headers.origin==='http://'+host&&req.headers['content-type']==='application/json'){
   return serveLive(req,res,secret,dir,stream).catch(()=>{if(!res.headersSent)res.writeHead(503);res.end()})
  }
  if(req.method==='GET'&&Object.hasOwn(files,req.url)){
   const [path,type]=files[req.url]
   return send(200,readFileSync(new URL(path,import.meta.url)),type)
  }
  if(req.method==='GET'&&req.url==='/setup')return send(200,{scenes,voices,personas,ready:!!secret(),calls,quota:snapshot(dir),textModel,voiceModel})
  if(req.method!=='POST'||req.url!=='/take'||req.headers.origin!=='http://'+host||req.headers['content-type']!=='application/json')return fail(403,'Local requests only')
  let input
  try{
   let raw=''
   for await(const chunk of req){raw+=chunk;if(raw.length>1024)return fail(413,'Too large')}
   input=JSON.parse(raw)
  }catch{return fail(400,'Invalid request')}
  const {scene,energy,persona,voice,action,id,free}=input||{}
  if(![scene,energy,persona].every(Number.isInteger)||!scenes[scene]||!energies[energy]||!personas[persona]||!voices.includes(voice)||!['write','voice'].includes(action)||free!==true)return fail(400,'Check the settings and free project confirmation.')
  const line=lines.get(id)
  if(action==='voice'&&line?.scene!==scene)return fail(400,'Pick a current script.')
  const key=secret()
  if(!key)return fail(401,'Set GEMINI_API_KEY in .env.lab and refresh.')
  if(busy)return fail(429,'Another take is rendering.')
  busy=true
  calls++
  const start=performance.now()
  const style=personas[persona]+'. '+energies[energy]+'. One native Indian male Hindi esports caster. Natural connected phrasing, clear Hinglish, short breaths, no music or other speakers.'
  try{
   if(action==='write'){
    const [mode,title,facts]=scenes[scene]
    const previous=[...lines.values()].filter(l=>l.scene===scene).slice(-2).map(l=>l.text)
    const prompt=[style,mode,title,facts,scene===4?'Build tension across each beat.':'One complete call, 15–30 words.',
     'Return spoken Devanagari only. Use colloquial Hindi with familiar gaming terms transliterated. Spell out scores accurately. No labels, directions, extra facts or invented plays. Vary rhythm and opening. Avoid repeating these earlier scripts:',...previous].join('\n')
    const parts=await request(key,{model:textModel,input:prompt})
    const text=parts.filter(p=>p.type==='text').map(p=>p.text).join('').trim()
    if(!/[ऀ-ॿ]/u.test(text)||text.length>(scene===4?1600:340)||/[<>]/.test(text))return fail(502,'No usable Hindi script returned. Try another take.')
    const id='take'+calls
    lines.set(id,{scene,text})
    return send(200,{id,text,calls,quota:snapshot(dir),ms:Math.round(performance.now()-start)})
   }
   const parts=await request(key,{model:voiceModel,input:[{type:'user_input',content:[{type:'text',text:line.text,annotations:[{type:'speech_metadata',style}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice}]}})
   const audio=parts.find(p=>p.type==='audio')?.data
   if(!audio?.startsWith('UklGR'))return fail(502,'No WAV audio received. Your script is still available.')
   send(200,{audio,calls,quota:snapshot(dir),ms:Math.round(performance.now()-start)})
  }catch(e){
   if(e.localQuota)return fail(429,e.message)
   fail(502,({400:'Check the key, model and request format.',401:'Invalid API key.',403:'Project or region denied access.',404:'Model unavailable for this project.',429:'Gemini quota reached. Try later or use local preview.'})[e.status]||'Gemini unavailable or timed out. No automatic retry.')
  }finally{busy=false}
 })
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)studio().listen(4186,'127.0.0.1',()=>console.log('Voice lab → http://127.0.0.1:4186'))
