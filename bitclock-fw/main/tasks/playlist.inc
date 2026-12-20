// One face byte and a little-endian dwell time (seconds) per entry.
#define PLAYLIST_MAX 16
static const uint8_t defaults[]={42,15,0,41,15,0,40,15,0,6,15,0,2,15,0,20,15,0,29,15,0,25,15,0};
static bool list_face(unsigned id){
 return (id>=1&&id<=3)||id==6||(id>=8&&id<=35)||(id>=40&&id<=42);
}
static bool list_valid(const uint8_t *data,unsigned len){
 if(len<3||len>PLAYLIST_MAX*3||len%3)return false;
 for(unsigned i=0;i<len;i+=3){
  unsigned seconds=rd16(data+i+1);
  if(!list_face(data[i])||seconds<3||seconds>3600)return false;
 }
 return true;
}
static uint8_t list_pick(const uint8_t *data,unsigned len,uint64_t seconds){
 unsigned period=0;
 for(unsigned i=0;i<len;i+=3)period+=rd16(data+i+1);
 seconds%=period;
 for(unsigned i=0;i<len;i+=3){
  unsigned duration=rd16(data+i+1);
  if(seconds<duration)return data[i];
  seconds-=duration;
 }
 return data[0];
}
#ifndef LIST_TEST
static _Atomic unsigned list_epoch,temporary_face;
void studio_clear_temp(void){temporary_face=0;}
static bool list_save(const uint8_t *data,unsigned len){
 if(!list_valid(data,len))return false;
 nvs_handle_t h;
 if(nvs_open("canary",NVS_READWRITE,&h)!=ESP_OK)return false;
 bool ok=nvs_set_blob(h,"face_list",data,len)==ESP_OK&&nvs_commit(h)==ESP_OK;
 nvs_close(h);
 if(ok)list_epoch++;
 return ok;
}
static uint8_t rotate_face(bool restart){
 static uint8_t list[PLAYLIST_MAX*3];
 static size_t count;
 static unsigned revision;
 static int64_t start;
 int64_t now=esp_timer_get_time();
 if(restart||!count||revision!=list_epoch){
  revision=list_epoch;start=now;
  nvs_handle_t h;count=sizeof list;
  bool loaded=false;
  if(nvs_open("canary",NVS_READONLY,&h)==ESP_OK){
   loaded=nvs_get_blob(h,"face_list",list,&count)==ESP_OK&&list_valid(list,count);
   nvs_close(h);
  }
  if(!loaded){count=sizeof defaults;memcpy(list,defaults,count);}
 }
 return list_pick(list,count,(now-start)/1000000);
}
#endif
