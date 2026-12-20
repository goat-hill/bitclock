#include "signals.inc"
static int recovery;
static void air_sample(void){
 static unsigned prior;
 static uint8_t high[3],low[3];
 unsigned limits=air_limits,flags=air_warning;
 static unsigned oldnx;if(oldnx!=nox_limit){oldnx=nox_limit;high[2]=low[2]=0;}
 if(prior!=limits){memset(high,0,sizeof high);memset(low,0,sizeof low);prior=limits;}
 for(int i=0;i<3;i++){
  int v=latest_at(i?i+2:0),limit=i==2?nox_limit:i?(limits&65535):limits>>16;
  if(v==GAP){high[i]=low[i]=0;continue;}
  if(v>=limit){low[i]=0;if(high[i]<3)high[i]++;}
  else if(v<=limit*9/10){high[i]=0;if(low[i]<3)low[i]++;}
  else high[i]=low[i]=0;
  if(high[i]==3)flags|=1u<<i;
  if(low[i]==3)flags&=~(1u<<i);
 }
 if(!flags&&air_warning)recovery=1;else recovery=0;
 air_warning=flags;
}
static void air_draw(bool entering){
 static int prev=-1;
 static unsigned cycle;
 if(!entering&&prev==head_at)return;
 prev=head_at;
 unsigned flags=air_warning;
 int k=3;
 if(flags){k=cycle%3;while(!(flags&(1u<<k)))k=(k+1)%3;cycle=k+1;}
 memset(styled,0,DISP_BYTES);
 static const char *names[]={"CO2 HIGH","VOC HIGH","NOx HIGH","AIR RECOVERED"};
 rect(0,0,264,24,true);label_at(7,4,"%s",names[k]);label_at(214,4,"%s",panel_time());
 face_stamp(&reactions[0][0],6*k+head_at%6,0,25,120,112);
 if(k==3){label_at(134,59,"BELOW TRIGGER");label_at(134,84,"RESUMING...");}
 else{
  char value[16];readout(k?k+2:0,value,16);
  for(int j=0;value[j]&&j<5;j++){
   int digit=value[j]=='-'?11:value[j]-'0';
   if(digit<0||digit>11)continue;
   int step=strlen(value)>3?26:35;
   for(int y=0;y<64;y++)for(int x=0;x<step;x++){
    int sx=x*40/step;
    if(atlas_digits[digit][y*5+sx/8]&(128>>(sx%8)))dot(126+j*step+x,40+y,true);
   }
  }
  label_at(128,108,"%s / SET %u",k?"INDEX":"PPM",k==2?nox_limit:k?(air_limits&65535):air_limits>>16);
 }
 rect(0,143,264,33,true);label_at(7,151,"%s",k==3?"RETURNING TO YOUR SCREEN":"CHECK ROOM VENTILATION");
 style_dirty=true;
}
static void media_draw(bool entering){
 if(!frame_lock||!xSemaphoreTake(frame_lock,pdMS_TO_TICKS(50)))return;
 if(media_ready){
  if(!have_frame||memcmp(pixels,pending,DISP_BYTES)){
   memcpy(pixels,pending,DISP_BYTES);have_frame=true;entering=true;
  }
  media_ready=false;
 }
 xSemaphoreGive(frame_lock);
 if(!entering)return;
 if(have_frame)memcpy(styled,pixels,DISP_BYTES);
 else{memset(styled,0,DISP_BYTES);label_at(20,80,"SEND MEDIA FROM BitClock");}
 style_dirty=true;
}
