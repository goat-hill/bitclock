// BLE control packets are authenticated by NimBLE. No flash writes per frame.
#include <stdatomic.h>
#include "conditions.inc"
#include <sys/time.h>
#include "atlas_fresh.h"
static _Atomic unsigned nox_limit=100;
static _Atomic unsigned air_limits=(1500u<<16)|200u,air_warning,sync_serial,lan_seen;
static char mac_url[80];
static unsigned epoch_url;
static bool media_ready;
static uint8_t incoming[5808];
static size_t received;
static uint16_t packet_owner,packet_seq;
static void set_clock(uint32_t epoch){
 if(epoch<1704067200u||epoch>4102444799u)return;
 if(llabs((long long)time(NULL)-epoch)>1){
  struct timeval tv={.tv_sec=epoch};
  if(!settimeofday(&tv,NULL))atomic_fetch_add(&sync_serial,1);
 }
}
void studio_control_status(uint32_t state[5]){
 state[0]=time(NULL);state[1]=air_limits;state[2]=air_warning|(nox_limit<<8);
 state[3]=weather_valid(time(NULL))?(weather_live(time(NULL))?768:256):0;
 for(int i=0;i<5;i++)if(atlas_fresh(i))state[3]|=1u<<i;
 unsigned last=lan_seen;
 state[4]=last?(unsigned)(esp_timer_get_time()/1000000)+1-last:UINT32_MAX;
}
static uint16_t rd16(const uint8_t *v){return v[0]+256u*v[1];}
#include <nvs.h>
#include "playlist.inc"
bool studio_control_write(uint16_t owner,const uint8_t *v,unsigned n){
 if(!n||!frame_lock)return false;
 if(v[0]==7)return list_save(v+1,n-1);
 if(v[0]==8&&n==2&&(!v[1]||list_face(v[1]))&&bitclock_nvs_get_app_selection()==37){
  temporary_face=v[1];return true;
 }
 if(v[0]==1&&n==5){
  uint32_t epoch;memcpy(&epoch,v+1,4);set_clock(epoch);return true;
 }
 if(v[0]==6&&n==8){
  uint32_t stamp;memcpy(&stamp,v+4,4);
  time_t now=time(NULL);int value=(int16_t)rd16(v+2);
  if(v[1]>=10||value< -100||value>160||stamp<1704067200||now<stamp||now-stamp>=2700)return false;
  if(!wifi_req_semaphore||!xSemaphoreTake(wifi_req_semaphore,0))return false;
  latest_weather.period_f=value;latest_weather.icon=v[1];latest_weather.current=true;latest_weather.requested_at=stamp;
  xSemaphoreGive(wifi_req_semaphore);return true;
 }
 if(v[0]==5&&n==4){
  int temp=(int16_t)rd16(v+2);
  if(v[1]>=10||temp< -100||temp>160||time(NULL)<1704067200)return false;
  if(!wifi_req_semaphore||!xSemaphoreTake(wifi_req_semaphore,0))return false;
  latest_weather.period_f=temp;latest_weather.icon=v[1];latest_weather.current=false;latest_weather.requested_at=time(NULL);
  xSemaphoreGive(wifi_req_semaphore);return true;
 }
 if(v[0]==2&&(n==5||n==7)){
  unsigned co=rd16(v+1),voc=rd16(v+3);
  if(co<400||co>5000||voc<10||voc>500)return false;
  if(n==7){unsigned nx=rd16(v+5);if(nx<10||nx>500)return false;nox_limit=nx;}
  air_limits=(co<<16)|voc;return true;
 }
 if(v[0]==3&&n>5){
  unsigned seq=rd16(v+1),at=rd16(v+3),count=n-5;
  if(at+count>sizeof incoming)return false;
  if(!at){received=0;packet_owner=owner;packet_seq=seq;}
  if(at!=received||owner!=packet_owner||packet_seq!=seq)return false;
  memcpy(incoming+at,v+5,count);received+=count;
  if(received==sizeof incoming){
   if(!xSemaphoreTake(frame_lock,pdMS_TO_TICKS(100)))return false;
   memcpy(pending,incoming,DISP_BYTES);media_ready=true;
   xSemaphoreGive(frame_lock);
  }
  return true;
 }
 if(v[0]==4&&(n==21||n==1)){
  char url[80]={0};
  if(n==21){
   if(!(v[1]==10||(v[1]==192&&v[2]==168)||(v[1]==172&&v[2]>=16&&v[2]<=31)))return false;
   int pos=snprintf(url,sizeof url,"http://%u.%u.%u.%u:8778/",v[1],v[2],v[3],v[4]);
   for(int i=5;i<21;i++)pos+=snprintf(url+pos,sizeof url-pos,"%02x",v[i]);
  }
  if(!xSemaphoreTake(frame_lock,pdMS_TO_TICKS(100)))return false;
  memcpy(mac_url,url,sizeof url);epoch_url++;lan_seen=0;
  xSemaphoreGive(frame_lock);return true;
 }
 return false;
}
// Private LAN session. A time-only response is four bytes. A frame adds 5808.
static void studio_control_poll(bool frame){
 char url[88];unsigned generation;
 xSemaphoreTake(frame_lock,portMAX_DELAY);
 generation=epoch_url;
 snprintf(url,sizeof url,"%s/%s",mac_url,frame?"frame":"time");
 bool active=mac_url[0]!=0;
 xSemaphoreGive(frame_lock);
 if(!active)return;
 esp_http_client_config_t cfg={.url=url,.timeout_ms=2500,.disable_auto_redirect=true};
 esp_http_client_handle_t client=esp_http_client_init(&cfg);
 if(!client)return;
 if(esp_http_client_open(client,0)==ESP_OK){
  int64_t len=esp_http_client_fetch_headers(client);
  if((len==4||(frame&&len==4+DISP_BYTES))&&esp_http_client_get_status_code(client)==200){
   uint8_t *buf=malloc(len);
   if(buf&&esp_http_client_read_response(client,(char*)buf,len)==len){
    xSemaphoreTake(frame_lock,portMAX_DELAY);
    if(generation==epoch_url){
     uint32_t epoch;memcpy(&epoch,buf,4);set_clock(epoch);
     lan_seen=(unsigned)(esp_timer_get_time()/1000000)+1;
     if(len>4){memcpy(pending,buf+4,DISP_BYTES);media_ready=true;}
    }
    xSemaphoreGive(frame_lock);
   }
   free(buf);
  }
  esp_http_client_close(client);
 }
 esp_http_client_cleanup(client);
}
