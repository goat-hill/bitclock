// Preserve the archive art, replacing sample clock and temperature fields at send time.
function liveLabels(g,n){
 const id=+n
 const w=outside(),sf=w?Math.round(w.c)+'°C':'—',v=Date.now()-lastRead<20000?roomValues:[]
 const room=v[1]==null?'—':Math.round(+v[1])+'°C',rh=v[2]==null?'—':v[2]+'%',co=v[0]??'—'
 const now=new Date(),format=opts=>now.toLocaleString('en-US',{timeZone:clockZone(),...opts})
 const hm=format({hour:'2-digit',minute:'2-digit',hour12:true}).split(' ')[0],day=format({weekday:'short'}).toUpperCase(),date=format({day:'2-digit'})
 const sky=w?skyName(w.icon):''
 const field=(text,x,y,width,height,size,dark=false,align='center')=>{
  g.fillStyle=dark?'black':'white';g.fillRect(x,y,width,height)
  g.fillStyle=dark?'white':'black';g.textAlign=align;g.textBaseline='middle';g.font='bold '+size+'px Helvetica,Arial'
  g.fillText(text,x+(align==='center'?width/2:align==='left'?1:width-1),y+height/2,width-2)
 }
 g.save()
 if(id===100||id===101){
  field(hm,205,0,55,23,15);field(sf,126,32,134,65,46);field(placeName()+'  /  '+(sky||'—'),0,142,264,34,16)
 }else if([105,106,107,108].includes(id)){
  field(hm,205,0,55,23,15);field(id===105||id===108?room:rh,138,34,124,63,43)
 }else if(id===111){
  field(hm,205,0,55,23,15,true);field(sf,195,149,68,27,16,true)
 }else if(id===112){
  field(hm,205,0,55,23,15);field(room,1,36,108,62,38);field(rh+' RH',1,105,108,34,17);field('CO₂ '+co,122,47,128,34,16,true)
 }else if(id===113){
  const digits=hm.replace(':','')
  for(let i=0;i<4;i++){field(digits[i],11+63*i,24,47,98,59,true);g.fillStyle='white';g.fillRect(7+63*i,72,56,3)}
  field(day+' '+date,4,138,105,34,20);field(sf,149,138,112,34,20)
 }else if(id===132){
  field(sky+'  '+sf,152,0,110,21,14);field(hm,0,22,264,90,94)
 }else if(id===133){
  field(hm,199,0,64,22,16);field(co+' ppm',5,148,102,27,16);field(room+'   '+rh+' RH',114,148,149,27,16)
 }else if(id===136){
  field(hm,38,75,188,70,65,true);field(rh+' RH',0,150,78,26,14,true);field(co+' ppm',84,150,96,26,14,true);field(room,194,150,70,26,14,true)
 }else if(id===137){
  field(day,188,0,76,27,17);field(date,184,27,80,79,64);field(sky,184,111,80,27,14);field(sf,181,138,83,37,25)
  g.fillStyle='white';g.beginPath();g.arc(88,88,58,0,Math.PI*2);g.fill()
  const t=format({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).split(':').map(Number)
  for(const [a,r,b] of [[(t[0]+t[1]/60)*Math.PI/6,46,6],[t[1]*Math.PI/30,64,3]]){
   g.strokeStyle='black';g.lineWidth=b;g.beginPath();g.moveTo(88,88);g.lineTo(88+Math.sin(a)*r,88-Math.cos(a)*r);g.stroke()
  }
  g.beginPath();g.arc(88,88,6,0,Math.PI*2);g.fillStyle='black';g.fill()
 }else if(id===138){
  field(hm,1,0,156,63,54,true);field(day+' '+date,184,149,80,27,14,true)
 }
 g.restore()
}
