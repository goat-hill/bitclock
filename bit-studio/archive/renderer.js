// Original, native-resolution illustrations. All environmental and audio data is simulated unless supplied by a real integration.
function renderScreen(canvas,id,frame=0,opts={}){
 const c=canvas.getContext('2d'), W=264,H=176,fg=opts.invert?'#f1f0e8':'#131512',bg=opts.invert?'#131512':'#f1f0e8',s=opts.sensors||[682,22.4,46,100,1],E=(opts.energy??65)/100;
 const [co,temp,rh,voc,nox]=s, now=opts.now||new Date(),time=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),f=frame*.12;
 const R=(x,y,w,h,col=fg)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
 const L=(a,w=1,col=fg)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();a.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke()};
 const P=(a,col=fg)=>{c.fillStyle=col;c.beginPath();a.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.closePath();c.fill()};
 const O=(x,y,r,fill=true,col=fg,w=1)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.strokeStyle=col;c.lineWidth=w;fill?c.fill():c.stroke()};
 const B=(x,y,w,h,col=fg)=>{c.strokeStyle=col;c.lineWidth=1;c.strokeRect(x+.5,y+.5,w,h)};
 const T=(str,x,y,z=9,align='left',col=fg,bold=false,font='monospace')=>{c.fillStyle=col;c.font=(bold?'bold ':'')+z+'px '+font;c.textAlign=align;c.fillText(String(str),x,y)};
 const seg=(x,y,w,h,v,max,n=10,col=fg)=>{for(let j=0;j<n;j++){const xx=x+j*w/n;B(xx,y,w/n-2,h,col);if(j<v/max*n)R(xx+1,y+1,w/n-4,h-2,col)}};
 const lineGraph=(x,y,w,h,arr,col=fg)=>{let min=Math.min(...arr,400),max=Math.max(...arr,1000);L(arr.map((v,i)=>[x+i*w/(arr.length-1),y+h-(v-min)/(max-min)*h]),1.5,col)};
 const hist=opts.history||Array.from({length:40},(_,i)=>650+Math.sin(i*.4)*90+i*2);
 const rand=(i)=>((Math.sin(i*78.233+4.3)*43758.5453)%1+1)%1;
 const footer=(txt,col=fg,bk=bg)=>{R(0,163,W,13,bk);T(txt,5,173,8,'left',col)};
 const title=(txt,col=fg,bk=bg)=>{R(0,0,W,15,bk);T(txt,5,11,8,'left',col,true)};
 const astro=(x,y,step=0,scale=1)=>{c.save();c.translate(x,y);c.scale(scale,scale);
 // Backpack, helmet shell, visor and ribbed life support pack.
 R(-14,-16,9,26);R(-16,-12,3,16,bg);P([[-9,-20],[-7,-28],[8,-28],[14,-23],[16,-11],[10,-6],[-8,-6],[-13,-12]]);
 R(-8,-23,18,10,bg);R(-5,-21,12,7);R(1,-21,3,3,bg);L([[-7,-10],[11,-10]],1,bg);
 P([[-9,-5],[10,-5],[14,17],[8,22],[-10,21],[-13,4]]);
 R(-6,0,12,11,bg);R(-3,2,6,2);R(-3,7,2,2);R(2,7,2,2);
 L([[-10,0],[-19,9],[-18,17]],7);L([[12,1],[20,9],[24,13]],7);L([[-17,9],[-21,12]],1,bg);L([[17,7],[21,7]],1,bg);
 L([[-6,20],[-8-step,34],[-12-step,39]],8);L([[7,21],[9+step,34],[13+step,39]],8);R(-15-step,39,12,3);R(7+step,39,13,3);L([[-11,26],[-4,26]],1,bg);L([[6,26],[13,26]],1,bg);
 c.restore()};
 const cabin=(x,y,w=36)=>{R(x,y,w,24);P([[x-4,y],[x+w/2,y-17],[x+w+4,y]],fg);for(let j=0;j<7;j++)L([[x+j*5,y-2],[x+9+j*3,y-11]],.7,bg);R(x+5,y+6,7,8,bg);R(x+w-14,y+6,7,8,bg);R(x+w/2-4,y+12,8,12,bg)};
 const city=()=>{R(0,0,W,H,bg);for(let j=0;j<3;j++)for(let i=0;i<4;i++){let x=7+i*65,y=9+j*55;R(x,y,50,38);R(x+4,y+4,42,30,bg);for(let a=0;a<3;a++)for(let b=0;b<2;b++){R(x+8+a*13,y+8+b*13,10,9);R(x+10+a*13,y+10+b*13,5,2,bg)}}for(let i=0;i<5;i++){let x=23+i*53,y=48+(i%3)*55;R((x+frame*(i%2?2:3))%252,y,11,5);R((x+frame*(i%2?2:3))%252+2,y+1,5,2,bg)}for(let i=0;i<4;i++)R(i*65+59,(frame*3+i*37)%155,5,10);for(let j=0;j<3;j++)for(let i=0;i<21;i++)R(i*13,j*55+52,6,1);footer('CITY / '+time)};
 c.imageSmoothingEnabled=false;R(0,0,W,H,bg);
 let i,j,x,y,a,pts,v,z,phase=frame%18,warning=co>=1500?'CO2 ELEVATED':voc>=200?'VOC INDEX HIGH':nox>=100?'NOx INDEX HIGH':'',reading=co>=1500?co+' ppm':voc>=200?'INDEX '+voc:'INDEX '+nox;
 if(id==='topo'||id==='woodcut'){
  if(id==='topo')for(j=0;j<25;j++){pts=[];for(i=0;i<=200;i++){a=i/200*Math.PI*2;let rad=5+j*4.2;let rr=rad*(1+.13*Math.sin(a*3+f+j*.08)+.09*Math.cos(a*5-f));pts.push([132+rr*Math.cos(a)*1.34,88+rr*Math.sin(a)*.83])}L(pts,1.3)}
  else for(j=0;j<47;j++){pts=[];for(i=0;i<=264;i++){v=Math.sin(i*.021+j*.14+f)*16+Math.cos(i*.051-j*.18)*9;pts.push([i,j*3.7+v])}L(pts,1.3)}
 }else if(id==='pulse'){
 for(j=0;j<28;j++){pts=[];for(i=0;i<236;i++){x=i-118;v=Math.exp(-x*x/1550)*(12+8*Math.sin(i*.15+j*.8+f)+6*Math.cos(i*.32-j*.5-f))*(E+.35);pts.push([14+i,24+j*5-v])}P([...pts,[249,24+j*5+3],[14,24+j*5+3]],bg);L(pts,1)}
 }else if(id==='scope'){
 for(i=0;i<11;i++){L([[12+i*24,16],[12+i*24,160]],.35);L([[12,16+i*14.4],[252,16+i*14.4]],.35)}L([[132,16],[132,160]],.8);L([[12,88],[252,88]],.8);pts=[];for(i=0;i<=600;i++){a=i/600*Math.PI*2;pts.push([132+106*Math.sin(3*a+f),88+62*Math.sin(2*a)])}L(pts,1.4)
 }else if(id==='ascii'){
 let chars=' .,:;-=+*#@';for(j=0;j<18;j++){let str='';for(i=0;i<42;i++){x=(i-20.5)/18;y=(j-8.5)/8;v=x*x+y*y;z=Math.sqrt(Math.max(0,1-v));str+=v>1?' ':chars[Math.min(10,Math.floor(Math.max(0,Math.min(1,z*.75-x*.3+y*.15))*(.65+.35*Math.sin(Math.atan2(x,z)*9+f*2))*10))]}T(str,132,19+j*8,10,'center')}
 }else if(id==='iris'){
 for(j=0;j<21;j++){pts=[];for(i=0;i<=12;i++){a=i*Math.PI/6+j*.068+f*.2;let rad=6+j*4;pts.push([132+rad*Math.cos(a),88+rad*Math.sin(a)])}L(pts,1.15)}O(132,88,81,false);O(132,88,85,false)
 }else if(id==='terrain'){
 for(j=0;j<17;j++){pts=[];for(i=0;i<=40;i++){v=Math.sin(i*.27+j*.32+f)*Math.cos(i*.13-j*.4)*23*E;pts.push([132+(i-20)*(2.3+j*.18),32+j*7-v])}L(pts,1)}
 for(i=0;i<=40;i+=2){pts=[];for(j=0;j<17;j++)pts.push([132+(i-20)*(2.3+j*.18),32+j*7-Math.sin(i*.27+j*.32+f)*Math.cos(i*.13-j*.4)*23*E]);L(pts,.6)}
 }else if(id==='matrix'){
 for(j=0;j<22;j++)for(i=0;i<33;i++){v=Math.sin(i*.45+f)*Math.cos(j*.32-f)+Math.sin((i+j)*.22);if(v>-.4)R(i*8+2,j*8+2,Math.max(1,(v+1)*2.4),5)}
 }else if(id==='spectrum'||id==='nowplaying'){
 if(id==='nowplaying'){R(8,12,83,83);for(j=0;j<14;j++){pts=[];for(i=0;i<72;i++)pts.push([14+i,22+j*5-Math.exp(-((i-36)**2)/160)*7*Math.sin(i*.4+j)]);L(pts,.8,bg)}T('SIGNAL / VOL. 01',100,34,11);T('Ambient track',100,54,10);T('DEMO PLAYBACK',100,69,8);T(time,100,88,15);y=152;v=14}
 else{y=151;v=24}
 for(i=0;i<26;i++){let q=(.25+.75*Math.abs(Math.sin(i*.35+f)*Math.cos(i*.13-f)))*E;for(j=0;j<Math.min(id==='nowplaying'?6:18,Math.floor(q*v));j++)R(7+i*9.7,y-j*7,7,5)}T('20Hz',7,166,8);T('20kHz',257,166,8,'right')
 }else if(id==='orbit'||id==='apollo'||id==='radar'){
 let cx=id==='apollo'?80:132,cy=88,scale=id==='apollo'?.67:1;O(cx,cy,31*scale,false);for(j=0;j<5;j++){pts=[];for(i=0;i<=160;i++){a=i/160*Math.PI*2;let xx=(47+j*9)*Math.cos(a),yy=(15+j*3)*Math.sin(a),rot=j*.64;pts.push([cx+(xx*Math.cos(rot)-yy*Math.sin(rot))*scale,cy+(xx*Math.sin(rot)+yy*Math.cos(rot))*scale])}if(id!=='radar'){L(pts,1.15);let q=pts[(frame*(j+1)*2+j*27)%160|0];R(q[0]-2,q[1]-2,4,4)}}if(id==='radar'){for(i=1;i<=5;i++)O(cx,cy,i*15,false);L([[cx-78,cy],[cx+78,cy]],.7);L([[cx,cy-78],[cx,cy+78]],.7);L([[cx,cy],[cx+75*Math.cos(f),cy+75*Math.sin(f)]],2);for(i=0;i<11;i++){a=rand(i)*6.28;let rr=rand(i+40)*70;R(cx+rr*Math.cos(a),cy+rr*Math.sin(a),3,3)}}
 if(id==='apollo'){title('ENVIRONMENTAL SYSTEMS / APOLLO');T('LIFE SUPPORT',145,38,9);T(co,145,65,30);T('CO2 ppm',145,77,10);T('TEMP '+temp+' C',145,99,10);T('RH '+rh+'%',145,115,10);T('VOC '+voc,145,131,10);T('NOx '+nox,145,147,10);footer('LOCAL '+time+'  /  TELEMETRY DEMO')}
 }else if(id==='lunar'||id==='astronaut'){
 R(0,0,W,H,fg);for(i=0;i<65;i++)R(rand(i)*W,rand(i+90)*110,1+(i%7===0),1,bg);O(222,42,27,true,bg);for(i=0;i<130;i++){x=194+rand(i+200)*56;y=14+rand(i+500)*56;if((x-222)**2+(y-42)**2<24**2)R(x,y,1+(i%3),1,fg)}
 P([[0,120],[23,112],[44,115],[72,98],[103,115],[138,107],[173,117],[204,101],[240,112],[264,100],[264,176],[0,176]],bg);
 for(i=0;i<170;i++)R(rand(i+400)*264,123+rand(i+98)*43,1+(i%4),1);let xx=25+(frame%39)*5;astro(xx,89-(frame%2)*2,frame%2?2:-2,1.05);title('LUNAR / SOL 042',bg,fg);footer('LIFE SUPPORT  '+co+' ppm  '+time, bg,fg)
 }else if(id==='lighthouse'){
 R(0,0,W,H,fg);for(i=0;i<65;i++)R(rand(i)*W,rand(i+80)*80,1,1,bg);O(216,35,18,true,bg);for(j=0;j<18;j++){pts=[];for(i=0;i<264;i++)pts.push([i,105+j*4+2*Math.sin(i*.07+j+f)]);L(pts,.8,bg)}
 P([[0,143],[35,123],[65,134],[89,108],[118,112],[143,130],[166,142],[190,176],[0,176]],bg);
 for(i=0;i<350;i++){x=rand(i+99)*170;y=136+rand(i+999)*40;if(y>139+5*Math.sin(x*.09))R(x,y,1+(i%3),1)}
 P([[94,117],[103,37],[123,37],[134,117]],bg);L([[94,117],[103,37],[123,37],[134,117]],2,fg);
 for(j=0;j<7;j++)L([[102-j*.6,49+j*9],[123+j*.4,49+j*9]],1,fg);R(101,25,24,13,bg);B(101,25,24,13);R(106,29,6,5);R(116,29,6,5);P([[98,25],[113,12],[129,25]],bg);R(109,97,10,20);let beam=frame%10;P([[125,28],[264,Math.max(0,beam*5-10)],[264,45+beam*5],[125,34]],bg);for(i=0;i<65;i++)R(130+rand(i+67)*130,23+rand(i+100)*28,1,1,fg)
 }else if(id==='city'){city()}
 else if(id==='village'){
 for(i=0;i<160;i++){x=rand(i)*W;y=rand(i+5)*H;R(x,y,1,1)}P([[110,0],[124,0],[153,176],[125,176]],fg);P([[0,81],[264,97],[264,111],[0,95]],fg);
 [[21,32],[174,31],[46,114],[182,126],[86,53],[160,72]].forEach(([x,y],i)=>cabin(x,y,35+i%2*5));
 for(i=0;i<16;i++){x=rand(i+58)*W;y=rand(i+99)*H;P([[x-5,y+6],[x,y-8],[x+5,y+6]]);R(x-1,y+6,2,4)}
 for(i=0;i<4;i++){x=119+((i*7+frame*2)%21);y=(frame*3+i*39)%H;O(x,y,2,true,bg);R(x-2,y+3,4,5,bg)}footer('VILLAGE  /  '+time)
 }else if(id==='factory'){
 title('ASSEMBLY FLOOR / 04');for(j=0;j<3;j++){let y=34+j*45;R(8,y+24,245,9);for(i=0;i<16;i++)R(10+i*15,y+25,8,6,bg);for(i=0;i<4;i++){let x=25+i*65;B(x-10,y-8,28,28);O(x,y,5);let k=Math.sin(f+i+j)*9;L([[x,y],[x+17,y-14],[x+22+k,y+17]],5);R(x+18+k,y+17,8,5);R((x+frame*3)%242,y+23,12,10,bg);B((x+frame*3)%242,y+23,12,10)}}footer('TASK QUEUE / DEMO  03 OF 05')
 }else if(id==='noir'){
 R(0,0,W,H,fg);B(145,16,108,97,bg);for(i=0;i<13;i++){L([[146,17+i*7],[252,22+i*7]],2,bg);R(150+rand(i+8)*95,22+rand(i+17)*81,1,4,bg)}P([[0,118],[264,118],[264,176],[0,176]],bg);R(15,101,117,13,bg);P([[25,113],[33,155],[40,155],[38,113]],fg);P([[112,113],[108,155],[115,155],[122,113]],fg);O(84,63,14,true,bg);P([[67,80],[103,80],[112,110],[61,110]],bg);P([[73,44],[95,44],[101,54],[60,54]],bg);L([[101,85],[122,100]],5,bg);R(145,123,80,35,fg);T('PRIVATE DOSSIER',185,136,8,'center',bg);T(time,185,151,13,'center',bg)
 }else if(id==='train'||id==='citydrive'||id==='weather'){
 if(id==='citydrive'){R(0,0,W,H,fg);P([[0,82],[46,40],[100,86],[150,50],[228,80],[264,45],[264,176],[0,176]],bg);P([[112,75],[150,75],[239,176],[22,176]],fg);for(i=0;i<7;i++){let y=80+((i*14+frame*2)%90);R(131-(y-80)/30,y,2+(y-80)/16,3+(y-80)/11,bg)}footer('ENDLESS DRIVE / '+time,bg,fg)}
 else{O(213,35,18);P([[0,113],[48,53],[93,105],[145,34],[222,110],[264,66],[264,176],[0,176]]);P([[48,53],[28,78],[48,72],[65,80]],bg);P([[145,34],[120,69],[146,58],[166,71]],bg);for(i=0;i<14;i++){x=(i*24-frame*3+9000)%264;P([[x-8,139],[x,111-(i%3)*5],[x+8,139]],bg)}if(id==='train'){B(7,7,249,160);B(12,12,239,143);R(0,148,264,28);T('RAILWAY / '+time,132,166,10,'center',bg)}else{R(0,130,264,46,bg);T(temp+'° C',8,151,21);T(rh+'% RH',254,150,15,'right');T('CO2 '+co+'  VOC '+voc+'  NOx '+nox,132,168,9,'center')}}
 }else if(id==='chess'){
 const base=['rnbqkbnr','pppppppp','........','........','........','........','PPPPPPPP','RNBQKBNR'].map(a=>a.split(''));let moves=[[4,6,4,4],[4,1,4,3],[6,7,5,5],[1,0,2,2],[5,7,1,3],[0,1,0,2],[1,3,0,4],[6,0,5,2],[4,7,6,7],[5,7,5,7]];let n=Math.min(8,Math.floor(frame/3)%9);for(i=0;i<n;i++){let [a,b,d,e]=moves[i];base[e][d]=base[b][a];base[b][a]='.'}for(j=0;j<8;j++)for(i=0;i<8;i++){let dark=(i+j)%2;R(8+i*20,8+j*20,20,20,dark?fg:bg);let piece=base[j][i];if(piece!=='.')T(piece.toUpperCase(),18+i*20,23+j*20,14,'center',dark?bg:fg,true)}B(8,8,160,160);T('CHESS',177,25,16,'left',fg,true);T('MOVE '+(n+1),177,45,10);T(n%2?'BLACK':'WHITE',177,69,13);T('TO MOVE',177,82,9);T('OPENING',177,142,9);T('DEMO',177,155,10)
 }else if(id==='coffee'){
 T('INTERMISSION',132,18,10,'center');c.beginPath();c.moveTo(76,77);c.lineTo(169,77);c.lineTo(169,115);c.quadraticCurveTo(125,143,76,115);c.closePath();c.strokeStyle=fg;c.lineWidth=3;c.stroke();O(180,96,15,false,fg,3);R(165,80,5,34,bg);L([[57,140],[190,140]],3);for(j=0;j<3;j++){pts=[];for(i=0;i<=36;i++)pts.push([98+j*24+7*Math.sin(i*.14+f+j),68-i]);L(pts,2)}T('TAKE FIVE.',132,158,14,'center',fg,true)
 }else if(id==='cat'||id==='robot'||id==='skeleton'){
 let yy=75+Math.sin(frame*Math.PI/2)*4;
 if(id==='cat'){P([[101,yy-19],[99,yy-46],[119,yy-31],[146,yy-31],[164,yy-46],[164,yy-19],[159,yy+3],[108,yy+3]]);O(121,yy-13,4,true,bg);O(146,yy-13,4,true,bg);P([[130,yy-6],[137,yy-6],[133,yy-2]],bg);L([[111,yy-4],[84,yy-12]],1);L([[153,yy-4],[180,yy-12]],1);P([[113,yy+5],[151,yy+5],[156,yy+31],[109,yy+31]]);L([[151,yy+18],[181,yy+21],[190,yy]],5);L([[112,yy+8],[91,yy+(frame%2?21:-3)]],7);L([[152,yy+8],[173,yy+(frame%2?-3:21)]],7);L([[117,yy+30],[frame%2?97:115,yy+53]],8);L([[145,yy+30],[frame%2?148:168,yy+53]],8)}
 else if(id==='skeleton'){O(132,yy-25,20);O(124,yy-29,6,true,bg);O(140,yy-29,6,true,bg);R(123,yy-14,19,5,bg);L([[132,yy-5],[132,yy+33]],4);for(i=0;i<4;i++)L([[114,yy+3+i*6],[132,yy+6+i*6],[151,yy+3+i*6]],3);L([[115,yy+5],[93,yy+(frame%2?23:-6)],[79,yy+7]],4);L([[150,yy+5],[171,yy+(frame%2?-6:23)],[186,yy+7]],4);L([[132,yy+33],[117,yy+53],[100,yy+63]],4);L([[132,yy+33],[150,yy+53],[165,yy+63]],4)}
 else{R(102,yy-35,60,54);R(108,yy-21,48,21,bg);R(114,yy-15,12,9);R(138,yy-15,12,9);R(116,yy+6,32,8,bg);for(i=0;i<5;i++)L([[118+i*6,yy+7],[118+i*6,yy+14]],1);R(129,yy-48,6,14);O(132,yy-49,5);B(108,yy+24,48,39);L([[108,yy+31],[89,yy+48]],7);L([[156,yy+31],[177,yy+48]],7);R(111,yy+64,16,10);R(138,yy+64,16,10)}
 T(id==='cat'?'TASK COMPLETE!':id==='skeleton'?'INTERMISSION':'ROOM INTELLIGENCE',132,165,11,'center',fg,true);
 }else if(id==='ink'){
 P([[99,119],[165,119],[178,140],[178,158],[86,158],[86,140]]);R(105,106,54,12);R(96,101,72,6);R(100,137,64,15,bg);T('INK',132,148,12,'center');let h=Math.min(phase,18-phase,6)*9;y=104-h;L([[132,109],[132,y]],5);O(132,y-12,17);O(120,y-26,7);O(145,y-26,7);O(126,y-13,6,true,bg);O(139,y-13,6,true,bg);O(126,y-13,2);O(138,y-13,2);L([[124,y],[132,y+4],[140,y]],2,bg);L([[117,y],[98,y+9],[92,y-3]],5);L([[147,y],[169,y-11]],5);if(phase>5)T('GOOD DAY / '+time,132,16,12,'center')
 }else if(id==='spy'||id==='brief'){
 if(id==='spy'&&phase<3){R(0,0,W,H);O(132,88,13+phase*25,true,bg)}
 else if(id==='spy'&&phase<10){x=24+Math.min(6,phase-3)*17;O(x,50,9);P([[x-13,62],[x+13,62],[x+18,106],[x-18,106]]);P([[x-6,62],[x,78],[x+6,62]],bg);L([[x-8,105],[x-10-(phase%2)*9,135]],7);L([[x+8,105],[x+11+(phase%2)*6,135]],7);L([[x+12,67],[x+26,84],[x+4,80]],5);L([[0,139],[264,139]]);T('TIME CHECK',252,58,10,'right');T(time,252,88,27,'right')}
 else{T('PRIVATE BRIEFING',132,20,12,'center',fg,true);L([[9,28],[255,28]]);T(time,132,78,44,'center',fg,true);T('ROOM INTELLIGENCE',132,96,10,'center');T('CO2 '+co+' ppm / '+temp+' C',132,115,12,'center');T('RH '+rh+'% / VOC '+voc+' / NOx '+nox,132,133,10,'center');R(18,142,228,22);T(warning?'CHECK ROOM CONDITIONS':'ALL SYSTEMS READY',132,157,11,'center',bg)}
 }else if(id==='energy'){
 x=67;y=78;P([[x-16,y-17],[x-26,y-41],[x-9,y-34],[x-2,y-51],[x+6,y-39],[x+20,y-50],[x+18,y-31],[x+27,y-34],[x+16,y-10]]);O(x,y-9,13);P([[x-14,y+4],[x+14,y+4],[x+21,y+35],[x-21,y+35]]);L([[x-10,y+30],[x-30,y+62]],12);L([[x+9,y+30],[x+35,y+62]],12);L([[x-12,y+5],[x+14,y+16],[x+47,y+6]],7);L([[x+12,y+4],[x+47,y+6]],7);if(phase<8){O(x+52,y+6,5+phase*3);O(x+52,y+6,3+phase*2,true,bg)}else if(phase<14){P([[x+48,y],[264,y-38],[264,y+43],[x+48,y+13]]);L([[x+55,y+6],[264,y+6]],5,bg)}else{for(i=0;i<22;i++){a=i*2.4;O(170+(phase-8)*5*Math.cos(a),88+(phase-8)*5*Math.sin(a),1+i%3)}}T(phase<8?'CHARGING ENERGY':phase<14?'POWER RELEASE':'TASK COMPLETE',132,164,12,'center')
 }else if(id==='xt'||id==='c4'){
 R(0,0,W,H,fg);T(id==='xt'?'XT / ENVIRONMENT':'DIGITAL INSTRUMENT',8,13,9,'left',bg);T(time,256,13,9,'right',bg);
 if(id==='xt'){for(i=0;i<14;i++){x=10+i*15;y=81-i*2;P([[x,y],[x+11,y-2],[x+14,y-16],[x+3,y-14]],i<co/170?bg:fg);L([[x,y],[x+11,y-2],[x+14,y-16]],1,bg)}T('CO2',12,43,10,'left',bg);T(co,14,125,48,'left',bg,true);T('ppm',131,125,10,'left',bg);T(temp+' C',256,41,17,'right',bg);T(rh+'% RH',256,58,12,'right',bg)}
 else{for(i=0;i<22;i++){a=Math.PI+i*Math.PI/21;x=132+110*Math.cos(a);y=115+81*Math.sin(a);L([[x,y],[132+97*Math.cos(a),115+68*Math.sin(a)]],i<co/110?6:1,bg)}T(co,132,99,39,'center',bg,true);T('CO2 / ppm',132,112,9,'center',bg);T(temp+' C',8,135,13,'left',bg);T(rh+'% RH',255,135,13,'right',bg)}
 T('VOC',10,145,9,'left',bg);seg(10,149,115,10,voc,500,10,bg);T('NOx',140,145,9,'left',bg);seg(140,149,114,10,nox,500,10,bg);T('INDEX '+voc,10,172,8,'left',bg);T('INDEX '+nox,255,172,8,'right',bg)
 }else if(id==='lab'||id==='taskmgr'||id==='os98'){
 title(id==='lab'?'ENVIRONMENTAL LAB / '+time:id==='os98'?'DESK OS / SYSTEM STATUS':'SYSTEM MONITOR / PERFORMANCE');B(7,23,166,102);
 for(i=1;i<8;i++)L([[7+i*20,23],[7+i*20,125]],.35);for(i=1;i<6;i++)L([[7,23+i*17],[173,23+i*17]],.35);lineGraph(9,29,160,90,hist);T('CO2 HISTORY',13,35,8);T(co,181,48,24);T('ppm',181,61,9);T(temp+' C',181,79,11);T(rh+'% RH',181,94,11);T('VOC '+voc,181,108,10);T('NOx '+nox,181,122,10);B(7,132,250,34);pts=[];for(i=0;i<240;i++)pts.push([12+i,149+11*Math.sin(i*.12+f)]);L(pts,1);T('SIM SIGNAL',13,143,8)
 }else if(id==='royale'||id==='analog'||id==='solar'||id==='moon'||id==='binary'){
 if(id==='binary'){T('BINARY / TIME',132,20,10,'center');let digits=time.replace(':','').split('').map(Number);for(i=0;i<4;i++)for(j=0;j<4;j++)O(48+i*56,48+j*30,9,!!(digits[i]&(1<<(3-j))));footer(time)}
 else if(id==='moon'){O(84,86,62);O(104+Math.sin(f)*3,74,57,true,bg);for(i=0;i<90;i++){x=27+rand(i)*100;y=24+rand(i+99)*124;if((x-84)**2+(y-86)**2<59**2&&(x-105)**2+(y-74)**2>57**2)R(x,y,1,1,bg)}T(time,172,80,24,'center');T('LUNAR STUDY',172,100,9,'center')}
 else if(id==='solar'){T(time,132,31,26,'center');L([[16,135],[248,135]]);pts=[];for(i=0;i<=100;i++){a=i*Math.PI/100;pts.push([132-113*Math.cos(a),135-85*Math.sin(a)])}L(pts,1.3);a=(now.getHours()+now.getMinutes()/60)/24*Math.PI;O(132-113*Math.cos(a),135-85*Math.sin(a),8);T('DAILY CYCLE / SCHEMATIC',132,160,9,'center')}
 else{let cx=id==='royale'?49:132,cy=id==='royale'?46:88,rad=id==='royale'?30:73;O(cx,cy,rad,false,fg,2);for(i=0;i<12;i++){a=i*Math.PI/6;L([[cx+Math.sin(a)*(rad-7),cy-Math.cos(a)*(rad-7)],[cx+Math.sin(a)*(rad-2),cy-Math.cos(a)*(rad-2)]],2)}let h=(now.getHours()%12+now.getMinutes()/60)*Math.PI/6,m=now.getMinutes()*Math.PI/30;L([[cx,cy],[cx+(rad*.55)*Math.sin(h),cy-(rad*.55)*Math.cos(h)]],3);L([[cx,cy],[cx+(rad*.84)*Math.sin(m),cy-(rad*.84)*Math.cos(m)]],2);O(cx,cy,2);if(id==='royale'){T('WORLD TIME',93,22,10);T('LON '+now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Europe/London'}),93,43,12);T('TYO '+now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Tokyo'}),93,63,12);L([[9,83],[255,83]]);T(now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}),10,97,9);T(time,132,145,53,'center',fg,true);footer('CO2 '+co+' ppm  /  '+temp+' C')} }
 }else if(id==='modular'){
 T(now.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'}).toUpperCase(),8,14,10);T('ROOM',256,14,9,'right');T(time,132,75,61,'center',fg,true);L([[8,88],[256,88]]);[['CO2',co,'ppm'],['TEMP',temp,'C'],['RH',rh,'%']].forEach((a,i)=>{T(a[0],44+i*88,102,9,'center');T(a[1],44+i*88,126,23,'center');T(a[2],44+i*88,137,8,'center');if(i<2)L([[88+i*88,91],[88+i*88,140]])});L([[8,144],[256,144]]);T('VOC '+voc,8,165,11);T('NOx '+nox,256,165,11,'right')
 }else if(id==='word'){
 let hrs=['TWELVE','ONE','TWO','THREE','FOUR','FIVE','SIX','SEVEN','EIGHT','NINE','TEN','ELEVEN'],m=Math.floor(now.getMinutes()/5)*5,h=now.getHours()%12,words={5:'FIVE',10:'TEN',15:'A QUARTER',20:'TWENTY',25:'TWENTY FIVE',30:'HALF',35:'TWENTY FIVE',40:'TWENTY',45:'A QUARTER',50:'TEN',55:'FIVE'};T('IT IS',132,25,13,'center');if(!m){T(hrs[h],132,80,35,'center',fg,true);T("O'CLOCK",132,114,24,'center')}else{T(words[m],132,64,words[m].length>8?22:32,'center',fg,true);T(m<=30?'PAST':'TO',132,91,14,'center');T(hrs[(h+(m>30?1:0))%12],132,131,34,'center',fg,true)}footer(temp+' C  /  '+rh+'% RH  /  '+co+' ppm')
 }else if(id==='calendar'||id==='flip'){
 T(now.toLocaleDateString('en-US',{month:'long',year:'numeric'}).toUpperCase(),10,18,11,'left',fg,true,'Arial');T(id==='calendar'?now.getDate():time,132,id==='calendar'?135:111,id==='calendar'?142:65,'center',fg,true,'Arial');L([[8,88],[256,88]],1,bg);T(now.toLocaleDateString('en-US',{weekday:'long'}).toUpperCase(),254,154,15,'right',fg,true,'Arial');L([[8,163],[256,163]]);if(id==='flip')T('MECHANICAL TIME',10,173,8)
 }else if(id==='agenda'){
 title('DEPARTURES / DEMO SCHEDULE');R(8,24,248,20);T('TIME     APPOINTMENT',15,38,11,'left',bg,true);[['09:00','DESIGN REVIEW'],['11:30','TEAM MEETING'],['14:00','PROTOTYPE TEST'],['17:00','FOCUS SESSION']].forEach(([a,b],i)=>{T(a,14,62+i*27,13);T(b,85,62+i*27,11);L([[8,70+i*27],[256,70+i*27]])})
 }else if(id==='terminal'){
 R(0,0,W,H);['PERSONAL COMPUTER','MEMORY CHECK ....... OK','NETWORK ......... DEMO','> GET_TIME',time,'> SENSOR STATUS','CO2 '+co+' ppm','TEMP '+temp+' C  RH '+rh+'%','VOC '+voc+'  NOx '+nox,'> READY_'].forEach((line,i)=>{if(i<Math.min(10,phase+4))T(line,10,16+i*15,i===4?17:10,'left',bg)})
 }else if(id==='mac'){
 for(i=0;i<264;i+=4)for(j=0;j<176;j+=4)R(i+(j%8?2:0),j,2,2);R(0,0,W,17,bg);T('Desk   View   Tools',6,12,9);T(time,258,12,9,'right');R(12,28,240,133,bg);B(12,28,240,133);for(i=0;i<4;i++)L([[16,32+i*3],[247,32+i*3]]);R(97,30,70,15,bg);T('Desk Clock',132,41,10,'center');B(26,57,46,53);B(32,63,34,30);R(38,71,4,7);R(55,71,4,7);L([[39,83],[49,87],[58,83]],2);T(time,88,86,29,'left',fg,true);T('ROOM / STATUS',88,105,9);L([[26,119],[239,119]]);T('CO2 '+co+' ppm  / '+temp+' C',26,138,11);T('RH '+rh+'%   VOC '+voc+'  NOx '+nox,26,152,9)
 }else if(id==='mail'){
 T('NETWORK',8,13,10);T(time,256,13,10,'right');L([[8,20],[256,20]]);B(85,49,94,59);L([[85,49],[132,81],[179,49]],2);if(phase>6){P([[85,49],[132,19],[179,49]],bg);L([[85,49],[132,19],[179,49]],2);R(99,31,66,47,bg);B(99,31,66,47);for(i=0;i<4;i++)R(106,39+i*8,50,2)}T(warning?'ROOM ALERT':'NEW MESSAGE',132,130,16,'center',fg,true);T(warning||'MEETING IN 15 MIN',132,146,10,'center');footer('READ                          BACK')
 }else if(id==='rain'){
 R(0,0,W,H);let chars='01XY#@+';for(i=0;i<24;i++)for(j=0;j<11;j++)T(chars[(i+j+frame)%7],i*11,(i*7+j+frame*(1+i%3))%20*9,9,'left',bg);if(phase>9){R(26,51,212,76);B(26,51,212,76,bg);T('NEW TRANSMISSION',132,76,11,'center',bg);T(time,132,105,28,'center',bg,true)}
 }else if(id==='vector'||id==='psx'){
 const pts3=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]].map(([x,y,z])=>{let xx=x*Math.cos(f)-z*Math.sin(f),zz=x*Math.sin(f)+z*Math.cos(f);return[132+xx*42/(1+zz*.18),81+y*42/(1+zz*.18)]});[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]].forEach(([a,b])=>L([pts3[a],pts3[b]],1.2));footer(id==='psx'?'SYSTEM / SELECT APPLICATION':'VECTOR TERMINAL / OBJECT 01')
 }else if(id==='stats'||id==='gameover'){
 title(id==='stats'?'DAILY STATS / LEVEL 24':'ROOM QUEST / AIR STATUS');astro(45,74,0,.8);
 if(id==='stats'){[['FOCUS',7],['TASKS',6],['ACTIVITY',4],['ROOM AIR',warning?2:9]].forEach(([a,v],i)=>{T(a,81,39+i*20,9);seg(137,31+i*20,117,10,v,10)});B(7,116,250,52);T('QUEST: COMPLETE TODAY',15,131,10);T('6 / 8 TASKS COMPLETE',15,146,12);T('REWARD: COFFEE BREAK',15,160,9)}
 else{for(i=0;i<7;i++){B(94+i*21,47,17,10);if(i<(warning?2:7))R(96+i*21,49,13,6)}T(warning?'CHECK AIR':'ROOM NORMAL',132,88,13,'center');R(7,113,250,54,warning?fg:bg);B(7,113,250,54);T(warning?'GAME OVER?':'CONTINUE QUEST',132,133,20,'center',warning?bg:fg,true);T(warning?warning+' / '+reading:'CO2 '+co+' ppm',132,148,9,'center',warning?bg:fg);T(warning?'VENTILATE IF SAFE':'ROOM STATUS STABLE',132,160,9,'center',warning?bg:fg)}
 }else if(id==='tetris'){
 B(82,7,100,160);for(j=0;j<5;j++)for(i=0;i<10;i++)if(rand(i+j*10)>.25)R(83+i*10,156-j*10,9,9);let q=frame%11;[[0,0],[1,0],[1,1],[2,1]].forEach(([x,y])=>R(103+x*10,12+q*10+y*10,9,9));T('BLOCK',8,24,12);T('PLAY',8,40,12);T('DEMO',194,24,11);T('TIME',194,135,9);T(time,194,153,12)
 }else if(id==='focus'){
 O(132,79,61,false,fg,2);for(i=0;i<30;i++){a=i*Math.PI/15;let fill=i<20;L([[132+(fill?51:57)*Math.sin(a),79-(fill?51:57)*Math.cos(a)],[132+62*Math.sin(a),79-62*Math.cos(a)]],fill?3:1)}T('25:00',132,88,34,'center',fg,true);T('FOCUS SESSION',132,151,12,'center');T('DEMO TIMER',132,164,8,'center')
 }else if(id==='marquee'){
 R(0,55,W,65);c.save();c.beginPath();c.rect(0,55,W,65);c.clip();T('GOOD DAY  /  '+time+'  /  ROOM '+co+' ppm  /  ',264-(frame*12)%610,98,24,'left',bg,true);c.restore();T('PERSONAL MARQUEE',132,36,10,'center');footer('NOTIFICATION CHANNEL / DEMO')
 }
 if(warning&&!['gameover','stats'].includes(id)&&opts.alerts){R(0,0,W,14);T(warning+' / '+reading,132,10,8,'center',bg)}
 // Quantize anti-aliased strokes/text into genuine 1-bit pixels.
 if(opts.onebit!==false){let img=c.getImageData(0,0,W,H),a=img.data;for(let k=0;k<a.length;k+=4){let v=(a[k]+a[k+1]+a[k+2])/3,white=v>125;let val=white?242:18;a[k]=a[k+1]=a[k+2]=val;a[k+3]=255}c.putImageData(img,0,0)}
}
