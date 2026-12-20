// Weather coordinates are rounded before storage, network requests and BLE.
const zoneRules=/*ZONE_RULES*/
const browserZone=()=>Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'
const placeKey='bitclock.location.v1',weatherId='32efee1d-9566-47e2-b880-0026d48c1f81'
let place=null,overrideZone='',autoPlace=true,locationJob=0,pendingLocation=false
function makePlace(lat,lon,name,zone){
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Invalid coordinates')
 lat=Math.round(lat*100);lon=Math.round(lon*100)
 return {latitude:lat/100,longitude:lon/100,name,zone,path:'geo:'+lat+','+lon}
}
function validZone(z){
 try{if(!z)return false;new Intl.DateTimeFormat('en',{timeZone:z});return true}catch{return false}
}
try{
 const v=JSON.parse(localStorage.getItem(placeKey))
 if(v){
  if(validZone(v.overrideZone))overrideZone=v.overrideZone
  if(!v.auto&&v.place&&validZone(v.place.zone)){
   place=makePlace(v.place.latitude,v.place.longitude,String(v.place.name),v.place.zone)
   autoPlace=v.auto!==false
  }
 }
}catch{}
const clockZone=()=>overrideZone||(!autoPlace&&place?.zone)||browserZone()
const placeName=()=>place?.name||'Local weather'
function clockRule(zone){
 if(Object.hasOwn(zoneRules,zone))return zoneRules[zone]
 const parts=new Intl.DateTimeFormat('en',{timeZone:zone,timeZoneName:'longOffset'}).formatToParts()
 const offset=parts.find(x=>x.type==='timeZoneName').value.replace('GMT','')
 return 'LOC'+(offset? (offset[0]==='-'?'':'-')+offset.slice(1):'0')
}
function displayPlace(){
 el('placeTitle').textContent=place?place.name+' · '+place.latitude+', '+place.longitude:'Choose a weather location'
 el('timeZone').value=overrideZone
 el('zoneName').textContent=clockZone().replaceAll('_',' ')
 el('outdoor').textContent=weatherLabel()
}
function setPlace(next,auto){
 locationJob++
 place=next;autoPlace=auto
 try{localStorage.setItem(placeKey,JSON.stringify({place:autoPlace?null:place,auto:autoPlace,overrideZone}))}catch{}
 weatherNow=null;weatherRetry=0;weatherTask=null;wxDue=0
 displayPlace();renewGallery();refreshWeather()
 el('locationNote').textContent=mode?'Syncing with clock…':'Saved in this browser. Connect to sync.'
 pendingLocation=true
 if(mode&&!busy&&!pollJob)action(read)
}
async function syncPlace(){
 const zone=clockZone(),selected=place,rev=locationJob
 if(!pendingLocation)return
 pendingLocation=false
 try{
  const tz=await service.getCharacteristic(0x2a0e)
  const value=clockRule(zone),decode=v=>new TextDecoder().decode(v).split('\0')[0]
  if(decode(await tz.readValue())!==value)await tz.writeValueWithResponse(bytes(value))
  if(rev!==locationJob)return
  if(selected&&version==='1.2.5-bitclock'){
   const loc=await service.getCharacteristic(weatherId)
   const label=selected.name.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toUpperCase().replace(/[^A-Z0-9 .-]/g,'').trim().slice(0,16)||'LOCAL'
   if(decode(await loc.readValue())!==selected.path||el('locationNote').dataset.label!==label)
    await loc.writeValueWithResponse(bytes(selected.path+'|'+label))
   el('locationNote').dataset.label=label
  }
  if(rev===locationJob)el('locationNote').textContent='Time zone synced.'+(selected?(version==='1.2.5-bitclock'?' Weather location synced.':' Update to 1.2.5 for worldwide weather.'):' Choose a city or allow location for weather.')
 }catch{el('locationNote').textContent='Location sync failed. Use Sync to clock to retry.'}
}
function locate(){
 const rev=++locationJob
 const fail=()=>{
  if(rev!==locationJob)return
  if(autoPlace&&place)setPlace(null,true)
  el('locationNote').textContent='Location unavailable. Search by city below.'
 }
 if(!navigator.geolocation)return fail()
 el('locationNote').textContent='Finding your location…'
 navigator.geolocation.getCurrentPosition(({coords})=>{
  if(rev!==locationJob)return
  setPlace(makePlace(coords.latitude,coords.longitude,'Local weather',browserZone()),true)
 },fail,{maximumAge:300000,timeout:12000,enableHighAccuracy:false})
}
function setupLocation(){
 const zones=el('timeZone')
 for(const z of [...new Set([...Object.keys(zoneRules),browserZone(),overrideZone])].sort())
  if((z.includes('/')||z==='UTC'||z===overrideZone||z===browserZone())&&validZone(z))zones.add(new Option(z.replaceAll('_',' '),z))
 zones.onchange=()=>{overrideZone=zones.value;setPlace(place,autoPlace)}
 el('detectLocation').onclick=locate
 el('changePlace').onclick=()=>{visit('setup');el('placeTitle').scrollIntoView({block:'center'})}
 if(autoPlace&&navigator.permissions){
  navigator.permissions.query({name:'geolocation'}).then(p=>{
   if(p.state==='granted'&&autoPlace&&!locationJob)locate()
  }).catch(()=>{})
 }
 el('placeSearch').onsubmit=async e=>{
  e.preventDefault()
  const rev=++locationJob,results=el('places')
  results.replaceChildren()
  el('locationNote').textContent='Searching…'
  try{
   const url='https://geocoding-api.open-meteo.com/v1/search?count=6&name='+encodeURIComponent(el('cityQuery').value.trim())
   const data=await(await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(8000)})).json()
   if(rev!==locationJob)return
   for(const city of data.results||[]){
    if(!validZone(city.timezone))continue
    const b=document.createElement('button')
    b.type='button';b.textContent=[city.name,city.admin1,city.country].filter(Boolean).join(', ')
    b.onclick=()=>{results.replaceChildren();setPlace(makePlace(city.latitude,city.longitude,city.name,city.timezone),false)}
    results.append(b)
   }
   el('locationNote').textContent=results.children.length?'Select a city.':'No matches. Try another spelling.'
  }catch{if(rev===locationJob)el('locationNote').textContent='Search unavailable. Check your connection.'}
 }
 el('zone').onclick=()=>action(async()=>{pendingLocation=true;wxDue=0;if(control)await syncTime();await read()})
 displayPlace()
}
