/* Restored interactive demonstrations from the conversation, adapted to a common
   264×176 rendering surface. No real hardware or audio input is assumed. */
function drawLab(canvas,mode,frame=0,o={}){
 const custom=['tunnel','ditherwave','ascii-field','living-grid','orbital-particles','cat-pixel','fish','patrol','life','companion','environment','word-matrix','word-editorial','word-terminal','retro','torus'];
 if(!custom.includes(mode))return renderScreen(canvas,mode,frame,o);
 const c=canvas.getContext('2d'),W=264,H=176,fg=o.invert?'#eee':'#111',bg=o.invert?'#111':'#eee',phase=frame*.17,E=(o.energy??65)/100;
 const R=(x,y,w,h,col=fg)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const L=(a,w=1,col=fg)=>{c.beginPath();c.strokeStyle=col;c.lineWidth=w;a.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()};
 const O=(x,y,r,fill=true,col=fg)=>{c.beginPath();c.arc(x,y,r,0,6.2832);c.fillStyle=col;c.strokeStyle=col;c.lineWidth=1.5;fill?c.fill():c.stroke()};
 const B=(x,y,w,h,col=fg)=>{c.strokeStyle=col;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w,h)};
 const T=(s,x,y,z=10,align='left',col=fg,bold=false,font='monospace')=>{c.font=(bold?'bold ':'')+z+'px '+font;c.fillStyle=col;c.textAlign=align;c.fillText(String(s),x,y)};
 const sprite=(arr,x,y,s=3,col=fg)=>arr.forEach((r,j)=>r.split('').forEach((p,i)=>{if(p==='1')R(x+i*s,y+j*s,s,s,col)}));
 const cat=['1100000011','1110000111','1111111111','1101111011','1111111111','0111001110','0011111100','0011111100','0111111110','0110110110'];
 const fish=['00011000001','00111100011','01101110111','11111111111','01111110111','00111100011','00011000001'];
 const robot=['0011111100','0111111110','1100000011','1101001011','1101001011','1100000011','1111111111','0011111100','0011111100','0010000100'];
 const head='MONO / '+mode.toUpperCase();
 R(0,0,W,H,bg);c.imageSmoothingEnabled=false;
 if(mode==='tunnel'){
 for(let i=0;i<22;i++){let r=(i*13+frame*4)%286;c.beginPath();c.ellipse(132+11*Math.sin(phase),88,r,r*.62,0,0,6.283);c.strokeStyle=fg;c.lineWidth=1+r*.022;c.stroke()}
 }else if(mode==='ditherwave'){
 const bayer=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
 for(let y=0;y<H;y+=2)for(let x=0;x<W;x+=2){let v=(Math.sin(x*.045+y*.054+phase)+Math.cos(y*.065-phase*.7)+Math.sin(x*.026-y*.049))/6+.5;if(v>bayer[(y/2)%4][(x/2)%4]/16)R(x,y,2,2)}
 }else if(mode==='ascii-field'){
 const chars=' .:-=+*#%@';for(let y=8;y<H;y+=8)for(let x=0;x<W;x+=6){let v=(Math.sin(x*.038+phase+Math.sin(y*.07))+Math.cos(y*.057-phase))/4+.5;T(chars[Math.max(0,Math.min(9,Math.floor(v*10)))],x,y,9)}
 }else if(mode==='living-grid'){
 for(let y=0;y<22;y++)for(let x=0;x<33;x++){let v=Math.sin(x*.4+phase)+Math.cos(y*.5-phase)+Math.sin((x+y)*.23+phase*.6);if(v>0){let r=Math.min(7,Math.floor(v*3));R(x*8+4-r/2,y*8+4-r/2,r,r)}}
 }else if(mode==='orbital-particles'){
 for(let j=0;j<8;j++){let r=8+j*15,rot=j*.2;c.beginPath();c.ellipse(132,88,r,r*.55,rot,0,6.283);c.strokeStyle=fg;c.lineWidth=1;c.stroke();for(let k=0;k<3;k++){let a=phase*(1+j*.12)+k*2.1,x=r*Math.cos(a),y=r*.55*Math.sin(a);O(132+x*Math.cos(rot)-y*Math.sin(rot),88+x*Math.sin(rot)+y*Math.cos(rot),1.5+j*.15)}}
 }else if(mode==='torus'){
 const cols=42,rows=21,zbuf=Array(cols*rows).fill(-100),out=Array(cols*rows).fill(' '),A=phase*.8,Bb=phase*.45;for(let u=0;u<6.283;u+=.1)for(let v=0;v<6.283;v+=.08){let X=(2+Math.cos(v))*Math.cos(u),Y=(2+Math.cos(v))*Math.sin(u),Z=Math.sin(v),y=Y*Math.cos(A)-Z*Math.sin(A),z=Y*Math.sin(A)+Z*Math.cos(A),x=X*Math.cos(Bb)-y*Math.sin(Bb);y=X*Math.sin(Bb)+y*Math.cos(Bb);let q=5/(8-z),ix=Math.round(cols/2+x*q*9),iy=Math.round(rows/2+y*q*5.5),k=iy*cols+ix;if(ix>=0&&ix<cols&&iy>=0&&iy<rows&&z>zbuf[k]){zbuf[k]=z;out[k]='.,:;-=+*#@'[Math.max(0,Math.min(9,Math.floor((z+3)*1.6)))]}}
 for(let j=0;j<rows;j++)T(out.slice(j*cols,(j+1)*cols).join(''),132,9+j*7.7,9,'center');
 }else if(mode==='cat-pixel'){
 B(154,23,98,94);L([[203,23],[203,117]]);L([[154,70],[252,70]]);for(let i=0;i<16;i++)R(156+i*19%93,25+(i*29+frame*5)%89,1,5);R(8,132,248,3);sprite(cat,28+(frame%7)*16,82,5);R(20+(frame%7)*16,111,12,4);T('A QUIET AFTERNOON',132,159,11,'center')
 }else if(mode==='fish'){
 for(let i=0;i<4;i++)sprite(fish,10+(i*59+frame*(i+3)*4)%223,25+i*28,3);for(let i=0;i<13;i++)B(7+i*20,17+(i*29+frame*5)%117,3,3);for(let i=0;i<8;i++)L([[i*36,148],[i*36+3,137],[i*36-2,130]],2);R(0,150,264,3);T('THE LITTLE AQUARIUM',132,167,10,'center')
 }else if(mode==='patrol'){
 R(0,137,W,3);sprite(robot,12+(frame%9)*23,80,5);B(203,24,53,36);T('READY',230,45,9,'center');T(['PATROLLING…','CHECKING SYSTEMS','EVERYTHING IS FINE'][frame%3],132,164,10,'center')
 }else if(mode==='life'){
 // Actual Conway update, deterministic seed and toroidal boundaries.
 const n=44,m=29;let a=Array.from({length:n*m},(_,i)=>Math.sin(i*78.234+4.3)>.79?1:0);
 for(let k=0;k<frame%150;k++){let b=a.slice();for(let y=0;y<m;y++)for(let x=0;x<n;x++){let ct=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)if(dx||dy)ct+=a[((y+dy+m)%m)*n+(x+dx+n)%n];b[y*n+x]=ct===3||a[y*n+x]&&ct===2?1:0}a=b}for(let i=0;i<a.length;i++)if(a[i])R(i%n*6,Math.floor(i/n)*6,5,5)
 }else if(mode==='companion'||mode==='environment'){
 let co=o.co2??650,level=co<1000?0:co<1500?1:2,mood=mode==='environment'?['happy','thinking','alert'][level]:o.mood||'idle';
 T(mode==='environment'?'ROOM / LEVEL 01':'COMPANION / 001',8,13,9);T(mode==='environment'?'AIR STATUS':'CONNECTED',256,13,9,'right');
 if(mode==='environment'){const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];for(let i=0;i<5;i++){let arr=i<(level===0?5:level===1?3:1)?heart:['0110110','1001001','1000001','0100010','0010100','0001000'];sprite(arr,73+i*25,22,2)}}
 let y=mode==='environment'?49:35;R(98,y,68,62);R(104,y+6,56,42,bg);R(126,y-9,12,7);R(130,y-17,4,8);R(91,y+19,7,23);R(166,y+19,7,23);R(111,y+63,15,7);R(139,y+63,15,7);
 if(mood==='sleep'){L([[113,y+20],[124,y+20]],3);L([[141,y+20],[152,y+20]],3);O(132,y+34,3);T('z Z',180,y+5,14)}
 else if(mood==='thinking'){R(113,y+21,11,3);R(141,y+18,11,3);R(126,y+34,12,3);T('…',184,y+8,20)}
 else if(mood==='alert'){if(mode==='environment'){L([[113,y+15],[124,y+25],[113,y+25],[124,y+15]],2);L([[141,y+15],[152,y+25],[141,y+25],[152,y+15]],2)}else{O(118,y+21,6);O(146,y+21,6)}O(132,y+35,4,false);T('!',181,y+25,24,'left',fg,true)}
 else if(mood==='happy'){L([[112,y+24],[118,y+16],[124,y+24]],3);L([[140,y+24],[146,y+16],[152,y+24]],3);L([[124,y+31],[132,y+38],[140,y+31]],3)}
 else{R(113,y+15,9,15);R(143,y+15,9,15);L([[125,y+34],[132,y+37],[139,y+34]],2)}
 if(mode==='environment'){T(['ALL SYSTEMS NORMAL','AIR GETTING STUFFY','VENTILATION NEEDED'][level],132,134,13,'center',fg,true);T('CO2: '+co+' ppm',132,150,12,'center');T(['CONTINUE PLAYING','CONSIDER FRESH AIR','VENTILATE IF SAFE'][level],132,164,9,'center')}
 else{const messages={idle:'Standing by.',thinking:'Working on your request…',happy:'Task completed.',alert:'Your attention is needed.',sleep:'Do not disturb.'};T(messages[mood],132,133,10,'center');L([[8,145],[256,145]]);T('AGENT STATUS',8,160,9);T(mood.toUpperCase(),256,160,9,'right')}
 }else if(mode.startsWith('word-')){
 const mins=o.minutes??625,h=Math.floor(mins/60)%12,m=Math.floor(mins%60/5)*5,hrs=['TWELVE','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN'];
 const words={5:'FIVE',10:'TEN',15:'A QUARTER',20:'TWENTY',25:'TWENTY FIVE',30:'HALF',35:'TWENTY FIVE',40:'TWENTY',45:'A QUARTER',50:'TEN',55:'FIVE'},hour=hrs[(h+(m>30?1:0))%12],phrase=m?words[m]+' '+(m<=30?'PAST':'TO')+' '+hour:hour+" O'CLOCK";
 if(mode==='word-matrix'){
  // Matrix contains separate hour words and minute words, no ambiguous overlap.
  const rows=['ITLISASTIME','AQUARTERXYZ','TWENTYXFIVE','HALFXTENXTO','PASTXXXNINE','ONESIXTHREE','FOURFIVETWO','EIGHTELEVEN','SEVENTWELVE','TENXXOCLOCK'];
  let active=new Set();const add=(r,start,len)=>{for(let i=start;i<start+len;i++)active.add(r+'-'+i)};add(0,0,2);add(0,3,2);
  if(m===0)add(9,5,6);
  if([15,45].includes(m))add(1,0,8);
  if([20,25,35,40].includes(m))add(2,0,6);
  if([5,25,35,55].includes(m))add(2,7,4);
  if(m===30)add(3,0,4);
  if([10,50].includes(m))add(3,5,3);
  if(m&&m<=30)add(4,0,4);if(m>30)add(3,9,2);
  const hp=[[8,5,6],[5,0,3],[6,8,3],[5,6,5],[6,0,4],[6,4,4],[5,3,3],[8,0,5],[7,0,5],[4,7,4],[9,0,3],[7,5,6]][(h+(m>30?1:0))%12];add(...hp);
  rows.forEach((r,j)=>r.split('').forEach((s,i)=>T(s,22+i*22,14+j*16,13,'center',active.has(j+'-'+i)?fg:o.invert?'#555':'#aaa',active.has(j+'-'+i))));
 }else if(mode==='word-editorial'){
 T('THE TIME IS',12,25,11);if(m){T(words[m].toLowerCase(),12,73,words[m].length>8?24:32,'left',fg,true,'Georgia');T((m<=30?'past ':'to ')+hour.toLowerCase(),12,120,27,'left',fg,true,'Georgia')}else{T(hour.toLowerCase(),12,72,36,'left',fg,true,'Georgia');T("o'clock",12,120,32,'left',fg,true,'Georgia')}
 }else{T('> GET_TIME',10,25,12);let lines=phrase.match(/.{1,17}(?:\s|$)/g)||[phrase];lines.forEach((s,i)=>T(s.trim(),10,65+i*28,20,'left',fg,true));T('> READY_',10,158,12)}
 }else if(mode==='retro'){
 titleBar();function titleBar(){R(0,0,W,18);T('Desk OS / 1998',7,13,10,'left',bg,true);T((o.now||new Date()).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),257,13,9,'right',bg)}
 for(let i=0;i<4;i++){let x=15+i*64;B(x,27,42,26);if(i===0){O(x+21,40,9,false);L([[x+21,40],[x+21,33],[x+26,40]],2)}else if(i===1){B(x+9,32,24,15);L([[x+9,36],[x+33,36]])}else if(i===2){R(x+11,31,20,17);R(x+15,35,12,7,bg)}else{B(x+10,33,22,13);R(x+15,43,12,2)}T(['Clock','Calendar','Agent','System'][i],x+21,64,8,'center')}
 B(6,72,252,96);R(6,72,252,15);let page=o.page||'desktop',labels={desktop:'Welcome',clock:'Date & time',calendar:'Schedule',agent:'Personal agent',system:'System monitor'};T(labels[page],12,83,10,'left',bg,true);
 if(page==='desktop'){T('WELCOME BACK.',132,114,17,'center',fg,true);T('Choose an application above.',132,138,10,'center')}
 if(page==='clock'){T((o.now||new Date()).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),132,132,36,'center',fg,true)}
 if(page==='calendar'){['09:00  DESIGN REVIEW','11:30  TEAM MEETING','14:00  PROTOTYPE TEST'].forEach((x,i)=>T(x,15,103+i*20,10))}
 if(page==='agent'){T('AGENT READY',12,108,15);T('3 tasks completed',12,129,11);T('No pending approvals',12,148,11)}
 if(page==='system'){[24,62,41].forEach((v,i)=>{T(['CPU','RAM','STORAGE'][i],12,104+i*19,9);B(72,94+i*19,142,12);R(74,96+i*19,Math.floor(138*v/100),8);T(v+'%',249,104+i*19,9,'right')})}
 }
}
