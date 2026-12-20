#include "bits.inc"
#include "pendulum.inc"
static void studio_draw(int id,bool entering,int64_t now){
 static int64_t due;
 static int f;
 static time_t shown;
 time_t t=time(NULL);
 if(entering){due=0;f=0;shown=-1;}
 if(id==40||id==41){if(t==shown)return;shown=t;}
 else if(now<due)return;
 due=now+900000;
 struct tm dt;localtime_r(&t,&dt);
 bool ok=dt.tm_year>=124,c=lv_helper_view_mode_aqi_data.celsius;
 char stamp[16]="--:--",day[16]="SYNC TIME",v[5][16];
 if(ok){strftime(stamp,sizeof stamp,"%I:%M %p",&dt);strftime(day,sizeof day,"%a %d %b",&dt);}
 for(int i=0;i<5;i++)readout(i,v[i],16);
 memset(styled,0,DISP_BYTES);
 if(id==41)cat_clock(dt,ok,stamp,day);
 else if(id==42){
  static time_t minute=-1,weather=-1;static int sample=-1;
  if(!entering&&minute==t/60&&weather==latest_weather.requested_at&&sample==latest_at(0))return;
  minute=t/60;weather=latest_weather.requested_at;sample=latest_at(0);
  paper_clock(dt,ok,day,v[0],t);
 }else if(id==6){
  label_at(6,2,"TERMINAL CRAB");label_at(195,2,"%s",stamp);
  face_stamp(studio_crab,f%6,0,22,264,126);
  label_at(6,153,"%s ppm",v[0]);label_at(121,153,"%s%c",v[1],c?'C':'F');label_at(207,153,"%s%% RH",v[2]);
 }else if(id==2){
  int icon=latest_weather.icon;
  bool fresh=weather_valid(t)&&icon>=0&&icon<10;
  const char *sky[]={"FORECAST","CLEAR NIGHT","CLOUDY","FOG","PARTLY CLOUDY","PARTLY CLOUDY","RAIN","SNOW","SUNNY","THUNDERSTORM"};
  label_at(6,2,"%s",fresh?(weather_live(t)?sky[icon]:"FORECAST"):"WEATHER");label_at(195,2,"%s",stamp);rect(6,24,252,3,true);
  if(!fresh){label_at(14,66,"WAITING FOR WEATHER");label_at(14,98,"CHECK WI-FI AND TIME");}
  else{
   if(icon==6||icon==9||icon==8)face_stamp(studio_sky,(icon==8?12:0)+f%12,0,32,112,112);
   else{
    for(int y=-38;y<=38;y++)for(int x=-38;x<=38;x++){
     bool moon=x*x+y*y<1296&&(x-14)*(x-14)+(y+10)*(y+10)>1024;
     bool cloud=(x*x+(y+5)*(y+5)<440||(abs(x)<38&&y>=0&&y<18)||(abs(x)-23)*(abs(x)-23)+(y-3)*(y-3)<240);
     if(icon==1?moon:cloud)dot(58+x,78+y,true);
    }
    if(icon==3||icon==7)for(int j=0;j<3;j++)rect(18+(f+j*7)%14,105+j*8,66,2,true);
   }
   int temp=latest_weather.period_f;if(c)temp=lroundf(fahrenheit_to_celsius(temp));
   char val[10];snprintf(val,sizeof val,"%d",temp);
   number_at(226-strlen(val)*40,47,val);rect(228,48,7,7,true);rect(230,50,3,3,false);label_at(238,45,"%c",c?'C':'F');
  }
  char city[22]={0};pulse_city(city,sizeof city);label_at(6,151,"%.20s",city);label_at(181,151,"%s",day);
 }else{
  for(int i=0;i<60;i++){
   float a=i*.104719755f;int w=i%5?0:1;
   for(int r=i%5?76:68;r<=78;r++)rect(79+lroundf(r*sinf(a))-w,86-lroundf(r*cosf(a))-w,1+2*w,1+2*w,true);
  }
  if(ok){
   hand((dt.tm_hour+dt.tm_min/60.f)*.523598776f,40,2);
   hand(dt.tm_min*.104719755f,61,1);
   hand(dt.tm_sec*.104719755f,73,0);
  }
  rect(76,83,7,7,true);rect(78,85,3,3,false);
  label_at(181,18,"%s",day);rect(178,46,78,2,true);
  label_at(185,58,"%s",stamp);label_at(195,85,"%02d SEC",dt.tm_sec);rect(178,116,78,1,true);
  label_at(186,119,"ROOM");label_at(186,140,"%s %c",v[1],c?'C':'F');
 }
 f=(f+1)%120;style_dirty=true;
}
