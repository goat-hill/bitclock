static bool weather_live(time_t now){
 return latest_weather.current&&latest_weather.requested_at>0&&now>=latest_weather.requested_at&&now-latest_weather.requested_at<2700;
}
static bool weather_valid(time_t now){
 time_t stamp=latest_weather.requested_at;
 return stamp>0&&now>=stamp&&now-stamp<(latest_weather.current?2700:7200);
}
