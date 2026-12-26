import {guarded} from './quota.mjs'
import fs from 'node:fs'
import {parseEnv} from 'node:util'
import {pathToFileURL} from 'node:url'

export const lines=[
 'अरे भाई, ये निशाना था या जादू!',
 'पहली भिड़ंत और सीधा हेडशॉट!',
 'दो गए! तीसरा भाई ज़रा संभल के!',
 'तीन लगातार! कोई तो रोको यार!',
 'स्नाइपर की एक गोली और काम तमाम!',
 'भाई, अपने ही ग्रेनेड से कौन उड़ता है?',
 'बदला भी लिया और क्या खूब लिया!',
 'बस! यहीं खत्म हुआ वो शानदार सिलसिला!',
 'झंडा निकल गया! अब पकड़ो भाई!',
 'झंडा वापस आ गया, जान में जान आई!',
 'ये लो, एक और झंडा घर पहुँच गया!',
 'अब सिर्फ़ एक पॉइंट का फ़र्क़ है!',
 'ओहो, हिसाब बराबर! अब आएगा मज़ा!',
 'एक मिनट बचा है, अभी भी मौका है!',
 'आख़िरी दस सेकंड, अब जो करना है कर डालो!',
 'क्या वापसी है यार! हारा हुआ मैच निकाल लिया!'
]
const root='private/puck-batch'
function samples(wav){
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.toString('ascii',8,12)!=='WAVE')throw Error('Expected WAV')
 let valid=false
 for(let i=12;i+8<=wav.length;){
  const tag=wav.toString('ascii',i,i+4),size=wav.readUInt32LE(i+4)
  i+=8
  if(i+size>wav.length)throw Error('Truncated WAV')
  if(tag==='fmt ')valid=size>=16&&wav.readUInt16LE(i)===1&&wav.readUInt16LE(i+2)===1&&wav.readUInt32LE(i+4)===24000&&wav.readUInt16LE(i+14)===16
  if(tag==='data'&&valid&&size%2===0)return wav.subarray(i,i+size)
  i+=size+size%2
 }
 throw Error('Expected 24 kHz mono PCM16')
}
function pack(pcm){
 const h=Buffer.from('524946460000000057415645666d74201000000001000100c05d000080bb0000020010006461746100000000','hex')
 h.writeUInt32LE(pcm.length+36,4)
 h.writeUInt32LE(pcm.length,40)
 return Buffer.concat([h,pcm])
}
export function split(wav,count,minimum=140){
 const pcm=samples(wav),gaps=[]
 let last=null
 for(let i=0;i<pcm.length;i+=480){
  let sum=0
  const end=Math.min(i+480,pcm.length)
  for(let j=i;j<end;j+=2)sum+=pcm.readInt16LE(j)**2
  if(Math.sqrt(sum/((end-i)/2))<90)continue
  if(last!==null&&i-last>=minimum*48)gaps.push([last,i])
  last=end
 }
 // A breath can be longer than a line break. Prefer evenly paced
 // phrases while rewarding silence and rejecting implausibly short cuts.
 const target=pcm.length/count
 const fail=()=>{throw Error('Review pauses manually. No reliable sequence for '+count+' lines')}
 if(gaps.length<count-1||gaps.filter(([a,b])=>b-a>=48000*.8).length>=count)fail()
 let paths=[{start:0,score:0,cuts:[]}]
 for(let n=1;n<=count;n++){
  const next=[]
  for(const gap of n===count?[[pcm.length,pcm.length]]:gaps){
   const [a,b]=gap
   let best
   for(const path of paths){
    const span=a-path.start
    if(span<Math.max(48000,target*.45)||span>Math.min(480000,target*1.9))continue
    const score=path.score+Math.log(1+(b-a)/4800)-4*(span/target-1)**2
    if(!best||score>best.score)best={start:b,score,cuts:[...path.cuts,gap]}
   }
   if(best)next.push(best)
  }
  paths=next
 }
 if(!paths.length)fail()
 const clips=[]
 let start=0
 for(const [end,next] of paths[0].cuts){
  const stop=Math.min(end+48*160,(end+next)/2)
  if(end-start<48000||end-start>480000)throw Error('Unusual clip length. Review source.')
  clips.push({startMs:start/48,endMs:stop/48,wav:pack(pcm.subarray(start,stop))})
  start=Math.max(stop,next-48*120)
 }
 return clips
}
export async function generate(destination=root+'/source.wav',scripts=lines,options={}){
 const key=parseEnv(fs.readFileSync('.env.lab','utf8')).GEMINI_API_KEY?.trim()
 if(!key)throw Error('Missing lab key')
 const style='One Indian male Hindi esports caster, lively Delhi banter between friends. Perform independent energetic one-liners, each with a fresh attack and complete ending. Vary pitch and emphasis. Keep each line flowing without internal pauses. Leave one full second of silence between lines. No music, sound effects or numbering.'
 const body={model:'gemini-3.8-flash-lite-tts',store:false,input:[{type:'user_input',content:[{type:'text',text:scripts.join('\n<long pause>\n'),annotations:[{type:'speech_metadata',style}]}]}],response_format:{type:'audio'},generation_config:{speech_config:[{voice:'Puck'}]}}
 const response=await guarded(body,()=>fetch('https://generativelanguage.googleapis.com/v1beta/interactions',{method:'POST',headers:{'x-goog-api-key':key,'content-type':'application/json'},body:JSON.stringify(body),redirect:'error',signal:AbortSignal.timeout(120000)}),{...options,batch:true})
 if(!response.ok)throw Error('Gemini HTTP '+response.status+' — no retry')
 const audio=(await response.json()).steps.filter(s=>s.type==='model_output').flatMap(s=>s.content).find(p=>p.type==='audio')
 fs.writeFileSync(destination,Buffer.from(audio.data,'base64'),{flag:'wx'})
}
async function main(){
 fs.mkdirSync(root,{recursive:true})
 if(!fs.existsSync(root+'/source.wav')){
  if(process.argv[2]!=='--generate')throw Error('No source. Use --generate for one API request.')
  await generate()
 }
 const clips=split(fs.readFileSync(root+'/source.wav'),lines.length)
 const rows=clips.map(({wav,startMs,endMs},i)=>{
  const file=String(i+1).padStart(2,'0')+'.wav'
  fs.writeFileSync(root+'/'+file,wav)
  return {file,startMs,endMs,expected:lines[i]}
 })
 fs.writeFileSync(root+'/review.json',JSON.stringify(rows,null,2))
 fs.writeFileSync(root+'/index.html','<!doctype html><meta charset=utf-8><title>Puck review</title><style>body{max-width:720px;margin:auto;background:#161623;color:white;font:20px system-ui}audio{width:100%}</style><h1>Puck · Review</h1>'+rows.map(r=>'<p>'+r.expected+'</p><audio controls src="'+r.file+'"></audio>').join(''))
 console.log('Review',rows.length,'candidate clips in',root)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)await main()
