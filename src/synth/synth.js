// FAÍSCA-01 no navegador: AudioContext a 22 050 Hz + worklet.
import workletUrl from './faisca-worklet.js?url';

export class Synth extends EventTarget {
  constructor() {
    super();
    this.ctx = null; this.node = null;
    this.state = {
      playing: false, rec: false, step: -1, sel: 0, bpm: 120, atrito: false, tempo: 0.45,
      steps: [[1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0], [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], [1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0]],
      voices: [0, 0, 0, 0], params: [0.9, 0.7, 0.5, 0.7].map((v) => ({ tom: 0.4, cor: 0.4, volume: v })), event: null, hits: [0, 0, 0, 0],
    };
    this.knobs = { tom: 0.4, cor: 0.4, volume: 0.9, tempo: 0.45 };
    this.flash = [0, 0, 0, 0];
    this.lastEvent = null;
  }

  // todo mundo espera a mesma inicialização (senão o "soltar" chega antes do "apertar")
  start() {
    if (!this.starting) this.starting = this.init();
    return this.starting.then(() => (this.ctx.state !== 'running' ? this.ctx.resume() : undefined));
  }
  async init() {
    let ctx;
    try { ctx = new AudioContext({ sampleRate: 22050, latencyHint: 'interactive' }); } catch { ctx = new AudioContext(); }
    this.ctx = ctx;
    await ctx.audioWorklet.addModule(workletUrl);
    this.node = new AudioWorkletNode(ctx, 'faisca-01', { numberOfInputs: 0, outputChannelCount: [2] });
    this.out = ctx.createGain(); this.out.gain.value = 0.9;
    this.node.connect(this.out).connect(ctx.destination);
    this.node.port.onmessage = (e) => this.onMsg(e.data);
    this.bootAt = performance.now();
  }

  send(m) { this.node?.port.postMessage(m); }

  onMsg(m) {
    if (m.type !== 'state') return;
    const prev = this.state;
    if (m.event && m.event.id !== prev.event?.id) this.lastEvent = { ...m.event, t: performance.now() };
    m.hits.forEach((h, i) => { if (h) this.flash[i] = 1; });
    this.state = m;
    if (m.sel !== prev.sel) this.syncKnobs();
    this.dispatchEvent(new CustomEvent('state', { detail: m }));
  }

  // ao trocar de som, os knobs mostram os valores dele
  syncKnobs() {
    const p = this.state.params[this.state.sel];
    for (const id of ['tom', 'cor', 'volume']) { this.knobs[id] = p[id]; this.dispatchEvent(new CustomEvent('knob', { detail: { id, v: p[id], sync: true } })); }
  }

  setKnob(id, v) {
    v = Math.max(0, Math.min(1, v));
    this.knobs[id] = v;
    this.send({ type: 'knob', id, v });
    this.dispatchEvent(new CustomEvent('knob', { detail: { id, v } }));
  }
  async pad(id, down) { await this.start(); this.send({ type: 'pad', id, down }); this.dispatchEvent(new CustomEvent('pad', { detail: { id, down } })); }
  tick(dt) { for (let i = 0; i < 4; i++) this.flash[i] = Math.max(0, this.flash[i] - dt * 6); }
}

export const synth = new Synth();
