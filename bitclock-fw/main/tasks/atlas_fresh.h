#pragma once
#ifndef ATLAS_TEST
#include "esp_timer.h"
#include <stdatomic.h>
extern _Atomic unsigned atlas_success[5];
static inline void atlas_record(unsigned i){
 atomic_store(&atlas_success[i],(unsigned)(esp_timer_get_time()/1000)+1);
}
static inline bool atlas_fresh(unsigned i){
 unsigned v=atomic_load(&atlas_success[i]);
 return v && (unsigned)(esp_timer_get_time()/1000)+1-v<15000;
}
#endif
