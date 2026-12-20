const {JSDOM}=require('jsdom'),{createCanvas}=require('@napi-rs/canvas'),fs=require('fs'),assert=require('assert')
const ctxProto=Object.getPrototypeOf(createCanvas(1,1).getContext('2d')),draw=ctxProto.drawImage
ctxProto.drawImage=function(img,...args){return draw.call(this,img.n||img,...args)}
let packets=[],mode=29,settings=[],ver='1.2.5-bitclock'
const app=id=>({async readValue(){
 if(String(id).startsWith('32ef'))return new TextEncoder().encode('geo:5151,-13')
 if(String(id).startsWith('d568'))return new TextEncoder().encode(ver)
 let v=new DataView(new ArrayBuffer(20))
 if(String(id).startsWith('1a5a')){v.setUint32(0,Date.now()/1000,true);v.setUint32(4,(1500<<16)|200,true);v.setUint32(12,31,true)}
 else if(String(id).startsWith('3504')){v=new DataView(new ArrayBuffer(23));v.setUint8(0,mode);v.setUint8(1,73);v.setUint8(2,90);v.setUint32(7,(1500<<16)|200,true);v.setUint32(15,31,true)}
 else if(String(id).startsWith('32f4')){v.setUint8(0,1);v.setUint8(1,201);v.setUint8(2,1)}
 else if(id===0x2a6e||id===0x2a6f)v.setFloat32(0,25,true)
 else v.setUint16(0,id===0x2b8c?610:42,true)
 return v},async writeValueWithResponse(p){if(p[0]===73&&p[1]===90){p=p.slice(2);if(p[0]===3)packets.push(Buffer.from(p));else settings.push(p)}else if(String(id).startsWith('3504'))mode=p[0];else if(p[0]===3)packets.push(Buffer.from(p));else settings.push(p)}})
let w=new JSDOM(fs.readFileSync('dist/index.html','utf8'),{url:'https://example.com/bit/',runScripts:'dangerously',beforeParse(w){
w.navigator.geolocation={getCurrentPosition:ok=>ok({coords:{latitude:51.51,longitude:-0.13}})}
w.fetch=async()=>({json:async()=>({current:{time:Math.floor(Date.now()/1000)-60,temperature_2m:12,weather_code:3,is_day:1}})})
w.HTMLCanvasElement.prototype.setPointerCapture=()=>{}
w.TextEncoder=TextEncoder;w.TextDecoder=TextDecoder;w.navigator.bluetooth={requestDevice:async()=>({gatt:{connect:async()=>({getPrimaryService:async()=>({getCharacteristic:async id=>{if(String(id).startsWith('1a5a'))throw Error('No Characteristics matching UUID');return app(id)}})}),disconnect(){}},addEventListener(){}})}
w.HTMLCanvasElement.prototype.toDataURL=function(){return this.n.toDataURL()};w.HTMLCanvasElement.prototype.getContext=function(){this.n??=createCanvas(this.width,this.height);return this.n.getContext("2d")}
}}).window
;(async()=>{
let q=id=>w.document.getElementById(id)
await q('connect').onclick();assert(q('source').textContent.includes('5/5'));assert(q('wifi').textContent.includes('Code 201'));assert(q('limited').hidden);await q('zone').onclick();q("nx").value=110;await q("limits").onclick();assert(settings.some(s=>s[0]===2&&s[5]===110))
assert(settings.some(s=>new TextDecoder().decode(s)==='geo:5151,-13|LOCAL WEATHER'))
assert.equal(q('grid').children.length,120)
w.eval("filter('Animated art')");assert.equal(q('grid').children.length,9)
w.eval("filter('Retro extras')");assert.equal(q('grid').children.length,8)
w.eval("filter('Weather & room')");assert.equal(q('grid').children.length,15)
w.eval("filter('Clocks');chooseFace(40)");await q('apply').onclick();assert.equal(mode,40)
assert(settings.some(x=>x[0]===6&&x[1]===2&&x[2]===54))
for(let n of [41,42]){
 w.eval('chooseFace('+n+')');await q('apply').onclick();assert.equal(mode,n)
 assert.equal(q('apply').disabled,false);assert.equal(q('apply').textContent,'Send to clock')
}
w.eval("visit('custom')");assert.equal(q('layers').children.length,7)
q('addType').value='Text';q('addLayer').click();q('copyText').value='Bit Studio';q('copyText').dispatchEvent(new w.Event('input'))
q('family').value='2';q('family').dispatchEvent(new w.Event('input'))
const old=q('posX').value
q('centerLayer').click();q('undo').click();assert.equal(q('posX').value,old)
q('redo').click();q('undo').click()
for(let i=0;i<q('starter').length;i++){q('starter').selectedIndex=i;q('starter').onchange();assert(q('layers').children.length);q('undo').click()}
q('reverse').click();q('faceName').value='New test';q('saveDesign').click()
assert(w.localStorage.getItem('bit.designs.v1').includes('Bit Studio'))
q('dropLayer').click();q('library').dispatchEvent(new w.Event('change'));assert.equal(q('layers').children.length,8)
assert.equal(q('labPick').length,41)
q('design').getBoundingClientRect=()=>({left:0,top:0,width:264,height:176})
function resize(direction,dx,dy){
 const grip=w.document.querySelector('[data-grip='+direction+']')
 grip.setPointerCapture=()=>{}
 grip.onpointerdown({clientX:100,clientY:80,preventDefault(){}})
 grip.onpointermove({clientX:100+dx,clientY:80+dy})
 grip.onpointerup()
}
q('layers').children[2].click()
const size=+q('fontSize').value
resize('se',-45,-20);assert(+q('fontSize').value<size)
q('undo').click();assert.equal(+q('fontSize').value,size)
q('labAdd').click();resize('nw',24,16);assert.equal(q('fontSize').value,120)
q('drawAdd').click()
q('pixels').getBoundingClientRect=()=>({left:0,top:0,width:240,height:160})
q('pixels').onpointerdown({clientX:10,clientY:10});q('pixels').onpointerup()
q('copyFrame').click();assert.equal(q('frameCount').textContent,'2 / 2')
q('trigger').value='0';q('trigger').dispatchEvent(new w.Event('change'))
q('warning').value='New test';q('warning').dispatchEvent(new w.Event('change'))
q('testSign').click();assert(!q('signPreview').hidden)
q('faceName').value='Loop test';q('saveDesign').click()
const saved=JSON.parse(w.localStorage.getItem('bit.designs.v1')).at(-1)
assert.equal(saved.items.at(-1).bits[1][25],'1')
assert.equal(saved.rule.warning,'New test')
w.eval('roomValues[0]=1200;lastRead=Date.now()')
assert.equal(w.designCanvas('Loop test').toDataURL(),w.designCanvas('New test').toDataURL())
w.eval('lastRead-=25000')
assert.notEqual(w.designCanvas('Loop test').toDataURL(),w.designCanvas('New test').toDataURL())
w.eval("visit('faces')")
let frameBusy=w.eval("action(()=>new Promise(resolve=>setTimeout(resolve,110)),true)")
assert(!q('apply').disabled);w.eval('chooseFace(41)');let a=q('apply').onclick()
w.eval('chooseFace(42)');let b=q('apply').onclick()
await Promise.all([a,b,frameBusy])
assert.equal(mode,42)
assert(!q('apply').disabled)
assert.equal(q('applied').textContent,'✓ On clock')
assert(w.eval("outside().c===12"))
w.eval("weatherNow.time-=3600")
assert(!w.eval("outside()"))
for(let n of [100,101,105,106,107,108,111,112,113,132,133,136,137,138])w.eval("liveLabels(uctx,"+n+")")

w.eval("visit('lists')");await q('startList').onclick();assert.equal(mode,4);assert.deepEqual(Array.from(settings.find(x=>x[0]===7)),[7,42,60,0,41,30,0,20,15,0])
w.eval("visit('faces');filter('Motion')");assert.equal(q('grid').children.length,41)
w.eval("filter('All');chooseFace(42)")
q('keep').click();w.eval("filter('Favorites')");assert.equal(q('grid').children.length,1)
w.eval("filter('All');chooseFace(4)");await q('apply').onclick();assert.equal(mode,4)
w.img=createCanvas(264,176);w.img.getContext('2d').fillRect(0,0,264,176);w.eval('media=img')
await q('send').onclick();assert.equal(mode,37);assert.equal(packets.length,37)
assert(Buffer.concat(packets.map(p=>p.subarray(5))).equals(Buffer.alloc(5808,255)))
await q('test').onclick();assert.equal(mode,36)
await q('connect').onclick();ver='1.1.7-pulse-art';await q('connect').onclick();assert(q('send').disabled&&q('source').textContent.includes('5/5'))
assert.equal(w.eval('place.path'),'geo:5151,-13')
assert.equal(w.eval('clockZone()'),w.Intl.DateTimeFormat().resolvedOptions().timeZone)
assert.equal(w.eval("clockRule('America/New_York')"),'EST5EDT,M3.2.0,M11.1.0')
assert.equal(w.eval("clockRule('Asia/Kathmandu')"),'LOC-5:45')
assert.equal(w.eval("clockRule('Australia/Lord_Howe')"),'LOC-10:30DST-11,M10.1.0,M4.1.0')
const mockWeather=w.fetch
w.fetch=async url=>url.includes('geocoding-api')?{json:async()=>({results:[{name:'Kathmandu',country:'Nepal',latitude:27.70169,longitude:85.3206,timezone:'Asia/Kathmandu'}]})}:mockWeather()
q('cityQuery').value='Kathmandu'
await q('placeSearch').onsubmit({preventDefault(){}})
q('places').firstElementChild.click()
assert.equal(w.eval('place.path'),'geo:2770,8532')
assert(!w.eval('outside()'))
assert.equal(w.eval('clockZone()'),'Asia/Kathmandu')
q('timeZone').value='Europe/London';q('timeZone').onchange()
assert.equal(w.eval('clockZone()'),'Europe/London')
assert.equal(JSON.parse(w.localStorage.getItem('bitclock.location.v1')).place.name,'Kathmandu')
w.navigator.geolocation.getCurrentPosition=(ok,deny)=>deny()
q('detectLocation').click()
assert.equal(w.eval('place.name'),'Kathmandu')
assert(q('locationNote').textContent.includes('unavailable'))
await new Promise(resolve=>setTimeout(resolve,100))
console.log('BitClock 1.2.5 path and legacy 1.1.7, room, sync, limits, 5808-byte media and timing commands passed');w.close()
})().catch(e=>{console.log(e);w.close();process.exitCode=1})
