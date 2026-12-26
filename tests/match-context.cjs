// Inject scoreboard rows and decoded feed lines. Exercise real attribution,
// diagnostics and speech scheduling without recording a screen or playing audio.
const {chromium}=require('playwright-core')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const {pathToFileURL}=require('node:url')
const harness=`
 window.setup=mode=>{
  session=''
  const groups=[['Viper','V1per','Blaze'],['Sky','Ace','Echo']].map(g=>g.map(name=>({name})))
  fixture={groups,mode,confirmedAt:7}
  names=groups.flat().map(p=>p.name)
  clearRound()
  session='live'
  quality.hidden=false
  window.speech=[]
 }
 window.observe=(rows,lines)=>{
  const now=performance.now()
  ctfState.witness.observe(rows,now)
  analyse(evidence.accept(lines,now).join('\\n'))
  return {...meter}
 }
 window.reader=(line,secondary)=>{
  const reader=secondary?fallback:evidence
  analyse(reader.accept([line],performance.now()).join('\\n'),true,secondary)
 }
 window.lookup=line=>parse(line)
 window.scoreLine=(a,b)=>analyse('Blue '+a+' - '+b+' Orange')
 window.compareRows=rows=>{memory.reconcile(rows,true,names);memory.finish('Blue wins')}
 window.counts=()=>({...meter})
`
;(async()=>{
 const browser=await chromium.launch({channel:'chrome'})
 try{
  const page=await browser.newPage({offline:true,reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.addInitScript(()=>{
   speechSynthesis.getVoices=()=>[{localService:true,name:'Neel',voiceURI:'Neel',lang:'hi-IN'}]
   window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}}
   speechSynthesis.speak=u=>{speech.push(u.text);u.onstart();setTimeout(()=>u.onend(),400)}
  })
  const src=fs.readFileSync('tv/tv.js','utf8')
  await page.route('**/tv/tv.js',r=>r.fulfill({contentType:'application/javascript',body:src.replace('function progress(step){',harness+'function progress(step){')}))
  await page.clock.install()
  await page.goto(pathToFileURL(process.cwd()+'/tv.html').href)
  const run=ms=>page.clock.runFor(ms)
  const names=['Viper','V1per','Blaze','Sky','Ace','Echo']
  const board=(a=0,b=0)=>names.map((name,i)=>{
   const kills=i===0?a:i===2?b:0,deaths=i===3?a:i===4?b:0
   return {name,kills,deaths,points:kills-deaths}
  })
  async function frame(rows,...lines){
   await run(180)
   return page.evaluate(([r,l])=>observe(r,l),[rows,lines])
  }
  for(const mode of ['CTF','Normal']){
   const start=()=>page.evaluate(m=>setup(m),mode)
   for(const first of [false,true]){
    await start()
    for(const source of [first,first,!first,!first,first,first]){
     await page.evaluate(s=>reader('Viper killed Sky '+(s?'[M14]':'[M4]'),s),source)
     await run(180)
    }
    await run(1000)
    assert.equal(await page.evaluate(()=>counts().hits),1)
    assert.equal(await page.evaluate(()=>speech.length),1)
    assert.equal(await page.locator('#log li').count(),1)
   }
   const ambiguous='Vlper killed Sky',typo='Blaz3 killed Ace'
   await start()
   await frame(board())
   await frame(board())
   await frame(board(1),ambiguous)
   assert.equal((await frame(board(1).reverse(),ambiguous)).hits,0)
   const assisted=await frame(board(1),ambiguous)
   assert.equal(assisted.hits,1)
   assert.equal(assisted.assisted,1)
   assert.match(await page.textContent('#log'),/Viper → Sky/)
   assert.equal(await page.evaluate(()=>lookup('Vlper killed Echo')),undefined)
   assert.deepEqual(await page.evaluate(()=>lookup('V1per killed Sky')),['kill','V1per','Sky'])
   await frame(board(1),ambiguous)
   await frame(board(1,1),typo)
   await frame(board(1,1),typo)
   assert.equal((await frame(board(1,1),typo)).hits,2)
   await run(2300)
   assert.equal(await page.evaluate(l=>lookup(l),ambiguous),undefined)
   assert.deepEqual(await page.evaluate(()=>lookup('Blaz3 killed Echo')),['kill','Blaze','Echo'])
   await page.click('#matchQuality summary')
   await page.evaluate(r=>compareRows(r),board(1,2))
   const diagnostic=await page.textContent('#matchQuality')
   assert.match(diagnostic,/2 kills · 2 board-assisted/)
   assert.match(diagnostic,/2 of 4 final rows differed/)
   assert.match(diagnostic,/average queue delay/)
   assert.doesNotMatch(diagnostic,/Blaze|Viper|Sky/)
   await start()
   assert.equal(await page.evaluate(l=>lookup(l),typo),undefined)
   assert.equal(await page.evaluate(()=>counts().hits),0)
   await frame(board());await frame(board())
   for(let i=0;i<4;i++)assert.equal((await frame(board(1,1),ambiguous,typo)).hits,0)
   await start()
   for(const pair of [[2,0],[2,2],[2,3],[3,3],[4,3]]){
    await page.evaluate(([a,b])=>scoreLine(a,b),pair)
    await run(2700)
   }
   const calls=await page.evaluate(()=>speech)
   assert.equal(calls.length,5)
   assert.match(calls[1],/फ़ासला मिटा दिया/)
   assert.match(calls[2],/पहले 2 .*पीछे.*बराबरी.*आगे/)
   assert.match(calls[4],/फिर आगे/)
   assert.equal(await page.locator('#log li').count(),5)
   assert.equal(await page.evaluate(()=>counts().errors),0)
   console.log(mode,'score corroboration, recurring spelling, reset, diagnostics and lead reversals passed')
  }
  assert.deepEqual(errors,[])
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
