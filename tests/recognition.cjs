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
assert.deepEqual(f.accept([hit.replace('M4','M14')],510),[hit])
assert.deepEqual(f.accept([hit+' [HEADSHOT]'],580),[hit])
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
const room=new Function('names','secondary',`
 const fixture={confirmedAt:123},session='live',teams=['Blue','Orange'],norm=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'')
 ${part('function frameEvidence','function mountTV')}
 ${part('function actor(value)','// Rotate short paired')}
 ${part('const arsenal','// A missed OCR')}
 return {actor,parse,...frameEvidence(parse,killWeapon,secondary)}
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

// Confirmation of the participants is independent of weapon and headshot text.
for(const secondary of [false,true]){
 const reader=room(['Viper','Sky'],secondary)
 const plain='Viper killed Sky',m4=plain+' [M4]',m14=plain+' [M14]'
 for(const [first,second,result] of [
  [plain,m4,plain],[m4,plain,plain],[m4,m14,plain],
  [plain,plain+' with gas grenade',plain],[plain,plain+' (M14)',plain],
  [m4,m4+' [HEADSHOT]',m4],['Headshot: '+m4,m4+' [HEADSHOT]',m4+' [HEADSHOT]'],
  ['Viper fell','Viper fell [FRAG NADE]','Viper fell']
 ]){
  reader.reset()
  assert.deepEqual(reader.accept([first,first],0),[])
  assert.deepEqual(reader.accept([second],180),[result])
 }
 reader.reset()
 assert.deepEqual(reader.accept([plain],0),[])
 assert.deepEqual(reader.accept([m4],180),[plain])
 assert.deepEqual(reader.accept([m4],360),[m4])
 assert.deepEqual(reader.accept([m14],540),secondary?[]:[m4])
 reader.reset()
 assert.deepEqual(reader.accept([m4],0),[])
 assert.deepEqual(reader.accept([m4],1300),[])
 reader.reset()
 assert.deepEqual(reader.accept([m4],1450),[])
}
const crop=room(['Viper','Sky'],true)
const overlay=['Blue wins','00:10','Sky captured the flag','Viper killed Sky','Bench killed Sky']
assert.deepEqual(crop.accept(overlay,0,true),[])
assert.deepEqual(crop.accept(overlay,180,true),['Viper killed Sky'])
assert.deepEqual(crop.accept(overlay,2500,true),[])
assert.deepEqual(crop.accept(overlay,2700,true),[])
console.log('Independent weapon, headshot, reset, frozen feed and selective fallback checks passed')
