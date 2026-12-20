#include <stdarg.h>
#include <stdlib.h>
#include <stdio.h>
#include "atlas_data.inc"
#include "atlas_fresh.h"
_Static_assert(DISP_BYTES==5808,"Atlas needs a 264x176 panel");
static void dot(int x,int y,bool dark){
 if((unsigned)x>=264||(unsigned)y>=176)return;
 uint8_t *p=&styled[33*y+x/8],m=128>>(x%8);
 if(dark)*p|=m;else *p&=~m;
}
static void rect(int x,int y,int w,int h,bool dark){
 for(int j=0;j<h;j++)for(int i=0;i<w;i++)dot(x+i,y+j,dark);
}
static void label_at(int x,int y,const char *fmt,...){
 char buf[34];va_list args;va_start(args,fmt);vsnprintf(buf,sizeof buf,fmt,args);va_end(args);
 for(int i=0;buf[i]&&x<=256;i++,x+=8)
  if(buf[i]>=32&&buf[i]<=126)face_stamp(&atlas_text[0][0],buf[i]-32,x,y,8,16);
}
static void number_at(int x,int y,const char *s){
 for(;*s&&x<=224;s++,x+=40){
  int d=*s=='-'?11:*s-'0';
  if(d>=0&&d<12)face_stamp(&atlas_digits[0][0],d,x,y,40,64);
 }
}
static void stroke_at(int x,int y,int X,int Y,bool dark){
 int dx=X-x,dy=Y-y,n=abs(dx)>abs(dy)?abs(dx):abs(dy);
 if(!n)n=1;
 for(int k=0;k<=n;k++)rect(x+dx*k/n,y+dy*k/n,2,2,dark);
}
#include "chess.inc"
#define GAP (-99999)
static int history[5][60],samples,head_at=59;
static int64_t next_sample;
static void sample_room(int64_t now,const aqi_data_t *s){
 if(now<next_sample)return;
 next_sample=now+5000000;
 head_at=(head_at+1)%60;if(samples<60)samples++;
 int values[5]={s->co2_ppm?s->co2_ppm:GAP,
   isfinite(s->temp_celsius)?(int)lroundf(s->temp_celsius*10):GAP,
   isfinite(s->humidity)?(int)lroundf(s->humidity):GAP,
   s->voc_index>0?s->voc_index:GAP,s->nox_index>0?s->nox_index:GAP};
 for(int i=0;i<5;i++)history[i][head_at]=atlas_fresh(i)?values[i]:GAP;
}
static int latest_at(int i){return history[i][head_at];}
static void readout(int i,char *s,size_t len){
 int v=latest_at(i);
 if(v==GAP)snprintf(s,len,"--");
 else if(i==1){
  if(!lv_helper_view_mode_aqi_data.celsius)v=lroundf(v*1.8f)+320;
  snprintf(s,len,"%s%d.%d",v<0?"-":"",abs(v)/10,abs(v)%10);
 }else snprintf(s,len,"%d",v);
}
static const char *panel_time(void){
 static char hm[8];time_t t=time(NULL);struct tm lt;localtime_r(&t,&lt);
 if(lt.tm_year<124)return "--:--";
 strftime(hm,sizeof hm,"%H:%M",&lt);return hm;
}
static void taskmgr(int i,char data[][16]){
 const char *names[]={"CO2","TEMPERATURE","HUMIDITY","VOC","NOx"};
 const char *units[]={"ppm",lv_helper_view_mode_aqi_data.celsius?"C":"F","%","index","index"};
 memset(styled,255,DISP_BYTES);
 label_at(8,2,"%s",names[i]);label_at(213,2,"%s",panel_time());
 label_at(8,20,"LAST 5 MIN");
 for(int y=42;y<=146;y+=13)for(int x=8;x<256;x+=3)dot(x,y,false);
 int low=100000,high=GAP;
 for(int j=0;j<samples;j++){
  int v=history[i][j];
  if(v==GAP)continue;
  if(v<low)low=v;
  if(v>high)high=v;
 }
 int last=-1;
 for(int j=samples-1;j>=0;j--){
  int v=history[i][(head_at+60-j)%60];
  if(v==GAP){last=-1;continue;}
  int x=251-j*4,y=high==low?94:139-(int)((int64_t)(v-low)*90/(high-low));
  if(last>=0)stroke_at(x-4,last,x,y,false);
  if(!j||last<0)rect(x-2,y-2,5,5,false);
  last=y;
 }
 if(high==GAP){rect(30,76,204,34,true);label_at(48,84,"Waiting for readings");}
 label_at(8,154,"%s",latest_at(i)==GAP?"WAITING":"CURRENT");label_at(138,154,"%s %s",data[i],units[i]);
}
static void atlas_clock(int id,char data[][16]){
 time_t t=time(NULL);struct tm local;localtime_r(&t,&local);
 bool good=local.tm_year>=124;
 char hm[8]="--:--",date[32]="WAITING FOR TIME SYNC";
 if(good){strftime(hm,sizeof hm,"%H:%M",&local);strftime(date,sizeof date,"%a %d %b  %Y",&local);}
 memset(styled,id==22?255:0,DISP_BYTES);
 char unit=lv_helper_view_mode_aqi_data.celsius?'C':'F';
 if(id==22){
  label_at(8,4,"%s",date);char town[20];pulse_city(town,sizeof town);label_at(153,4,"%.13s",town);number_at(5,22,hm);
  rect(8,90,248,2,false);
  label_at(8,100,"CO2 ppm    ROOM %c     RH %%",unit);
  label_at(8,119,"%-11s%-11s%s",data[0],data[1],data[2]);
  label_at(8,151,"VOC %-8s NOx %s",data[3],data[4]);
 }else if(id==23){
  for(int i=0;i<60;i++){
   float a=i*.104719755f;
   rect(44+lroundf(35*sinf(a)),42-lroundf(35*cosf(a)),i%5?1:3,i%5?1:3,true);
  }
  if(good){
   for(int i=0;i<2;i++){
    float a=i?local.tm_min*.104719755f:(local.tm_hour+local.tm_min/60.f)*.523598776f;
    int l=i?29:19;stroke_at(45,43,45+l*sinf(a),43-l*cosf(a),true);
   }
   struct tm utc,tok;gmtime_r(&t,&utc);time_t jp=t+32400;gmtime_r(&jp,&tok);
   label_at(107,30,"UTC  %02d:%02d",utc.tm_hour,utc.tm_min);
   label_at(107,52,"TYO  %02d:%02d",tok.tm_hour,tok.tm_min);
  }
  label_at(107,7,"LOCAL   %s",hm);rect(8,84,248,1,true);
  label_at(8,88,"%s",date);number_at(20,109,hm);
 }else if(good){
  strftime(date,sizeof date,"%B %Y",&local);label_at(9,4,"%s",date);
  for(int i=0;i<2;i++)face_stamp(&atlas_large[0][0],i?local.tm_mday%10:local.tm_mday/10,9+i*80,20,80,128);
  strftime(date,sizeof date,"%A",&local);label_at(180,114,"%s",panel_time());label_at(177,146,"%s",date);rect(8,166,248,2,true);
 }else label_at(36,81,"%s",date);
}
static void cockpit(char data[][16]){
 memset(styled,255,DISP_BYTES);label_at(8,4,"%s",panel_time());
 label_at(8,28,"CO2");label_at(176,17,"%s %c",data[1],lv_helper_view_mode_aqi_data.celsius?'C':'F');label_at(176,32,"%s %% RH",data[2]);
 for(int j=0;j<14;j++)for(int k=0;k<16;k++)
   rect(9+j*17+k/4,80-j*2-k,(latest_at(0)>j*170||!k)?13:1,1,false);
 number_at(3,84,data[0]);label_at(209,127,"ppm");label_at(8,154,"VOC %-10s NOx %s",data[3],data[4]);
}
static int atlas_last=-1,atlas_head=-1,atlas_f;
static int64_t atlas_due,test_begin;
static bool atlas_speed;
static void atlas_draw(int id,bool entering,int64_t now){
 bool start=entering||id!=atlas_last;
 if(start){atlas_last=id;atlas_f=0;atlas_due=0;atlas_head=-1;}
 int metric=id==25?0:id>=32&&id<=35?id-31:-1;
 bool stream=metric>=0||id==22||id==28;
 if(!start&&(stream?atlas_head==head_at:now<atlas_due))return;
 atlas_head=head_at;
 char data[5][16];for(int j=0;j<5;j++)readout(j,data[j],16);
 atlas_due=now+1000000;
 if(metric>=0)taskmgr(metric,data);
 else if(id>=22&&id<=24){atlas_clock(id,data);atlas_due=now+(60-time(NULL)%60)*1000000LL;}
 else if(id==27){chess_draw(start);atlas_due=now+5000000;}
 else if(id==28)cockpit(data);
 else if(id==36&&atlas_f>20){
  if(bitclock_nvs_get_app_selection()==36)bitclock_nvs_set_app_selection(25);
  atlas_due=now+10000000;return;
 }else if(id==36&&atlas_f==20){
  int ms=(int)((now-test_begin)/20000);
#ifndef ATLAS_TEST
  ESP_LOGW("atlas","BitClock panel 20 frames %d ms/frame",ms);
#endif
  memset(styled,0,DISP_BYTES);label_at(8,7,"PANEL TEST  /  20 FRAMES");
  char result[12];snprintf(result,sizeof result,"%d",ms);
  number_at(6,38,result);label_at(10,110,"MS PER FRAME  /  %d.%02d FPS",1000/(ms?ms:1),100000/(ms?ms:1)%100);
  label_at(10,149,"NEXT   CO2 HISTORY");
  atlas_speed=false;
  atlas_due=now+10000000;
 }else{
  int scene=id==36?5:id<=21?id-16:id==26?6:id-22;
  if(scene<0||scene>=10)return;
  memcpy(styled,atlas_motion[scene*20+atlas_f%20],DISP_BYTES);
  if(id==20){
   time_t t=time(NULL);struct tm dt;localtime_r(&t,&dt);
   char hm[8]="--:--",date[8]="--";
   if(dt.tm_year>=124){strftime(hm,sizeof hm,"%I:%M",&dt);strftime(date,sizeof date,"%b%d",&dt);}
   label_at(3,3,"%s",hm);if(dt.tm_year>=124)label_at(3,20,"%s",dt.tm_hour<12?"AM":"PM");
   label_at(221,3,"%s",date);
   int temp=latest_weather.period_f;bool c=lv_helper_view_mode_aqi_data.celsius;
   if(weather_valid(t))
     {label_at(222,139,"%s",weather_live(t)?"OUT":"FCST");label_at(222,156,"%d%c",c?(int)lroundf(fahrenheit_to_celsius(temp)):temp,c?'C':'F');}
   else label_at(230,156,"--");
  }
  if(id==18){
   bool dark=id==18;
   const uint8_t *src=atlas_motion[scene*20+atlas_f%20];
   memset(styled,dark?255:0,DISP_BYTES);
   for(int y=0;y<156;y++)for(int x=0;x<164;x++){
    int u=id==20?44+x*176/164:x*264/164;
    int v=y*176/156;
    dot(x+1,y+10,src[33*v+u/8]&(128>>(u%8)));
   }
   rect(168,10,1,156,!dark);
   time_t t=time(NULL);struct tm dt;localtime_r(&t,&dt);char day[16]="--";
   if(dt.tm_year>=124)strftime(day,sizeof day,"%a %d %b",&dt);
   label_at(177,11,"%s",day);
   const char *hm=panel_time();
   for(int i=0;i<5;i++){
    int d=hm[i]=='-'?11:hm[i]-'0';
    for(int y=0;y<36;y++)for(int x=0;x<17;x++){
     int u=x*40/17;
     if(atlas_digits[d][y*64/36*5+u/8]&(128>>(u%8)))dot(175+i*17+x,34+y,!dark);
    }
   }
   rect(178,84,77,1,!dark);
   const char *sky[]={"FORECAST","CLEAR","CLOUDY","FOGGY","PARTLY CLOUDY","PARTLY CLOUDY","RAIN","SNOW","SUNNY","STORM"};
   int icon=latest_weather.icon;
   if(weather_valid(t)&&icon>=0&&icon<10){
    int temp=latest_weather.period_f;bool c=lv_helper_view_mode_aqi_data.celsius;
    if(!weather_live(t))label_at(179,101,"FORECAST");
    else if(icon==4||icon==5){label_at(179,93,"PARTLY");label_at(179,110,"CLOUDY");}
    else label_at(179,101,"%s",sky[icon]);
    label_at(179,132,"%d %c",c?(int)lroundf(fahrenheit_to_celsius(temp)):temp,c?'C':'F');
   }else{label_at(179,101,"INDOOR");label_at(179,132,"%s %c",data[1],lv_helper_view_mode_aqi_data.celsius?'C':'F');}
  }
  if(id==26){rect(0,0,264,23,false);rect(0,144,264,32,false);label_at(112,149,"%s",panel_time());}
  if(id==21||id==30||id==29){
    rect(0,0,63,21,true);label_at(7,2,"%s",panel_time());
  }
  if(id==19||id==17){
    rect(0,155,264,21,true);label_at(7,158,"%s",panel_time());label_at(138,158,"CO2 %s ppm",data[0]);
  }
  if(id!=36){atlas_speed=true;atlas_due=0;}
  if(id==29){rect(0,157,264,19,true);label_at(6,159,"CO2 %s ppm",data[0]);label_at(164,159,"VOC %s",data[3]);}
  if(id==36){
   if(!atlas_f){
#ifndef ATLAS_TEST
    ESP_LOGW("atlas","BitClock starting display test");
#endif
    test_begin=now;
   }
   atlas_speed=true;atlas_due=0;
   rect(0,158,264,18,true);label_at(7,159,"PANEL TEST     %02d / 20",atlas_f+1);
  }
 }
 atlas_f++;style_dirty=true;
}
