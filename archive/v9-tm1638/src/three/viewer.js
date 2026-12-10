// Palco 3D compartilhado entre a loja e o manual. Bloom pros LEDs brilharem de verdade.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Device } from './device.js';
import * as P from './parts.js';
import { BOX, TOP_SURFACE } from '../data/layout.js';
import { synth } from '../synth/synth.js';

export function createViewer(container, { interactive = true, cam = [200, 300, 340], target = [0, 10, 10], theme = 'paper', ink = 'uv' } = {}) {
  const light = theme === 'paper';
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = light ? 0.78 : 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(light ? 0xefefed : 0x14110e);
  scene.background = bg;
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = light ? 1 : 0.55;

  const camera = new THREE.PerspectiveCamera(28, 1, 5, 4000);
  camera.position.set(...cam);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...target);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 90; controls.maxDistance = 1000;
  controls.maxPolarAngle = Math.PI * 0.49;

  // luz quente de abajur + preenchimento frio
  const key = new THREE.DirectionalLight(light ? 0xffffff : 0xffe2c2, light ? 2.2 : 2.0);
  key.position.set(-180, 340, 160);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -220, right: 220, top: 220, bottom: -220, near: 50, far: 900 });
  key.shadow.bias = -0.0004; key.shadow.radius = 4;
  scene.add(key);
  scene.add(new THREE.HemisphereLight(light ? 0xffffff : 0xffd9b0, light ? 0xd8d0c0 : 0x1a1410, light ? 0.7 : 0.5));
  const rim = new THREE.DirectionalLight(light ? 0xffffff : 0x8fb4ff, light ? 0.6 : 0.9); rim.position.set(240, 140, -220); scene.add(rim);

  const floorY = -BOX.t - BOX.footH;
  if (!light) {
    const desk = new THREE.Mesh(new THREE.CircleGeometry(1400, 64), new THREE.MeshStandardMaterial({ color: 0x1d1813, roughness: 0.9 }));
    desk.rotation.x = -Math.PI / 2; desk.position.y = floorY - 0.05; desk.receiveShadow = true; scene.add(desk);
  } else {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShadowMaterial({ opacity: 0.18 }));
    g.rotation.x = -Math.PI / 2; g.position.y = floorY; g.receiveShadow = true; scene.add(g);
  }

  const device = new Device({ ink });
  if (light) { P.M.acrylic.color.set(0xeef6f4); P.M.acrylic.opacity = 0.1; P.M.acrylic.envMapIntensity = 1.4; }
  scene.add(device.root);

  // bloom: só o que é bem brilhante (LEDs, displays, tela)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), light ? 0.5 : 0.6, 0.4, 1.0);
  if (!light) composer.addPass(bloom);   // no fundo claro o bloom vira névoa
  composer.addPass(new OutputPass());

  const dims = new THREE.Group(); dims.visible = false; scene.add(dims); buildDims(dims);

  // ── interação ──
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag = null;
  const pick = (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const h of ray.intersectObjects([device.top, device.base], true)) { if (!h.object.visible) continue; const c = h.object.userData.control; if (c) return c; }
    return null;
  };
  if (interactive) {
    const el = renderer.domElement;
    el.addEventListener('pointerdown', (ev) => {
      const c = pick(ev);
      if (!c) return;
      ev.preventDefault();
      controls.enabled = false;
      el.setPointerCapture(ev.pointerId);
      if (c.kind === 'knob') { drag = { knob: c.id, y: ev.clientY, x: ev.clientX, v: synth.knobs[c.id] }; synth.start(); }
      else if (c.kind === 'pad') { drag = c; synth.pad(c.id, true); }
    });
    el.addEventListener('pointermove', (ev) => {
      if (drag?.knob) { synth.setKnob(drag.knob, drag.v + ((drag.y - ev.clientY) + (ev.clientX - drag.x)) / 180); return; }
      el.style.cursor = pick(ev) ? 'pointer' : '';
    });
    const up = () => {
      if (drag?.kind === 'pad') synth.pad(drag.id, false);
      drag = null; controls.enabled = true;
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
  }
  synth.addEventListener('knob', (e) => device.setKnobVisual(e.detail.id, e.detail.v));
  synth.addEventListener('pad', (e) => device.pressPad(e.detail.id, e.detail.down));
  for (const [id, v] of Object.entries(synth.knobs)) device.setKnobVisual(id, v);

  let camAnim = null;
  const flyTo = (pos, tgt, dur = 900) => { camAnim = { p0: camera.position.clone(), t0v: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...tgt), start: performance.now(), dur }; };

  const clock = new THREE.Clock();
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false); composer.setSize(w, h);
    camera.aspect = w / h; camera.fov = w < 640 ? 40 : 28; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible) return;
    if (camAnim) {
      const t = Math.min(1, (performance.now() - camAnim.start) / camAnim.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
      controls.target.lerpVectors(camAnim.t0v, camAnim.t1, e);
      if (t >= 1) camAnim = null;
    }
    controls.update();
    synth.tick(dt);
    device.tick(dt);
    composer.render();
  }
  frame();

  return {
    renderer, scene, camera, controls, device, flyTo,
    setDims(on) { dims.visible = on; },
    setTopVisible(on) { device.setTopVisible(on); },
    jumpTo(pos, tgt) { camAnim = null; camera.position.set(...pos); controls.target.set(...tgt); controls.update(); },
    renderNow() { device.tick(0.016); composer.render(); },
    snapshot() { composer.render(); return renderer.domElement.toDataURL('image/png'); },
  };
}

function buildDims(g) {
  const mat = new THREE.LineBasicMaterial({ color: 0xff5b1f });
  const line = (a, b) => g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([a, b]), mat));
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const y0 = -BOX.t - BOX.footH, w = BOX.w / 2, d = BOX.d / 2, off = 14;
  line(V(-w, y0, d + off), V(w, y0, d + off));
  line(V(w + off, y0, -d), V(w + off, y0, d));
  line(V(w + off, y0, d + off), V(w + off, TOP_SURFACE, d + off));
  g.add(label(`${BOX.w} mm`, V(0, y0, d + off + 9)));
  g.add(label(`${BOX.d} mm`, V(w + off + 18, y0, 0)));
  g.add(label('42 mm', V(w + off + 14, TOP_SURFACE / 2, d + off)));
}
function label(text, pos) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ff5b1f'; ctx.font = '600 34px "Space Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 32);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
  s.scale.set(40, 10, 1); s.position.copy(pos);
  return s;
}
