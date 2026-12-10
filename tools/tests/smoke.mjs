// Teste de fumaça sem navegador: DOM e canvas falsos, só pra pegar erro de execução.
const P = new Proxy(function () {}, { get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' || k === 'height' ? 100 : P), apply: () => P, set: () => true });
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.attrs = {}; this.dataset = {}; this.style = { setProperty() {} }; this._cls = new Set(); this.width = 512; this.height = 256; this.textContent = ''; this._html = ''; }
  get classList() { const s = this._cls; return { add: (...c) => c.forEach((x) => s.add(x)), remove: (...c) => c.forEach((x) => s.delete(x)), toggle: (c, on) => { (on ?? !s.has(c)) ? s.add(c) : s.delete(c); }, contains: (c) => s.has(c) }; }
  set className(v) { this._cls = new Set(String(v).split(/\s+/).filter(Boolean)); }
  set innerHTML(v) { this._html = v; this.children = []; }
  get innerHTML() { return this._html; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'class') this.className = v; if (k.startsWith('data-')) this.dataset[k.slice(5).replace(/-(\w)/g, (_, c) => c.toUpperCase())] = String(v); }
  getAttribute(k) { return this.attrs[k]; }
  appendChild(c) { this.children.push(c); return c; }
  append(...c) { c.forEach((x) => this.children.push(x)); }
  insertAdjacentHTML() {}
  addEventListener() {}
  setPointerCapture() {}
  getContext() { return P; }
  getBoundingClientRect() { return { top: 0, left: 0, width: 100, height: 100, bottom: 100 }; }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || new El('x'); }
  querySelectorAll(sel) { const out = [], cls = sel.startsWith('.') ? sel.slice(1) : null; const walk = (e) => { for (const c of e.children) { if (cls && c._cls.has(cls)) out.push(c); walk(c); } }; walk(this); return out; }
}
globalThis.document = { createElement: (t) => new El(t), createElementNS: (_, t) => new El(t), fonts: { ready: Promise.resolve() }, querySelector: () => new El('x'), querySelectorAll: () => [] };
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
globalThis.ResizeObserver = class { observe() {} };
globalThis.performance ??= { now: () => Date.now() };
globalThis.requestAnimationFrame = () => 0;

const root = new URL('../../src/', import.meta.url).pathname;
const spec = await import(root + 'product/spec.js');
const bom = await import(root + 'product/bom.js');
console.log('cabos', spec.CABLES.length, '· jumpers', spec.JUMPERS_USED, '· furos tampa', spec.lidHoles().length, '· total R$', bom.TOTAL.toFixed(2));
for (const c of spec.CABLES) for (const w of c.wires) for (const e of [w.a, w.b]) if (e.t === 'board' && (Number.isNaN(e.x) || Number.isNaN(e.z))) throw new Error('NaN no cabo ' + c.n);
// pinos usados duas vezes?
const seen = new Map();
for (const c of spec.CABLES) for (const w of c.wires) if (w.b.t === 'board') { const k = w.b.x.toFixed(2) + ':' + w.b.z.toFixed(2); if (seen.has(k)) throw new Error(`pino repetido: cabo ${c.n} e ${seen.get(k)}`); seen.set(k, c.n); }
console.log('pinos da placa usados:', seen.size, '(sem repetição)');

const THREE = await import(new URL('../../node_modules/', import.meta.url).pathname + 'three/build/three.module.js');
const { Device } = await import(root + 'scene/device.js');
const dev = new Device(new THREE.Texture());
const { engine } = await import(root + 'audio/engine.js');
engine.setMood(0.7, 0.4); for (let i = 0; i < 5; i++) { engine.frame(0.016); dev.tick(0.016, engine); }
dev.setLift(60); for (let i = 0; i < 40; i++) dev.tick(0.03, engine);
dev.highlightStep(2); dev.highlightStep(0); dev.setLidVisible(false); dev.pulseJoy();
let meshes = 0, tris = 0, nan = 0;
dev.root.traverse((o) => { if (o.isMesh) { meshes++; const g = o.geometry; const pos = g.attributes.position; tris += (g.index ? g.index.count : pos.count) / 3 * (o.count || 1); for (let i = 0; i < pos.array.length; i += 97) if (Number.isNaN(pos.array[i])) nan++; } });
const bb = new THREE.Box3().setFromObject(dev.base);
console.log('3D ok · meshes', meshes, '· triângulos ~', Math.round(tris), '· NaN', nan, '· base', bb.min.toArray().map((v) => v.toFixed(1)).join(','), '→', bb.max.toArray().map((v) => v.toFixed(1)).join(','));
const { Oled } = await import(root + 'ui/oled.js');
const ol = new Oled(); ol.render(engine);
// simula: liga, grava 2 pistas, toca (só o estado — sem áudio)
engine.started = true; engine.playing = true; engine.pos = 9; engine.sel = 1;
engine.tracks[0].ev[0] = { d: 0, zone: 'center', len: 8 }; engine.tracks[0].ev[8] = { d: 4, zone: 'n', len: 8 }; engine.tracks[0].ev[16] = { d: 5, zone: 'center', len: 16 };
engine.tracks[1].ev[0] = { d: 0, zone: 'center', len: 2 }; engine.tracks[1].arp = 3; engine.tracks[2].mute = true; engine.tracks[2].ev[4] = { d: 3, zone: 'e', len: 4 };
engine.lastChord = { name: 'Am7', notes: [] };
ol.render(engine); const lit = ol.fb.reduce((a, b) => a + b, 0);
for (let i = 0; i < 5; i++) dev.tick(0.016, engine);
const { mountDiagram } = await import(root + 'wiring/diagram.js');
mountDiagram(new El('div'), { onStep() {} });
const { mountPanel } = await import(root + 'ui/panel.js');
const pan = mountPanel(new El('div'), {});
pan.frame(ol);
const bom2 = await import(root + 'product/bom.js');
console.log('tela, esquema e painel ok · pixels acesos', lit, '· peças', bom2.TOTAL.toFixed(2), '· custo por kit', bom2.COST.toFixed(2), '· preço', bom2.PRODUCT.price, '· lucro', bom2.PRODUCT.profit.toFixed(2), `(${((bom2.PRODUCT.profit / bom2.COST) * 100).toFixed(1)}%)`);
// imprime a tela em ASCII
let out = ''; for (let y = 0; y < 64; y += 2) { let row = ''; for (let x = 0; x < 128; x++) { const a = ol.fb[y * 128 + x], b = ol.fb[(y + 1) * 128 + x]; row += a && b ? '█' : a ? '▀' : b ? '▄' : ' '; } out += row + '\n'; } console.log(out);
