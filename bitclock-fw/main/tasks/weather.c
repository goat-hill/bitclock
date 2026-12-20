#include "weather.h"

#include "esp_log.h"
#include "libs/nvs.h"
#include "tasks/wifi.h"
#include <string.h>
#include <time.h>

static const char *TAG = "weather-task";

StaticTask_t weatherTaskBuffer;
StackType_t weatherTaskStack[WEATHER_STACK_SIZE];

EventGroupHandle_t weather_event_group_handle;
static StaticEventGroup_t weather_event_group;

wifi_weather_t latest_weather;

void weather_task_run(void *pvParameters) {
  weather_event_group_handle = xEventGroupCreateStatic(&weather_event_group);
  TickType_t delay_time = pdMS_TO_TICKS(3000);
  time_t now;
  struct tm timeinfo;

  while (1) {
    xEventGroupWaitBits(weather_event_group_handle,
                        WEATHER_EVENT_WIFI_CONNECTED |
                            WEATHER_EVENT_LOCATION_CHANGED,
                        true,  // clear = true
                        false, // wait for all = false
                        delay_time);

    const char *configured = bitclock_nvs_get_weather_path();
    if (!configured || !*configured) {
      delay_time = portMAX_DELAY;
      continue;
    }
    char path[64];
    strlcpy(path, configured, sizeof path);

    time(&now);
    localtime_r(&now, &timeinfo);

    if (timeinfo.tm_year < 2024 - 1900) {
      ESP_LOGW(TAG, "Time not synced yet, unable to show forecast");
      delay_time = pdMS_TO_TICKS(1000 * 1);
      continue;
    }

    esp_err_t refresh_error = ESP_FAIL;
    if (xSemaphoreTake(wifi_req_semaphore, 0)) {
      wifi_weather_t next_weather={0};
      refresh_error = refresh_daily_weather(&next_weather, path, &timeinfo);
      if (!refresh_error && strcmp(path, bitclock_nvs_get_weather_path()) == 0)
        latest_weather = next_weather;

      xSemaphoreGive(wifi_req_semaphore);
    }

    if (!refresh_error) {
      delay_time = pdMS_TO_TICKS(1000 * 60 * (latest_weather.current?10:30));
    } else {
      delay_time = pdMS_TO_TICKS(1000 * 30); // Try again in 30 seconds
    }
  }
}
