#include <stdio.h>
#include "weather_api.h"

#include "cJSON.h"
#include "esp_crt_bundle.h"
#include "esp_http_client.h"
#include "esp_log.h"
#include "libs/http_buffer.h"
#include "libs/nvs.h"
#include <sys/param.h>
#include <math.h>
#include <stdlib.h>
#include <string.h>

static const char *TAG = "weather_api";

/*
  WEATHER_ICON_NONE
  WEATHER_ICON_CLEAR_NIGHT
  WEATHER_ICON_CLOUD
  WEATHER_ICON_FOGGY
  WEATHER_ICON_PARTLY_CLOUDY_DAY
  WEATHER_ICON_PARTLY_CLOUDY_NIGHT
  WEATHER_ICON_RAINY
  WEATHER_ICON_SNOWY
  WEATHER_ICON_SUNNY
  WEATHER_ICON_THUNDERSTORM
*/
typedef struct {
  const char *label;
  weather_icon_t icon_day;
  weather_icon_t icon_night;
} weather_icon_mapping_t;

// Icons: https://github.com/weather-gov/weather.gov/blob/main/docs/icons.md
// We use fuzzy matching so list should have more specific entries first
static weather_icon_mapping_t icon_mapping[] = {
    {.label = "wind_skc",
     .icon_day = WEATHER_ICON_SUNNY,
     .icon_night = WEATHER_ICON_CLEAR_NIGHT},
    {.label = "wind_few",
     .icon_day = WEATHER_ICON_SUNNY,
     .icon_night = WEATHER_ICON_CLEAR_NIGHT},
    {.label = "wind_sct",
     .icon_day = WEATHER_ICON_PARTLY_CLOUDY_DAY,
     .icon_night = WEATHER_ICON_PARTLY_CLOUDY_NIGHT},
    {.label = "wind_bkn",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "wind_ovc",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "rain_fzra",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "snow_fzra",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "rain_showers_hi",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "rain_showers",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "rain_snow",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "rain_sleet",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "snow_sleet",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "tsra_sct",
     .icon_day = WEATHER_ICON_THUNDERSTORM,
     .icon_night = WEATHER_ICON_THUNDERSTORM},
    {.label = "tsra_hi",
     .icon_day = WEATHER_ICON_THUNDERSTORM,
     .icon_night = WEATHER_ICON_THUNDERSTORM},
    {.label = "skc",
     .icon_day = WEATHER_ICON_SUNNY,
     .icon_night = WEATHER_ICON_CLEAR_NIGHT},
    {.label = "few",
     .icon_day = WEATHER_ICON_SUNNY,
     .icon_night = WEATHER_ICON_CLEAR_NIGHT},
    {.label = "sct",
     .icon_day = WEATHER_ICON_PARTLY_CLOUDY_DAY,
     .icon_night = WEATHER_ICON_PARTLY_CLOUDY_NIGHT},
    {.label = "bkn",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "ovc",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "snow",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "fzra",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "sleet",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "rain",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "tsra",
     .icon_day = WEATHER_ICON_THUNDERSTORM,
     .icon_night = WEATHER_ICON_THUNDERSTORM},
    {.label = "tornado",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "hurricane",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "tropical_storm",
     .icon_day = WEATHER_ICON_RAINY,
     .icon_night = WEATHER_ICON_RAINY},
    {.label = "dust",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "smoke",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "haze",
     .icon_day = WEATHER_ICON_CLOUD,
     .icon_night = WEATHER_ICON_CLOUD},
    {.label = "hot",
     .icon_day = WEATHER_ICON_SUNNY,
     .icon_night = WEATHER_ICON_CLEAR_NIGHT},
    {.label = "cold",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "blizzard",
     .icon_day = WEATHER_ICON_SNOWY,
     .icon_night = WEATHER_ICON_SNOWY},
    {.label = "fog",
     .icon_day = WEATHER_ICON_FOGGY,
     .icon_night = WEATHER_ICON_FOGGY},
    {.label = NULL}};
/*
{
  "number": 1,
  "name": "This Afternoon",
  "startTime": "2024-06-05T17:00:00-07:00",
  "endTime": "2024-06-05T18:00:00-07:00",
  "isDaytime": true,
  "temperature": 81,
  "temperatureUnit": "F",
  "temperatureTrend": "falling",
  "probabilityOfPrecipitation": {
      "unitCode": "wmoUnit:percent",
      "value": null
  },
  "dewpoint": {
      "unitCode": "wmoUnit:degC",
      "value": 15.555555555555555
  },
  "relativeHumidity": {
      "unitCode": "wmoUnit:percent",
      "value": 54
  },
  "windSpeed": "10 mph",
  "windDirection": "W",
  "icon": "https://api.weather.gov/icons/land/day/skc?size=medium",
  "shortForecast": "Sunny",
  "detailedForecast": "Sunny. High near 81, with temperatures falling to around
78 in the afternoon. West wind around 10 mph."
},
*/

// We want .properties.periods[0], [1]
// .temperature, .isDaytime
// If .isDaytime is false, use 1 (no high available for today)
// If .isDaytime is true, use 2

weather_icon_t icon_for_image_url(const char *icon_url, bool day_icon) {
  // Get position of filename in URL
  const char *filename = strrchr(icon_url, '/');

  if (filename == NULL) {
    ESP_LOGE(TAG, "No filename found in icon URL");
    return WEATHER_ICON_NONE;
  }

  // Skip the slash
  filename++;

  weather_icon_mapping_t *cur_icon = icon_mapping;
  for (; cur_icon->label != NULL; cur_icon++) {
    if (strncmp(cur_icon->label, filename, strlen(cur_icon->label)) == 0) {
      return day_icon ? cur_icon->icon_day : cur_icon->icon_night;
    }
  }

  ESP_LOGE(TAG, "No weather icon for: %s", filename);
  return WEATHER_ICON_NONE;
}

struct weather_body {char *data;size_t length,capacity;bool overflow;};

static esp_err_t weather_http_event_handler(esp_http_client_event_t *evt) {
  struct weather_body *b=evt->user_data;
  if(evt->event_id==HTTP_EVENT_ON_DATA && b && evt->data_len>0){
    size_t len=evt->data_len;
    if(len>b->capacity-b->length){b->overflow=true;return ESP_FAIL;}
    memcpy(b->data+b->length,evt->data,len);
    b->length+=len;
    b->data[b->length]=0;
  }
  return ESP_OK;
}

static esp_err_t parse_current(const char *buf,wifi_weather_t *weather){
  cJSON *root=cJSON_Parse(buf);
  cJSON *cur=cJSON_GetObjectItem(root,"current");
  cJSON *value=cJSON_GetObjectItem(cur,"temperature_2m");
  cJSON *code=cJSON_GetObjectItem(cur,"weather_code");
  cJSON *day=cJSON_GetObjectItem(cur,"is_day");
  cJSON *stamp=cJSON_GetObjectItem(cur,"time");
  time_t now=time(NULL);
  esp_err_t result=ESP_ERR_INVALID_RESPONSE;
  if(cJSON_IsNumber(value)&&cJSON_IsNumber(code)&&cJSON_IsNumber(day)&&cJSON_IsNumber(stamp)
     &&value->valuedouble>=-60&&value->valuedouble<=60&&stamp->valuedouble<=now
     &&stamp->valuedouble>now-2700&&code->valueint>=0&&code->valueint<=99){
    int k=code->valueint;
    weather->icon=k>=95?WEATHER_ICON_THUNDERSTORM:
     (k>=85||(k>=71&&k<80))?WEATHER_ICON_SNOWY:
     k>=51?WEATHER_ICON_RAINY:k>=45?WEATHER_ICON_FOGGY:k==3?WEATHER_ICON_CLOUD:
     k>0?(day->valueint?WEATHER_ICON_PARTLY_CLOUDY_DAY:WEATHER_ICON_PARTLY_CLOUDY_NIGHT):
     (day->valueint?WEATHER_ICON_SUNNY:WEATHER_ICON_CLEAR_NIGHT);
    weather->period_f=lround(value->valuedouble*1.8+32);
    weather->requested_at=(time_t)stamp->valuedouble;
    weather->current=true;
    result=ESP_OK;
  }
  cJSON_Delete(root);
  return result;
}

esp_err_t parse_weather_response(char *response_buffer, wifi_weather_t *weather,
                                 struct tm *timeinfo) {
  char current_date_str[11];
  strftime(current_date_str, sizeof(current_date_str), "%Y-%m-%d", timeinfo);
  cJSON *startTime;
  cJSON *endTime;
  cJSON *isDaytime;

  cJSON *root = cJSON_Parse(response_buffer);
  if (root == NULL) {
    ESP_LOGE(TAG, "Error on JSON parse");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  cJSON *properties = cJSON_GetObjectItem(root, "properties");
  if (properties == NULL) {
    ESP_LOGE(TAG, "No properties found in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  cJSON *periods = cJSON_GetObjectItem(properties, "periods");
  if (periods == NULL) {
    ESP_LOGE(TAG, "No periods found in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  // Find first period matching today.
  //
  // api.weather.gov caches old forecasts up to 12+ hours which may include
  // the previous day's forecast
  cJSON *period = NULL;
  int start_period_i = 0;
  int num_periods = cJSON_GetArraySize(periods);
  for (; start_period_i < num_periods; start_period_i++) {
    cJSON *cur_period = cJSON_GetArrayItem(periods, start_period_i);
    if (cur_period == NULL) {
      ESP_LOGE(TAG, "No period found at index %d", start_period_i);
      break;
    }

    startTime = cJSON_GetObjectItem(cur_period, "startTime");
    if (startTime == NULL || startTime->valuestring == NULL) {
      ESP_LOGE(TAG, "No startTime found in response");
      continue;
    }

    // Skip any forecasts that are just this morning (end time is today and not
    // isDaytime)
    endTime = cJSON_GetObjectItem(cur_period, "endTime");
    isDaytime = cJSON_GetObjectItem(cur_period, "isDaytime");
    if (endTime != NULL && isDaytime != NULL && isDaytime->valueint == 0 &&
        strncmp(endTime->valuestring, current_date_str, 10) == 0) {
      continue;
    }

    // Otherwise, stop if the forecast is today
    if (strncmp(startTime->valuestring, current_date_str, 10) == 0) {
      period = cur_period;
      break;
    }
  }

  if (period == NULL) {
    ESP_LOGE(TAG, "No period found for today in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  // If we only have one temperature, that's ok
  // If isDayTime is false, that's the last temperature to parse. Store it as
  // the min If isDaytime is true for the first value, store that as max and
  // store next (if available) as min Parse icon string and store appropriate
  // local image enum value

  cJSON *temperature = cJSON_GetObjectItem(period, "temperature");
  if (temperature == NULL) {
    ESP_LOGE(TAG, "No temperature found in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  isDaytime = cJSON_GetObjectItem(period, "isDaytime");
  if (isDaytime == NULL) {
    ESP_LOGE(TAG, "No isDaytime found in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  cJSON *icon = cJSON_GetObjectItem(period, "icon");
  if (icon == NULL || icon->valuestring == NULL) {
    ESP_LOGE(TAG, "No icon found in response");
    cJSON_Delete(root);
    return ESP_FAIL;
  }

  weather->icon = icon_for_image_url(icon->valuestring, isDaytime->valueint);

  // Store temperature
  weather->period_f = temperature->valueint;
  if (isDaytime->valueint) {
    weather->temp_max = temperature->valueint;
  } else {
    weather->temp_min = temperature->valueint;
  }

  // Get second temperature if available (the period immediately after the
  // first one found). Don't error if missing.
  if (isDaytime->valueint && (start_period_i + 1) < num_periods) {
    cJSON *period2 = cJSON_GetArrayItem(periods, start_period_i + 1);
    if (period2 != NULL) {
      cJSON *temperature2 = cJSON_GetObjectItem(period2, "temperature");
      if (temperature2 != NULL) {
        weather->temp_min = temperature2->valueint;
      }
    }
  }

  ESP_LOGI(TAG, "Max temp: %" PRId16 ", Min temp: %" PRId16, weather->temp_max,
           weather->temp_min);

  time(&weather->requested_at);

  cJSON_Delete(root);
  return ESP_OK;
}

esp_err_t refresh_daily_weather(wifi_weather_t *weather, const char *path,
                                struct tm *timeinfo) {
  // Studio stores signed hundredths of a degree. Preserve existing NWS paths.
  bool coordinates = strncmp(path, "geo:", 4) == 0;
  char query[144];
  if (coordinates) {
    int lat, lon;
    char extra;
    if (sscanf(path, "geo:%6d,%6d%c", &lat, &lon, &extra) != 2 ||
        lat < -9000 || lat > 9000 || lon < -18000 || lon > 18000)
      return ESP_ERR_INVALID_ARG;
    snprintf(query, sizeof query,
             "latitude=%.2f&longitude=%.2f&current=temperature_2m,weather_code,is_day&timeformat=unixtime",
             lat / 100.0, lon / 100.0);
  }
  struct weather_body body={.capacity=coordinates ? 1536:MAX_HTTP_OUTPUT_BUFFER};
  body.data=calloc(1,body.capacity+1);
  if(!body.data)return ESP_ERR_NO_MEM;
  // https://www.weather.gov/documentation/services-web-api#/default/gridpoint_forecast
  esp_err_t err = ESP_OK;
  esp_http_client_config_t config = {
      .host = coordinates ? "api.open-meteo.com":"api.weather.gov",
      .transport_type = HTTP_TRANSPORT_OVER_SSL,
      .path = coordinates ? "/v1/forecast":path,
      .query = coordinates ? query : NULL,
      .crt_bundle_attach = esp_crt_bundle_attach,
      .user_data = &body,
      .event_handler = weather_http_event_handler,
      .timeout_ms = 10000,
  };
  esp_http_client_handle_t client = esp_http_client_init(&config);
  if (client == NULL) {
    ESP_LOGE(TAG, "Failed to initialize HTTP client");
    free(body.data);return ESP_ERR_NO_MEM;
  }

  esp_http_client_set_header(client, "User-agent",
                             "(bitclock.io, weather@bitclock.io)");
  esp_http_client_set_header(client, "Accept", coordinates ? "application/json":"application/geo+json");

  err = esp_http_client_perform(client);
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "HTTP GET request failed: %s", esp_err_to_name(err));
    goto http_cleanup;
  }

  int status_code = esp_http_client_get_status_code(client);
  ESP_LOGI(TAG, "HTTP GET Status = %d, content_length = %" PRId64, status_code,
           esp_http_client_get_content_length(client));

  if (status_code < 200 || status_code >= 300) {
    ESP_LOGE(TAG, "HTTP request failed with status %d", status_code);
    err = ESP_ERR_INVALID_RESPONSE;
    goto http_cleanup;
  }

  esp_http_client_cleanup(client);client=NULL;
  if(body.overflow||!body.length){err=ESP_ERR_INVALID_RESPONSE;goto http_cleanup;}
  err = coordinates ? parse_current(body.data,weather):parse_weather_response(body.data,weather,timeinfo);
  if (err != ESP_OK) {
    ESP_LOGE(TAG, "Failed to parse weather response: %s", esp_err_to_name(err));
    goto http_cleanup;
  }

http_cleanup:
  if(client)esp_http_client_cleanup(client);
  free(body.data);
  return err;
}
