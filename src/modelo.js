// Página só do modelo 3D tocável.
import * as THREE from 'three';
import { engine } from './audio/engine.js';
import { Oled } from './ui/oled.js';
import { createStudio } from './scene/studio.js';
import { Device } from './scene/device.js';
import { BOX } from './product/spec.js';

const HOME = () => (innerWidth < 900 ? { cam: [0, 360, 300], tgt: [0, 6, 4] } : { cam: [-40, 230, 230], tgt: [0, 10, 2] });
const h = HOME();
const studio = createStudio(document.querySelector('#gl'), { cam: h.cam, target: h.tgt, floorY: -BOX.base - BOX.foot });
const oled = new Oled();
const cv = document.createElement('canvas'); cv.width = 512; cv.height = 256; const cx = cv.getContext('2d');
const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = THREE.NearestFilter;
const device = new Device(tex);
studio.scene.add(device.root);
const pressed = new Set();
let f = 0;
studio.onFrame((dt) => { engine.frame(dt); oled.render(engine); if ((f++ & 1) === 0) { oled.paint(cx, 512, 256, { glow: false }); tex.needsUpdate = true; } device.press = pressed; device.tick(dt, engine); });

// tocar clicando no 3D
const { camera, renderer, controls } = studio;
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
const pick = (ev) => {
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  for (const hit of ray.intersectObjects(device.root.children, true)) {
    const c = hit.object.userData.control; if (c) return c;
    if (hit.object === device.lid || hit.object === device.print) continue;
    if (hit.object.isMesh && !hit.object.material?.transparent) return null;
  }
  return null;
};
const press = (id, down) => { down ? pressed.add(id) : pressed.delete(id); if (id[0] === 'c' && id.length === 2) down ? engine.chordDown(+id[1]) : engine.chordUp(+id[1]); else down ? engine.keyDown(id) : engine.keyUp(id); };
let drag = null;
const el = renderer.domElement;
el.addEventListener('pointerdown', (ev) => {
  const c = pick(ev); if (!c) return;
  ev.preventDefault(); controls.enabled = false; el.setPointerCapture(ev.pointerId); engine.start();
  if (c.kind === 'key') { drag = c; press(c.id, true); }
  else if (c.kind === 'knob') { drag = { ...c, y: ev.clientY, x: ev.clientX, acc: 0 }; if (c.id === 'pista') engine.pistaDown(); }
  else if (c.kind === 'joy') drag = { ...c, x: ev.clientX, y: ev.clientY, moved: false };
});
el.addEventListener('pointermove', (ev) => {
  if (!drag) { el.style.cursor = pick(ev) ? 'pointer' : ''; return; }
  if (drag.kind === 'knob') { const d = (drag.y - ev.clientY) + (ev.clientX - drag.x); drag.y = ev.clientY; drag.x = ev.clientX; drag.acc += Math.abs(d); engine.turn(drag.id, d * (drag.id === 'tempo' ? 1 / 3 : drag.id === 'pista' ? 1 / 22 : 1 / 7)); }
  if (drag.kind === 'joy') { if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6) return; drag.moved = true; let x = (ev.clientX - drag.x) / 60, y = -(ev.clientY - drag.y) / 60; const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } engine.setMood(x, y); }
});
const up = () => {
  if (!drag) return;
  if (drag.kind === 'key') press(drag.id, false);
  if (drag.kind === 'knob' && drag.id === 'pista') { if (drag.acc < 5) engine.pistaUp(); else { clearTimeout(engine.hold.pista?.timer); delete engine.hold.pista; } }
  else if (drag.kind === 'knob' && drag.acc < 5) { drag.id === 'fx' ? engine.fxPress() : engine.knobPress(); }
  if (drag.kind === 'joy') { if (!drag.moved) { engine.joyClick(); device.pulseJoy(); } else engine.setMood(0, 0); }
  drag = null; controls.enabled = true;
};
el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);

const st = { explode: false, lid: true, top: false };
document.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
  const k = b.dataset.t; st[k] = !st[k]; const H = HOME();
  if (k === 'explode') { device.setLift(st.explode ? 60 : 0); studio.flyTo(st.explode ? [180, 240, 260] : H.cam, st.explode ? [0, 30, 4] : H.tgt); }
  if (k === 'lid') device.setLidVisible(st.lid);
  if (k === 'top') studio.flyTo(st.top ? [0, 420, 30] : H.cam, st.top ? [0, 0, 2] : H.tgt);
}));
document.querySelectorAll('[data-demo]').forEach((b) => b.addEventListener('click', () => engine.playDemo()));
const labels = [...document.querySelectorAll('[data-demo-label]')];
setInterval(() => { const t = engine.demo ? 'parar demo' : 'ouvir demo'; labels.forEach((e) => { e.textContent = t; }); }, 300);
