// Estúdio claro: bancada de travertino fosco, luz de janela suave, sombras macias de contato.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// travertino procedural: base creme, veios horizontais e poros alongados
function travertine(size = 1024, seed = 7) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#e7dccb'; ctx.fillRect(0, 0, size, size);
  // faixas sedimentares
  for (let y = 0; y < size; y += 2) {
    const v = Math.sin(y * 0.021) * 0.5 + Math.sin(y * 0.0071 + 1.7) * 0.8 + Math.sin(y * 0.053) * 0.25;
    ctx.fillStyle = v > 0 ? `rgba(255,250,240,${0.05 + v * 0.05})` : `rgba(150,120,90,${-v * 0.045})`;
    ctx.fillRect(0, y, size, 2);
  }
  // poros
  for (let i = 0; i < 2600; i++) {
    const x = rnd() * size, y = rnd() * size, w = 1 + rnd() * rnd() * 14, h = 0.6 + rnd() * 1.8;
    ctx.fillStyle = `rgba(${110 + rnd() * 30},${90 + rnd() * 20},${70 + rnd() * 15},${0.12 + rnd() * 0.28})`;
    ctx.beginPath(); ctx.ellipse(x, y, w, h, (rnd() - 0.5) * 0.15, 0, Math.PI * 2); ctx.fill();
  }
  // grão fino
  const img = ctx.getImageData(0, 0, size, size), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 10; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
  return c;
}

function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(40,30,20,0.55)'); g.addColorStop(0.55, 'rgba(40,30,20,0.18)'); g.addColorStop(1, 'rgba(40,30,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}

export function createStudio(container, { cam = [160, 230, 250], target = [0, 4, 6], floorY = -7 } = {}) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const bg = new THREE.Color(0xeee8de);
  scene.background = bg;
  scene.fog = new THREE.Fog(bg, 520, 1100);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(30, 1, 5, 3000);
  camera.position.set(...cam);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...target);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 120; controls.maxDistance = 700;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.enablePan = false;

  // luz de janela: quente, alta e de lado
  const sun = new THREE.DirectionalLight(0xfff2e2, 2.4);
  sun.position.set(-260, 420, 160);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -200, right: 200, top: 200, bottom: -200, near: 100, far: 1100 });
  sun.shadow.radius = 9; sun.shadow.blurSamples = 20; sun.shadow.bias = -0.0005;
  scene.add(sun);
  scene.add(new THREE.HemisphereLight(0xfffaf2, 0xcdbfa8, 0.55));
  const back = new THREE.DirectionalLight(0xe8f0ff, 0.5); back.position.set(240, 160, -260); scene.add(back);

  // bancada
  const tex = new THREE.CanvasTexture(travertine());
  tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3); tex.anisotropy = 8;
  const bump = new THREE.CanvasTexture(travertine(1024, 7)); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1400, 96), new THREE.MeshStandardMaterial({ map: tex, bumpMap: bump, bumpScale: 0.6, roughness: 0.82, metalness: 0 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY; floor.receiveShadow = true;
  scene.add(floor);
  // sombra de contato macia sob o aparelho
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(290, 210), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false, opacity: 0.55 }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = floorY + 0.05;
  scene.add(contact);

  let camAnim = null;
  const flyTo = (pos, tgt, dur = 900) => { camAnim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...tgt), start: performance.now(), dur }; };

  const frameCbs = [];
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  const resize = () => {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w < 640 ? 40 : 30; camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(container);
  resize();

  const clock = new THREE.Clock();
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible) return;
    if (camAnim) {
      const t = Math.min(1, (performance.now() - camAnim.start) / camAnim.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
      controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
      if (t >= 1) camAnim = null;
    }
    controls.update();
    for (const cb of frameCbs) cb(dt);
    renderer.render(scene, camera);
  })();

  return { renderer, scene, camera, controls, flyTo, onFrame: (cb) => frameCbs.push(cb) };
}
