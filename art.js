const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function sprite(c,rows,colors,x=0,y=0){
 rows.forEach((r,j)=>[...r].forEach((k,i)=>{if(colors[k]){c.fillStyle=colors[k];c.fillRect(x+i,y+j,1,1)}}))
}
function portrait(n){
 const a=document.createElement('canvas'),c=a.getContext('2d')
 a.width=a.height=18
 const hue=[272,192,12,150,328,40,220,95][n%8]
 c.fillStyle='hsl('+hue+' 48% 27%)';c.fillRect(0,0,18,18)
 const colors={x:'#111020',h:'hsl('+hue+' 82% 61%)',l:'hsl('+hue+' 98% 79%)',s:['#fbc997','#cc855a','#ffb88d'][n%3],d:'#934d45',w:'#fff'}
 sprite(c,[
 '......xxxxxx','....xxhhhhhhxx','...xlllhhhhhhx',
 ...[['...xlhhhhhhhhhx','..xhhhhhhhhhhhhx','..xxxxxxxxxxxxxx'],['..xhhxhhhxxhhx','...xxxhhxxxxxx','....xxxxxxxxxx'],['...xxxxxxxxxxx','..xlllllllllllx','..xhhhhhhhhhhhx']][n%3],
 '...xxssssssssxx','...xssssssssssx',n%2?'...xxxxxxxxxxxx':'...xsxxssssxxsx',n%2?'..dxllhhxxllhhx':'..dxswxssssxwsx','..dxssssssssssx','...xxdsssssssdx',n%3?'....xddddddddx':'....xxxssssxxx','.....xxxxxxxx','...xxhhhhhhhhxx','..xlhhxxxxxxhhhx','.xlhhxxhhhhxxhhhx','.xhhhxxhhhhxxhhhx'],colors)
 return a.toDataURL()
}
;(()=>{
const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
let seed=75
const rand=()=> (seed=seed*16807%2147483647)/2147483647
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
let g=c.createLinearGradient(0,0,0,89)
;['#211753','#522394','#a347dd','#fa76ae','#ffb889'].forEach((v,i)=>g.addColorStop(i/4,v))
rect(0,0,520,104,g)
for(let i=0;i<145;i++)rect(rand()*520,rand()*50,1,1,'#ffdcff99')
let glow=c.createRadialGradient(351,54,12,351,54,60)
glow.addColorStop(0,'#ffab6699');glow.addColorStop(1,'#ff829900');rect(290,0,125,104,glow)
for(let y=-22;y<23;y++){let r=Math.round(Math.sqrt(500-y*y));if(y<6||y%5)rect(351-r,54+y,2*r,1,y<0?'#ffe6ac':'#ffbc92')}
for(let i=0;i<48;i++){
 let x=rand()*520,y=10+rand()*48
 for(let j=0;j<6;j++)rect(x+rand()*32,y+rand()*5,3+Math.floor(rand()*26),1+Math.floor(rand()*3),y>40?'#ff93bd66':'#a961e745')
}
function pine(x,y,h,col){
 rect(x,y-h,1,h,col)
 for(let i=2;i<h;i++){let r=Math.floor(i*.21*(1-i%5*.11));rect(x-r,y-h+i,1+2*r,1,col)}
}
;['#9c48ba','#6734a4','#402478','#221747','#110f29'].forEach((color,i)=>{
 let h=0
 for(let x=0;x<520;x++){
 h=h*.95+rand()*2-1
 let y=Math.round(60+i*9+h+Math.sin(x*.048+i)*7+Math.cos(x*.115+i)*3+Math.cos((x-350)*.04)*9)
 rect(x,y,1,120-y,color)
 if(i>1&&rand()<.24)pine(x,y,Math.floor(rand()*i*4+3),color)
 }
})
for(let x=376;x<495;x++){
 let y=76+Math.floor(Math.abs(x-405)/9)+Math.floor(rand()*2)
 rect(x,y,1,34,'#0e0c23');rect(x,y,1,2,'#7850b3');rect(x,y+2,1,Math.floor(rand()*6),'#38245c')
 if(rand()<.22)rect(x,y-2,1,3,'#241943')
}
pine(470,87,43,'#130f30');pine(483,92,32,'#130f30');pine(280,94,26,'#161030')
const bg=document.createElement('canvas');bg.width=520;bg.height=104;bg.getContext('2d').drawImage(canvas,0,0)
const hero=[
'         xxxxxxxxxx',
'      xxxllllllllllxxx',
'    xxllmmmmmmmmmmmmmmxx',
'   xllmmmmmmmggggggggmmmx',
'  xllmmmmmgggggggggggggmx',
'  xlmmmmggggggggggggggggmx',
' xlmmmmgggggggggggggggggmx',
' xlmmmgggggggggggggggggggx',
'xxmmmmmmmmmmmmmmggxxxxgggx',
'xllllllllllllllmxmgggmxggx',
'xxxxxxxxxxxxxxxxxgxxxgxggx',
' xwwwwbbbbbbbbxxgxxmgxgxx',
' xwwbbbbbccccxxmgxxggxgx',
' xbbbbbccccxxxxxmgggxxx',
' xccccccxxxxggggxxxxx',
'  xxxxxxmmgggggggggx',
'    xgmmggggggggggxx',
'     xgggggggggxxxrrxx',
'      xxxxxxxxrrrddddx',
'     xrroorrrrrdddddx',
'     xrrrdddddddddxxx',
'    xllxxxxxxxxxxxmmxx',
'   xlmmgggggggxlmmmmmgx',
'   xmmgggggggxlmmmggggx',
'  xlmxxxxxxxxxmmggggggx',
'  xmgxmmxmmxgxgggggxxx',
'  xxgxggxggxgxxxxxxgxx',
'  xggxxxxxxxxxmmmggggx',
'   xxggggggggxgggggggx',
'    xxxxxxxxxxggggggxx',
'    xmggxxmmgxxxxxxxgx',
'   xggggxxxxgggggggggx',
'   xgggggx xxggggggggx',
'  xgggggx    xxggggggx',
'  xmmmmgx      xmmmmgx',
'  xgggggx      xgggggx',
' xxgggggx      xgggggxx',
'xgggggggx      xgggggggx',
'xxxxxxxxx      xxxxxxxxx']
const colors={x:'#0b0920',g:'#211c40',m:'#4b4075',l:'#b791f5',w:'#edffff',b:'#65faff',c:'#179bdd',r:'#ff2759',o:'#ff8961',d:'#ab154c'}
const figure=document.createElement('canvas')
figure.width=26;figure.height=39
sprite(figure.getContext('2d'),hero,colors)
c.imageSmoothingEnabled=false
function paint(t){
 c.drawImage(bg,0,0)
 for(let i=0;i<43;i++) {
 let x=220+(i*71+t*.009)%310,y=92-(i*31+t*.012)%83
 rect(x,y,i%3?1:2,1,'#ffd7c7cc')
 }
 for(let i=0;i<49;i++){
 const y=39-i*.25+Math.sin(i*.17-t*.005)*i*.09
 rect(411+i,y,1,Math.floor(10-i*.17),colors.d)
 rect(411+i,y,1,Math.ceil(6-i*.11),colors.r)
 rect(411+i,y,1,1,colors.o)
 }
 c.drawImage(figure,386,19,39,59)

}
let frame,last=0,visible=true
function tick(t){
 if(t-last>=32){paint(t);last=t}
 frame=requestAnimationFrame(tick)
}
function refresh(){
 cancelAnimationFrame(frame)
 if(visible&&!reduced.matches)frame=requestAnimationFrame(tick)
}
paint(0)
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(canvas)
reduced.addEventListener('change',refresh)
})()
