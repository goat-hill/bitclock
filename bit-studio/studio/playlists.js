const queues=(()=>{
 const key='bit.playlists.v1',storage=()=>{try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
 const fromDisk=storage()
 const lists=Array.isArray(fromDisk)&&fromDisk.length?fromDisk:[{name:'Daily rotation',items:[{id:42,seconds:60},{id:41,seconds:30},{id:20,seconds:15}]}]
 let active=0,timer=null,generation=0,playingList=null
 const current=()=>lists[active]
 const native=id=>typeof id==='number'&&id<100
 const designs=()=>{try{return JSON.parse(localStorage.getItem('bit.designs.v1')||'[]')}catch{return []}}
 const title=id=>typeof id==='string'?id.slice(2):modes[id]
 function save(){try{localStorage.setItem(key,JSON.stringify(lists))}catch{log('Cannot save playlists in this browser.')}}
 function cancel(){
  generation++;clearTimeout(timer);playingList=null
  el('queueStatus').textContent=''
 }
 function summary(){
  const all=current().items,sec=all.reduce((s,x)=>s+x.seconds,0),offline=all.every(x=>native(x.id))
  el('listInfo').textContent=all.length+' / 16 faces  ·  '+Math.floor(sec/60)+' min '+sec%60+' sec per loop'
  el('listPath').textContent=offline?'Runs on the clock after transfer. Firmware 1.2.3 or later stores one rotation.':'Streams from this browser. Keep this tab open and awake.'
  el('startList').disabled=!all.length
  el('addToList').disabled=all.length>=16
  el('addToList').textContent='＋ Add to '+current().name
 }
 function add(id){
  if(current().items.length>=16)return log('A playlist holds up to 16 faces.')
  if(id===4||id===7)return log('Choose a single face. Auto rotate and radar cannot be playlist entries.')
  current().items.push({id,seconds:30});save();render();log(title(id)+' added to '+current().name)
 }
 function render(){
  const select=el('listSelect'),all=current().items
  select.replaceChildren();lists.forEach((x,i)=>select.add(new Option(x.name,i)));select.value=active
  const pick=el('listPick');pick.replaceChildren()
  for(const d of designs())pick.add(new Option('My designs · '+d.name,'d:'+d.name))
  for(const n of groups.All)if(n!==4&&n!==7)pick.add(new Option((native(n)?'Clock · ':'Stream · ')+modes[n],n))
  const box=el('queueRows');box.replaceChildren()
  all.forEach((item,i)=>{
   const row=document.createElement('div');row.className='queueRow'
   const img=new Image();img.alt=''
   if(typeof item.id==='number')preview(item.id,0,url=>img.src=url)
   else img.src=designCanvas(item.id.slice(2))?.toDataURL()||frames[42][0]
   const label=document.createElement('strong');label.textContent=title(item.id)
   const duration=document.createElement('input'),unit=document.createElement('select')
   duration.type='number';duration.step=1;duration.setAttribute('aria-label','Duration for '+title(item.id));unit.setAttribute('aria-label','Time unit')
   unit.add(new Option('seconds',1));unit.add(new Option('minutes',60))
   unit.value=item.seconds%60===0?60:1
   duration.value=item.seconds/+unit.value
   const set=()=>{
    duration.min=+unit.value===1?3:1;duration.max=3600/+unit.value
    duration.value=Math.min(+duration.max,Math.max(+duration.min,Math.round(+duration.value)))
    item.seconds=+duration.value*+unit.value;save();summary()
   }
   duration.onchange=unit.onchange=set;set()
   const tools=document.createElement('div');tools.className='rowTools'
   for(const [symbol,name,delta] of [['↑','Move up',-1],['↓','Move down',1],['×','Remove',0]]){
    const b=document.createElement('button');b.textContent=symbol;b.setAttribute('aria-label',name+' '+label.textContent)
    b.disabled=delta!==0&&!all[i+delta]
    b.onclick=()=>{all.splice(i,1);if(delta)all.splice(i+delta,0,item);save();render()}
    tools.append(b)
   }
   row.append(img,label,duration,unit,tools);box.append(row)
  })
  summary()
 }
 function rename(create){
  const name=el('listName').value.trim().slice(0,32)
  if(!name)return el('listName').focus()
  el('listName').value=''
  if(create){lists.push({name,items:[]});active=lists.length-1}else current().name=name
  save();render()
 }
 el('newList').onclick=()=>rename(true);el('renameList').onclick=()=>rename(false)
 el('deleteList').onclick=()=>{
  if(!secondClick('deleteList','Delete?',current().name))return
  lists.splice(active,1);if(!lists.length)lists.push({name:'My rotation',items:[]});active=0;save();render()
 }
 el('listSelect').onchange=e=>{active=+e.target.value;render()}
 el('addToList').onclick=()=>add(index)
 el('listAdd').onclick=()=>{const v=el('listPick').value;add(v.startsWith('d:')?v:Number(v))}
 el('stopList').onclick=()=>userSend(async()=>{await select(1);log('Playback stopped · Clock selected')})
 el('startList').onclick=()=>userSend(async()=>{
  const list=JSON.parse(JSON.stringify(current())),all=list.items
  if(!control)throw Error('Connect with full controls to play this list.')
  const installed=['1.2.3-pulse-art','1.2.4-bitclock','1.2.5-bitclock'].includes(version)
  if(all.some(x=>native(x.id))&&!installed)throw Error('Install 1.2.3 for built-in face playlists.')
  if(all.some(x=>typeof x.id==='string'&&!designs().some(d=>d.name===title(x.id))))throw Error('Remove the missing design from this playlist.')
  if(all.every(x=>native(x.id))){
   const packet=Uint8Array.of(7,...all.flatMap(({id,seconds})=>[id,seconds&255,seconds>>8]))
   await control.writeValueWithResponse(packet);await select(4)
   el('queueStatus').textContent='On clock · '+list.name+' · safe to close Bit Studio';return
  }
  const token=generation
  playingList=list
  await select(37)
  async function show(i){
   if(token!==generation)return
   if((await mode.readValue()).getUint8(0)!==37){stopScene();cancel();return}
   stopScene()
   const {id,seconds}=all[i]
   if(installed)await control.writeValueWithResponse(Uint8Array.of(8,native(id)?id:0))
   if(!native(id))await startScene(id,true)
   if(token!==generation)return
   el('queueStatus').textContent='Playing '+(i+1)+' of '+all.length+' · '+title(id)
   function advance(){
    if(token!==generation)return
    if(busy||pollJob){timer=setTimeout(advance,150);return}
    action(async()=>{try{await show((i+1)%all.length)}catch(e){cancel();stopScene();log(e.message)}},true)
   }
   timer=setTimeout(advance,seconds*1000)
  }
  await show(0)
 })
 render()
 return {cancel,render,get running(){return !!playingList}}
})()
