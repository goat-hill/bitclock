;(()=>{
 const paper=el('design'),g=paper.getContext('2d',{willReadFrequently:true})
 const fonts=['Helvetica Neue','DIN Condensed','Georgia','Futura','Menlo','Avenir Next','Courier New','Times New Roman']
 const types=['Time','Date','AM / PM','Seconds','Outdoor','CO₂','Room','Humidity','VOC','NOx','Text','Rule','Conditions','Weekday','Month','Day','Year','24-hour time','Air status','Day progress','Motion','Loop','Location']
 const make=(type,x,y,size,font=0,text='',bold=true)=>({type,x,y,size,font,text,bold})
 const presets=[
  [make('Date',7,3,14,4),make('Location',138,3,14,4),make('Time',3,22,86),make('AM / PM',224,76,18),make('Rule',7,116,2),make('CO₂',7,130,24),make('Outdoor',152,130,23)],
  [make('Text',8,5,14,4,'ROOM  /  CO2'),make('Time',194,4,19,4),make('CO₂',5,28,53,3),make('Rule',8,97,1),make('Room',8,117,29),make('Humidity',152,117,29)],
  [make('Time',7,3,68,2),make('Seconds',197,22,40,4),make('Rule',9,86,1),make('Date',10,100,26,2),make('Outdoor',10,136,22,4)]
 ]
 presets.push(
  [make('Motion',0,0,158,0,'tunnel'),make('Time',166,34,34),make('Date',165,84,12,4),make('Outdoor',165,110,18)],
  [make('Weekday',8,4,25,2),make('Day',5,30,110,0),make('Month',151,40,18,4),make('Year',151,66,18,4),make('24-hour time',151,101,31),make('Day progress',8,158,6)],
  [make('Conditions',7,8,24),make('Outdoor',6,34,50),make('Rule',8,98,2),make('Text',8,110,13,4,'INDOORS'),make('Room',8,131,24),make('Time',154,117,37)]
 )
 const clone=v=>JSON.parse(JSON.stringify(v)),key='bit.designs.v1'
 let designs=[],items=clone(presets[0]),sel=0,night=false,drag=null,boxes=[]
 try{const a=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(a))designs=a.filter(x=>x?.items?.length&&x.items.every(y=>types.includes(y.type)&&fonts[y.font]))}catch{}
 fonts.forEach((name,i)=>el('family').add(new Option(name,i)))
 types.forEach(name=>el('addType').add(new Option(name,name)))
 let rule={},frameIndex=0
 const undo=[],redo=[]
 let layout=0,unit=0
 const state=()=>clone({items,sel,night,layout,unit,rule})
 function saveStep(){
  const next=state()
  if(JSON.stringify(next)===JSON.stringify(undo.at(-1)))return
  undo.push(next);if(undo.length>80)undo.shift()
  redo.length=0;historyButtons()
 }
 function historyButtons(){el('undo').disabled=!undo.length;el('redo').disabled=!redo.length}
 function restore(s){
  rule=clone(s.rule||{});syncRule();items=clone(s.items);night=!!s.night;unit=s.unit??s.degree??0;layout=s.layout??0
  el('degree').selectedIndex=unit;el('starter').selectedIndex=layout
  choose(Math.min(s.sel||0,items.length-1));historyButtons()
 }
 function moveHistory(from,to){if(from.length){to.push(state());restore(from.pop())}}
 el('undo').onclick=()=>moveHistory(undo,redo)
 el('redo').onclick=()=>moveHistory(redo,undo)
 document.addEventListener('keydown',e=>{
  if(tab!=='custom'||/INPUT|SELECT/.test(e.target.tagName))return
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();el(e.shiftKey?'redo':'undo').click();return}
  const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
  if(!d)return
  e.preventDefault();saveStep();const item=items[sel],k=e.shiftKey?10:1
  item.x=Math.max(0,Math.min(['Rule','Day progress'].includes(item.type)?131:263,item.x+d[0]*k));item.y=Math.max(0,Math.min(175,item.y+d[1]*k));choose(sel)
 })
 for(const [n,key] of labMap)for(const id of ['motionKey','labPick'])el(id).add(new Option(modes[n],key))
 el('labAdd').onclick=()=>{saveStep();items.push(make('Motion',12,12,144,0,el('labPick').value));choose(items.length-1)}
 el('drawAdd').onclick=()=>{el('addType').value='Loop';el('addLayer').click()}
 el('interval').onchange=e=>{saveStep();items[sel].interval=+e.target.value}
 const blank=()=>'0'.repeat(384),pixels=el('pixels'),pen=pixels.getContext('2d')
 function drawFrame(ctx,bits,x,y,w,h,grid=false){
  for(let i=0;i<384;i++){
   if(!grid&&bits[i]!=='1')continue
   if(grid)ctx.fillStyle=bits[i]==='1'?'#20211f':'#fff'
   const a=i%24,b=Math.floor(i/24),l=Math.round(a*w/24),t=Math.round(b*h/16)
   ctx.fillRect(x+l,y+t,Math.round((a+1)*w/24)-l-Number(grid),Math.round((b+1)*h/16)-t-Number(grid))
  }
 }
 function showFrame(){
  const frames=items[sel].bits
  frameIndex=Math.min(frameIndex,frames.length-1)
  pen.fillStyle='#dddcd6';pen.fillRect(0,0,240,160)
  drawFrame(pen,frames[frameIndex],0,0,240,160,true)
  el('frameCount').textContent=(frameIndex+1)+' / '+frames.length
  el('removeFrame').disabled=frames.length===1
  el('copyFrame').disabled=el('blankFrame').disabled=frames.length>=24
 }
 for(const id of ['prior','following','copyFrame','blankFrame','removeFrame'])el(id).onclick=()=>{
  const frames=items[sel].bits
  if(id==='prior'||id==='following')frameIndex=(frameIndex+frames.length+(id==='prior'?-1:1))%frames.length
  else{
   saveStep()
   if(id==='removeFrame')frames.splice(frameIndex,1)
   else{frames.splice(frameIndex+1,0,id==='copyFrame'?frames[frameIndex]:blank());frameIndex++}
  }
  showFrame();paint()
 }
 let ink=null,lastPixel=null
 function stroke(e){
  const r=pixels.getBoundingClientRect(),x=Math.floor((e.clientX-r.left)*24/r.width),y=Math.floor((e.clientY-r.top)*16/r.height)
  if(x<0||y<0||x>=24||y>=16)return
  const frames=items[sel].bits,b=frames[frameIndex],i=y*24+x
  ink??=b[i]==='1'?'0':'1'
  const [a,c]=lastPixel||[x,y],steps=Math.max(1,Math.abs(x-a),Math.abs(y-c)),bits=b.split('')
  for(let j=1;j<=steps;j++)bits[Math.round(c+(y-c)*j/steps)*24+Math.round(a+(x-a)*j/steps)]=ink
  frames[frameIndex]=bits.join('');lastPixel=[x,y];showFrame();paint()
 }
 pixels.onpointerdown=e=>{saveStep();pixels.setPointerCapture(e.pointerId);stroke(e)}
 pixels.onpointermove=e=>{if(ink!==null)stroke(e)}
 pixels.onpointerup=pixels.onpointercancel=pixels.onlostpointercapture=()=>{ink=null;lastPixel=null}
 function syncRule(){
  el('signPreview').hidden=true;el('testSign').textContent='Preview warning'
  for(const [id,value] of Object.entries({trigger:'',limit:1000,compare:'high',warning:''}))el(id).value=rule[id]??value
 }
 for(const id of ['trigger','limit','compare','warning'])el(id).onchange=e=>{
  saveStep();rule[id]=e.target.value
  if(id==='trigger'&&rule.trigger!=='')rule.limit=[1000,28,70,200,100][+rule.trigger]
  syncRule()
 }
 function output(ctx,d,test=false){
  const r=d.rule||{},reading=Date.now()-lastRead<20000?roomValues[r.trigger]:null
  const active=r.trigger!==''&&reading!=null&&r.limit!==''&&(r.compare==='low'?+reading<=+r.limit:+reading>=+r.limit)
  const sign=(active||test)&&designs.find(v=>v.name===r.warning)
  const face=sign||d
  render(ctx,face.items,face.night,face.degree)
  return !!sign
 }
 window.liveDesign=()=>{
  const c=document.createElement('canvas');c.width=264;c.height=176
  output(c.getContext('2d'),{items,night,degree:unit,rule})
  return c
 }
 el('testSign').onclick=()=>{
  const c=el('signPreview')
  if(!c.hidden){c.hidden=true;el('testSign').textContent='Preview warning';return}
  if(!output(c.getContext('2d'),{items,night,degree:unit,rule},true))return log('Choose a saved warning design first.')
  c.hidden=false;el('testSign').textContent='Close preview'
 }
 el('motionKey').onchange=e=>{saveStep();items[sel].text=e.target.value;paint()}
 function fields(useUnit=unit){
  const now=new Date(),fmt=opts=>now.toLocaleString('en-US',{timeZone:clockZone(),...opts})
  const f=useUnit===1,temp=n=>n==null?'—':Math.round(f?n*1.8+32:n)+'°'+(f?'F':'C')
  const vals=Date.now()-lastRead<20000?roomValues:[]
  return {Location:placeName().toUpperCase().slice(0,14),Conditions:outside()?skyName(outside().icon):'—',Weekday:fmt({weekday:'long'}),Month:fmt({month:'long'}),Day:fmt({day:'2-digit'}),Year:fmt({year:'numeric'}),'24-hour time':fmt({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),'Air status':vals[0]==null?'—':vals[0]>=1500?'Ventilate':vals[0]>=1000?'CO₂ rising':'CO₂ low',Time:fmt({hour:'2-digit',minute:'2-digit',hour12:true}).split(' ')[0],Date:fmt({weekday:'short',month:'short',day:'numeric'}).replace(',','').toUpperCase(),'AM / PM':fmt({hour:'numeric',hour12:true}).slice(-2),Seconds:String(now.getSeconds()).padStart(2,'0'),Outdoor:temp(outside()?.c),'CO₂':(vals[0]??'—')+' ppm',Room:temp(vals[1]),Humidity:(vals[2]??'—')+'% RH',VOC:'VOC '+(vals[3]??'—'),NOx:'NOx '+(vals[4]??'—')}
 }
 function render(g,items,night,unit){
  const data=fields(unit)
  g.fillStyle=night?'black':'white';g.fillRect(0,0,264,176);g.fillStyle=night?'white':'black';g.textBaseline='top'
  const bounds=items.map(v=>{
   const tick=Math.floor(Date.now()/(v.interval||900))
   if(v.type==='Loop'){
    const h=Math.round(v.size*2/3)
    drawFrame(g,v.bits[tick%v.bits.length],v.x,v.y,v.size,h)
    return [v.x,v.y,v.size,h]
   }
   if(v.type==='Motion'){
    g.drawImage(motionCanvas(v.text,tick%120,65,night),v.x,v.y,v.size,Math.round(v.size*2/3))
    return [v.x,v.y,v.size,Math.round(v.size*2/3)]
   }
   if(v.type==='Day progress'){
    const t=studioTime(),w=264-v.x*2
    g.fillRect(v.x,v.y,Math.round(w*(t.getHours()*60+t.getMinutes())/1440),v.size)
    return [v.x,v.y,w,Math.max(5,v.size)]
   }
   if(v.type==='Rule'){g.fillRect(v.x,v.y,264-2*v.x,v.size);return [v.x,v.y,264-2*v.x,Math.max(v.size,5)]}
   const text=v.type==='Text'?v.text:data[v.type]
   g.font=(v.bold?'700 ':'400 ')+v.size+'px "'+fonts[v.font]+'",Arial,sans-serif'
   g.fillText(text,v.x,v.y)
   return [v.x,v.y,Math.max(8,Math.ceil(g.measureText(text).width)),v.size]
  })
  const img=g.getImageData(0,0,264,176)
  for(let i=0;i<img.data.length;i+=4)img.data[i]=img.data[i+1]=img.data[i+2]=img.data[i]<145?0:255
  g.putImageData(img,0,0)
  return bounds
 }
 window.designCanvas=name=>{
  const d=designs.find(v=>v.name===name)
  if(!d)return null
  const out=document.createElement('canvas');out.width=264;out.height=176
  output(out.getContext('2d'),d)
  return out
 }
 function paint(){
  boxes=render(g,items,night,unit)
  const [x,y,w,h]=boxes[sel]
  Object.assign(el('outline').style,{left:x/2.64+'%',top:y/1.76+'%',width:Math.min(264-x,w)/2.64+'%',height:Math.min(176-y,h)/1.76+'%'})
  const clipped=boxes.some(([x,y,w,h])=>x+w>264||y+h>176)
  el('designerInfo').textContent=clipped?'An element reaches past the edge. Reduce size or reposition.':scene?.source===paper?'Live on clock · leave this page open':'Keep Bit Studio open for live updates.'
 }
 function choose(i){
  if(sel!==i)frameIndex=0
  sel=i
  el('layers').replaceChildren()
  items.forEach((v,j)=>{
   const b=document.createElement('button');b.textContent=v.type;b.setAttribute('aria-pressed',String(j===i));b.onclick=()=>choose(j);el('layers').append(b)
  })
  const v=items[i]
  el('flip').hidden=v.type!=='Loop';if(v.type==='Loop')showFrame()
  el('pace').hidden=!['Motion','Loop'].includes(v.type);el('interval').value=v.interval||900
  const rule=['Rule','Day progress'].includes(v.type)
  el('posX').max=rule?131:263
  for(const side of ['left','right','center'])el(side+'Layer').disabled=rule
  el('motionChoice').hidden=v.type!=='Motion';el('motionKey').value=v.text
  el('family').disabled=el('weight').disabled=['Motion','Loop','Rule','Day progress'].includes(v.type)
  el('fontSize').max=['Motion','Loop'].includes(v.type)?264:160
  el('words').hidden=v.type!=='Text';el('copyText').value=v.text;el('family').value=v.font
  el('fontSize').min=['Rule','Day progress'].includes(v.type)?1:8
  el('fontSize').value=v.size;el('posX').value=v.x;el('posY').value=v.y
  el('weight').setAttribute('aria-pressed',String(v.bold));el('dropLayer').disabled=items.length===1;paint()
 }
 for(const [id,prop] of Object.entries({posX:'x',posY:'y',fontSize:'size',family:'font',copyText:'text'})){
  el(id).oninput=e=>{
   const o=e.target
   if(o.type==='number'&&(!o.value||!o.checkValidity()))return
   saveStep();items[sel][prop]=prop==='text'?o.value:+o.value;paint()
  }
 }
 el('degree').onchange=()=>{saveStep();unit=el('degree').selectedIndex;paint()}
 el('weight').onclick=()=>{saveStep();items[sel].bold=!items[sel].bold;choose(sel)}
 el('centerLayer').onclick=()=>{saveStep();items[sel].x=Math.max(0,Math.round((264-boxes[sel][2])/2));choose(sel)}
 el('reverse').onclick=()=>{saveStep();night=!night;paint()}
 el('starter').onchange=el('loadDesign').onclick=()=>{saveStep();layout=el('starter').selectedIndex;items=clone(presets[el('starter').selectedIndex]);night=el('starter').selectedIndex===2;choose(0)}
 el('addLayer').onclick=()=>{saveStep();const t=el('addType').value;items.push(t==='Loop'?{...make(t,10,20,144),bits:[blank()]}:t==='Motion'?make(t,10,20,120,0,el('labPick').value):make(t,12,78,t==='Rule'?2:18,0,'Label'));choose(items.length-1)}
 el('dropLayer').onclick=()=>{saveStep();if(items.length>1){items.splice(sel,1);choose(Math.max(sel-1,0))}}
 function point(e){const r=paper.getBoundingClientRect();return [Math.round((e.clientX-r.left)*264/r.width),Math.round((e.clientY-r.top)*176/r.height)]}
 for(const handle of el('outline').children){
  handle.onpointerdown=e=>{
   e.preventDefault()
   const [x,y,w,h]=boxes[sel],v=items[sel],corner=handle.dataset.grip
   const left=corner.endsWith('w'),top=corner.startsWith('n')
   const ax=left?Math.min(264,x+w):x,ay=top?Math.min(176,y+h):y
   const [px,py]=point(e)
   handle.setPointerCapture(e.pointerId)
   let started=false
   handle.onpointermove=ev=>{
    const [mx,my]=point(ev)
    if(!started){if(mx===px&&my===py)return;saveStep();started=true}
    const dx=(left?-1:1)*(mx-px),dy=(top?-1:1)*(my-py)
    if(['Rule','Day progress'].includes(v.type)){
     v.x=Math.max(0,Math.min(131,x-dx))
     v.size=Math.max(1,Math.min(160,top?ay:176-ay,initial+dy))
     v.y=top?ay-v.size:y
    }else{
     const scale=1+(dx*w+dy*h)/(w*w+h*h)
     const max=Math.min(+el('fontSize').max,initial*(left?ax:264-ax)/Math.max(w,1),initial*(top?ay:176-ay)/h)
     v.size=Math.max(8,Math.min(Math.floor(max),Math.round(initial*scale)))
     const graphic=['Motion','Loop'].includes(v.type)
     if(!graphic)g.font=(v.bold?'700 ':'400 ')+v.size+'px "'+fonts[v.font]+'",Arial,sans-serif'
     const width=graphic?v.size:Math.ceil(g.measureText(v.type==='Text'?v.text:fields()[v.type]).width)
     v.x=left?Math.max(0,ax-width):ax
     v.y=top?Math.max(0,ay-(graphic?Math.round(v.size*2/3):v.size)):ay
    }
    el('fontSize').value=v.size;el('posX').value=v.x;el('posY').value=v.y;paint()
   }
   const initial=v.size
   handle.onpointerup=handle.onpointercancel=handle.onlostpointercapture=()=>{handle.onpointermove=null}
  }
 }
 paper.onpointerdown=e=>{
  const [x,y]=point(e)
  for(let i=items.length-1;i>=0;i--){
   const [a,b,w,h]=boxes[i]
   if(x>=a&&x<=a+w&&y>=b&&y<=b+h){choose(i);drag=[x-a,y-b];paper.setPointerCapture(e.pointerId);break}
  }
 }
 paper.onpointermove=e=>{
  if(!drag)return
  const [x,y]=point(e),v=items[sel]
  if(!drag.started){saveStep();drag.started=true}
  v.x=Math.max(0,Math.min(['Rule','Day progress'].includes(v.type)?131:263,x-drag[0]));v.y=Math.max(0,Math.min(175,y-drag[1]))
  el('posX').value=v.x;el('posY').value=v.y;paint()
 }
 paper.onlostpointercapture=paper.onpointercancel=paper.onpointerup=()=>{drag=null}
 function menu(){
  const sign=el('warning');sign.replaceChildren(new Option('Choose a saved face',''));designs.forEach(d=>sign.add(new Option(d.name,d.name)));syncRule()
  const o=el('library');o.length=1;designs.forEach((v,i)=>o.add(new Option(v.name,i)))
 }
 function persist(){
  try{localStorage.setItem(key,JSON.stringify(designs));menu();return true}catch{log('Browser storage unavailable');return false}
 }
 el('saveDesign').onclick=()=>{
  const name=el('faceName').value.trim()
  if(!name)return el('faceName').focus()
  const i=designs.findIndex(v=>v.name===name)
  if(i>=0&&!secondClick('saveDesign','Replace?',name))return
  const j=i<0?designs.length:i
  designs[j]={name,items:clone(items),night,layout,rule:clone(rule),degree:el('degree').selectedIndex}
  if(persist()){el('library').value=j;log('Saved in this browser · '+name)}
 }
 el('library').onchange=e=>{
  const v=designs[e.target.value];if(!v)return
  el('faceName').value=v.name;saveStep();restore(v)
 }
 el('removeDesign').onclick=()=>{const i=el('library').value;if(i!==''&&secondClick('removeDesign','Delete?',designs[i].name)){designs.splice(+i,1);persist()}}
 el('editorStop').onclick=()=>{stopScene();paint()}
 el('editorSend').onclick=()=>userSend(async()=>{paint();await startScene(paper)})
 el('exportDesign').onclick=()=>{paint();const a=document.createElement('a');a.download='Bit-Studio.png';a.href=paper.toDataURL();a.click()}
 el('duplicate').onclick=()=>{saveStep();const v=clone(items[sel]);v.y=Math.min(160,v.y+12);items.push(v);choose(items.length-1)}
 el('front').onclick=()=>{saveStep();items.push(items.splice(sel,1)[0]);choose(items.length-1)}
 for(const side of ['left','right'])el(side+'Layer').onclick=()=>{saveStep();const v=items[sel];v.x=side==='left'?6:Math.max(0,258-boxes[sel][2]);choose(sel)}
 menu();choose(0);historyButtons()
 setInterval(()=>{if(tab==='custom'||scene?.source===paper)paint()},200)
})()
