// Stable keys keep saved designs and playlists independent of gallery order.
const labMap=new Map(),liveArt=new Map()
function registerLabs(){
 const unique=new Map()
 for(const group of LABS)for(const [key,name] of group.modes||[])if(!unique.has(key))unique.set(key,name)
 groups.Motion=[]
 for(const [key,name] of [...unique].sort(([a],[b])=>a.localeCompare(b))){
  const n=200+labMap.size
  labMap.set(n,key);modes[n]=name
  groups.Motion.push(n);groups.All.push(n)
  el('face').add(new Option(name,n))
  const img=motionCanvas(key,0).toDataURL()
  frames[n]=[img,img]
 }
}
function studioTime(){
 const now=new Date()
 return new Date(now.toLocaleString('en-US',{timeZone:clockZone()}))
}
function motionCanvas(key,step,energy=65,invert=false){
 const surface=document.createElement('canvas');surface.width=264;surface.height=176
 const now=studioTime(),fresh=Date.now()-lastRead<20000
 const vals=labels.map((_,i)=>fresh&&roomValues[i]!=null?Number(roomValues[i]):'—')
 const opts={now,co2:vals[0],sensors:vals,energy,invert,minutes:now.getHours()*60+now.getMinutes(),mood:vals[0]>=1500?'alert':'idle',onebit:true}
 drawLab(surface,key,step,opts)
 if(key==='weather'){
  const c=surface.getContext('2d'),w=outside()
  c.fillStyle='white';c.fillRect(0,130,264,46)
  c.fillStyle='black';c.font='bold 16px sans-serif';c.textAlign='left';c.textBaseline='middle'
  c.fillText(w?skyName(w.icon):'Weather unavailable',6,153,170)
  c.textAlign='right';c.fillText(w?Math.round(w.c)+'°C':'—',258,153)
 }
 return surface
}
function skyName(icon){return ['Unavailable','Clear','Cloudy','Foggy','Partly cloudy','Partly cloudy','Rain','Snow','Sunny','Thunderstorms'][icon]||'Unavailable'}
const weatherFaces=[2,8,9,10,11,12,13,14,15,18,20,42,100,101,111,113,132,137]
function paintWeather(g,id){
 const w=outside(),sky=w?skyName(w.icon):'—',temp=w?Math.round(w.c)+'°C':'—'
 function line(x,y,width,height,value,sz,dark=false){
  g.fillStyle=dark?'black':'white';g.fillRect(x,y,width,height)
  g.fillStyle=dark?'white':'black';g.textAlign='center';g.textBaseline='middle';g.font='bold '+sz+'px Arial'
  g.fillText(value,x+width/2,y+height/2,width-3)
 }
 if(id===2){
  line(3,0,173,23,sky,16)
  line(1,30,260,112,temp,67)
  line(0,144,264,32,placeName().toUpperCase()+'  ·  '+studioTime().toLocaleDateString('en-US',{weekday:'short',day:'numeric'}),14)
  line(175,0,88,22,studioTime().toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'}),13)
 }else if(id===42){
  line(140,115,124,20,sky,14);line(140,136,124,40,temp,29)
 }else if(id===18){line(171,89,93,35,sky,13,true);line(171,127,93,33,temp,18,true)}
 else if(id===20){line(218,134,46,22,'OUT',12);line(218,156,46,20,temp,12)}
 else if(id>=12&&id<=14){line(157,129,107,18,sky,13);line(157,147,107,23,temp,16)}
 else if(id===10)line(96,144,168,32,sky+'  '+temp,14)
 else if(id>=8&&id<=15)line(155,146,109,29,sky+'  '+temp,13,id===8||id===11)
 else if(id>=100)liveLabels(g,id)
}
const bitmapCache=new Map()
function preview(n,step,target){
 if(labMap.has(n)){target(motionCanvas(labMap.get(n),step).toDataURL());return}
 const url=frames[n][step%frames[n].length]
 if(!weatherFaces.includes(n)){target(url);return}
 let im=bitmapCache.get(url)
 if(!im){im=new Image();bitmapCache.set(url,im);im.src=url}
 function ready(){
  if(!im.naturalWidth)return
  const c=document.createElement('canvas');c.width=264;c.height=176
  const g=c.getContext('2d');g.drawImage(im,0,0,264,176);paintWeather(g,n);target(c.toDataURL())
 }
 if(im.complete)ready();else im.addEventListener('load',ready,{once:true})
}
function renewGallery(){
 for(const b of el('grid').children){
  const n=Number(b.dataset.mode)
  if(weatherFaces.includes(n)||labMap.has(n))preview(n,0,url=>b.querySelector('img').src=url)
 }
 if(tab==='faces')drawFace()
}
