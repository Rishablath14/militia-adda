window.makePoster=async function(match){
 const {groups,labels,captains,map,mode,challenge}=match
 const total=groups.flat().length
 const canvas=document.createElement('canvas'),c=canvas.getContext('2d')
 const height=370+groups.length*134+total*78+(challenge?94:0)
 const scale=Math.min(1,14000/height)
 canvas.width=1080*scale;canvas.height=height*scale;c.scale(scale,scale)
 const avatars=new Map()
 await Promise.all(groups.flat().map(async p=>{
  const img=new Image();img.src=portrait(p.id);await img.decode();avatars.set(p.id,img)
 }))
 await document.fonts.ready
 const rect=(x,y,w,h,r,color)=>{c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
 function text(value,x,y,font,color,max=950){
  c.font=font;c.fillStyle=color;c.fillText(value,x,y,max)
 }
 rect(0,0,1080,height,0,'#0d0b18')
 c.imageSmoothingEnabled=false
 c.drawImage(document.querySelector('#hero canvas'),0,0,1080,258)
 const gradient=c.createLinearGradient(0,0,950,0)
 gradient.addColorStop(0,'#0d0b18');gradient.addColorStop(1,'#0d0b1800')
 rect(0,0,1080,258,0,gradient)
 text('MINI MILITIA   /   '+mode.toUpperCase(),56,68,'700 29px space','#d7c5ff')
 text((map||'Squad night').toUpperCase(),50,177,'104px display','#fff',740)
 text('C  •  CAPTAIN',56,226,'700 23px space','#ffda6d')
 let y=284
 if(challenge){text(challenge,54,y+43,'700 31px space','#fcde8d');y+=94}
 groups.forEach((g,i)=>{
  const [name,color]=colours[i]
  rect(42,y,996,112+78*g.length,26,'#1e1b31')
  rect(42,y+24,8,65+78*g.length,4,color)
  text(name.toUpperCase()+'   /   '+labels[i].toUpperCase(),80,y+66,'52px display',color,770)
  text(strength(g)+'%',890,y+62,'700 32px space',color,110)
  y+=96
  g.forEach((p,j)=>{
   c.drawImage(avatars.get(p.id),80,y,58,58)
   text(p.name,162,y+41,'700 34px space','#fff',425)
   if(captains[i]===j)text('C',604,y+41,'700 32px space','#ffda6d')
   text(tier[p.t]+'  /  '+role[p.r],660,y+40,'28px space','#cbc7df',340)
   y+=78
  })
  y+=38
 })
 text('MILITIA ADDA    •    '+match.date,54,y+36,'700 24px space','#b6aad7')
 const blob=await new Promise(resolve=>canvas.toBlob(resolve))
 if(!blob)throw Error()
 const file=new File([blob],'Militia-Adda.png',{type:'image/png'})
 const url=URL.createObjectURL(blob),panel=document.createElement('dialog')
 panel.className='posterPanel';panel.ariaLabel='Match poster'
 panel.innerHTML='<img alt="Squad poster"><div><a download="Militia-Adda.png">Save PNG</a><button id=sendPNG>Share</button><button id=exitPNG>Close</button></div>'
 panel.querySelector('img').src=url;panel.querySelector('a').href=url
 document.body.append(panel);panel.showModal()
 $('exitPNG').onclick=()=>panel.close()
 $('sendPNG').hidden=!navigator.canShare?.({files:[file]})
 $('sendPNG').onclick=async()=>{
  try{await navigator.share({files:[file]})}catch(e){if(e.name!=='AbortError')panel.querySelector('a').click()}
 }
 panel.onclose=()=>{URL.revokeObjectURL(url);panel.remove()}
}
