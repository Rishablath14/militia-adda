// Exercise the pixel reader before the simulated browser tests inject rows.
const fs=require('node:fs'),assert=require('node:assert/strict')
const src=fs.readFileSync('tv/tv.js','utf8')
const {readMMC,mmcShapes}=new Function(src.slice(0,src.indexOf('function normalScores'))+';return {readMMC,mmcShapes}')()
const width=1280,height=720,data=new Uint8ClampedArray(width*height*4)
function block(x,y,w,h,rgb){
 for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)data.set(rgb,(j*width+i)*4)
}
const white=[255,255,255],green=[0,230,0],red=[255,0,0],yellow=[255,230,0]
function zero(x,y,color){
 block(x-10,y,20,20,color)
 block(x-6,y+4,12,12,[0,0,0])
}
function row(y,name,color){
 zero(730,y,green);zero(800,y,red);zero(870,y,yellow)
 block(440,y,23,20,color)
 for(const [index,letter] of [...name].entries()){
  const glyph=mmcShapes[letter]
  // The template encodes ink coverage in ninths. Preserve partial cells,
  // including the small differences between O and D, B and 8.
  const x=475+index*22-(name.slice(0,index).includes('I')?13:0)
  if(letter==='I'){block(x,y,5,23,white);continue}
  const cells=Array.from({length:48},()=>[])
  for(let j=0;j<23;j++)for(let i=0;i<18;i++){
   cells[Math.floor((j+.5)*8/23)*6+Math.floor(i/3)].push([i,j])
  }
  cells.forEach((pixels,n)=>{
   const count=Math.round(pixels.length*Number(glyph[n])/9)
   for(const [i,j] of pixels.slice(0,count))block(x+i,y+j,1,1,white)
  })
 }
}
const palette={Blue:[35,125,240],Orange:[240,110,20],Purple:[166,65,214],Yellow:yellow,Green:green}
const names=['ACE','FOX','NOVA','VIPER','BOLT']
Object.values(palette).forEach((color,i)=>row(220+i*70,names[i],color))
const scan=discover=>readMMC({data,width,height},false,discover).rows
assert.deepEqual(scan(true).map(r=>[r.name,r.team]),names.map((n,i)=>[n,Object.keys(palette)[i]]))
assert(scan(false).every(r=>!r.team))
block(440,200,23,60,palette.Blue)
assert.equal(scan(true)[0].team,undefined)
console.log('Synthetic scoreboard names, five team markers and scenery rejection passed')
