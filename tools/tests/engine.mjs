const mk = () => new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : k === 'currentTime' ? 0 : k === 'sampleRate' ? 44100 : k === 'length' ? 8 : k === 'getChannelData' ? () => new Float32Array(64) : k === Symbol.toPrimitive ? () => 0 : mk()), apply: () => mk(), set: () => true, construct: () => mk() });
let ctxT = 0;
globalThis.AudioContext = class { constructor() { return new Proxy({ state: 'running', get currentTime() { return ctxT; }, sampleRate: 44100, destination: mk(), resume: async () => {}, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }) }, { get: (t, k) => (k in t ? t[k] : (() => mk())) }); } };
globalThis.performance ??= { now: () => Date.now() };
const { engine, SOUNDS, FX, ARP_MODES, STYLES } = await import(new URL('../../src/audio/engine.js', import.meta.url).pathname);
await engine.start();
clearInterval(engine.timer);
const run = (n) => { for (let i = 0; i < n; i++) { ctxT += 0.03; engine.schedule(); } };
engine.togglePlay(true);
let calls = 0;
// grava na pista 1 com cada som e cada arp, com cada efeito
for (let ti = 0; ti < 4; ti++) {
  engine.tracks[ti].ev[0] = { d: 0, zone: 'center', len: 8 }; engine.tracks[ti].ev[8] = { d: 4, zone: 'n', len: 8 }; engine.tracks[ti].ev[16] = { d: 5, zone: 'e', len: 16 };
}
for (let snd = 0; snd < SOUNDS.length; snd++) for (let arp = 0; arp < ARP_MODES.length; arp++) {
  engine.tracks.forEach((t, ti) => { t.sound = (snd + ti) % SOUNDS.length; t.arp = arp; t.fx = (snd * 3 + arp + ti) % FX.length; engine.applyFx(ti); });
  run(60); calls++;
}
for (const st of STYLES.keys()) { engine.style = st; run(40); }
engine.tracks.forEach((t, ti) => { t.arp = 0; FX.forEach((_, f) => { t.fx = f; engine.applyFx(ti); engine.setAmt(Math.random()); run(5); }); });
// ao vivo: acorde segurado com arpejo
engine.tracks[0].arp = 4; engine.chordDown(2); await new Promise((r) => setTimeout(r, 5)); run(30); engine.chordUp(2);
engine.joyClick();
for (let m = 0; m < 5; m++) { engine.knobPress(); engine.turn('tempo', 3); engine.turn('tempo', -4); engine.turn('tempo', 7); }
engine.turn('pista', 2); engine.turn('pista', -1); engine.turn('pista', -5); engine.pistaDown(); engine.pistaUp(); engine.selectTrack(2); engine.fxPress(); engine.toggleDrums(); engine.toggleDrums(); engine.keyDown('play'); engine.keyUp('play'); engine.keyDown('rec'); engine.keyUp('rec'); run(20);
console.log('ok · combinações', calls, '· bpm', engine.bpm, '· vol', engine.volume.toFixed(2), '· knob', engine.status().knobMode, '· sel', engine.sel, '· arp', ARP_MODES[engine.tracks[engine.sel].arp].id);
