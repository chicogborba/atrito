// Exporta o FAÍSCA-01 do site pra GLB (com texturas), pra renderizar no Blender.
import { createCanvas, GlobalFonts, Canvas, ImageData, Image } from '@napi-rs/canvas';
import { writeFileSync } from 'node:fs';

const here = new URL('.', import.meta.url).pathname;
GlobalFonts.registerFromPath(here + 'fonts/SpaceMono-Bold.ttf.ttf', 'Space Mono');
GlobalFonts.registerFromPath(here + 'fonts/SpaceMono-Regular.ttf.ttf', 'Space Mono');
GlobalFonts.registerFromPath(here + 'fonts/Inter.ttf', 'Inter');
GlobalFonts.registerFromPath(here + 'fonts/Doto.ttf', 'Doto');
GlobalFonts.registerFromPath(here + 'fonts/InstrumentSerif-Italic.ttf.ttf', 'Instrument Serif');

// navegador mínimo: canvas de verdade, Blob, FileReader
globalThis.HTMLCanvasElement = Canvas; globalThis.ImageData = ImageData; globalThis.HTMLImageElement = Image;
Canvas.prototype.toBlob = function (cb, type = 'image/png') { cb(new Blob([this.toBuffer(type === 'image/jpeg' ? 'image/jpeg' : 'image/png')], { type })); };
globalThis.FileReader = class {
  readAsArrayBuffer(b) { b.arrayBuffer().then((ab) => { this.result = ab; this.onload?.({ target: this }); this.onloadend?.(); }); }
  readAsDataURL(b) { b.arrayBuffer().then((ab) => { this.result = `data:${b.type || 'application/octet-stream'};base64,${Buffer.from(ab).toString('base64')}`; this.onload?.({ target: this }); this.onloadend?.(); }); }
};
const toBlob = function (cb, type = 'image/png') { cb(new Blob([this.toBuffer(type === 'image/jpeg' ? 'image/jpeg' : 'image/png')], { type })); };
const mk = (w, h) => { const c = createCanvas(w, h); c.toBlob = toBlob; Object.defineProperty(c, 'data', { value: undefined, writable: true }); return c; };   // o canvas do napi tem .data(): o exportador o confundiria com DataTexture
globalThis.HTMLCanvasElement = Object.getPrototypeOf(mk(1, 1)).constructor;
globalThis.document = { createElement: (t) => (t === 'canvas' ? mk(300, 150) : {}), fonts: { ready: new Promise(() => {}) } };
globalThis.window = globalThis;

const root = new URL('../../', import.meta.url).pathname;   // raiz do projeto
const THREE = await import(root + 'node_modules/three/build/three.module.js');
const { GLTFExporter } = await import(root + 'node_modules/three/examples/jsm/exporters/GLTFExporter.js');
const { engine } = await import(root + 'src/audio/engine.js');
const { Oled } = await import(root + 'src/ui/oled.js');
const { Device } = await import(root + 'src/scene/device.js');

// a tela no meio de uma música: 3 pistas gravadas, agulha passando
engine.started = true; engine.playing = true; engine.pos = 11; engine.sel = 1;
const put = (t, list) => list.forEach(([s, d, len]) => { engine.tracks[t].ev[s] = { d, zone: 'center', len }; });
put(0, [[0, 0, 8], [8, 4, 8], [16, 5, 8], [24, 3, 8]]); put(1, [[0, 0, 16], [16, 5, 16]]); put(2, [[4, 3, 4], [20, 4, 6]]);
engine.tracks[1].arp = 3;
engine.lastChord = { name: 'Am7', notes: [] };
const ol = new Oled(); ol.render(engine);
const scr = mk(512, 256); ol.paint(scr.getContext('2d'), 512, 256, { glow: false });
const oledTex = new THREE.CanvasTexture(scr); oledTex.colorSpace = THREE.SRGBColorSpace;

const dev = new Device(oledTex);
dev.tick(0.016, engine);
dev.lid.name = 'TAMPA'; dev.print.name = 'IMPRESSAO'; dev.base.children[0].name = 'BASE';
dev.root.traverse((o) => { if (o.isMesh && o.material?.map === oledTex) o.name = 'OLED_TELA'; });
dev.root.updateMatrixWorld(true);
// o three usa mm; o Blender, metros: escala 1/1000
const out = new THREE.Group(); out.add(dev.root); out.scale.setScalar(0.001);
const glb = await new GLTFExporter().parseAsync(out, { binary: true, onlyVisible: true, maxTextureSize: 4096 });
writeFileSync(here + 'faisca.glb', Buffer.from(glb));
console.log('ok · faisca.glb', (glb.byteLength / 1e6).toFixed(1), 'MB');
process.exit(0);
