
const el=id=>document.getElementById(id),svc='ec2f3aa0-4ed8-71bd-f147-b2bc37195232',studioId='1a5a0118-4ed8-71bd-f147-b2bc37195232'
let onPanel=0,limited=false
const modes={4:"Auto rotate",8:"Cyberpunk",9:"Modern",10:"Bauhaus",11:"ASCII clock",12:"Square dial",13:"Round dial",14:"Rally",15:"Overpass",1:'Clock',2:'Weather',3:'Sensor grid',6:'Terminal Crab',7:'CSI radar',16:'Topo',17:'Pulse',18:'Scope',19:'ASCII',20:'Iris',21:'Orbit',22:'Modular',23:'World time',24:'Calendar',25:'CO₂ history',26:'Coffee',27:'Chess',28:'XT',29:'Lunar',30:'Lighthouse',31:'City',32:'Temperature history',33:'Humidity history',34:'VOC history',35:'NOx history',36:'Panel test',37:'Media',39:'Phone Share',40:'Second hand',41:'Pendulum Cat',42:'Daylight'}
for(const [n,s] of Object.entries(modes))if(+n<36||+n>=40)el('face').add(new Option(s,n))
el('face').value=29
const local=false
const labels=['CO₂','Temp','Humidity','VOC','NOx'],units=['ppm','°C','%','index','index']
let roomValues=[],weatherNow=null,weatherTask=null,weatherRetry=0
let pollJob=null,hasIP=false,shareUntil=0,wxDue=0,scene=null,sceneTimer
let device,service,control,mode,flags,sensors=[],lan=false,streaming=false,media=null,url,seq=0,version='',busy=false,first=true,lastRead=0,session=0
const log=t=>el('state').textContent=t
const bytes=s=>new TextEncoder().encode(s)
function outside(){
 return weatherNow&&Date.now()/1000>=weatherNow.time&&Date.now()/1000-weatherNow.time<2700?weatherNow:null
}
function weatherLabel(){
 const w=outside()
 return w?placeName()+' · '+skyName(w.icon)+' · '+w.c+'°C / '+Math.round(w.c*1.8+32)+'°F · '+new Date(w.time*1000).toLocaleTimeString('en-US',{timeZone:clockZone(),hour:'numeric',minute:'2-digit'})+' '+clockZone():placeName()+' · conditions unavailable'
}
async function refreshWeather(){
 if(!place||weatherTask||Date.now()<weatherRetry)return
 weatherRetry=Date.now()+120000
 const source=weatherTask=place
 try{
  const resp=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+source.latitude+'&longitude='+source.longitude+'&current=temperature_2m,weather_code,is_day&timeformat=unixtime',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(7000)})
  const w=(await resp.json()).current,c=w.temperature_2m,k=w.weather_code,age=Date.now()/1000-w.time
  if(!Number.isFinite(c)||!Number.isFinite(k)||!Number.isFinite(age)||age<0||age>=2700||c< -60||c>60)throw Error()
  const icon=k>=95?9:k>=85||k>=71&&k<80?7:k>=51?6:k>=45?3:k===3?2:k>0?w.is_day?4:5:w.is_day?8:1
  if(source!==place)return
  weatherNow={c,icon,time:w.time};weatherRetry=Date.now()+600000;wxDue=0
 }catch{}finally{if(source!==place)return;weatherTask=null;el('outdoor').textContent=weatherLabel();queueMicrotask(renewGallery)}
}
setInterval(()=>{if(weatherNow&&!outside()){weatherNow=null;renewGallery()}el('outdoor').textContent=weatherLabel();refreshWeather()},60000)
setupLocation();refreshWeather()
function room(values=[]){
 el('room').replaceChildren()
 labels.forEach((name,i)=>{
 const div=document.createElement('div'),b=document.createElement('b')
 div.textContent=name+' · '+units[i];b.textContent=values[i]??'—';div.append(b);el('room').append(div)
 })
}
function clock(){
 el('clock').textContent=new Date().toLocaleString('en-US',{timeZone:clockZone(),dateStyle:'medium',timeStyle:'medium'})
}
clock();setInterval(clock,1000);room()
function hasNox(){return ['1.2.4-bitclock','1.2.5-bitclock'].includes(version)||/^1[.]2[.][0123]-pulse-art$/.test(version)}
function controls(){
 const online=!!mode&&!busy&&!streaming
 for(let k of ['zone','test','join'])el(k).disabled=!online
 el('nx').disabled=!online||!control||!hasNox()
 el('limits').disabled=!online||!control
 el('lan').disabled=!online||!control||!local
 el('unlink').disabled=!online||!control||!lan
 el('send').disabled=!(control&&media&&online)
 el('stream').disabled=!streaming&&!(online&&control&&media===el('film'))
 el('stream').textContent=streaming?'Stop stream':'Start stream'
 el('connect').disabled=busy||streaming
 el('share').disabled=!online||!local
 el('retry').disabled=!online
 el('limited').hidden=!limited
 el('warn').hidden=!el('warn').textContent
 el('dot').className=mode?'live':''
 const target=+el('face').value
 el('apply').textContent=target>=100?'Stream to clock':'Send to clock'
 el('applied').textContent=mode&&onPanel===target?'✓ On clock':scene?.source===target?'Streaming':''
 for(const button of el('history').children)button.disabled=!online
 el('connectText').textContent=device?'Disconnect':'Connect panel'
}
controls()
if(!local)el('lanState').textContent='For Wi-Fi, open “Open Bit Studio.command” in Finder. Bluetooth works here.'
async function action(fn,quiet=false){
 if(busy)return
 if(pollJob&&!quiet){await pollJob;if(busy)return}
 busy=true;if(!quiet)controls()
 try{await fn()}catch(e){if(!quiet)log(e.message||'Connection error');if(!quiet)streaming=false}
 finally{busy=false;if(!quiet)controls()}
}
const post=async()=>{throw Error('This feature requires the desktop launcher.')}
function markPanel(n){
 onPanel=n
 controls()
 for(const b of el('grid').children)b.classList.toggle('current',+b.dataset.mode===n)
}
function reset(){
 queues.cancel();roomValues=[];hasIP=false;stopScene();wxDue=0;liveStop();endMirror()
 markPanel(0);limited=false;el('note').textContent='';el('pass').value='';el('lanState').textContent=''
 session++;streaming=false;device=service=mode=control=flags=null;lan=false;first=true;sensors=[];room()
 for(const id of ['active','source','wifi','warn','sync'])el(id).textContent=''
 el('networkShortcut').textContent='Wi-Fi setup ↗';el('version').textContent='Disconnected';controls()
}
async function syncTime(){
 const p=new Uint8Array(5);p[0]=1;new DataView(p.buffer).setUint32(1,Math.floor(Date.now()/1000),true)
 await control.writeValueWithResponse(p)
}
async function read(){
 const now=session
 await syncPlace()
 let mask=31
 if(control)try{
 const r=await control.readValue()
 if(r.byteLength<20)throw Error('Incomplete control status')
 if(now!==session)return
 const dt=Math.round(Date.now()/1000)-r.getUint32(0,true),alarm=r.getUint32(8,true)&255,age=r.getUint32(16,true)
 mask=r.getUint32(12,true)
 el('sync').textContent='Panel and browser differ by '+Math.abs(dt)+' s · selected time zone shown above'
 if(first){if(hasNox())el('nx').value=r.getUint16(9,true);el('co').value=r.getUint16(6,true);el('voc').value=r.getUint16(4,true);first=false}
 el('warn').textContent=alarm?'Alert active · '+[alarm&1?'CO₂':'',alarm&2?'VOC':'',alarm&4?'NOx':''].filter(Boolean).join(' + '):''
 if(lan)el('lanState').textContent=age===4294967295?'Waiting for the clock to reach this Mac…':'Clock reached this Mac '+age+' s ago'
 }catch(e){if(now!==session)return; throw Error('Status delayed. Retrying automatically.')}
 const vals=[]
 for(const [i,ch] of sensors.entries()){
 if(!ch){vals.push(null);continue}
 let r
 try{r=await ch.readValue()}catch{vals.push(null);continue}
 const v=i===0?r.getUint16(0,true):i<3?r.getFloat32(0,true):r.getInt32(0,true)
 const [a,b]=[[1,65534],[-40,125],[0,100],[1,500],[1,500]][i]
 vals.push((mask>>i&1)&&Number.isFinite(v)&&v>=a&&v<=b?v.toFixed(i===1?1:0):null)
 }
 const selected=(await mode.readValue()).getUint8(0),wifiInfo=flags?await flags.readValue().catch(()=>null):null,wifi=wifiInfo?.getUint8(0)
 if(now!==session)return
 if(wifi!=null)hasIP=!!(wifi&2)
 roomValues=vals
 if(['1.2.1-pulse-art','1.2.2-pulse-art','1.2.3-pulse-art','1.2.4-bitclock','1.2.5-bitclock'].includes(version)){
  el('wx').textContent=mask&512?'Current outdoor conditions':mask&256?'Period forecast on clock':'Waiting for outdoor weather'
  if(control&&Date.now()>wxDue){
   wxDue=Date.now()+120000
   try{
    const path=await service.getCharacteristic('32efee1d-9566-47e2-b880-0026d48c1f81')
    const grid=new TextDecoder().decode(await path.readValue()).split('\0')[0].split('|')[0]
    if(place&&grid===place.path){
     const current=outside()
     if(!current){wxDue=Date.now()+6000;refreshWeather()}
     else if(session===now&&control){
      const temp=Math.round(current.c*1.8+32),modern=/^1[.]2[.][2345]-/.test(version)
      const packet=Uint8Array.of(modern?6:5,current.icon,temp&255,temp>>8,...(modern?[0,0,0,0]:[]))
      if(modern)new DataView(packet.buffer).setUint32(4,current.time,true)
      await control.writeValueWithResponse(packet)
      wxDue=Date.now()+600000
      el('wx').textContent='Outdoor conditions sent · '+weatherLabel()
     }
    }
   }catch{el('wx').textContent='Weather sync delayed · retrying'}
  }
 }
 markPanel(selected);room(vals);el('active').textContent='Selected · '+(modes[selected]||'Face '+selected)
 el('source').textContent=vals.filter(v=>v!=null).length+'/5 '+(control?'fresh and in range':'in range · freshness unknown')+' · '+new Date().toLocaleTimeString()+(vals.includes(null)?' · — warming up or unavailable':'')
 el('wifi').textContent=wifi==null?'Wi-Fi status unavailable':wifi&2?'Connected · The panel has an IP address':wifi&1?'Wi-Fi started but has no address. Check that your network supports 2.4 GHz.':'Panel Wi-Fi has not started.'
 if(wifiInfo?.byteLength>=3&&!(wifi&2)){
  const reason=wifiInfo.getUint8(1),stage=wifiInfo.getUint8(2)
  const why={2:'Authentication expired.',15:'The key exchange timed out.',200:'The panel lost the Wi-Fi signal.',201:'Network not found. Check for a 2.4 GHz network with this name.',202:'Authentication failed. Share the current password again.',203:'The access point declined association.',204:'Wi-Fi handshake timed out. Check the password and security settings.',205:'Connection failed.',210:'Network found but its security mode is incompatible.',211:'The network does not meet the panel’s security settings.',212:'Signal too weak. Move closer to the access point.'}
  if(stage===2)el('wifi').textContent='Joined the access point. Waiting for an address from DHCP.'
  else if(reason)el('wifi').textContent=(why[reason]||'Last Wi-Fi attempt failed.')+'  ·  Code '+reason
 }
 el('networkShortcut').textContent=wifi&2?'Wi-Fi online ↗':'Wi-Fi setup ↗'
 lastRead=Date.now();if(tab==='faces')drawFace()
}
function basicControls(){
 control=null;limited=true;lan=false
 el('note').textContent='Chrome did not find a usable panel control. Direct time sync, media and alert settings need it. You can still share Wi-Fi and change faces.'
 el('sync').textContent='Set the zone below. The panel can get network time once Wi-Fi connects.'
}
async function discoverControl(){
 const token=session
 let found=null
 try{found=await service.getCharacteristic(studioId)}catch{
  try{found=(await service.getCharacteristics()).find(c=>c.uuid.toLowerCase()===studioId)}catch{}
 }
 if(token!==session)return
 if(['1.1.9-pulse-art','1.2.0-pulse-art','1.2.1-pulse-art','1.2.2-pulse-art','1.2.3-pulse-art','1.2.4-bitclock','1.2.5-bitclock'].includes(version)&&!found){
  // The existing, encrypted app selector is visible even on a pre-1.1.8 service cache.
  const app=mode
  found={
   async readValue(){
    const packet=await app.readValue()
    if(packet.byteLength!==23||packet.getUint8(1)!==73||packet.getUint8(2)!==90)throw Error('Compatibility transport unavailable')
    return new DataView(packet.buffer,packet.byteOffset+3,20)
   },
   writeValueWithResponse(data){return app.writeValueWithResponse(Uint8Array.of(73,90,...data))}
  }
 }
 if(!found)return basicControls()
 try{
  const r=await found.readValue()
  if(r.byteLength!==20)throw Error('Unexpected status')
  if(token!==session)return
  control=found;limited=false;first=true
  el('note').textContent='All panel controls are available.'
  if(Math.abs((Date.now()/1000)-r.getUint32(0,true))>1)await syncTime()
 }catch{if(token===session)basicControls()}
}
el('retry').onclick=()=>action(async()=>{
 if(version==='1.1.7-pulse-art')return log('This version needs the firmware update for advanced settings.')
 service=await device.gatt.getPrimaryService(svc)
 await discoverControl();await read()
 log(control?'Advanced controls restored.':'Basic connection active. See the Bluetooth steps below.')
})
async function connect(saved){
 if(!navigator.bluetooth){visit('setup');throw Error('Bluetooth unavailable in this browser. See phone options under Connection.')}
 const d=saved||await navigator.bluetooth.requestDevice({filters:[{services:[svc]}]})
 device=d;log('Connecting…')
 d.addEventListener('gattserverdisconnected',()=>{if(device===d){reset();log('Lost connection. Reconnect to resume.')}},{once:true})
 try{
 service=await(await d.gatt.connect()).getPrimaryService(svc)
 const ch=id=>service.getCharacteristic(id)
 version=new TextDecoder().decode(await(await ch('d568bf56-7527-4fe0-9cc5-7c6968613592')).readValue()).replace(/\0/g,'').trim()
 el('version').textContent='BitClock / '+version.split('-')[0]
 el('buildInfo').textContent='Installed '+version.split('-')[0]+(version==='1.2.5-bitclock'?' · Current':' · BitClock build 1.2.5')
 if(!['1.1.7-pulse-art','1.1.8-pulse-art','1.1.9-pulse-art','1.2.0-pulse-art','1.2.1-pulse-art','1.2.2-pulse-art','1.2.3-pulse-art','1.2.4-bitclock','1.2.5-bitclock'].includes(version))throw Error('This portal requires Atlas 1.1.7 or firmware 1.1.8–1.2.5.')
 mode=await ch('3504c5e2-0aee-43eb-9aa2-f77346e249ea')
 flags=await ch('32f4b3c3-d9b2-4d26-8da6-c9e88711b65d').catch(()=>null)
 for(const key of [0x2b8c,0x2a6e,0x2a6f,0x2be7,0x2bd2])sensors.push(await ch(key).catch(()=>null))
 if(version!=='1.1.7-pulse-art')await discoverControl()
 else el('sync').textContent='Atlas uses network time. Use Sync to clock for time zone changes.'
 pendingLocation=true
 if(autoPlace)locate()
 try{await read()}catch{if(!d.gatt.connected)throw Error('Bluetooth disconnected during setup');el('source').textContent='Waiting for readings'}
 try{if(d.id)localStorage.setItem('bitclock.lastPanel',d.id)}catch{}
 log(control?'Connected · Time checked':limited?'Connected · Basic controls':'Connected · Atlas 1.1.7')
 }catch(e){d.gatt.disconnect();reset();throw e}
}
el('connect').onclick=()=>action(async()=>{
 if(device){
  try{localStorage.removeItem('bitclock.lastPanel')}catch{}
  device.gatt.disconnect();reset();log('Disconnected');return
 }
 await connect()
})
window.addEventListener('load',async()=>{
 try{
  const id=localStorage.getItem('bitclock.lastPanel')
  if(!id||!navigator.bluetooth?.getDevices)return
  const d=(await navigator.bluetooth.getDevices()).find(x=>x.id===id)
  if(d&&!busy&&!device)await action(()=>connect(d))
 }catch{}
})
setInterval(()=>{if(mode&&!busy&&!streaming&&!pollJob&&Date.now()>shareUntil)pollJob=read().catch(()=>{}).finally(()=>{pollJob=null})},5000)
setInterval(()=>{if(mode&&lastRead&&Date.now()-lastRead>16000){room();el('source').textContent='Readings stale · waiting for the clock'}},3000)
async function select(n){
 if(n!==37&&queues.running)queues.cancel()
 if(n!==37)stopScene()
 await mode.writeValueWithResponse(Uint8Array.of(n))
 if((await mode.readValue()).getUint8(0)!==n)throw Error('Mode unconfirmed')
 markPanel(n);el('active').textContent='Selected · '+modes[n];log('Panel confirmed · '+modes[n])
}
let requestSerial=0
async function userSend(fn){
 queues.cancel()
 const ticket=++requestSerial
 stopScene();liveStop();streaming=false
 if(busy||pollJob)log('Finishing the current transfer…')
 while(busy||pollJob){
  await new Promise(r=>setTimeout(r,60))
  if(ticket!==requestSerial)return
 }
 return action(async()=>{if(!mode)await connect();await fn()})
}
el('apply').onclick=()=>{
 const n=+el('face').value
 return userSend(async()=>{
 if((n===41||n===42)&&!/^1[.]2[.][2345]-/.test(version))throw Error('Install firmware 1.2.2 for this face.')
 if(n>=100)return startScene(n)
 if(n===40&&!['1.2.1-pulse-art','1.2.2-pulse-art','1.2.3-pulse-art','1.2.4-bitclock','1.2.5-bitclock'].includes(version))throw Error('Second hand needs firmware 1.2.1')
 await select(n)})
}
el('test').onclick=()=>action(async()=>{
 const token=session
 const pending=local?post('timing').then(r=>r.json()).catch(()=>null):null
 el('timing').textContent='Testing 20 frames · watch the panel for the result.'
 if(local)await new Promise(resolve=>setTimeout(resolve,400))
 await select(36)
 if(pending)pending.then(result=>{
  if(token!==session)return
  el('timing').textContent=result&&version.startsWith(result.version+'-')?
   'Measured on '+result.version+' · '+result.ms+' ms/frame · '+(1000/result.ms).toFixed(2)+' FPS':
   'USB measurement unavailable. Read the result on the clock after 20 frames.'
 })
})
el('net').onsubmit=e=>{e.preventDefault();action(async()=>{
 const ssid=el('ssid').value,pw=el('pass').value;el('pass').value=''
 if(/[|\0]/.test(ssid)||bytes(ssid).length>31||bytes(pw).length>63||pw.includes('\0'))throw Error('Check network name or password length.')
 await(await service.getCharacteristic('a5313036-a66e-e990-2147-49a7b1557044')).writeValueWithResponse(bytes(ssid+'|'+pw))
 log('Wi-Fi settings sent. Check the network status in a few seconds.')
})}
el('limits').onclick=()=>action(async()=>{
 if(!el('co').checkValidity()||!el('voc').checkValidity()||!el('co').value||!el('voc').value)throw Error('Check the two alert thresholds.')
 const nx=hasNox()
 if(nx&&(!el('nx').value||+el('nx').value<10||+el('nx').value>500||!Number.isInteger(+el('nx').value)))throw Error('Check NOx index')
 const p=new Uint8Array(nx?7:5),v=new DataView(p.buffer);if(nx)v.setUint16(5,+el('nx').value,true);p[0]=2;v.setUint16(1,+el('co').value,true);v.setUint16(3,+el('voc').value,true)
 await control.writeValueWithResponse(p);first=true;await read();log('Alert levels updated until restart.')
})
async function linkLan(){
 const [ip,key]=await(await post('enable')).json()
 const p=Uint8Array.of(4,...ip.split('.').map(Number),...key.match(/../g).map(x=>parseInt(x,16)))
 await post('clear');await control.writeValueWithResponse(p)
 for(let i=0;i<16;i++){
  await new Promise(r=>setTimeout(r,250))
  if((await control.readValue()).getUint32(16,true)<5){lan=true;el('lanState').textContent='Wi-Fi confirmed';return}
 }
 await control.writeValueWithResponse(Uint8Array.of(4))
 throw Error('No Wi-Fi response. Check network and firewall.')
}
el('lan').onclick=()=>action(async()=>{await linkLan();el('prefer').checked=true;log('Wi-Fi confirmed')})
async function preferLan(){
 if(local&&hasIP&&control&&!lan&&el('prefer').checked){
  log('Checking Wi-Fi…')
  try{await linkLan();log('Streaming over Wi-Fi')}catch{lan=false;log('Wi-Fi unavailable · using Bluetooth')}
 }
}
el('prefer').onchange=()=>{if(!el('prefer').checked&&lan)el('unlink').click()}
el('unlink').onclick=()=>action(async()=>{
 await control.writeValueWithResponse(Uint8Array.of(4));lan=false;el('prefer').checked=false;await post('clear');el('lanState').textContent='Bluetooth selected'
})
const canvas=el('screen'),ctx=canvas.getContext('2d',{willReadFrequently:true}),film=el('film')
ctx.fillStyle='#fff';ctx.fillRect(0,0,264,176);ctx.fillStyle='#111';ctx.font='900 64px Helvetica,Arial';ctx.textAlign='center';ctx.fillText('BIT STUDIO',132,113,233)
function render(){
 if(!media)return
 const w=media.videoWidth||media.width,h=media.videoHeight||media.height
 if(!w||!h)return
 const k=(el('fit').selectedIndex?Math.min:Math.max)(264/w,176/h)
 ctx.fillStyle='white';ctx.fillRect(0,0,264,176);ctx.drawImage(media,(264-w*k)/2,(176-h*k)/2,w*k,h*k)
 const im=ctx.getImageData(0,0,264,176),d=im.data,err=new Float32Array(264*178),bits=new Uint8Array(5808)
 const kind=el('dither').selectedIndex,light=+el('light').value,m=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5]
 for(let i=0;i<bits.length*8;i++){
 const j=i*4,x=i%264,y=i/264|0,z=.299*d[j]+.587*d[j+1]+.114*d[j+2]+light+err[i]
 const v=z<(kind===1?8+16*m[x%4+y%4*4]:128)?0:255
 if(!v)bits[i>>3]|=128>>(i%8)
 d[j]=d[j+1]=d[j+2]=v
 if(!kind){const e=(z-v)/16;if(x<263){err[i+1]+=7*e;err[i+265]+=e}err[i+264]+=5*e;if(x)err[i+263]+=3*e}
 }
 ctx.putImageData(im,0,0);return bits
}
el('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 endMirror();streaming=false;media=null;film.pause();if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(file)
 try{
 if(file.type.startsWith('video/')){
 film.src=url;await film.play();media=film;el('pause').textContent='Pause'
 }else{const img=new Image;img.src=url;await img.decode();media=img}
 el('message').textContent='Local preview · '+file.name;render()
 }catch{el('message').textContent='Cannot decode file. Try JPEG, PNG or MP4.'}
 el('pause').disabled=media!==film;controls()
}
el('pause').onclick=()=>{if(film.paused)film.play();else film.pause();el('pause').textContent=film.paused?'Play':'Pause'}
for(const id of ['fit','light','dither'])el(id).oninput=render
setInterval(()=>{if(media===film&&!film.paused)render()},160)
let lanCheck=0
async function send(bits){
 if(!bits)throw Error('Wait for the image to load')
 if(lan){
  try{
   if(Date.now()>lanCheck){lanCheck=Date.now()+4000;const age=(await control.readValue()).getUint32(16,true);if(age>8&&onPanel===37)throw Error()}
   await post('frame',bits);return
  }catch{lan=false;await control.writeValueWithResponse(Uint8Array.of(4));log('Wi-Fi interrupted · Bluetooth fallback')}
 }
 const id=++seq&65535
 for(let at=0;at<bits.length;at+=160){
 const p=Uint8Array.of(3,id&255,id>>8,at&255,at>>8,...bits.slice(at,at+160))
 await control.writeValueWithResponse(p)
 }
}
async function cast(loop){
 queues.cancel()
 stopScene();liveStop()
 if(loop)await preferLan()
 const token=session;streaming=loop;controls()
 let count=0,start=performance.now()
 do{
 await send(render())
 if(token!==session)return
 if(!count)await select(37)
 count++
 el('message').textContent=(lan?'Wi-Fi · queued':'Sent by Bluetooth')+' · '+count+' frame(s) · '+((performance.now()-start)/count/1000).toFixed(2)+' s per transfer'
 if(!loop)break
 if(Date.now()-lastRead>5000){await read();if((await mode.readValue()).getUint8(0)!==37)break}
 await new Promise(r=>setTimeout(r,lan?300:40))
 }while(streaming&&media===film&&token===session)
 streaming=false
}
el('send').onclick=()=>action(()=>cast(false))
el('stream').onclick=()=>{if(streaming){streaming=false;return}action(()=>cast(true))}

let mirrorSource=null
function endMirror(){
 if(!mirrorSource)return
 mirrorSource.getTracks().forEach(track=>track.stop())
 mirrorSource=null;film.srcObject=null;media=null;streaming=false
 el('mirror').textContent='Mirror screen or window';controls()
}
el('mirror').onclick=()=>{
 if(mirrorSource)return endMirror()
 if(busy||streaming)return log('Stop the current stream first.')
 action(async()=>{
  if(!navigator.mediaDevices?.getDisplayMedia)throw Error('Use desktop Chrome for screen capture.')
  mirrorSource=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:2}},audio:false})
  try{
   mirrorSource.getVideoTracks()[0].onended=endMirror
   film.srcObject=mirrorSource;await film.play();media=film;el('fit').selectedIndex=1
   el('mirror').textContent='Stop sharing';el('message').textContent='Preview active · Start stream to send to clock'
  }catch(e){endMirror();throw e}
 })
}
el('phoneMode').onclick=()=>action(async()=>{
 if(!mode)await connect()
 if(!hasNox())throw Error('Phone Share requires 1.2.0')
 await select(39)
})
const uctx=el('utility').getContext('2d'),traces=[[],[]]
let boardBits=null,casting=false,lastSent=null,updating=false
function liveStop(){
 casting=false;lastSent=null;el('broadcast').textContent='Show on panel'
}
async function liveTick(){
 if(updating||tab!=='live'&&!casting)return
 updating=true
 try{
  const kind=el('feed').selectedIndex
  const b=boardBits
  if(!b||kind!==el('feed').selectedIndex)return
  if(!kind){
   uctx.fillStyle='white';uctx.fillRect(0,0,264,176);uctx.fillStyle='black'
   for(let i=0;i<46464;i++)if(b[i>>3]&(128>>(i%8)))uctx.fillRect(i%264,Math.floor(i/264),1,1)
  }
  if(!casting||busy||streaming)return
  if(!control||lastSent&&onPanel!==37)return liveStop()
  await action(async()=>{
   if(lastSent&&(await mode.readValue()).getUint8(0)!==37)return liveStop()
   if(lastSent&&b.every((v,i)=>v===lastSent[i]))return
   await send(b);if(!casting)return
   if(!lastSent)await select(37)
   lastSent=b;el('feedStatus').textContent='Last frame sent at '+new Date().toLocaleTimeString()
  },true)
 }catch(e){el('feedStatus').textContent=e.message;liveStop()}
 finally{updating=false}
}
window.addEventListener('message',e=>{
 if(e.origin===location.origin&&e.source===el('games').contentWindow&&e.data?.gameFrame?.length===5808){
 boardBits=e.data.gameFrame;liveTick()
 }
})
el('games').src='./game.html'
el('broadcast').onclick=()=>{
 if(casting)return liveStop()
 if(!control||streaming)return log('Connect the panel and stop other streams first.')
 queues.cancel();stopScene();casting=true;el('broadcast').textContent='Stop feed';liveTick()
}
setInterval(liveTick,1500)

function stopScene(){
 clearTimeout(sceneTimer);scene=null
 el('endScene').hidden=true;el('editorStop').hidden=true;el('applied').textContent=''
}
el('endScene').onclick=el('labStop').onclick=()=>{queues.cancel();stopScene();log('Casting stopped · last frame retained')}
async function startScene(source,inList=false){
 if(!inList)queues.cancel()
 if(!control)throw Error('Connect the clock with media support first.')
 stopScene();liveStop()
 const active=scene={source,pos:0,token:session}
 el('endScene').hidden=false;el('editorStop').hidden=source!==el('design')
 const surface=document.createElement('canvas');surface.width=264;surface.height=176
 const g=surface.getContext('2d',{willReadFrequently:true})
 const seq=typeof source==='number'?frames[source]:null
 async function advance(){
  if(scene!==active||session!==active.token)return
  if(active.pos&&(await mode.readValue()).getUint8(0)!==37){stopScene();return}
  let img=source===el('design')?liveDesign():source
  if(labMap.has(source))img=motionCanvas(labMap.get(source),active.pos)
  else if(typeof source==='string'){img=designCanvas(source.slice(2));if(!img)throw Error('Saved design unavailable')}
  else if(seq){img=new Image();img.src=seq[active.pos%seq.length];await img.decode()}
  if(source!==el('design')&&!img.isConnected&&!seq&&typeof source!=='string'){stopScene();return}
  g.fillStyle='white';g.fillRect(0,0,264,176);g.drawImage(img,0,0,264,176)
  if(seq)liveLabels(g,source)
  const d=g.getImageData(0,0,264,176).data,b=new Uint8Array(5808)
  for(let i=0;i<46464;i++)if(d[i*4]<128)b[i>>3]|=128>>(i%8)
  if(scene!==active)return
  if(active.last&&!labMap.has(source)&&b.every((v,i)=>v===active.last[i])){sceneTimer=setTimeout(next,950);return}
  await send(b);active.last=b
  if(scene!==active)return
  if(!active.pos&&!inList)await select(37)
  active.pos++
  log((seq?modes[source]:'Laboratory')+' · '+(lan?'Wi-Fi':'Bluetooth')+' · '+active.pos+' sent')
  if(seq?.length===1&&source<132&&![100,101,105,106,107,108,111,112,113].includes(source)){stopScene();return}
  sceneTimer=setTimeout(next,lan?530:200)
 }
 function next(){
  if(scene!==active)return
  if(busy||pollJob){sceneTimer=setTimeout(next,150);return}
  action(async()=>{try{await advance()}catch(e){stopScene();log(e.message)}},true)
 }
 try{await advance()}catch(e){stopScene();throw e}
}
el('labFrame').onload=()=>{
 const doc=el('labFrame').contentDocument
 doc?.addEventListener('click',event=>{
  if(event.target.tagName==='CANVAS')action(async()=>{if(!mode)await connect();await startScene(event.target)})
 })
}
