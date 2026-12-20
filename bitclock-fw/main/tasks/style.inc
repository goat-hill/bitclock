#include "faces.inc"
#include <ctype.h>
static uint8_t styled[DISP_BYTES];
static bool style_dirty;
static void face_stamp(const uint8_t *src,int index,int x,int y,int w,int h){
  int stride=(w+7)/8;
  for(int j=0;j<h;j++) for(int i=0;i<w;i++)
    if(src[(index*h+j)*stride+i/8] & (128>>(i%8)))
      styled[(y+j)*33+(x+i)/8]^=128>>((x+i)%8);
}
#include "dials.inc"
static void hand(float angle,int length,int width){
  for(int j=-6;j<=length;j++){
    int x=79+lroundf(sinf(angle)*j), y=86-lroundf(cosf(angle)*j);
    for(int i=x-width;i<=x+width;i++) for(int k=y-width;k<=y+width;k++)
      styled[k*33+i/8]|=128>>(i%8);
  }
}
static void caption(const char *s,int x,int y,int max){
  const char *abc="0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ .-:";
  for(int i=0;i<max && s[i];i++){
    const char *p=strchr(abc,toupper((unsigned char)s[i]));
    if(p)face_stamp(micro,p-abc,x+8*i,y,8,16);
  }
}
static void weather_caption(const char *s,int x,int y,int width){
 int len=strlen(s);
 if(len<=width){caption(s,x,y,width);return;}
 const char *last=strrchr(s,' ');
 if(!last){caption(s,x,y,width);return;}
 if(y<145){
  if(!strncmp(s,"PARTLY CLOUDY",13)){
   caption("PARTLY",x,y,6);caption("CLOUDY",x,y+15,6);
   caption(last+1,x+56,y,width-7);
  }else{int n=(int)(last-s);caption(s,x,y,n<width?n:width);caption(last+1,x,y+15,width);}
 }else caption(last+1,x,y,width);
}
static void draw_style(int id,bool entering){
  static int last=-1;
  static time_t minute=-1, forecast=-1;
  time_t now=time(NULL);
  if(!entering && last==id && now/60==minute && forecast==latest_weather.requested_at)return;
  last=id; minute=now/60; forecast=latest_weather.requested_at;
  struct tm local;
  localtime_r(&now,&local);
  char digits[8],date[16],town[32],wx[32]="NO FORECAST";
  strftime(digits,sizeof digits,"%H%M",&local);
  strftime(date,sizeof date,"%a %d %b",&local);
  pulse_city(town,sizeof town);
  if(!town[0]) strcpy(town,"SET LOCATION");
  const char *icons[]={"","CLEAR","CLOUDY","FOGGY","PARTLY CLOUDY","PARTLY CLOUDY","RAIN","SNOW","SUNNY","STORM"};
  if(weather_valid(now) && latest_weather.icon<WEATHER_ICON_MAX){
    bool c=lv_helper_view_mode_aqi_data.celsius;
    int t=latest_weather.period_f;
    if(c)t=lroundf(fahrenheit_to_celsius(t));
    snprintf(wx,sizeof wx,"%s %d%c",weather_live(now)?icons[latest_weather.icon]:"FCST",t,c?'C':'F');
  }
  if(id>=4 && id<=6){
    memcpy(styled,dials[id-4],DISP_BYTES);
    hand((local.tm_hour+local.tm_min/60.f)*M_PI/6,33,2);
    hand(local.tm_min*M_PI/30,51,1);
    for(int i=0;i<4;i++)face_stamp(small_type,digits[i]-'0',181+i*12+(i>=2?9:0),42,12,18);
    for(int j=0;j<2;j++)for(int y=0;y<3;y++)styled[(43+j*7+y)*33+26]|=0xe0;
    caption(date,169,77,10); caption(town,162,110,12);weather_caption(wx,162,133,12);
  }else{
    int n=id==7?0:id;
    const typeof(designs[0]) *d=&designs[n];
    memcpy(styled,id==7?dials[3]:d->plate,DISP_BYTES);
    int top=id==7?4:d->y;
    for(int i=0;i<4;i++)face_stamp(d->nums,digits[i]-'0',d->xs[i],top,d->w,d->h);
    if(id==7){
      for(int j=0;j<2;j++)for(int y=0;y<7;y++)styled[(24+j*24+y)*33+16]=0xfe;
      caption(date,6,155,10); caption(town,94,155,10);weather_caption(wx,178,155,10);
    }else{
      if(id==2){
        memset(styled+33*87,0,33*89);
        caption(date,102,95,10);caption(town,102,123,19);weather_caption(wx,102,147,18);
        for(int y=93;y<164;y++)for(int x=9;x<78;x++)if(x%14<8)styled[y*33+x/8]|=128>>(x%8);
      }else{
        int fill=(id==1)?0:255;
        memset(styled,fill,33*(id==1?47:26));
        memset(styled+33*132,fill,33*44);
        caption(date,12,6,10);caption(town,10,149,17);weather_caption(wx,162,149,12);
      }
    }
  }
  if(local.tm_year<124){
    memset(styled,0,DISP_BYTES);
    caption("WAITING FOR TIME SYNC",48,80,21);
  }
  style_dirty=true;
}

static void transfer_style(void){
  memset(disp_transfer_buffer,0,DISP_BYTES);
  for(int y=0;y<176;y++) for(int x=0;x<264;x++){
    if(!(styled[y*33+x/8] & (128>>(x%8))))continue;
#if DISPLAY_ROTATION == -90
    int dx=175-y,dy=x;
#else
    int dx=y,dy=263-x;
#endif
    disp_transfer_buffer[DISP_PIXEL_INDEX(dx,dy)]|=DISP_PIXEL_BIT_MASK(dx);
  }
  style_dirty=false;
  display_sync_needed=true;
}
