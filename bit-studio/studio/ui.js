const corners=[[[271,160],[409,153],[408,247],[273,258]],[[256,176],[431,165],[428,283],[257,302]],[[255,171],[384,163],[383,251],[255,263]],[[305,129],[426,124],[424,215],[306,224]],[[255,172],[431,162],[428,278],[257,296]]]
let shell=0,index=41,frame=0,playing=true,tab='faces',category='All',ticker
function project(){
 const [[x,y],[a,b],[c,d],[e,l]]=corners[shell],s=el('stage').getBoundingClientRect().width/660,
 p=a-c,q=e-c,r=x-a+c-e,u=b-d,v=l-d,w=y-b+d-l,g=(r*v-q*w)/(p*v-q*u),h=(p*w-r*u)/(p*v-q*u)
 el('glass').style.transform='matrix3d('+[(a-x+g*a)*s/264,(b-y+g*b)*s/264,0,g/264,(e-x+h*e)*s/176,(l-y+h*l)*s/176,0,h/176,0,0,1,0,x*s,y*s,0,1]+')'
 el('glass').style.clipPath=shell===1?'polygon(8% 0,100% 0,100% 100%,0 100%,0 22%)':'none'
}
if(window.ResizeObserver)new ResizeObserver(project).observe(el('stage'))
function chooseCase(n){
 shell=(n+5)%5;el('caseName').selectedIndex=shell;el('shell').src=shells[shell];project()
}
el('caseName').onchange=e=>chooseCase(e.target.selectedIndex)
el('prevCase').onclick=()=>chooseCase(shell-1)
el('nextCase').onclick=()=>chooseCase(shell+1)
const groups={
 All:[41,42,40,20,29,6,16,22,30,27,26,21,14,25,23,31,17,12,28,1,2,3,4,7,8,9,10,11,13,15,18,19,24,32,33,34,35],
 Clocks:[41,42,40,22,23,1,8,9,10,11,12,13,14,15,24],
 Scenes:[29,6,30,27,26,31],
 Signals:[16,17,18,19,20,21],
 Room:[25,32,33,34,35,28,3,2,7,4]
}
let savedFaces=[]
try{savedFaces=JSON.parse(localStorage.getItem('bit.favorites')||'[]')}catch{}
let extraId=100
for(const [name,items] of Object.entries(archive)){
 groups[name]=[]
 for(const [label,seq] of Object.entries(items)){
  const id=extraId++;groups[name].push(id);groups.All.push(id);frames[id]=seq;modes[id]=label;el('face').add(new Option(label,id))
 }
}
registerLabs()
groups.Favorites=savedFaces.filter(n=>groups.All.includes(n))
el('keep').onclick=()=>{
 const a=groups.Favorites,i=a.indexOf(index)
 if(i<0)a.push(index);else a.splice(i,1)
 try{localStorage.setItem('bit.favorites',JSON.stringify(a))}catch{}
 if(category==='Favorites')filter('Favorites');else chooseFace(index)
}
function drawFace(){
 const n=index
 preview(n,frame,src=>{if(index===n){el('zoom').src=src;el('glass').src=src}})
}
function tick(){
 clearInterval(ticker)
 if(playing&&tab==='faces'&&frames[index].length>1)ticker=setInterval(()=>{frame++;drawFace()},index===40||index===41?1000:index===27?1500:index===4?2500:720)
}
function chooseFace(n){
 if(!n)return
 index=n;frame=0
 el('keep').textContent=groups.Favorites.includes(n)?'★ Saved':'☆ Save to favorites'
 el('delivery').textContent=labMap.has(n)?'Motion study · keep Studio open':weatherFaces.includes(n)?'Local outdoors · sample clock layout':[100,101,105,106,107,108,111,112,113,132,133,136,137,138].includes(n)?'Sample preview · live values when streamed':n>=100?'Art simulation · sample data':[41,42].includes(n)?'Built in · sample preview':'On device · sample preview'
 el('face').value=n;el('title').textContent=modes[n]
 const kind=Object.keys(groups).slice(1).find(k=>groups[k].includes(n))
 el('kind').textContent=kind+'   /   '+String(groups.All.indexOf(n)+1).padStart(2,'0')
 for(const b of el('grid').children){
  const active=+b.dataset.mode===n
  b.classList.toggle('selected',active)
  b.setAttribute('aria-pressed',active)
  b.querySelector('i').textContent=active?'✓':frames[+b.dataset.mode].length>1?'▶':''
 }
 el('play').hidden=frames[n].length<=1
 drawFace();tick();controls()
}
el('search').oninput=()=>filter(category,true)
function filter(k,search=false){
 el('motionExtras').hidden=k!=='Motion'
 if(!search)el('search').value=''
 const q=el('search').value.toLowerCase().trim()
 if(k==='Favorites'&&!groups.Favorites.length){log('Save a face with ☆ to start your collection.');k='All'}
 category=k
 for(const b of el('filters').children)b.classList.toggle('on',b.textContent===k)
 el('grid').replaceChildren()
 const matches=groups[k].filter(n=>modes[n].toLowerCase().includes(q))
 el('count').textContent=matches.length
 if(!matches.length)el('grid').textContent='No matching faces.'
 for(const n of matches){
  let b=document.createElement('button');b.dataset.mode=n
  const img=new Image();img.alt='';preview(n,0,url=>img.src=url)
  const label=document.createElement('span');label.textContent=modes[n];label.append(document.createElement('i'));b.append(img,label)
  b.onclick=()=>{chooseFace(n);if(el('title').getBoundingClientRect().top<0)el('casePanel').scrollIntoView({behavior:'smooth'})}
  el('grid').append(b)
 }
 markPanel(onPanel);chooseFace(matches.includes(index)?index:matches[0])
}
for(const k of Object.keys(groups)){
 const b=document.createElement('button');b.textContent=k;b.onclick=()=>filter(k);el('filters').append(b)
}
for(const n of [25,32,33,34,35]){
 const b=document.createElement('button');b.textContent=modes[n].replace(' history','')
 b.onclick=()=>action(()=>select(n));el('history').append(b)
}
function shift(delta){const list=Array.from(el('grid').children,b=>+b.dataset.mode);if(!list.length)return;chooseFace(list[(list.indexOf(index)+delta+list.length)%list.length])}
el('prev').onclick=()=>shift(-1);el('next').onclick=()=>shift(1)
el('play').onclick=()=>{playing=!playing;el('play').textContent=playing?'Ⅱ Pause':'▶ Play';tick()}
document.addEventListener('keydown',e=>{
 if(tab!=='faces'||['SELECT','INPUT'].includes(e.target.tagName))return
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();shift(e.key==='ArrowLeft'?-1:1)}
})
function visit(name){
 el('labs').hidden=name!=='labs'
 tab=name
 if(name==='lists')queues.render()
 if(name==='labs'&&!el('labFrame').getAttribute('src'))el('labFrame').src='./archive/labs.html'
 for(const b of el('nav').children){
  const active=b.dataset.tab===name
  el(b.dataset.tab).hidden=!active;b.classList.toggle('on',active);b.setAttribute('aria-pressed',active)
 }
 if(tab==='faces')project()
 tick()
}
for(const b of el('nav').children)b.onclick=()=>visit(b.dataset.tab)
for(const b of document.querySelectorAll('[data-jump]'))b.onclick=()=>visit(b.dataset.jump)

function wifiFields(raw){
 if(!raw.startsWith('WIFI:'))throw Error('Use a Wi-Fi QR code.')
 let data={},piece='',escaped=false
 for(const c of raw.slice(5)+';'){
  if(escaped){piece+=c;escaped=false}
  else if(c==='\\')escaped=true
  else if(c===';'){let pos=piece.indexOf(':');if(pos>0)data[piece.slice(0,pos)]=piece.slice(pos+1);piece=''}
  else piece+=c
 }
 if(!data.S||/[|\0]/.test(data.S)||bytes(data.S).length>31||bytes(data.P||'').length>63||/EAP/i.test(data.T||''))throw Error('Unsupported network. Choose personal Wi-Fi with a shorter name.')
 if(!data.P&&data.T!=='nopass')throw Error('This QR code has no Wi-Fi password.')
 return data
}
el('qr').onchange=async e=>{
 let bitmap
 try{
  const file=e.target.files[0];if(!file)return
  bitmap=await createImageBitmap(file)
  const c=document.createElement('canvas'),k=Math.min(1,1800/Math.max(bitmap.width,bitmap.height))
  c.width=bitmap.width*k;c.height=bitmap.height*k
  const ct=c.getContext('2d');ct.drawImage(bitmap,0,0,c.width,c.height)
  const qr=jsQR(ct.getImageData(0,0,c.width,c.height).data,c.width,c.height)
  if(!qr)throw Error('No QR code found. Try a closer crop.')
  const data=wifiFields(qr.data)
  el('ssid').value=data.S;el('pass').value=data.P||'';el('manual').open=true
  el('qrInfo').textContent='Review the network name, then send it to your connected panel.'
 }catch(err){el('pass').value='';el('qrInfo').textContent=err.message}
 finally{bitmap?.close();e.target.value=''}
}
chooseCase(0);filter('All');visit('faces')

function secondClick(id,label,key){
 const b=el(id)
 if(b.pending){const match=b.pending.key===key;b.pending.reset();if(match)return true}
 const original=b.textContent
 const reset=()=>{clearTimeout(timer);b.textContent=original;b.pending=null}
 const timer=setTimeout(reset,4000)
 b.pending={key,reset};b.textContent=label
 return false
}
