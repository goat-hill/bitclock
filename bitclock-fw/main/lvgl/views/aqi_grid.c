#include "aqi_grid.h"
#include "libs/sensor_utils.h"
#include "lvgl/lvgl.h"
#include "lvgl/utils.h"
#include <stdio.h>

lv_helper_view_mode_aqi_data_t lv_helper_view_mode_aqi_data;
static lv_obj_t *values[5];

static lv_obj_t *row_label(int row, lv_align_t align, int x, const char *text) {
  lv_obj_t *label = lv_label_create(lv_screen_active());
  lv_obj_set_style_text_font(label, &lv_font_montserrat_18, 0);
  lv_label_set_text(label, text);
  lv_obj_align(label, align, x, 12 + row * 32);
  return label;
}

void lv_helper_aqi_grid_create(void) {
  const char *names[] = {"CO2", "Temperature", "Humidity", "VOC index", "NOx index"};
  for (int i = 0; i < 5; ++i) {
    row_label(i, LV_ALIGN_TOP_LEFT, 12, names[i]);
    values[i] = row_label(i, LV_ALIGN_TOP_RIGHT, -12, "--");
  }
}

void lv_helper_aqi_grid_update(lv_helper_view_mode_aqi_data_t *d) {
  char buf[24];
  snprintf(buf, sizeof buf, "%u ppm", (unsigned)d->co2_ppm);
  set_text_if_changed(values[0], d->co2_ppm ? buf : "--");
  snprintf(buf, sizeof buf, "%.1f %c",
           d->celsius ? d->temp_celsius : celsius_to_fahrenheit(d->temp_celsius),
           d->celsius ? 'C' : 'F');
  set_text_if_changed(values[1], buf);
  snprintf(buf, sizeof buf, "%u%%", (unsigned)d->humidity_pct);
  set_text_if_changed(values[2], buf);
  snprintf(buf, sizeof buf, "%ld", (long)d->voc_index);
  set_text_if_changed(values[3], d->voc_index > 0 ? buf : "--");
  snprintf(buf, sizeof buf, "%ld", (long)d->nox_index);
  set_text_if_changed(values[4], d->nox_index > 0 ? buf : "--");
}
