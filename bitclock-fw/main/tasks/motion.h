#pragma once
#include <math.h>
#include <stdbool.h>
#include <stdint.h>

typedef struct {
  float last[48], sum, baseline, peak;
  int samples, windows, hold;
  bool valid;
} motion_t;

// Compare the shape of successive LLTF spectra, independent of overall gain.
static void motion_sample(motion_t *m, const int8_t *iq) {
  float bands[48], total = 0;
  for (int i=0; i<48; ++i) {
    int k = 2*(i < 24 ? i+3 : i+14);
    bands[i] = sqrtf(iq[k]*iq[k]+iq[k+1]*iq[k+1]);
    total += bands[i];
  }
  if (total < 48) return;
  float delta = 0;
  for (int i=0; i<48; ++i) {
    bands[i] /= total;
    delta += fabsf(bands[i]-m->last[i]);
    m->last[i] = bands[i];
  }
  if (m->valid) {
    m->sum += delta;
    ++m->samples;
  }
  m->valid = true;
}

enum { NO_WIFI, LOW_SIGNAL, CALIBRATE, QUIET, MOVEMENT, CSI_ERROR };
static int motion_tick(motion_t *m) {
  int n=m->samples;
  float score=n ? m->sum/n : 0;
  m->samples=0;
  m->sum=0;
  m->peak=score;
  if (n<4) {
    m->valid=false;
    m->hold=0;
    return LOW_SIGNAL;
  }
  if (m->windows<20) {
    ++m->windows;
    m->baseline += (score-m->baseline)/m->windows;
    return CALIBRATE;
  }
  if (score>m->baseline*1.65f+0.018f) m->hold=6;
  else if (m->hold) --m->hold;
  return m->hold ? MOVEMENT : QUIET;
}
