#include "esp_wifi.h"
#include "esp_netif.h"
#include "ping/ping_sock.h"
#include "motion.h"
#include <stdatomic.h>

typedef struct {
  uint8_t mac[6];
  int8_t iq[128];
} radar_packet_t;
static QueueHandle_t radar_queue;
static atomic_int radar_state = NO_WIFI;
static bool radar_started;

static void radar_rx(void *ctx, wifi_csi_info_t *info) {
  if (!info || !info->buf || info->len<128 || info->rx_ctrl.cwb) return;
  radar_packet_t pkt;
  memcpy(pkt.mac,info->mac,6);
  memcpy(pkt.iq,info->buf,128);
  xQueueSend(radar_queue,&pkt,0);
}

static bool radar_enabled(void) {
  return bitclock_nvs_get_app_selection()==BITCLOCK_NVS_APP_SELECTION_VAL_RADAR;
}

static void radar_worker(void *arg) {
  while (true) {
    vTaskDelay(pdMS_TO_TICKS(500));
    if (!radar_enabled() || !bitclock_wifi_has_ip()) {
      radar_state=NO_WIFI;
      continue;
    }
    wifi_ap_record_t ap;
    esp_netif_ip_info_t ip;
    esp_netif_t *sta=esp_netif_get_handle_from_ifkey("WIFI_STA_DEF");
    if (!sta || esp_netif_get_ip_info(sta,&ip)!=ESP_OK ||
        esp_wifi_sta_get_ap_info(&ap)!=ESP_OK) continue;
    wifi_csi_config_t cfg={.lltf_en=true,.channel_filter_en=true};
    if (esp_wifi_set_csi_rx_cb(radar_rx,NULL)!=ESP_OK ||
        esp_wifi_set_csi_config(&cfg)!=ESP_OK ||
        esp_wifi_set_csi(true)!=ESP_OK) {
      radar_state=CSI_ERROR;
      vTaskDelay(pdMS_TO_TICKS(3000));
      continue;
    }
    esp_ping_config_t ping=ESP_PING_DEFAULT_CONFIG();
    ping.count=ESP_PING_COUNT_INFINITE;
    ping.interval_ms=100;
    ping.timeout_ms=90;
    ping.data_size=32;
    ip_addr_set_ip4_u32(&ping.target_addr,ip.gw.addr);
    esp_ping_handle_t session=NULL;
    esp_ping_callbacks_t cb={0};
    if (ip.gw.addr && esp_ping_new_session(&ping,&cb,&session)==ESP_OK)
      esp_ping_start(session);
    motion_t detector={0};
    radar_state=CALIBRATE;
    xQueueReset(radar_queue);
    int64_t until=esp_timer_get_time()+1000000;
    while (radar_enabled() && bitclock_wifi_has_ip()) {
      radar_packet_t pkt;
      if (xQueueReceive(radar_queue,&pkt,pdMS_TO_TICKS(100)) &&
          !memcmp(pkt.mac,ap.bssid,6)) motion_sample(&detector,pkt.iq);
      if (esp_timer_get_time()>=until) {
        int n=detector.samples;
        int state=motion_tick(&detector);
        radar_state=state;
        ESP_LOGI("CSI","state=%d samples=%d score=%d baseline=%d calibration=%d/20",
                 state,n,(int)(1000*detector.peak),(int)(1000*detector.baseline),detector.windows);
        until=esp_timer_get_time()+1000000;
        wifi_ap_record_t now;
        if (esp_wifi_sta_get_ap_info(&now)!=ESP_OK || memcmp(now.bssid,ap.bssid,6)) break;
      }
    }
    esp_wifi_set_csi(false);
    if (session) {
      esp_ping_stop(session);
      esp_ping_delete_session(session);
    }
    radar_state=NO_WIFI;
  }
}

static void radar_init(void) {
  radar_queue=xQueueCreate(16,sizeof(radar_packet_t));
  radar_started=radar_queue && xTaskCreate(radar_worker,"radar",4608,NULL,2,NULL)==pdPASS;
}

static void radar_draw(bool entering) {
  static int previous=-1;
  int s=radar_started ? atomic_load(&radar_state) : CSI_ERROR;
  if (!entering && previous==s) return;
  previous=s;
  const char *titles[]={"Connect Wi-Fi","Low signal","Calibrating","Quiet","Motion","CSI error"};
  const char *notes[]={"Use Bitclock setup","Need more packets","Stay still for 20 s","No recent motion","Channel changed","Check USB log"};
  lv_obj_clean(lv_screen_active());
  crab_line("PULSE   /   WI-FI CSI",12,10);
  crab_line(titles[s],106,73);
  crab_line(notes[s],12,141);
  // One activity glyph, never a headcount.
  const char *walk[]={"    ##   ","    ##   ","   ###   ","  #### # "," #  ###  ","    ##   ","   ###   ","  ## ##  "," ##   #  ","##    ## "};
  const char *idle[]={"    ##   ","    ##   ","         ","  #####  ","  # # #  ","  # # #  ","    #    ","   # #   ","   # #   ","   # #   "};
  static uint8_t bits[8*70];
  static const lv_image_dsc_t glyph={
    .header.magic=LV_IMAGE_HEADER_MAGIC,.header.cf=LV_COLOR_FORMAT_A1,
    .header.w=63,.header.h=70,.header.stride=8,.data_size=sizeof(bits),.data=bits};
  memset(bits,0,sizeof(bits));
  for (int y=0;y<70;y++) for (int x=0;x<63;x++) {
    bool black=s==MOVEMENT ? walk[y/7][x/7]=='#' : s==QUIET ? idle[y/7][x/7]=='#' :
      (y>28 && y<40 && x%22<11);
    if (black) bits[y*8+x/8]|=128>>(x%8);
  }
  lv_obj_t *img=lv_image_create(lv_screen_active());
  lv_image_set_src(img,&glyph);
  lv_obj_align(img,LV_ALIGN_TOP_LEFT,19,48);
}
int pulse_radar_state(void) { return atomic_load(&radar_state); }
