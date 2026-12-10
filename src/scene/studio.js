// Estúdio de fotografia de produto: fundo infinito (papel cinza-quente com curva), softbox grande em cima,
// réguas de luz nas laterais (dão os reflexos longos no alumínio e no acrílico), sombra macia e oclusão de contato.
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

// ── ambiente de reflexo: uma "sala" escura com painéis de luz (o que o metal e o acrílico refletem) ──
function lightformerEnv(renderer) {
  const env = new THREE.Scene();
  env.background = new THREE.Color(0x1a1a1c);
  const room = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 60), new THREE.MeshBasicMaterial({ color: 0x2a2a2c, side: THREE.BackSide }));
  room.position.y = 10; env.add(room);
  const panel = (w, h, pos, rot, intensity, color = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide }));
    m.position.set(...pos); m.rotation.set(...rot); env.add(m);
  };
  panel(22, 14, [0, 24, 0], [Math.PI / 2, 0, 0], 3.2);                    // softbox grande em cima
  panel(3, 26, [-26, 10, -4], [0, Math.PI / 2, 0], 4.0, 0xfff3e6);         // régua quente à esquerda
  panel(3, 26, [26, 10, 6], [0, -Math.PI / 2, 0], 2.6, 0xe9f0ff);          // régua fria à direita
  panel(30, 6, [0, 6, -28], [0, 0, 0], 1.4);                               // rebatedor atrás
  panel(40, 40, [0, -5, 0], [-Math.PI / 2, 0, 0], 0.55, 0xd8d2c8);         // chão claro (preenche por baixo)
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.02).texture;
  pm.dispose();
  return tex;
}

// papel do fundo infinito: cinza-quente com grão finíssimo e um leve gradiente
function paperTexture(size = 512) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return new THREE.CanvasTexture(c);
  const g = ctx.createLinearGradient(0, 0, 0, size); g.addColorStop(0, '#d7d3cc'); g.addColorStop(1, '#e4e0d9');
  ctx.fillStyle = g; ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size), d = img.data;
  let s = 11; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < d.length; i += 4) { const n = (rnd() - 0.5) * 6; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(6, 6);
  return t;
}

// fundo infinito: chão plano que sobe numa curva até virar parede
function sweep(floorY) {
  const R = 380, depth = 900, width = 2600, back = -520;
  const shape = [];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * (Math.PI / 2); shape.push(new THREE.Vector2(back + R - Math.sin(a) * R, floorY + R - Math.cos(a) * R)); }
  const pts = [new THREE.Vector2(depth, floorY), ...shape, new THREE.Vector2(back, floorY + 1400)];
  // perfil (z, y) varrido ao longo de x
  const geo = new THREE.BufferGeometry();
  const pos = [], uv = [], idx = [];
  const cols = 2, rows = pts.length;
  for (let j = 0; j < rows; j++) for (let i = 0; i <= cols; i++) {
    const x = -width / 2 + (i / cols) * width, p = pts[j];
    pos.push(x, p.y, p.x); uv.push(i / cols * 6, j / rows * 6);
  }
  for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  geo.setIndex(idx); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 0.96, metalness: 0, envMapIntensity: 0.35 }));
  m.receiveShadow = true;
  return m;
}

function softShadow() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
    g.addColorStop(0, 'rgba(30,26,22,0.6)'); g.addColorStop(0.5, 'rgba(30,26,22,0.22)'); g.addColorStop(1, 'rgba(30,26,22,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  }
  return new THREE.CanvasTexture(c);
}

export function createStudio(container, { cam = [160, 230, 250], target = [0, 4, 6], floorY = -7 } = {}) {
  const hi = innerWidth >= 900 && (navigator.hardwareConcurrency || 4) >= 4;      // qualidade alta no computador
  const renderer = new THREE.WebGLRenderer({ antialias: !hi, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, hi ? 1.6 : 1.4));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xdcd8d1);
  scene.environment = lightformerEnv(renderer);
  scene.environmentIntensity = 0.9;

  const camera = new THREE.PerspectiveCamera(28, 1, 5, 4000);
  camera.position.set(...cam);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...target);
  controls.enableDamping = true; controls.dampingFactor = 0.08;
  controls.minDistance = 120; controls.maxDistance = 700;
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.enablePan = false;

  // luz principal: softbox alto, um pouco à esquerda (sombra macia e longa)
  const key = new THREE.DirectionalLight(0xfff6ec, 2.1);
  key.position.set(-220, 460, 180);
  key.castShadow = true;
  key.shadow.mapSize.set(hi ? 2048 : 1024, hi ? 2048 : 1024);
  Object.assign(key.shadow.camera, { left: -170, right: 170, top: 140, bottom: -140, near: 200, far: 1000 });
  key.shadow.radius = 5; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xe6eeff, 0.9); rim.position.set(260, 180, -320); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc8bc, 0.35));

  const bg = sweep(floorY); scene.add(bg);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(300, 220), new THREE.MeshBasicMaterial({ map: softShadow(), transparent: true, depthWrite: false, opacity: 0.6 }));
  contact.rotation.x = -Math.PI / 2; contact.position.y = floorY + 0.06;
  scene.add(contact);

  // pós: oclusão de contato (GTAO) só no computador — escurece as frestas entre peças, como numa foto
  let composer = null, lookPass = null;
  if (hi) {
    Promise.all([
      import('three/examples/jsm/postprocessing/EffectComposer.js'),
      import('three/examples/jsm/postprocessing/RenderPass.js'),
      import('three/examples/jsm/postprocessing/GTAOPass.js'),
      import('three/examples/jsm/postprocessing/OutputPass.js'),
      import('three/examples/jsm/postprocessing/UnrealBloomPass.js'),
      import('three/examples/jsm/postprocessing/ShaderPass.js'),
    ]).then(([{ EffectComposer }, { RenderPass }, { GTAOPass }, { OutputPass }, { UnrealBloomPass }, { ShaderPass }]) => {
      const w = container.clientWidth || 800, h = container.clientHeight || 600;
      const rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4 });
      const c = new EffectComposer(renderer, rt);
      c.addPass(new RenderPass(scene, camera));
      const ao = new GTAOPass(scene, camera, w, h);
      ao.updateGtaoMaterial({ radius: 6, distanceExponent: 1.6, thickness: 4, scale: 1.1, samples: 12 });
      ao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 12 });
      ao.blendIntensity = 0.85;
      c.addPass(ao);
      // brilho só no que passa do branco: a tela OLED e os pontos de luz
      c.addPass(new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.5, 1.05));
      c.addPass(new OutputPass());
      // vinheta leve + grão finíssimo, como numa foto de estúdio
      const look = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
          float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)) + time) * 43758.5453); }
          void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 d = vUv - 0.5; float v = smoothstep(0.95, 0.25, length(d * vec2(1.0, 0.8)));
            c.rgb *= mix(0.84, 1.0, v); c.rgb += (h(vUv * 900.0) - 0.5) * 0.018; gl_FragColor = c; }`,
      });
      c.addPass(look);
      lookPass = look;
      composer = c;
      resize();
    }).catch((e) => console.warn('sem AO', e));
  }

  let camAnim = null;
  const flyTo = (pos, tgt, dur = 900) => { camAnim = { p0: camera.position.clone(), t0: controls.target.clone(), p1: new THREE.Vector3(...pos), t1: new THREE.Vector3(...tgt), start: performance.now(), dur }; };

  const frameCbs = [];
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(container);
  function resize() {
    const w = container.clientWidth, h = container.clientHeight;
    renderer.setSize(w, h, false);
    composer?.setSize(w, h);
    camera.aspect = w / h; camera.fov = w < 640 ? 38 : 28; camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  const clock = new THREE.Clock();
  let frame = 0;
  (function loop() {
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, clock.getDelta());
    if (!visible || document.hidden) return;
    if (camAnim) {
      const t = Math.min(1, (performance.now() - camAnim.start) / camAnim.dur);
      const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      camera.position.lerpVectors(camAnim.p0, camAnim.p1, e);
      controls.target.lerpVectors(camAnim.t0, camAnim.t1, e);
      if (t >= 1) camAnim = null;
    }
    controls.update();
    for (const cb of frameCbs) cb(dt);
    if (frame++ % 5 === 0) renderer.shadowMap.needsUpdate = true;
    if (lookPass) lookPass.uniforms.time.value = (frame % 60) * 0.37;
    if (composer) composer.render(); else renderer.render(scene, camera);
  })();

  return { renderer, scene, camera, controls, flyTo, onFrame: (cb) => frameCbs.push(cb) };
}
