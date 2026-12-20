// Included by the e-ink task. Only the display task touches the LVGL bitmap.
#include "esp_http_client.h"
#include "pulse_config.h"

static uint8_t pending[DISP_BYTES], pixels[DISP_BYTES];
static SemaphoreHandle_t frame_lock;
static bool ready, have_frame;
#include "studio_control.inc"
#include "phone.inc"
static const lv_image_dsc_t pulse_image = {
    .header.magic = LV_IMAGE_HEADER_MAGIC,
    .header.cf = LV_COLOR_FORMAT_A1,
    .header.w = LVGL_WIDTH, .header.h = LVGL_HEIGHT,
    .header.stride = LVGL_WIDTH / 8,
    .data_size = DISP_BYTES, .data = pixels,
};

static void fetch_frame(void) {
  esp_http_client_config_t config = {
      .url = PULSE_URL, .timeout_ms = 4000, .disable_auto_redirect = true};
  esp_http_client_handle_t client = esp_http_client_init(&config);
  if (!client) return;
  int64_t start = esp_timer_get_time();
  if (esp_http_client_open(client, 0) == ESP_OK) {
    if (esp_http_client_fetch_headers(client) == DISP_BYTES &&
        esp_http_client_get_status_code(client) == 200) {
      uint8_t *buf = malloc(DISP_BYTES);
      if (buf && esp_http_client_read_response(client, (char *)buf, DISP_BYTES) == DISP_BYTES) {
        xSemaphoreTake(frame_lock, portMAX_DELAY);
        memcpy(pending, buf, DISP_BYTES);
        ready = true;
        xSemaphoreGive(frame_lock);
        ESP_LOGI("pulse", "Wi-Fi transfer %lld ms", (esp_timer_get_time()-start)/1000LL);
      }
      free(buf);
    }
    esp_http_client_close(client);
  }
  esp_http_client_cleanup(client);
}

static void pulse_task(void *arg) {
  for (;;) {
    uint8_t app = bitclock_nvs_get_app_selection();
    static int64_t next=0;
    static bool had_ip;
    bool ip=bitclock_wifi_has_ip();
    phone_server(ip&&app==39);
    if(!ip)had_ip=false;
    if(ip&&wifi_req_semaphore&&(!had_ip||app==37||esp_timer_get_time()>=next)
       &&xSemaphoreTake(wifi_req_semaphore,pdMS_TO_TICKS(100))){
      studio_control_poll(app==37);had_ip=true;
      xSemaphoreGive(wifi_req_semaphore);
      next=esp_timer_get_time()+(lan_seen?60000000LL:3000000LL);
    }
    bool enabled = app == BITCLOCK_NVS_APP_SELECTION_VAL_FRAME;
    if (enabled && bitclock_wifi_has_ip() && wifi_req_semaphore &&
        xSemaphoreTake(wifi_req_semaphore, pdMS_TO_TICKS(500))) {
      fetch_frame();
      xSemaphoreGive(wifi_req_semaphore);
    }
    vTaskDelay(pdMS_TO_TICKS(app==37?180:enabled?15000:750));
  }
}

static void update_frame(bool entering) {
  bool changed = false;
  if (frame_lock && xSemaphoreTake(frame_lock, 0)) {
    if (ready && (!have_frame || memcmp(pixels, pending, DISP_BYTES))) {
      memcpy(pixels, pending, DISP_BYTES);
      changed = have_frame = true;
    }
    ready = false;
    xSemaphoreGive(frame_lock);
  }
  if (!changed && !entering) return;
  lv_obj_t *screen = lv_screen_active();
  lv_obj_clean(screen);
  if (!have_frame) {
    lv_obj_t *label = lv_label_create(screen);
    lv_label_set_text(label, "WAITING FOR WIFI FRAME");
    lv_obj_center(label);
  } else {
    lv_obj_t *img = lv_image_create(screen);
    lv_image_set_antialias(img, false);
    lv_image_set_src(img, &pulse_image);
    lv_obj_center(img);
  }
}

// A 21 by 12 sprite, magnified five times. Keep a separate buffer from photos.
static uint8_t crab_bits[14 * 60];
static const lv_image_dsc_t crab_image = {
    .header.magic = LV_IMAGE_HEADER_MAGIC, .header.cf = LV_COLOR_FORMAT_A1,
    .header.w = 105, .header.h = 60, .header.stride = 14,
    .data_size = sizeof(crab_bits), .data = crab_bits,
};

static void crab_line(const char *text, int x, int y) {
  lv_obj_t *label = lv_label_create(lv_screen_active());
  lv_obj_set_style_text_font(label, &lv_font_montserrat_18, 0);
  lv_label_set_text(label, text);
  lv_obj_align(label, LV_ALIGN_TOP_LEFT, x, y);
}

static void update_crab(bool entering, const aqi_data_t *d) {
  static int64_t next;
  if (!entering && esp_timer_get_time() < next) return;
  next = esp_timer_get_time() + 12000000LL;
  const char *rows[] = {
    "#  #             #  #", "#  #  ##     ##  #  #",
    "####  ##     ##  ####", "#### ########### ####",
    " ## ############# ## ", "  ##### #### # ##### ",
    "    #############    ", "    #############    ",
    "    #############    ", "     ###########     ",
    "   ##  ##   ##  ##   ", "  ##  ##     ##  ##  "
  };
  rows[5] = d->co2_ppm >= 1000 ? "  ####   ###   ####  " : "  ##### ##### #####  ";
  rows[7] = d->co2_ppm >= 1000 ? "    #####   #####    " : "    #### ### ####    ";
  rows[8] = d->co2_ppm >= 1000 ? "    #### ### ####    " : "    #####   #####    ";
  static bool wave;
  wave = !wave;
  if (wave) { rows[0]="                 #  #"; rows[1]="      ##     ##  #  #"; rows[2]="#  #  ##     ##  ####"; }
  memset(crab_bits, 0, sizeof(crab_bits));
  for (int y = 0; y < 60; y++)
    for (int x = 0; x < 105; x++)
      if (rows[y/5][x/5] == '#') crab_bits[y*14+x/8] |= 128 >> (x%8);
  lv_obj_clean(lv_screen_active());
  lv_obj_t *img = lv_image_create(lv_screen_active());
  lv_image_set_src(img, &crab_image);
  lv_obj_align(img, LV_ALIGN_TOP_LEFT, 10, 54);
  char line[48];
  struct tm local;
  time_t now = time(NULL);
  localtime_r(&now, &local);
  strftime(line, sizeof line, "CRAB   /   %H:%M", &local);
  crab_line(line, 10, 8);
  snprintf(line, sizeof line, "%u ppm", (unsigned)d->co2_ppm);
  crab_line(d->co2_ppm ? line : "-- ppm", 133, 48);
  snprintf(line, sizeof line, "VOC  %ld", (long)d->voc_index);
  crab_line(d->voc_index > 0 ? line : "VOC  --", 133, 76);
  snprintf(line, sizeof line, "NOx  %ld", (long)d->nox_index);
  crab_line(d->nox_index > 0 ? line : "NOx  --", 133, 104);
  bool c = lv_helper_view_mode_aqi_data.celsius;
  snprintf(line, sizeof line, "%.1f %c    /    %.0f%% RH",
           c ? d->temp_celsius : celsius_to_fahrenheit(d->temp_celsius),
           c ? 'C' : 'F', d->humidity);
  crab_line(line, 10, 142);
}

#ifdef PULSE_SW2
// Boot strap pin on rev3a. Never drive it. Ignore keys held across reset.
static void pulse_key(void *arg) {
  const uint8_t order[] = {1, 39, 42, 41, 40, 4, 36, 25, 26, 21, 27, 32, 33, 34, 35, 16, 17, 18, 19, 20, 22, 23, 24, 28, 29, 30, 31, 8, 9, 10, 11, 12, 13, 14, 15, 3, 6, 7, 2};
  bool armed = false;
  int count = 0;
  for (;;) {
    if (gpio_get_level(GPIO_NUM_0)) {
      if (count >= 3 && count <= 50 && armed) {
        uint8_t current = bitclock_nvs_get_app_selection();
        unsigned i = 0;
        while (i < sizeof(order) && order[i] != current) ++i;
        bitclock_nvs_set_app_selection(order[i < sizeof(order) ? (i+1)%sizeof(order) : 0]);
      }
      armed = true;
      count = 0;
    } else if (count < 51) {
      ++count;
    }
    vTaskDelay(pdMS_TO_TICKS(20));
  }
}
#endif
