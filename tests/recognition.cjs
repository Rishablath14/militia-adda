const assert=require('node:assert/strict'),src=require('node:fs').readFileSync('tv/tv.js','utf8')
const part=(a,b)=>src.slice(src.indexOf(a),src.indexOf(b))
const build=new Function('names',`
 const norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),teams=['Blue','Orange'],findName=s=>names.find(n=>norm(n)===norm(s))
 ${part('function frameEvidence','function mountTV')}
 ${part('function actor(value)','// Rotate short paired')}
 ${part('const arsenal','// A missed OCR')}
 return {actor,...frameEvidence(parse,killWeapon)}
`)
const f=build(['Talon','Ranger','RangerX','RangerZ','Blaze'])
assert.equal(f.actor('T4LON'),'Talon')
assert.equal(f.actor('RangerY'),undefined)
const hit='Talon killed Blaze [M4]'
assert.deepEqual(f.accept([hit,hit],10),[])
assert.deepEqual(f.accept([],180),[])
assert.deepEqual(f.accept(['T4LON killed BLAZE [M4]'],420),['T4LON killed BLAZE [M4]'])
assert.deepEqual(f.accept([hit.replace('M4','M14')],510),[])
assert.deepEqual(f.accept([hit+' [HEADSHOT]'],580),[])
f.reset()
for(const line of ['GAME OVER','Orange wins','Blue 1 - 2 Orange']){
 f.reset();f.accept([line],0);f.accept([],200)
 assert.deepEqual(f.accept([line],400),[])
 assert.deepEqual(f.accept([line],600),[line])
}
assert.deepEqual(f.accept([hit],2000),[])
assert.deepEqual(f.accept([hit],3600),[])
for(let i=0;i<10;i++)f.delay(i*500,0,false,false,false)
assert(f.delay(5100,5,false,false,false)>350)
assert(f.delay(5200,5,true,true,false)<200)
assert(f.delay(7000,5,false,true,true)<200)
console.log('Dropout, ambiguous roster, weapon, headshot, score, stale reads and scan pacing passed')
const room=new Function('names',`
 const fixture={confirmedAt:123},session='live',teams=['Blue','Orange'],norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 ${part('function frameEvidence','function mountTV')}
 ${part('function actor(value)','// Rotate short paired')}
 ${part('const arsenal','// A missed OCR')}
 return {actor,parse,...frameEvidence(parse,killWeapon)}
`)
const fixed=room(['Viper','Sky','Blaze','Ranger'])
for(const name of ['Vloer','VLOER','Vlper','V1per','Vipr'])assert.equal(fixed.actor(name),'Viper',name)
for(const name of ['5ky','5KY','Sky'])assert.equal(fixed.actor(name),'Sky')
assert.equal(fixed.actor('Spectator'),undefined)
assert.equal(fixed.parse('Vloer killed Viper'),undefined)
assert.deepEqual(fixed.parse('Vloer captured the flag'),['flag','Viper'])
assert.deepEqual(fixed.parse('5ky was killed by Vloer'),['kill','Viper','Sky'])
assert.deepEqual(fixed.accept(['Vloer killed 5ky [M4]'],10),[])
assert.deepEqual(fixed.accept(['Viper killed Sky [M4]'],240),['Viper killed Sky [M4]'])
assert.equal(room(['Viper','ViperX']).actor('Vloer'),'Viper')
assert.equal(room(['Viper','Vloer']).actor('Vloer'),'Vloer')
assert.equal(room(['Sky','5ky']).actor('5KY'),'5ky')
assert.equal(room(['Viper','Vlper']).actor('V1per'),undefined)
assert.equal(room(['RangerX','RangerZ']).actor('RangerY'),undefined)
console.log('Confirmed lineup, alternating spellings, ambiguity and unknown-name protection passed')
