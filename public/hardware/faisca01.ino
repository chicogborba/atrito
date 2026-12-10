/*
  FAÍSCA-01 · atrito — sintetizador de encaixar
  ESP32 DevKit V1 (30 pinos) · Arduino core esp32 ≥ 3.0
  Bibliotecas: ESP32-A2DP (pschatzmann), só pro Bluetooth.

  Pinos (iguais ao manual):
    D25 áudio → 10µF → 10k → [2k2 → GND] → LM386
    D34 TOM · D35 TEMPO · D32 TIMBRE · D33 ECO
    D27 PLAY · D14 MUTAR · D13 BATIDA · D4 ATRITO  (parafusos de toque)
    matriz MAX7219 32×8: DIN D23 · CLK D18 · CS D5 · VCC no 5 V (VIN)

  Gestos: toque MUTAR = muda 3 notas · segure MUTAR = troca a escala
          toque BATIDA = desliga / bumbo / bumbo+ / tudo · segure PLAY 2 s = Bluetooth
  Motor igual a src/synth/faisca-worklet.js (o simulador do site).
*/
#include <Arduino.h>
#include <SPI.h>
#include <driver/dac_continuous.h>
#include "BluetoothA2DPSource.h"

const int PIN_POT[4] = {34, 35, 32, 33};
const int PIN_PAD[4] = {27, 14, 13, 4};
const int MX_CS = 5;
const bool MX_FLIP = false;     // troque se a imagem sair espelhada no seu módulo

const float SR = 22050.0f;
const int BLOCK = 256, STEPS = 8, DELAY_MAX = 16384;

struct Scale { const char* name; uint8_t n; int8_t notes[7]; };
const Scale SCALES[5] = { {"PENTA", 5, {0, 3, 5, 7, 10}}, {"DORICO", 7, {0, 2, 3, 5, 7, 9, 10}}, {"FRIGIO", 7, {0, 1, 3, 5, 7, 8, 10}}, {"HIRA", 5, {0, 2, 3, 7, 8}}, {"LIDIO", 7, {0, 2, 4, 6, 7, 9, 11}} };
const char* BEATS[4] = {"OFF", "BUMBO", "BUMBO+", "TUDO"};

volatile float kTom = .35f, kTempo = .45f, kTimbre = .4f, kEco = .3f;
volatile bool playing = false, atrito = false, btOn = false;
volatile int scaleIdx = 0, beat = 1, curStep = -1;
volatile int8_t seq[STEPS] = {0, 4, 2, 7, -1, 4, 5, 9};

char evText[12] = ""; char evLabel[8] = ""; uint32_t evAt = 0;
void ev(const char* label, const char* value) { strncpy(evLabel, label, 7); strncpy(evText, value, 11); evAt = millis(); }

static float p1, p2, freq = 110, env, lp, hold, kp, kpe, ka, ha, hlp;
static int envStage, count, ratchet, holdN, dw;
static float delayBuf[DELAY_MAX];
uint32_t rng = 0x2f6b1a3d;
uint32_t xrand() { uint32_t x = rng; x ^= x << 13; x ^= x >> 17; x ^= x << 5; rng = x; return x; }
int bpm() { return (int)lroundf(60 + kTempo * 140); }
int rootMidi() { return 36 + (int)lroundf(kTom * 24); }

float noteFreq(int deg) {
  const Scale& sc = SCALES[scaleIdx];
  int semi = sc.notes[deg % sc.n] + 12 * (deg / sc.n) + (atrito ? 12 : 0);
  return 440.0f * powf(2.0f, (rootMidi() + semi - 69) / 12.0f);
}
void mutate() {
  for (int n = 0; n < 3; n++) {
    int i = xrand() % STEPS;
    if (xrand() % 100 < 22) seq[i] = -1;
    else { int prev = seq[(i + STEPS - 1) % STEPS]; seq[i] = constrain((prev < 0 ? 4 : prev) + (int)(xrand() % 7) - 3, 0, 9); }
  }
}
float wave(float p, float t) {
  float tri = 1 - 4 * fabsf(p - .5f), saw = 2 * p - 1;
  if (t < .33f) { float a = t / .33f; return tri * (1 - a) + saw * a; }
  if (t < .66f) { float a = (t - .33f) / .33f; return saw * (1 - a) + (p < .5f - a * .35f ? 1 : -1) * a; }
  float a = (t - .66f) / .34f, x = sinf(6.2831853f * p) * (1 + a * 4);
  for (int i = 0; i < 4; i++) { if (x > 1) x = 2 - x; else if (x < -1) x = -2 - x; }
  return x;
}

const int RING = 4096;
volatile int16_t ring[RING]; volatile uint32_t ringW = 0, ringR = 0;

void renderBlock(uint8_t* out, int n) {
  int stepLen = (int)(SR * 60.0f / bpm() / 2), ratchets = atrito ? 4 : 1, sub = stepLen / ratchets;
  float dCoef = expf(-1.0f / ((atrito ? .35f : .55f) * sub)), aInc = 1.0f / (.0015f * SR), t = kTimbre, eco = kEco;
  int dLen = min(DELAY_MAX - 1, (int)(stepLen * 1.5f));
  float fb = eco * .72f, mix = eco * .6f;
  float kA = expf(-1 / (.16f * SR)), kP = expf(-1 / (.025f * SR)), hA = expf(-1 / (.03f * SR));
  for (int i = 0; i < n; i++) {
    if (playing) {
      if (count <= 0) {
        ratchet = (ratchet + 1) % ratchets;
        if (ratchet == 0) {
          curStep = (curStep + 1) % STEPS;
          if (beat >= 1 && curStep % 4 == 0) { kpe = 1; ka = 1; }
          if (beat >= 2 && curStep == 6) { kpe = 1; ka = .7f; }
          if (beat >= 3 && curStep % 2 == 1) ha = 1;
        }
        int deg = seq[curStep];
        if (deg >= 0) { freq = noteFreq(deg); envStage = 1; }
        count = sub;
      }
      count--;
    }
    if (envStage == 1) { env += aInc; if (env >= 1) { env = 1; envStage = 2; } } else env *= dCoef;
    p1 += freq / SR; if (p1 >= 1) p1 -= 1;
    p2 += freq * 1.0046f / SR; if (p2 >= 1) p2 -= 1;
    float s = (wave(p1, t) + wave(p2, t) * .7f) * .6f;
    float fc = 180 + (900 + t * 5200) * env;
    lp += (1 - expf(-6.2831853f * fc / SR)) * (s - lp);
    float y = lp * env * .7f;
    float d = delayBuf[(dw - dLen + DELAY_MAX) % DELAY_MAX];
    delayBuf[dw] = y + d * fb; dw = (dw + 1) % DELAY_MAX;
    y += d * mix;
    kpe *= kP; ka *= kA;
    kp += 48 * (1 + 2.6f * kpe) / SR; if (kp > 1) kp -= 1;
    float nz = (xrand() / 2147483648.0f) - 1;
    ha *= hA; hlp += .5f * (nz - hlp);
    y += sinf(6.2831853f * kp) * ka * .55f + (nz - hlp) * ha * .25f;
    if (atrito) { if (holdN-- <= 0) { hold = roundf(y * 6) / 6; holdN = 3; } y = hold; }
    y = constrain(y, -1.0f, 1.0f);
    out[i] = (uint8_t)lroundf(y * 127 + 128);
    if (btOn) { ring[ringW % RING] = (int16_t)(y * 26000); ringW++; }
  }
}

dac_continuous_handle_t dac;
void audioTask(void*) { static uint8_t buf[BLOCK]; for (;;) { renderBlock(buf, BLOCK); size_t w; dac_continuous_write(dac, buf, BLOCK, &w, -1); } }

// Bluetooth: manda o som pra primeira caixa que aparecer (JBL etc.)
BluetoothA2DPSource a2dp; bool btStarted = false;
int32_t btFrames(Frame* f, int32_t c) {
  for (int i = 0; i < c; i++) { int16_t v = ringR + (i >> 1) < ringW ? ring[(ringR + (i >> 1)) % RING] : 0; f[i].channel1 = v; f[i].channel2 = v; }
  ringR = (ringW - ringR > RING) ? ringW - RING / 2 : min(ringR + (uint32_t)(c / 2), (uint32_t)ringW);
  return c;
}
bool anySink(const char*, esp_bd_addr_t, int) { return true; }
void toggleBT() {
  btOn = !btOn;
  if (btOn && !btStarted) { a2dp.set_ssid_callback(anySink); a2dp.set_auto_reconnect(true); a2dp.set_data_callback_in_frames(btFrames); a2dp.start(); btStarted = true; }
  ev("BT", btOn ? "ON" : "OFF");
}

// ── matriz 32×8 (MAX7219 × 4) ────────────────────────────────
uint8_t fb[8][4];   // [linha][módulo]
void mxSend(uint8_t reg, const uint8_t data[4]) {
  digitalWrite(MX_CS, LOW);
  for (int m = 3; m >= 0; m--) { SPI.transfer(reg); SPI.transfer(data[m]); }
  digitalWrite(MX_CS, HIGH);
}
void mxAll(uint8_t reg, uint8_t v) { uint8_t d[4] = {v, v, v, v}; mxSend(reg, d); }
void mxClear() { memset(fb, 0, sizeof(fb)); }
void mxSet(int x, int y) {
  if (x < 0 || x > 31 || y < 0 || y > 7) return;
  if (MX_FLIP) { x = 31 - x; y = 7 - y; }
  fb[y][x >> 3] |= 0x80 >> (x & 7);
}
void mxShow() { for (int r = 0; r < 8; r++) mxSend(r + 1, fb[r]); }

// fonte 5×7 (só o que a tela usa)
const char* FONT_CH = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ%#+-. ";
const uint8_t FONT[][5] = {
  {0x3E,0x51,0x49,0x45,0x3E},{0x00,0x42,0x7F,0x40,0x00},{0x42,0x61,0x51,0x49,0x46},{0x21,0x41,0x45,0x4B,0x31},{0x18,0x14,0x12,0x7F,0x10},
  {0x27,0x45,0x45,0x45,0x39},{0x3C,0x4A,0x49,0x49,0x30},{0x01,0x71,0x09,0x05,0x03},{0x36,0x49,0x49,0x49,0x36},{0x06,0x49,0x49,0x29,0x1E},
  {0x7E,0x11,0x11,0x11,0x7E},{0x7F,0x49,0x49,0x49,0x36},{0x3E,0x41,0x41,0x41,0x22},{0x7F,0x41,0x41,0x22,0x1C},{0x7F,0x49,0x49,0x49,0x41},
  {0x7F,0x09,0x09,0x09,0x01},{0x3E,0x41,0x49,0x49,0x7A},{0x7F,0x08,0x08,0x08,0x7F},{0x00,0x41,0x7F,0x41,0x00},{0x20,0x40,0x41,0x3F,0x01},
  {0x7F,0x08,0x14,0x22,0x41},{0x7F,0x40,0x40,0x40,0x40},{0x7F,0x02,0x0C,0x02,0x7F},{0x7F,0x04,0x08,0x10,0x7F},{0x3E,0x41,0x41,0x41,0x3E},
  {0x7F,0x09,0x09,0x09,0x06},{0x3E,0x41,0x51,0x21,0x5E},{0x7F,0x09,0x19,0x29,0x46},{0x46,0x49,0x49,0x49,0x31},{0x01,0x01,0x7F,0x01,0x01},
  {0x3F,0x40,0x40,0x40,0x3F},{0x1F,0x20,0x40,0x20,0x1F},{0x3F,0x40,0x38,0x40,0x3F},{0x63,0x14,0x08,0x14,0x63},{0x07,0x08,0x70,0x08,0x07},
  {0x61,0x51,0x49,0x45,0x43},{0x23,0x13,0x08,0x64,0x62},{0x14,0x7F,0x14,0x7F,0x14},{0x08,0x08,0x3E,0x08,0x08},{0x08,0x08,0x08,0x08,0x08},
  {0x00,0x60,0x60,0x00,0x00},{0x00,0x00,0x00,0x00,0x00}};
void mxText(const char* s, int x0) {
  for (; *s; s++, x0 += 6) {
    const char* p = strchr(FONT_CH, toupper(*s)); if (!p) continue;
    const uint8_t* g = FONT[p - FONT_CH];
    for (int c = 0; c < 5; c++) for (int r = 0; r < 7; r++) if (g[c] & (1 << r)) mxSet(x0 + c, r + 1);
  }
}
void drawMatrix() {
  mxClear();
  uint32_t now = millis();
  if (now < 2600) { mxText("A TRITO", 32 - (int)(now / 2600.0f * 74)); mxShow(); return; }
  if (now - evAt < 1100) {
    const char* s = (now - evAt < 420 && strlen(evLabel) <= 5) ? evLabel : evText;
    char t[6]; strncpy(t, s, 5); t[5] = 0;
    mxText(t, (32 - (int)strlen(t) * 6 + 1) / 2); mxShow(); return;
  }
  for (int i = 0; i < STEPS; i++) {
    int deg = seq[i], x = i * 4; bool cur = playing && curStep == i;
    if (deg < 0) mxSet(x + 1, 7);
    else { int h = 1 + lroundf(deg * .66f); for (int y = 8 - h; y < 8; y++) for (int dx = 0; dx < 3; dx++) if (!cur || dx == 1) mxSet(x + dx, y); }
    if (cur) for (int dx = 0; dx < 3; dx++) mxSet(x + dx, 0);
  }
  if (beat > 0 && playing && curStep % 4 == 0) mxSet(31, 0);
  if (atrito) for (int n = 0; n < 18; n++) mxSet(xrand() % 32, xrand() % 8);
  mxShow();
}

// ── controles ────────────────────────────────────────────────
float potS[4], potLast[4];
uint16_t padBase[4]; bool padDown[4]; uint32_t padAt[4];
const char* KN[4] = {"TOM", "TEMPO", "TIMBR", "ECO"};
void knobValue(int k, char* b) {
  if (k == 0) { const char* N[12] = {"C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"}; int m = rootMidi(); sprintf(b, "%s%d", N[m % 12], m / 12 - 1); }
  else if (k == 1) sprintf(b, "%d", bpm());
  else if (k == 2) strcpy(b, kTimbre < .2f ? "TRI" : kTimbre < .45f ? "SERRA" : kTimbre < .66f ? "QUAD" : "DOBRA");
  else sprintf(b, "%d%%", (int)lroundf(kEco * 100));
}
void readInputs() {
  volatile float* K[4] = {&kTom, &kTempo, &kTimbre, &kEco};
  for (int k = 0; k < 4; k++) {
    potS[k] += (analogRead(PIN_POT[k]) / 4095.0f - potS[k]) * .2f;
    float v = constrain((potS[k] - .02f) / .96f, 0.0f, 1.0f);
    if (fabsf(v - potLast[k]) > .012f) { potLast[k] = v; *K[k] = v; char b[8]; knobValue(k, b); ev(KN[k], b); }
  }
  for (int i = 0; i < 4; i++) {
    uint16_t v = touchRead(PIN_PAD[i]);
    bool d = padDown[i] ? v < padBase[i] * .8f : v < padBase[i] * .68f;
    uint32_t now = millis();
    if (d && !padDown[i]) {                                   // encostou
      padAt[i] = now;
      if (i == 0) { playing = !playing; if (playing) { curStep = -1; count = 0; } }
      if (i == 2) { beat = (beat + 1) % 4; ev("BATID", BEATS[beat]); }
      if (i == 3) atrito = true;
    }
    if (!d && padDown[i]) {                                   // soltou
      if (i == 1) { if (now - padAt[i] < 500) { mutate(); ev("MUTAR", "~"); } }
      if (i == 3) atrito = false;
    }
    if (d && padDown[i]) {                                    // segurando
      if (i == 1 && now - padAt[i] > 500 && padAt[i]) { scaleIdx = (scaleIdx + 1) % 5; ev("ESCAL", SCALES[scaleIdx].name); padAt[i] = 0; }
      if (i == 0 && now - padAt[i] > 2000 && padAt[i]) { playing = !playing; toggleBT(); padAt[i] = 0; }
    }
    padDown[i] = d;
  }
}

void setup() {
  analogReadResolution(12);
  for (int k = 0; k < 4; k++) potS[k] = potLast[k] = analogRead(PIN_POT[k]) / 4095.0f;
  for (int i = 0; i < 4; i++) { uint32_t s = 0; for (int j = 0; j < 16; j++) { s += touchRead(PIN_PAD[i]); delay(2); } padBase[i] = s / 16; }
  rng ^= esp_random();
  pinMode(MX_CS, OUTPUT); digitalWrite(MX_CS, HIGH);
  SPI.begin(18, -1, 23, MX_CS); SPI.setFrequency(8000000);
  mxAll(0x0F, 0); mxAll(0x09, 0); mxAll(0x0B, 7); mxAll(0x0A, 3); mxAll(0x0C, 1);   // sem teste, sem decode, 8 linhas, brilho 3/15, liga

  dac_continuous_config_t cfg = {};
  cfg.chan_mask = DAC_CHANNEL_MASK_CH0; cfg.desc_num = 4; cfg.buf_size = 1024; cfg.freq_hz = (uint32_t)SR;
  cfg.offset = 0; cfg.clk_src = DAC_DIGI_CLK_SRC_APLL; cfg.chan_mode = DAC_CHANNEL_MODE_SIMUL;
  ESP_ERROR_CHECK(dac_continuous_new_channels(&cfg, &dac));
  ESP_ERROR_CHECK(dac_continuous_enable(dac));
  xTaskCreatePinnedToCore(audioTask, "audio", 4096, nullptr, 20, nullptr, 0);
}

void loop() {
  static uint32_t lastDraw = 0;
  readInputs();
  if (millis() - lastDraw > 33) { lastDraw = millis(); drawMatrix(); }
  delay(5);
}
