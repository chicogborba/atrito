const mk = () => new Proxy(function () {}, { get: (t, k) => (k === 'then' ? undefined : k === 'currentTime' ? 0 : k === 'sampleRate' ? 44100 : k === 'length' ? 8 : k === 'getChannelData' ? () => new Float32Array(64) : k === Symbol.toPrimitive ? () => 0 : mk()), apply: () => mk(), set: () => true, construct: () => mk() });
let ctxT = 0;
globalThis.AudioContext = class { constructor() { return new Proxy({ state: 'running', get currentTime() { return ctxT; }, sampleRate: 44100, destination: mk(), resume: async () => {}, createBuffer: () => ({ getChannelData: () => new Float32Array(64) }) }, { get: (t, k) => (k in t ? t[k] : (() => mk())) }); } };
globalThis.performance ??= { now: () => Date.now() };
const { engine, SOUNDS, FX, ARP_MODES, STYLES } = await import(new URL('../../src/audio/engine.js', import.meta.url).pathname);
await engine.start();
clearInterval(engine.timer);
const run = (n) => { for (let i = 0; i < n; i++) { ctxT += 0.03; engine.schedule(); } };
engine.togglePlay(true);
engine.playDemo(); await new Promise((r) => setTimeout(r, 10));
const seen = new Set();
for (let i = 0; i < 3000 && (engine.demo || i < 5); i++) { ctxT += 0.03; engine.schedule(); await new Promise((r) => setImmediate(r)); if (engine.message) seen.add(engine.message.text); }
console.log('demo terminou:', !engine.demo, '· tocando:', engine.playing, '· tempo ~', ctxT.toFixed(0), 's');
console.log([...seen].join(' | '));
