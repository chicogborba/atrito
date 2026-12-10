// FAÍSCA-01 v9 · motor de som no navegador (Web Audio) — um looper de 4 pistas feito pra iniciante.
//
//  Gire o knob PISTA (1–4), aperte REC e toque os acordes: ela grava 2 compassos e já volta tocando.
//  A próxima pista vazia fica escolhida sozinha — é só ir somando camadas. Knob PISTA: toque = mudo, segure = apaga. Cada pista guarda o seu
//  timbre (SOM), o seu efeito (knob EFEITO: girar = quanto, apertar = qual) e o modo de arpejo
//  (clique do joystick: acordes → sobe → desce → vai-e-volta → aleatório → lento → stab).
//  Knob TEMPO: aperte pra trocar o que ele gira (tempo → volume → som da pista → estilo da bateria).
//  PLAY: toque liga/desliga; segure liga/desliga a bateria; segure + acorde muda o tom.
import { buildChord, keyName, moodZone, MOODS, NOTE } from './theory.js';

const P = (s) => [...s].map(Number);
export const STEPS = 32;          // cada pista: 2 compassos de semicolcheias
export const TRACKS = 4;

export const SOUNDS = [
  { id: 'piano', label: 'PIANO', seg: 'PIAno' },
  { id: 'pad', label: 'PAD', seg: 'PAd' },
  { id: 'chip', label: '8-BIT', seg: '8-bit' },
  { id: 'bass', label: 'BAIXO', seg: 'bAiXo' },
  { id: 'bell', label: 'SINO', seg: 'Sino' },
  { id: 'acid', label: 'ACID', seg: 'ACId' },
  { id: 'saw', label: 'SAW', seg: 'SAU' },
];
// o clique do joystick passa por estes modos, pista por pista
export const ARP_MODES = [
  { id: 'off', label: 'ACORDES', short: '', seg: 'Acord' },
  { id: 'up', label: 'ARPEJO SOBE', short: 'UP', seg: 'ArP UP' },
  { id: 'down', label: 'ARPEJO DESCE', short: 'DN', seg: 'ArP dn' },
  { id: 'updown', label: 'ARPEJO VAI-VOLTA', short: 'UD', seg: 'ArP Ud' },
  { id: 'rand', label: 'ARPEJO ALEATORIO', short: 'RND', seg: 'ArP rnd' },
  { id: 'slow', label: 'ARPEJO LENTO', short: '1/8', seg: 'ArP SLo' },
  { id: 'stab', label: 'STAB', seg: 'StAb', short: 'STAB' },
];
export const FX = [
  { id: 'eco', label: 'ECO', seg: 'Eco' },
  { id: 'filtro', label: 'FILTRO', seg: 'FiLt' },
  { id: 'sweep', label: 'SWEEP', seg: 'SuEEP' },
  { id: 'gate', label: 'GATE', seg: 'GAtE' },
  { id: 'drive', label: 'DRIVE', seg: 'drIvE' },
  { id: 'lofi', label: 'LO-FI', seg: 'LoFi' },
  { id: 'reverb', label: 'REVERB', seg: 'rEV' },
  { id: 'pump', label: 'PUMP', seg: 'PuHP' },
];
// bateria (16 semicolcheias por compasso)
export const STYLES = [
  { id: 'pop', label: 'POP', seg: 'PoP', bpm: 100, swing: 0.06, kick: P('1000000110000000'), snare: P('0000100000001000'), hat: P('1010101110101011') },
  { id: 'lofi', label: 'LOFI', seg: 'LoFi', bpm: 80, swing: 0.17, kick: P('1000000000100000'), snare: P('0000100000001000'), hat: P('1010101010101010') },
  { id: 'bossa', label: 'BOSSA', seg: 'boSSA', bpm: 118, swing: 0.04, kick: P('1001000010010000'), rim: P('1001001000101000'), hat: P('1111111111111111') },
  { id: 'house', label: 'HOUSE', seg: 'HoUSE', bpm: 122, swing: 0, open: true, kick: P('1000100010001000'), clap: P('0000100000001000'), hat: P('0010001000100010') },
  { id: 'techno', label: 'TECHNO', seg: 'tEcHno', bpm: 130, swing: 0, open: true, kick: P('1000100010001000'), clap: P('0000100000001000'), hat: P('0010001000100010'), hc: P('1011101110111011') },
  { id: 'electro', label: 'ELECTRO', seg: 'ELECtr', bpm: 118, swing: 0, kick: P('1000001010100000'), clap: P('0000100000001000'), hat: P('1010101010101010') },
  { id: 'dnb', label: 'DNB', seg: 'dnb', bpm: 170, swing: 0, kick: P('1000000000100000'), snare: P('0000100000001000'), hat: P('1010101010101010'), hc: P('0100010001000100') },
];
export const KNOB_MODES = [
  { id: 'tempo', label: 'TEMPO', seg: 'bPn' },
  { id: 'vol', label: 'VOLUME', seg: 'VoL' },
  { id: 'som', label: 'SOM DA PISTA', seg: 'SoM' },
  { id: 'style', label: 'ESTILO DA BATIDA', seg: 'bAtidA' },
];
const DEFAULT_SOUND = [0, 3, 1, 4];
const DEFAULT_FX = [1, 7, 6, 0];   // pista 1 piano, 2 baixo, 3 pad, 4 sino: já sugere um arranjo

const newTrack = (i) => ({ sound: DEFAULT_SOUND[i], fx: DEFAULT_FX[i], amt: i === 0 ? 0.25 : 0.35, arp: 0, mute: false, ev: new Array(STEPS).fill(null) });

export class Engine extends EventTarget {
  constructor() {
    super();
    this.ctx = null; this.started = false;
    this.keyRoot = 0; this.mode = 'major';
    this.bpm = 96; this.volume = 0.8;
    this.mood = { x: 0, y: 0 }; this.zone = 'center';
    this.tracks = Array.from({ length: TRACKS }, (_, i) => newTrack(i));
    this.sel = 0;
    this.drums = true; this.style = 0;
    this.playing = false; this.armed = false; this.recording = false; this.recTrack = -1;
    this.held = new Map();        // grau → { voices, on (passo em que entrou, se gravando) }
    this.step = 0; this.pos = 0; this.arpI = 0;
    this.lastChord = { name: '—', notes: [] };
    this.message = null; this.beatAt = 0; this.kickAt = 0; this.glow = 0;
    this.hold = {};               // teclas seguradas (pra "segure = …")
    this.knobMode = 0;            // índice em KNOB_MODES: o knob TEMPO gira tempo, volume, som ou estilo (aperte)
    this.knobAcc = 0; this.pistaAcc = 0;
    this.liveArp = null;          // acorde arpejando ao vivo
  }

  // ── inicialização ──
  start() {
    if (!this.starting) this.starting = this.init();
    return this.starting.then(() => (this.ctx.state !== 'running' ? this.ctx.resume() : undefined));
  }
  async init() {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    this.ctx = ctx; this.started = true;
    this.out = ctx.createGain(); this.out.gain.value = this.level();
    this.comp = ctx.createDynamicsCompressor();
    this.comp.threshold.value = -20; this.comp.ratio.value = 4; this.comp.attack.value = 0.008; this.comp.release.value = 0.2;
    this.analyser = ctx.createAnalyser(); this.analyser.fftSize = 1024;
    // ganho de saída forte + limitador no fim: soa alto sem estourar
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -2; this.limiter.knee.value = 0; this.limiter.ratio.value = 20; this.limiter.attack.value = 0.002; this.limiter.release.value = 0.08;
    this.comp.connect(this.out).connect(this.limiter).connect(ctx.destination);
    this.out.connect(this.analyser);
    this.verb = ctx.createConvolver(); this.verb.buffer = this.impulse(2.8);
    const vr = ctx.createGain(); vr.gain.value = 0.7; this.verb.connect(vr).connect(this.comp);
    this.mood = { ...this.mood };
    this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.5; this.tone.frequency.value = this.cutoff();
    this.tone.connect(this.comp);
    this.crushCurves = [16, 7, 5, 4, 3].map((b) => this.crushCurve(b));
    this.driveCurves = [1.6, 3, 6, 11, 20].map((k) => this.driveCurve(k));
    this.buses = this.tracks.map(() => this.makeBus());
    this.tracks.forEach((_, i) => this.applyFx(i));
    this.drumBus = ctx.createGain(); this.drumBus.gain.value = 0.7; this.drumBus.connect(this.comp);
    const ds = ctx.createGain(); ds.gain.value = 0.06; this.drumBus.connect(ds).connect(this.verb);
    this.noise = this.noiseBuffer();
    this.nextTime = ctx.currentTime + 0.05;
    this.timer = setInterval(() => this.schedule(), 25);
  }
  // cada pista: entrada → drive → filtro (com LFO) → lo-fi → gate → pump → mudo → saída; envios pro eco e pro reverb
  makeBus() {
    const ctx = this.ctx;
    const inp = ctx.createGain();
    const drive = ctx.createWaveShaper(); drive.oversample = '2x';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 18000; lp.Q.value = 0.7;
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 1;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0; lfo.connect(lfoG).connect(lp.frequency); lfo.start();
    const crush = ctx.createWaveShaper(); crush.curve = this.crushCurves[0]; crush.oversample = 'none';
    const gate = ctx.createGain(), duck = ctx.createGain(), mute = ctx.createGain();
    inp.connect(drive).connect(lp).connect(crush).connect(gate).connect(duck).connect(mute).connect(this.tone);
    const dSend = ctx.createGain(); dSend.gain.value = 0;
    const delay = ctx.createDelay(1.5); const fb = ctx.createGain(); fb.gain.value = 0.35;
    const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3200;
    mute.connect(dSend).connect(delay).connect(dlp).connect(fb).connect(delay);
    dlp.connect(this.tone);
    const vSend = ctx.createGain(); vSend.gain.value = 0.08;
    mute.connect(vSend).connect(this.verb);
    return { inp, drive, lp, lfo, lfoG, crush, gate, duck, mute, dSend, delay, fb, vSend };
  }
  crushCurve(bits) {
    const n = 2048, c = new Float32Array(n), q = 2 ** (bits - 1);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = bits >= 16 ? x : Math.round(x * q) / q; }
    return c;
  }
  driveCurve(k) {
    const n = 2048, c = new Float32Array(n), norm = Math.tanh(k);
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * k) / norm; }
    return c;
  }
  applyFx(i) {
    const b = this.buses?.[i]; if (!b) return;
    const tr = this.tracks[i], a = tr.amt, t = this.ctx.currentTime, id = FX[tr.fx].id;
    const set = (p, v) => p.setTargetAtTime(v, t, 0.04);
    set(b.dSend.gain, id === 'eco' ? a * 0.8 : 0);
    set(b.fb.gain, 0.25 + a * 0.45);
    b.delay.delayTime.setTargetAtTime((60 / this.bpm) * 0.75, t, 0.05);
    set(b.lp.frequency, id === 'filtro' ? 250 + 17000 * (1 - a) ** 3 : id === 'sweep' ? 1500 : id === 'lofi' ? 12000 - a * 9000 : 18000);
    set(b.lp.Q, id === 'filtro' ? 0.8 + a * 7 : id === 'sweep' ? 5 + a * 8 : 0.7);
    set(b.lfoG.gain, id === 'sweep' ? 350 + 1150 * a : 0);
    b.lfo.frequency.setTargetAtTime(this.bpm / 120, t, 0.05);
    b.crush.curve = this.crushCurves[id === 'lofi' ? Math.min(4, Math.round(a * 4)) : 0];
    b.drive.curve = id === 'drive' ? this.driveCurves[Math.min(4, Math.floor(a * 5))] : null;
    set(b.vSend.gain, id === 'reverb' ? 0.08 + a * 1.1 : 0.08);
    for (const g of [b.gate.gain, b.duck.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); }
    set(b.mute.gain, tr.mute ? 0 : 1);
  }
  impulse(sec) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      let lp = 0;
      for (let i = 0; i < len; i++) { lp += 0.35 * ((Math.random() * 2 - 1) - lp); d[i] = lp * Math.pow(1 - i / len, 3) * (i < 600 ? i / 600 : 1); }
    }
    return buf;
  }
  noiseBuffer() {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  // ── vozes (cada uma sai no barramento da pista) ──
  level() { return this.volume ** 1.6 * 3.4; }   // volume 0–1 → ganho de saída (até ~+10 dB)
  hz(midi) { return 440 * 2 ** ((midi - 69) / 12); }
  brightness() { return Math.min(1, 0.45 + this.mood.y * 0.3 + Math.hypot(this.mood.x, this.mood.y) * 0.25); }
  cutoff() { return 600 * 2 ** (this.brightness() * 3.4); }
  piano(midi, vel, t, dest, { short = false, pan = 0 } = {}) {
    const ctx = this.ctx, f = this.hz(midi);
    const car = ctx.createOscillator(); car.frequency.value = f;
    const mod = ctx.createOscillator(); mod.frequency.value = f;
    const modG = ctx.createGain(), idx = f * (0.9 + this.brightness() * 1.6) * vel;
    modG.gain.setValueAtTime(idx, t); modG.gain.setTargetAtTime(idx * 0.16, t, short ? 0.08 : 0.4);
    mod.connect(modG).connect(car.frequency);
    const tine = ctx.createOscillator(); tine.frequency.value = f * 14;
    const tineG = ctx.createGain(); tineG.gain.setValueAtTime(f * 0.55 * vel, t); tineG.gain.setTargetAtTime(0, t, 0.018);
    tine.connect(tineG).connect(car.frequency);
    const amp = ctx.createGain(), peak = 0.17 * vel;
    amp.gain.setValueAtTime(0, t); amp.gain.linearRampToValueAtTime(peak, t + 0.006);
    amp.gain.setTargetAtTime(peak * (short ? 0.05 : 0.42), t + 0.006, short ? 0.12 : 0.9);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    car.connect(amp).connect(p).connect(dest);
    return this.wrap([car, mod, tine], [amp.gain], t, short);
  }
  pad(midi, vel, t, dest, { pan = 0 } = {}) {
    const ctx = this.ctx, f = this.hz(midi);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(f * 1.2, t); lp.frequency.linearRampToValueAtTime(Math.min(6000, f * (2 + this.brightness() * 5)), t + 0.9);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.042 * vel, t + 0.4);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    const oscs = [-11, 0, 11].map((d) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); return o; });
    lp.connect(g).connect(p).connect(dest);
    return this.wrap(oscs, [g.gain], t, false, 0.7);
  }
  chip(midi, vel, t, dest, { short = false, pan = 0 } = {}) {
    const ctx = this.ctx, f = this.hz(midi);
    const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 6; const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.35);
    lfo.connect(lg).connect(o.frequency);
    const g = ctx.createGain(), peak = 0.045 * vel;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 0.004); g.gain.setTargetAtTime(peak * (short ? 0 : 0.5), t + 0.004, short ? 0.06 : 0.25);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    o.connect(g).connect(p).connect(dest);
    return this.wrap([o, lfo], [g.gain], t, short, 0.1);
  }
  bell(midi, vel, t, dest, { pan = 0 } = {}) {   // sino FM 1:3,5, cai devagar
    const ctx = this.ctx, f = this.hz(midi + 12);
    const car = ctx.createOscillator(); car.frequency.value = f;
    const mod = ctx.createOscillator(); mod.frequency.value = f * 3.5;
    const mg = ctx.createGain(); mg.gain.setValueAtTime(f * 2.2 * vel, t); mg.gain.setTargetAtTime(f * 0.2, t, 0.25);
    mod.connect(mg).connect(car.frequency);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.09 * vel, t + 0.003); g.gain.setTargetAtTime(0, t + 0.003, 0.7);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    car.connect(g).connect(p).connect(dest);
    const v = this.wrap([car, mod], [g.gain], t, false, 0.4);
    v.release(t + 2.2, 0.3);
    return v;
  }
  bassNote(midi, vel, t, dest) {
    const ctx = this.ctx, f = this.hz(midi);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const s = ctx.createOscillator(); s.frequency.value = f / 2;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3;
    lp.frequency.setValueAtTime(220 + 900 * this.brightness(), t); lp.frequency.setTargetAtTime(200, t, 0.12);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.16 * vel, t + 0.008); g.gain.setTargetAtTime(0.1 * vel, t + 0.01, 0.4);
    o.connect(lp); s.connect(lp); lp.connect(g).connect(dest);
    return this.wrap([o, s], [g.gain], t, false, 0.08);
  }
  acidNote(midi, vel, t, dest, { len = 0.16 } = {}) {   // saw com filtro ressonante que fecha: o "uóu" do techno
    const ctx = this.ctx, f = this.hz(midi);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 11;
    const top = 900 + 3800 * this.brightness();
    lp.frequency.setValueAtTime(top, t); lp.frequency.setTargetAtTime(160, t, 0.09);
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.14 * vel, t + 0.004); g.gain.setTargetAtTime(0, t + len, 0.03);
    o.connect(lp).connect(g).connect(dest);
    return this.wrap([o], [g.gain], t, false, 0.06);
  }
  saw(midi, vel, t, dest, { pan = 0 } = {}) {      // supersaw de ataque rápido
    const ctx = this.ctx, f = this.hz(midi);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.value = Math.min(9000, f * (3 + this.brightness() * 6));
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.008); g.gain.setTargetAtTime(0.034 * vel, t + 0.01, 0.35);
    const p = ctx.createStereoPanner(); p.pan.value = pan;
    const oscs = [-16, -6, 0, 6, 16].map((d) => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); return o; });
    lp.connect(g).connect(p).connect(dest);
    return this.wrap(oscs, [g.gain], t, false, 0.12);
  }
  wrap(oscs, gains, t, short, tau0 = 0.3) {
    oscs.forEach((o) => o.start(t));
    let done = false;
    const v = {
      release: (tr, tau = tau0) => {
        if (done) return; done = true;
        for (const g of gains) { g.cancelScheduledValues(tr); g.setTargetAtTime(0, tr, tau); }
        oscs.forEach((o) => { try { o.stop(tr + tau * 8); } catch {} });
      },
    };
    if (short) v.release(t + 0.26, 0.1);
    return v;
  }
  // um acorde inteiro no timbre da pista
  voices(ti, chord, t, vel, { short = false } = {}) {
    const id = SOUNDS[this.tracks[ti].sound].id, dest = this.buses[ti].inp, n = chord.notes.length;
    const pan = (i) => (i / Math.max(1, n - 1) - 0.5) * 0.6;
    if (id === 'bass') return [this.bassNote(chord.bass, vel, t, dest)];
    if (id === 'acid') return [this.acidNote(chord.bass + 12, vel, t, dest, { len: 1.2 })];
    if (id === 'saw') return chord.notes.map((m, i) => this.saw(m, vel, t + i * 0.004, dest, { pan: pan(i) }));
    if (id === 'pad') return chord.notes.map((m, i) => this.pad(m, vel, t, dest, { pan: pan(i) }));
    if (id === 'bell') return chord.notes.map((m, i) => this.bell(m, vel * 0.8, t + i * 0.012, dest, { pan: pan(i) }));
    if (id === 'chip') return chord.notes.map((m, i) => this.chip(m, vel, t + i * 0.01, dest, { pan: pan(i), short }));
    return chord.notes.map((m, i) => this.piano(m, vel * (i ? 0.85 : 1), t + i * 0.006, dest, { pan: pan(i), short }));
  }
  // uma nota do arpejo (ou um golpe de acorde, no modo STAB) — k conta as semicolcheias
  arpNote(ti, chord, k, t) {
    const tr = this.tracks[ti], mode = ARP_MODES[tr.arp].id, id = SOUNDS[tr.sound].id, dest = this.buses[ti].inp;
    if (mode === 'stab') { const v = this.voices(ti, chord, t, 0.7, { short: true }); v.forEach((x) => x.release(t + 0.11, 0.05)); return; }
    if (mode === 'slow') { if (k % 2) return; k = k / 2; }
    const n = chord.notes, L = n.length;
    let m;
    if (mode === 'down') m = n[L - 1 - (k % L)];
    else if (mode === 'rand') m = n[Math.floor(Math.random() * L)] + (Math.random() < 0.25 ? 12 : 0);
    else {
      const seq = mode === 'up' ? n : [...n, ...n.slice(1, -1).reverse()];
      m = seq[k % seq.length] + (Math.floor(k / seq.length) % 2 && mode !== 'up' ? 12 : 0) + (mode === 'up' && Math.floor(k / L) % 2 ? 12 : 0);
    }
    if (id === 'bass') { const v = this.bassNote(chord.bass + [0, 12, 7, 12][k % 4], 0.9, t, dest); v.release(t + 0.12); }
    else if (id === 'acid') this.acidNote(m - 12, 0.9, t, dest, { len: k % 4 === 3 ? 0.28 : 0.13 });
    else if (id === 'saw') { const v = this.saw(m, 0.8, t, dest); v.release(t + 0.14, 0.05); }
    else if (id === 'chip') this.chip(m, 0.8, t, dest, { short: true });
    else if (id === 'bell') this.bell(m, 0.6, t, dest);
    else if (id === 'pad') { const v = this.pad(m, 0.9, t, dest); v.release(t + 0.18, 0.15); }
    else this.piano(m, 0.75, t, dest, { short: true, pan: ((k % 4) / 3 - 0.5) * 0.6 });
  }
  chordOf(d, zone = this.zone) { return buildChord(d, this.keyRoot, this.mode, zone); }

  // posição atual em passos (com fração), pra gravar no lugar certo
  nowStep() {
    const dur = 60 / this.bpm / 4;
    return this.step - (this.nextTime - this.ctx.currentTime) / dur;
  }

  // ── acordes ──
  chordDown(d) {
    this.start().then(() => {
      if (this.hold.play) {                               // PLAY segurado + acorde: muda o tom
        this.hold.play.used = true;
        const sc = this.mode === 'major' ? [0, 2, 4, 5, 7, 9, 11] : [0, 2, 3, 5, 7, 8, 10];
        this.keyRoot = (this.keyRoot + sc[d]) % 12;
        this.msg('TOM ' + NOTE[this.keyRoot], 900, 'ton ' + NOTE[this.keyRoot]);
        return;
      }
      if (this.held.has(d)) return;
      const chord = this.chordOf(d), t = this.ctx.currentTime + 0.005, ti = this.sel, tr = this.tracks[ti];
      this.lastChord = chord; this.glow = 1;
      const h = { voices: tr.arp ? [] : this.voices(ti, chord, t, 0.9), zone: this.zone, on: null, chord };
      if (tr.arp) { this.liveArp = { d, ti, chord }; this.arpI = 0; }
      if (this.recording && this.recTrack === ti) {
        const s = Math.round(this.nowStep());
        h.on = ((s % STEPS) + STEPS) % STEPS; h.abs = s;
        tr.ev[h.on] = { d, zone: this.zone, len: 1 };
      }
      this.held.set(d, h);
    });
  }
  chordUp(d) {
    const h = this.held.get(d);
    if (!h) return;
    this.held.delete(d);
    if (this.ctx) h.voices.forEach((x) => x.release(this.ctx.currentTime));
    if (this.liveArp?.d === d) this.liveArp = null;
    if (h.on != null && this.recording) {
      const tr = this.tracks[this.recTrack], e = tr.ev[h.on];
      if (e) e.len = Math.max(1, Math.min(STEPS - h.on, Math.round(this.nowStep() - h.abs)));
    }
  }

  // ── teclas: REC e PLAY (os acordes ficam em chordDown/chordUp) ──
  keyDown(id) {
    this.start();
    const k = (this.hold[id] = { at: performance.now(), used: false });
    if (id === 'play') k.timer = setTimeout(() => { if (k.used) return; k.used = true; this.toggleDrums(); }, 650);
    if (id === 'rec') k.timer = setTimeout(() => { k.used = true; this.clearAll(); }, 1200);
  }
  keyUp(id) {
    const k = this.hold[id]; delete this.hold[id];
    if (!k) return;
    clearTimeout(k.timer);
    if (k.used) return;
    this.start().then(() => { if (this.demo) { this.stopDemo(); return; } if (id === 'rec') this.recTap(); if (id === 'play') this.togglePlay(); });
  }
  toggleDrums() { this.drums = !this.drums; this.msg(this.drums ? `BATIDA ${STYLES[this.style].label}` : 'SEM BATIDA', 900, this.drums ? STYLES[this.style].seg : 'bAt oFF'); }
  // knob PISTA: gira = escolhe a pista; toque = mudo; segure = apaga
  pistaDown() {
    this.start();
    const k = (this.hold.pista = { used: false });
    k.timer = setTimeout(() => { k.used = true; this.clearTrack(this.sel); }, 700);
  }
  pistaUp() {
    const k = this.hold.pista; delete this.hold.pista;
    if (!k) return;
    clearTimeout(k.timer);
    if (!k.used) { const tr = this.tracks[this.sel]; tr.mute = !tr.mute; if (this.ctx) this.applyFx(this.sel); this.msg(tr.mute ? `PISTA ${this.sel + 1} MUDA` : `PISTA ${this.sel + 1} VOLTOU`, 800, tr.mute ? `P${this.sel + 1} --` : `P${this.sel + 1} on`); }
  }
  selectTrack(i) {
    if (i === this.sel) return;
    this.sel = i; const tr = this.tracks[i];
    this.msg(`PISTA ${i + 1} ${SOUNDS[tr.sound].label}`, 800, `P${i + 1} ${SOUNDS[tr.sound].seg}`);
  }
  tapTrack(i) {
    if (i !== this.sel) { this.sel = i; const tr = this.tracks[i]; this.msg(`PISTA ${i + 1} ${SOUNDS[tr.sound].label}`, 800, `P${i + 1} ${SOUNDS[tr.sound].seg}`); return; }
    const tr = this.tracks[i]; tr.mute = !tr.mute; this.applyFx(i);
    this.msg(tr.mute ? `PISTA ${i + 1} MUDA` : `PISTA ${i + 1} VOLTOU`, 800, tr.mute ? `P${i + 1} --` : `P${i + 1} on`);
  }
  clearTrack(i) {
    this.tracks[i].ev.fill(null); this.tracks[i].mute = false; this.applyFx(i);
    if (this.recTrack === i) { this.recording = this.armed = false; this.recTrack = -1; }
    this.sel = i; this.msg(`PISTA ${i + 1} APAGADA`, 900, `P${i + 1} CLr`);
  }
  clearAll() {
    this.tracks.forEach((t, i) => { t.ev.fill(null); t.mute = false; this.applyFx(i); });
    this.recording = this.armed = false; this.recTrack = -1; this.sel = 0;
    this.msg('TUDO APAGADO', 1000, 'CLr ALL');
  }
  nextSound(d = 1) {
    const tr = this.tracks[this.sel]; tr.sound = (tr.sound + d + SOUNDS.length) % SOUNDS.length;
    this.msg(`P${this.sel + 1} ${SOUNDS[tr.sound].label}`, 900, SOUNDS[tr.sound].seg);
  }
  nextStyle(d = 1) {          // -1 = sem bateria
    const n = STYLES.length + 1, i = ((this.drums ? this.style + 1 : 0) + d + n) % n;
    if (i === 0) { this.drums = false; this.msg('SEM BATIDA', 900, 'bAt oFF'); return; }
    this.drums = true; this.style = i - 1; this.bpm = STYLES[this.style].bpm;
    if (this.ctx) this.tracks.forEach((_, j) => this.applyFx(j));
    this.msg(`BATIDA ${STYLES[this.style].label} ${this.bpm}`, 1000, STYLES[this.style].seg);
  }
  recTap() {
    if (this.recording) { this.finishRec(); return; }
    if (this.armed) { this.armed = false; this.recTrack = -1; this.msg('REC CANCELADO', 800, 'rEC --'); return; }
    this.recTrack = this.sel; this.armed = true;
    if (!this.playing) this.togglePlay(true);
    this.msg(`REC PISTA ${this.sel + 1}`, 900, `rEC P${this.sel + 1}`);
  }
  finishRec() {
    const i = this.recTrack, tr = this.tracks[i];
    this.recording = false; this.recTrack = -1;
    // acordes ainda segurados: fecham no fim da volta
    for (const h of this.held.values()) if (h.on != null) { const e = tr.ev[h.on]; if (e) e.len = Math.max(1, STEPS - h.on); h.on = null; }
    if (!tr.ev.some(Boolean)) { this.msg('NADA GRAVADO', 900, 'nAdA'); return; }
    const next = this.tracks.findIndex((t, j) => j !== i && !t.ev.some(Boolean));
    if (next >= 0) { this.sel = next; this.msg(`OK! AGORA A PISTA ${next + 1}`, 1300, `P${next + 1} Pront`); } else this.msg('PISTA GRAVADA', 900, 'oK');
  }
  togglePlay(force) {
    this.playing = force ?? !this.playing;
    if (this.playing) { this.step = 0; this.nextTime = this.ctx.currentTime + 0.06; this.arpI = 0; this.msg('PLAY', 600, 'PLAY'); }
    else { this.armed = this.recording = false; this.recTrack = -1; this.pos = 0; if (this.ctx) this.tracks.forEach((_, i) => this.applyFx(i)); this.msg('STOP', 600, 'StoP'); }
  }

  // ── knobs e joystick ──
  knobPress() {               // apertar o knob TEMPO troca o que ele gira
    this.start();
    this.knobMode = (this.knobMode + 1) % KNOB_MODES.length; this.knobAcc = 0;
    const m = KNOB_MODES[this.knobMode];
    this.msg(`KNOB = ${m.label}`, 1000, `Kn ${m.seg}`);
  }
  knobValue(id) {
    if (id === 'fx') return this.tracks[this.sel].amt;
    if (id === 'pista') return this.sel / (TRACKS - 1);
    const m = KNOB_MODES[this.knobMode].id;
    return m === 'vol' ? this.volume : m === 'som' ? this.tracks[this.sel].sound / (SOUNDS.length - 1) : m === 'style' ? (this.drums ? this.style + 1 : 0) / STYLES.length : this.tempo01();
  }
  turn(id, steps) {           // knobs sem fim (encoders): passos inteiros ou frações
    if (id === 'pista') {
      this.pistaAcc += steps;
      while (Math.abs(this.pistaAcc) >= 1) { const d = Math.sign(this.pistaAcc); this.pistaAcc -= d; this.selectTrack(Math.max(0, Math.min(TRACKS - 1, this.sel + d))); }
      return;
    }
    if (id === 'tempo') {
      const m = KNOB_MODES[this.knobMode].id;
      if (m === 'vol') { id = 'volume'; steps *= 2; }
      else if (m === 'som' || m === 'style') {
        this.knobAcc += steps * 0.34;
        while (Math.abs(this.knobAcc) >= 1) { const d = Math.sign(this.knobAcc); this.knobAcc -= d; m === 'som' ? this.nextSound(d) : this.nextStyle(d); }
        return;
      }
    }
    if (id === 'fx') this.setAmt(this.tracks[this.sel].amt + steps * 0.05);
    if (id === 'tempo') this.setBpm(this.bpm + steps);
    if (id === 'volume') this.setVolume(this.volume + steps * 0.04);
  }
  fxPress() {
    this.start();
    const tr = this.tracks[this.sel]; tr.fx = (tr.fx + 1) % FX.length; this.applyFx(this.sel);
    this.msg(`EFEITO ${FX[tr.fx].label}`, 900, `${FX[tr.fx].seg} ${String(Math.round(tr.amt * 99)).padStart(2)}`);
  }
  setAmt(v) {
    const tr = this.tracks[this.sel]; tr.amt = Math.max(0, Math.min(1, v));
    if (this.ctx) this.applyFx(this.sel);
    this.fxShow = performance.now() + 900;
  }
  setBpm(b) {
    this.bpm = Math.round(Math.max(60, Math.min(160, b)));
    if (this.ctx) this.tracks.forEach((_, i) => this.applyFx(i));
    this.msg(this.bpm + ' BPM', 700, `bPn ${this.bpm}`);
  }
  setTempo(v01) { this.setBpm(60 + Math.max(0, Math.min(1, v01)) * 100); }
  tempo01() { return (this.bpm - 60) / 100; }
  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.ctx) this.out.gain.setTargetAtTime(this.level(), this.ctx.currentTime, 0.03);
    this.msg(null, 700, `VoL ${String(Math.round(this.volume * 99)).padStart(2)}`);
  }
  setMood(x, y) {
    this.mood.x = Math.max(-1, Math.min(1, x)); this.mood.y = Math.max(-1, Math.min(1, y));
    if (this.ctx) this.tone.frequency.setTargetAtTime(this.cutoff(), this.ctx.currentTime, 0.05);
    const z = moodZone(this.mood.x, this.mood.y);
    if (z !== this.zone) { this.zone = z; this.revoice(); if (z !== 'center') this.msg(MOODS[z].label, 700, MOODS[z].short || 'triAd'); }
  }
  revoice() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    for (const [d, h] of this.held) {
      const c = this.chordOf(d); this.lastChord = c; h.chord = c;
      if (this.liveArp?.d === d) this.liveArp.chord = c;
      if (h.voices.length) { h.voices.forEach((x) => x.release(t, 0.08)); h.voices = this.voices(this.sel, c, t + 0.01, 0.6); }
      if (h.on != null && this.recording) { const e = this.tracks[this.recTrack].ev[h.on]; if (e) e.zone = this.zone; }
    }
  }
  joyClick() {
    this.start().then(() => {
      const tr = this.tracks[this.sel]; tr.arp = (tr.arp + 1) % ARP_MODES.length; this.arpI = 0;
      const m = ARP_MODES[tr.arp];
      this.msg(`P${this.sel + 1} ${m.label}`, 1000, m.seg);
    });
  }
  msg(text, ms = 1100, seg = null) {
    const until = performance.now() + ms;
    if (text) this.message = { text, until };
    if (seg) this.segMsg = { text: seg, until };
  }

  // ── música demo: uma faixa inteira em que as camadas entram aos poucos (cada passo = 1 volta de 2 compassos) ──
  playDemo() {
    this.start().then(() => {
      if (this.demo) { this.stopDemo(); return; }
      this.demoSaved = { tracks: JSON.parse(JSON.stringify(this.tracks)), bpm: this.bpm, drums: this.drums, style: this.style, keyRoot: this.keyRoot, sel: this.sel };
      const prog = [0, 4, 5, 3];                                    // I – V – vi – IV
      const ev = (zone, len = 8) => { const a = new Array(STEPS).fill(null); prog.forEach((d, i) => { a[i * 8] = { d, zone, len }; }); return a; };
      const T = (sound, fx, amt, arp, e) => ({ sound, fx, amt, arp, mute: true, ev: e });
      const S = (id) => SOUNDS.findIndex((x) => x.id === id), F = (id) => FX.findIndex((x) => x.id === id), A = (id) => ARP_MODES.findIndex((x) => x.id === id);
      this.tracks = [
        T(S('piano'), F('reverb'), 0.35, 0, ev('center')),
        T(S('bass'), F('pump'), 0.55, A('updown'), ev('center')),
        T(S('pad'), F('sweep'), 0.45, 0, ev('n')),
        T(S('bell'), F('eco'), 0.5, A('up'), ev('ne')),
      ];
      this.tracks[0].mute = false;
      this.keyRoot = 0; this.bpm = 112; this.style = STYLES.findIndex((s) => s.id === 'house'); this.drums = false; this.sel = 0;
      this.tracks.forEach((_, i) => this.applyFx(i));
      this.demo = { loop: 0 };
      this.togglePlay(true);
      this.msg('DEMO · PIANO', 1600);
    });
  }
  stopDemo() {
    const s = this.demoSaved; this.demo = null;
    this.togglePlay(false);
    if (s) { this.tracks = s.tracks; this.bpm = s.bpm; this.drums = s.drums; this.style = s.style; this.keyRoot = s.keyRoot; this.sel = s.sel; this.tracks.forEach((_, i) => this.applyFx(i)); }
    this.msg('FIM DA DEMO', 1200);
  }
  demoAt(n) {
    const tr = this.tracks, on = (i, txt) => { tr[i].mute = false; this.sel = i; this.applyFx(i); this.msg(txt, 1800); };
    const fx = (i, id, amt) => { tr[i].fx = FX.findIndex((x) => x.id === id); tr[i].amt = amt; this.applyFx(i); };
    switch (n) {
      case 1: this.drums = true; this.msg('+ BATIDA HOUSE', 1800); break;
      case 2: on(1, '+ BAIXO EM ARPEJO'); break;
      case 4: on(2, '+ PAD COM SWEEP'); break;
      case 5: on(3, '+ SINO COM ECO'); break;
      case 7: this.drums = false; fx(0, 'filtro', 0.75); this.msg('QUEBRA · FILTRO FECHANDO', 1800); break;
      case 8: this.drums = true; this.style = STYLES.findIndex((s) => s.id === 'techno'); this.bpm = 120; fx(0, 'reverb', 0.35); tr.forEach((_, i) => this.applyFx(i)); this.msg('VOLTA TUDO · TECHNO', 1800); break;
      case 10: fx(3, 'gate', 0.6); tr[1].sound = SOUNDS.findIndex((x) => x.id === 'acid'); this.sel = 1; this.msg('BAIXO ACID + GATE NO SINO', 1800); break;
      case 12: this.drums = false; tr[1].mute = true; tr[2].mute = true; this.applyFx(1); this.applyFx(2); this.msg('SAINDO…', 1800); break;
      case 13: this.stopDemo(); break;
      default:
    }
  }

  // ── relógio (agenda 120 ms à frente) ──
  schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    const dur = 60 / this.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const t = this.nextTime, s = this.step;
      this.tick(s, t + (s % 2 ? dur * (this.drums ? STYLES[this.style].swing : 0) : 0), dur);
      this.nextTime += dur; this.step = s + 1;
    }
  }
  at(t, fn) { setTimeout(fn, Math.max(0, (t - this.ctx.currentTime) * 1000)); }

  tick(s, t, dur) {
    if (this.playing) {
      const p = s % STEPS, i16 = s % 16;
      this.at(t, () => { this.pos = p; if (i16 % 4 === 0) this.beatAt = performance.now(); });
      if (p === 0 && this.demo) { this.demoAt(this.demo.loop++); if (!this.playing) return; }
      if (p === 0) {
        if (this.recording) this.at(t - 0.002, () => this.recording && this.finishRec());
        if (this.armed) {
          this.armed = false; this.recording = true; this.tracks[this.recTrack].ev.fill(null);
          for (const [d, h] of this.held) { h.on = 0; h.abs = s; this.tracks[this.recTrack].ev[0] = { d, zone: h.zone, len: 1 }; }
          this.at(t, () => this.msg(`GRAVANDO PISTA ${this.recTrack + 1}`, 900, `rEC P${this.recTrack + 1}`));
        }
      }
      // bateria
      if (this.drums) {
        const St = STYLES[this.style];
        if (St.kick?.[i16]) { this.kick(t); this.at(t, () => { this.kickAt = performance.now(); }); }
        if (St.snare?.[i16]) this.snare(t);
        if (St.clap?.[i16]) this.clap(t);
        if (St.rim?.[i16]) this.rim(t);
        if (St.hat?.[i16]) this.hat(t, St.id === 'bossa' ? (i16 % 2 ? 0.35 : 0.55) : St.open ? 1.2 : i16 % 4 === 0 ? 1 : 0.7, !!St.open);
        if (St.hc?.[i16]) this.hat(t, 0.4, false);
      }
      // efeitos no tempo: GATE pica o som a cada semicolcheia · PUMP abaixa o som a cada bumbo (sidechain)
      const kick = this.drums ? STYLES[this.style].kick[i16] : (i16 % 4 === 0 ? 1 : 0);
      this.tracks.forEach((tr, ti) => {
        const id = FX[tr.fx].id, b = this.buses[ti];
        if (id === 'gate') { const g = b.gate.gain, on = dur * (0.92 - 0.68 * tr.amt); g.cancelScheduledValues(t); g.setValueAtTime(1, t); g.setTargetAtTime(0.02, t + on, 0.006); }
        else if (id === 'pump' && kick) { const g = b.duck.gain; g.cancelScheduledValues(t); g.setValueAtTime(1 - 0.95 * tr.amt, t); g.linearRampToValueAtTime(1, t + dur * 3.4); }
      });
      // pistas gravadas
      this.tracks.forEach((tr, ti) => {
        if (tr.mute || (this.recording && ti === this.recTrack)) return;
        let on = -1;
        for (let k = 0; k < STEPS; k++) { const q = (p - k + STEPS) % STEPS, e = tr.ev[q]; if (e && k < e.len) { on = q; break; } if (e) break; }
        if (on < 0) return;
        const e = tr.ev[on], chord = buildChord(e.d, this.keyRoot, this.mode, e.zone), k = (p - on + STEPS) % STEPS;
        if (tr.arp) this.arpNote(ti, chord, k, t);
        else if (k === 0) { const v = this.voices(ti, chord, t, 0.82); v.forEach((x) => x.release(t + dur * e.len - 0.01)); }
        if (k === 0 && ti === this.sel) this.at(t, () => { this.lastChord = chord; });
        if (k === 0) this.at(t, () => { this.glow = 1; });
      });
    }
    // arpejo ao vivo (com ou sem PLAY)
    if (this.liveArp && this.held.has(this.liveArp.d)) {
      this.arpNote(this.liveArp.ti, this.liveArp.chord, this.arpI++, t);
      this.at(t, () => { this.glow = 1; });
    }
  }

  kick(t) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
    o.connect(g).connect(this.drumBus); o.start(t); o.stop(t + 0.4);
  }
  snare(t) {
    const ctx = this.ctx;
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800; bp.Q.value = 0.7;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.32, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    n.connect(bp).connect(g).connect(this.drumBus); n.start(t); n.stop(t + 0.2);
    const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(140, t + 0.08);
    const og = ctx.createGain(); og.gain.setValueAtTime(0.22, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(og).connect(this.drumBus); o.start(t); o.stop(t + 0.12);
  }
  clap(t) {
    const ctx = this.ctx;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 1.1;
    const g = ctx.createGain(); g.gain.setValueAtTime(0, t);
    [0, 0.011, 0.023].forEach((o) => { g.gain.setValueAtTime(0.42, t + o); g.gain.exponentialRampToValueAtTime(0.05, t + o + 0.01); });
    g.gain.setValueAtTime(0.3, t + 0.034); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    n.connect(bp).connect(g).connect(this.drumBus); n.start(t, Math.random()); n.stop(t + 0.25);
  }
  rim(t) {
    const ctx = this.ctx, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(1650, t);
    g.gain.setValueAtTime(0.16, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 700;
    o.connect(hp).connect(g).connect(this.drumBus); o.start(t); o.stop(t + 0.06);
  }
  hat(t, vel, open = false) {
    const ctx = this.ctx;
    const n = ctx.createBufferSource(); n.buffer = this.noise;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 7500;
    const g = ctx.createGain(); g.gain.setValueAtTime(0.09 * vel, t); g.gain.exponentialRampToValueAtTime(0.001, t + (open ? 0.22 : vel < 0.65 ? 0.14 : 0.045));
    n.connect(hp).connect(g).connect(this.drumBus); n.start(t, Math.random()); n.stop(t + 0.26);
  }

  // ── a cada quadro ──
  frame(dt) { this.glow = Math.max(0, this.glow - dt * 3); return this; }
  status() {
    const now = performance.now(), tr = this.tracks[this.sel];
    return {
      key: keyName(this.keyRoot, this.mode), keyRoot: NOTE[this.keyRoot], bpm: this.bpm, chord: this.lastChord,
      zone: this.zone, mood: MOODS[this.zone], sel: this.sel, track: tr, sound: SOUNDS[tr.sound], fx: FX[tr.fx], amt: tr.amt, arp: tr.arp > 0, arpShort: ARP_MODES[tr.arp].short, knobMode: KNOB_MODES[this.knobMode].id,
      tracks: this.tracks, drums: this.drums, style: STYLES[this.style], volume: this.volume,
      demo: !!this.demo, playing: this.playing, recording: this.recording, armed: this.armed, recTrack: this.recTrack, pos: this.pos,
      beat: Math.max(0, 1 - (now - this.beatAt) / 200), glow: this.glow, started: this.started, held: this.held.size > 0, pistaDown: !!this.hold.pista,
      fxShow: (this.fxShow || 0) > now,
      message: this.message && now < this.message.until ? this.message.text : null,
    };
  }
  wave(buf) { if (this.analyser) this.analyser.getFloatTimeDomainData(buf); else buf.fill(0); return buf; }
}

export const engine = new Engine();
export { NOTE };
