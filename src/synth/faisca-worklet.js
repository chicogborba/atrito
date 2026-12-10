// FAÍSCA-01 · motor (espelho de firmware/faisca01/faisca01.ino)
// 4 faixas × 16 passos · 4 timbres por faixa · toque e grava · 22 050 Hz, 8 bits.
// Autocontido: AudioWorklet não passa pelo bundler.

const N = 16, T = 4;
const VOICES = [['808', 'SECO', 'TOM', 'SUB'], ['CAIXA', 'PALMA', 'ARO', 'LATA'], ['FECHA', 'ABRE', 'XEQUE', 'SINO'], ['BAIXO', 'PLUCK', 'VIDRO', 'BIT']];
const NAMES = ['BUMBO', 'CAIXA', 'CHIMBAL', 'NOTA'];
const PENTA = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
const NOTE = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const DELAY = 8192;

class Faisca extends AudioWorkletProcessor {
  constructor() {
    super();
    this.sr = sampleRate;
    this.tr = Array.from({ length: T }, (_, t) => ({ s: new Uint8Array(N), n: new Int8Array(N), skip: new Uint8Array(N), voice: 0, tom: 0.4, cor: 0.4, vol: [0.9, 0.7, 0.5, 0.7][t] }));
    // começa com uma batida pra já sair som no PLAY
    [0, 6, 10].forEach((i) => (this.tr[0].s[i] = 1));
    [4, 12].forEach((i) => (this.tr[1].s[i] = 1));
    [2, 6, 10, 14].forEach((i) => (this.tr[2].s[i] = 1));
    [[0, 0], [3, 7], [8, 5], [11, 3]].forEach(([i, n]) => { this.tr[3].s[i] = 1; this.tr[3].n[i] = n; });
    this.tempo = 0.45; this.playing = false; this.rec = false; this.sel = 0; this.atrito = false; this.anchor = 0;
    this.step = -1; this.count = 0; this.len = 1;
    this.playHeld = false; this.playUsed = false; this.apagaHeld = false; this.apagaUsed = false;
    this.v = Array.from({ length: T }, () => ({ p: 0, p2: 0, p3: 0, a: 0, pe: 0, f: 100, lp: 0, lp2: 0, t: 0, ph: new Float32Array(6), n: 0 }));
    this.delay = new Float32Array(DELAY); this.dw = 0;
    this.rng = 0x2f6b1a3d; this.hold = 0; this.holdN = 0;
    this.event = null; this.hits = [0, 0, 0, 0];
    this.raw8 = true;
    this.port.onmessage = (e) => this.onMsg(e.data);
  }

  rand() { let x = this.rng; x ^= x << 13; x ^= x >>> 17; x ^= x << 5; this.rng = x >>> 0; return this.rng; }
  noise() { return this.rand() / 2147483648 - 1; }
  bpm() { return Math.round(70 + this.tempo * 110); }
  liveNote() { return PENTA[Math.round(this.tr[3].tom * 10)]; }
  ev(label, value) { this.event = { label, value: String(value), id: (this.event?.id || 0) + 1 }; }

  onMsg(m) {
    if (m.type === 'knob') this.knob(m.id, m.v);
    else if (m.type === 'pad') this.pad(m.id, m.down);
    else if (m.type === 'raw8') this.raw8 = m.v;
    this.report();
  }

  knob(id, v) {
    if (id === 'tempo') { this.tempo = v; this.ev('TEMPO', this.bpm()); return; }
    const t = this.tr[this.sel];
    t[id === 'volume' ? 'vol' : id] = v;
    if (this.sel === 3 && id === 'tom') { const n = this.liveNote() + 36; this.ev('NOTA', NOTE[n % 12] + (Math.floor(n / 12) - 1)); }
    else this.ev(id.toUpperCase(), Math.round(v * 100));
  }

  pad(id, down) {
    const ti = ['bumbo', 'caixa', 'chimbal', 'nota'].indexOf(id);
    if (ti >= 0) {
      if (!down) return;
      if (this.apagaHeld) { this.tr[ti].s.fill(0); this.apagaUsed = true; this.ev('APAGOU', NAMES[ti].slice(0, 5)); return; }
      if (this.playHeld) { const t = this.tr[ti]; t.voice = (t.voice + 1) % 4; this.playUsed = true; this.sel = ti; this.trigger(ti, ti === 3 ? this.liveNote() : 0); this.ev(NAMES[ti].slice(0, 5), VOICES[ti][t.voice]); return; }
      this.sel = ti;
      const note = ti === 3 ? this.liveNote() : 0;
      this.trigger(ti, note);
      if (this.rec && this.playing) {
        // quantiza: começo do passo → este passo; fim do passo → o próximo (e não repete quando chegar lá)
        const early = this.len - this.count < this.len / 2;
        const i = early ? this.step : (this.step + 1) % N;
        this.tr[ti].s[i] = 1; this.tr[ti].n[i] = note;
        if (!early) this.tr[ti].skip[i] = 1;
      }
      return;
    }
    if (id === 'play') {
      if (down) { this.playHeld = true; this.playUsed = false; }
      else { this.playHeld = false; if (!this.playUsed) { this.playing = !this.playing; if (this.playing) { this.step = -1; this.count = 0; } } }
    }
    if (id === 'rec' && down) { this.rec = !this.rec; this.ev('REC', this.rec ? 'ON' : 'OFF'); }
    if (id === 'apaga') {
      if (down) { this.apagaHeld = true; this.apagaUsed = false; }
      else { this.apagaHeld = false; if (!this.apagaUsed) { this.tr[this.sel].s.fill(0); this.ev('APAGOU', NAMES[this.sel].slice(0, 5)); } }
    }
    if (id === 'atrito') { this.atrito = down; if (down) this.anchor = Math.max(0, this.step); }
  }

  trigger(t, note) {
    const P = this.tr[t], V = this.v[t], vo = P.voice, st = 2 ** (note / 12);
    this.hits[t] = 1;
    V.a = 1; V.pe = 1; V.t = 0; V.n = note;
    if (t === 0) V.f = [40 + P.tom * 40, 55 + P.tom * 40, 90 + P.tom * 160, 32 + P.tom * 30][vo];
    if (t === 1) V.f = [160 + P.tom * 160, 900 + P.tom * 900, 400 + P.tom * 600, 300 + P.tom * 500][vo];
    if (t === 2) V.f = [300 + P.tom * 500, 300 + P.tom * 500, 0, 800 + P.tom * 1200][vo];
    if (t === 3) V.f = 440 * 2 ** ((36 + note - 69) / 12) * [1, 2, 4, 2][vo] * (st > 0 ? 1 : 1);
  }

  report() {
    this.port.postMessage({
      type: 'state', playing: this.playing, rec: this.rec, step: this.step, sel: this.sel, bpm: this.bpm(), atrito: this.atrito,
      steps: this.tr.map((t) => Array.from(t.s)), voices: this.tr.map((t) => t.voice), params: this.tr.map((t) => ({ tom: t.tom, cor: t.cor, volume: t.vol })), tempo: this.tempo,
      event: this.event, hits: this.hits.slice(),
    });
    this.hits.fill(0);
  }

  voice(t, sr) {
    const P = this.tr[t], V = this.v[t], vo = P.voice, c = P.cor;
    const dec = (s) => Math.exp(-1 / (s * sr));
    V.t += 1 / sr;
    let y = 0;
    if (V.a < 0.0005) return 0;
    if (t === 0) {
      const pen = [3, 4, 1, 0.6][vo], ptau = [0.03, 0.012, 0.05, 0.08][vo];
      V.pe *= dec(ptau);
      V.a *= dec([0.25 + c * 0.9, 0.06 + c * 0.25, 0.12 + c * 0.5, 0.4 + c * 1.2][vo]);
      V.p += V.f * (1 + pen * V.pe) / sr; if (V.p > 1) V.p -= 1;
      y = Math.sin(6.2832 * V.p) * V.a;
      if (vo === 1 && V.t < 0.004) y += this.noise() * 0.5;
      y = (y * 1.7) / (1 + Math.abs(y * 1.7));
    } else if (t === 1) {
      if (vo === 0) {
        V.pe *= dec(0.07); V.a *= dec(0.06 + c * 0.3);
        V.p += V.f / sr; if (V.p > 1) V.p -= 1;
        const n = this.noise(); V.lp += 0.3 * (n - V.lp);
        y = Math.sin(6.2832 * V.p) * V.pe * 0.5 + (n - V.lp) * V.a * 0.9;
      } else if (vo === 1) {          // palma: três estalos e uma cauda
        const burst = V.t < 0.03 ? (Math.floor(V.t / 0.0105) % 1 === 0 ? Math.exp(-((V.t % 0.0105) / 0.003)) : 0) : 0;
        V.a *= dec(0.1 + c * 0.4);
        const n = this.noise(); V.lp += 0.5 * (n - V.lp); V.lp2 += 0.08 * ((n - V.lp) - V.lp2);
        y = ((n - V.lp) - V.lp2) * (burst * 1.2 + (V.t > 0.03 ? V.a : 0)) * 1.1;
      } else if (vo === 2) {          // aro
        V.a *= dec(0.02 + c * 0.06);
        V.p += V.f / sr; if (V.p > 1) V.p -= 1;
        y = (Math.sin(6.2832 * V.p) + (V.t < 0.002 ? this.noise() : 0)) * V.a * 0.8;
      } else {                        // lata
        V.a *= dec(0.1 + c * 0.6);
        V.p += V.f / sr; if (V.p > 1) V.p -= 1; V.p2 += V.f * 1.47 / sr; if (V.p2 > 1) V.p2 -= 1;
        y = ((V.p < 0.5 ? 1 : -1) + (V.p2 < 0.5 ? 1 : -1)) * 0.25 * V.a;
      }
    } else if (t === 2) {
      if (vo === 2) {                 // xeque (chocalho)
        const att = Math.min(1, V.t / 0.015);
        V.a *= dec(0.05 + c * 0.15);
        const n = this.noise(); V.lp += 0.6 * (n - V.lp);
        y = (n - V.lp) * V.a * att * 0.7;
      } else if (vo === 3) {          // sino
        V.a *= dec(0.3 + c * 1.0);
        V.p += V.f / sr; if (V.p > 1) V.p -= 1;
        y = Math.sin(6.2832 * V.p + Math.sin(6.2832 * V.p * 2.76) * 1.6 * V.a) * V.a * 0.45;
      } else {
        V.a *= dec(vo === 0 ? 0.02 + c * 0.08 : 0.15 + c * 0.5);
        const R = [2, 3, 4.16, 5.43, 6.79, 8.21]; let m = 0;
        for (let i = 0; i < 6; i++) { V.ph[i] += V.f * R[i] / sr; if (V.ph[i] > 1) V.ph[i] -= 1; m += V.ph[i] < 0.5 ? 1 : -1; }
        let x = m / 6 * 0.6 + this.noise() * 0.6;
        V.lp += 0.45 * (x - V.lp); x -= V.lp; V.lp2 += 0.45 * (x - V.lp2); x -= V.lp2;
        y = x * V.a * 1.5;
      }
    } else {
      V.a *= dec([0.1 + c * 0.5, 0.08 + c * 0.6, 0.3 + c * 1.2, 0.05 + c * 0.4][vo]);
      V.p += V.f / sr; if (V.p > 1) V.p -= 1;
      if (vo === 0) {                 // baixo
        V.p2 += V.f * 0.5 / sr; if (V.p2 > 1) V.p2 -= 1;
        const raw = (2 * V.p - 1) * 0.6 + (V.p2 < 0.5 ? 0.5 : -0.5);
        const k = 1 - Math.exp(-6.2832 * (80 + (200 + c * 2500) * V.a * V.a) / sr);
        V.lp += k * (raw - V.lp); V.lp2 += k * (V.lp - V.lp2);
        y = V.lp2 * V.a * 1.2;
      } else if (vo === 1) {          // pluck
        const raw = (1 - 4 * Math.abs(V.p - 0.5)) * 0.6 + (2 * V.p - 1) * 0.4;
        const k = 1 - Math.exp(-6.2832 * (300 + 5000 * V.a * V.a) / sr);
        V.lp += k * (raw - V.lp); y = V.lp * V.a;
      } else if (vo === 2) {          // vidro (FM)
        y = Math.sin(6.2832 * V.p + Math.sin(6.2832 * V.p * 3.5) * 2 * V.a) * V.a * 0.6;
      } else {                        // bit
        y = (V.p < (0.25 + c * 0.25) ? 1 : -1) * V.a * 0.35;
      }
    }
    return y;
  }

  process(_i, outputs) {
    const out = outputs[0][0];
    if (!out) return true;
    const sr = this.sr;
    const stepLen = Math.floor(sr * 60 / this.bpm() / 4);
    this.len = this.atrito ? stepLen >> 1 : stepLen;
    let changed = false;
    for (let n = 0; n < out.length; n++) {
      if (this.playing) {
        if (this.count <= 0) {
          this.step = this.atrito ? this.anchor + ((this.step - this.anchor + 3) % 2) : (this.step + 1) % N;
          for (let t = 0; t < T; t++) {
            const P = this.tr[t];
            if (P.skip[this.step]) { P.skip[this.step] = 0; continue; }
            if (P.s[this.step]) this.trigger(t, P.n[this.step]);
          }
          this.count = this.len; changed = true;
        }
        this.count--;
      }
      const d0 = this.voice(0, sr), d1 = this.voice(1, sr), d2 = this.voice(2, sr), d3 = this.voice(3, sr);
      const nota = d3 * this.tr[3].vol;
      // eco curto só na NOTA e na CAIXA: dá espaço sem embolar o grave
      const dl = Math.floor(stepLen * 3) % DELAY;
      const e = this.delay[(this.dw - dl + DELAY) % DELAY];
      this.delay[this.dw] = (nota + d1 * this.tr[1].vol * 0.4) * 0.6 + e * 0.35; this.dw = (this.dw + 1) % DELAY;
      let y = d0 * this.tr[0].vol * 0.8 + d1 * this.tr[1].vol * 0.6 + d2 * this.tr[2].vol * 0.45 + nota * 0.55 + e * 0.3;
      y = y / (1 + 0.6 * Math.abs(y));
      if (this.atrito) { if (this.holdN-- <= 0) { this.hold = Math.round(y * 7) / 7; this.holdN = 2; } y = this.hold; }
      y = Math.max(-1, Math.min(1, y));
      if (this.raw8) y = (Math.round(y * 127 + 128) - 128) / 128;
      out[n] = y;
    }
    for (let c = 1; c < outputs[0].length; c++) outputs[0][c].set(out);
    if (changed || this.hits.some(Boolean)) this.report();
    return true;
  }
}

registerProcessor('faisca-01', Faisca);
