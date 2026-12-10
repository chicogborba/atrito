// Peças do FAÍSCA-01 em escala real (1 unidade = 1 mm).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DIM, PITCH, BOX } from '../data/layout.js';

// ── materiais ────────────────────────────────────────────────
export const M = {
  // acrílico cristal: quase sem cor própria, só reflexo (senão fica leitoso)
  acrylic: new THREE.MeshPhysicalMaterial({
    color: 0x0c0e0e, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.2, depthWrite: false,
    clearcoat: 1, clearcoatRoughness: 0.03, specularIntensity: 1, envMapIntensity: 1.1, ior: 1.49, side: THREE.DoubleSide,
  }),
  pcbBlack: new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.55, metalness: 0.1 }),
  pcbBlue: new THREE.MeshStandardMaterial({ color: 0x173f96, roughness: 0.5, metalness: 0.1 }),
  pcbRed: new THREE.MeshStandardMaterial({ color: 0xa3141a, roughness: 0.5, metalness: 0.1 }),
  pcbPurple: new THREE.MeshStandardMaterial({ color: 0x3d1a6e, roughness: 0.5, metalness: 0.1 }),
  plasticBlack: new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: 0.6 }),
  gold: new THREE.MeshStandardMaterial({ color: 0xd9b45e, metalness: 1, roughness: 0.28 }),
  steel: new THREE.MeshStandardMaterial({ color: 0xc7cbd1, metalness: 1, roughness: 0.22 }),
  steelDark: new THREE.MeshStandardMaterial({ color: 0x8a8f96, metalness: 1, roughness: 0.35 }),
  brass: new THREE.MeshStandardMaterial({ color: 0xc9a352, metalness: 1, roughness: 0.3 }),
  pla: new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.72 }),
  plaBlack: new THREE.MeshStandardMaterial({ color: 0x1a1918, roughness: 0.7 }),
  knob: new THREE.MeshStandardMaterial({ color: 0xf2ece0, roughness: 0.78 }),
  keycap: new THREE.MeshStandardMaterial({ color: 0x1c1b1a, roughness: 0.55 }),
  stand: new THREE.MeshStandardMaterial({ color: 0xff5b1f, roughness: 0.6 }),
  red: new THREE.MeshStandardMaterial({ color: 0xff3b1f, roughness: 0.5, emissive: 0x330800 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x07090c, roughness: 0.08, metalness: 0.2, clearcoat: 1 }),
  cone: new THREE.MeshStandardMaterial({ color: 0x2a2a2c, roughness: 0.92 }),
  trimBlue: new THREE.MeshStandardMaterial({ color: 0x2c6bd6, roughness: 0.5 }),
  chip: new THREE.MeshStandardMaterial({ color: 0x1b1b1d, roughness: 0.45 }),
  resistor: new THREE.MeshStandardMaterial({ color: 0xd8c39a, roughness: 0.6 }),
  capSleeve: new THREE.MeshStandardMaterial({ color: 0x1d2a6e, roughness: 0.5, metalness: 0.15 }),
  wireLead: new THREE.MeshStandardMaterial({ color: 0xbfc3c8, metalness: 1, roughness: 0.3 }),
  rubber: new THREE.MeshStandardMaterial({ color: 0x222224, roughness: 0.95 }),
  stripPcb: new THREE.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.5 }),
  ledBody: new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.35 }),
};

export const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
const box = (w, h, d, mat, r = 0) => mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d), mat);
const cyl = (r, h, mat, seg = 32, rt = r) => mesh(new THREE.CylinderGeometry(rt, r, h, seg), mat);
// LED que brilha (o bloom pega emissive alto)
export const ledMat = (color) => new THREE.MeshStandardMaterial({ color: 0x222222, emissive: new THREE.Color(color), emissiveIntensity: 0, roughness: 0.3, toneMapped: false });

export function canvasTex(wmm, dmm, ppm, draw) {
  const c = document.createElement('canvas');
  c.width = Math.round(wmm * ppm); c.height = Math.round(dmm * ppm);
  const ctx = c.getContext('2d');
  draw(ctx, c.width, c.height, ppm);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.userData = { canvas: c, ctx };
  return t;
}

// ── chapa com furos redondos e retangulares ──────────────────
export function plate(holes, { w = BOX.w, d = BOX.d, t = BOX.t, r = BOX.radius } = {}) {
  const s = new THREE.Shape();
  const x0 = -w / 2, y0 = -d / 2;
  s.moveTo(x0 + r, y0);
  s.lineTo(x0 + w - r, y0); s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0);
  s.lineTo(x0 + w, y0 + d - r); s.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y0 + d); s.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI);
  for (const h of holes) {
    const p = new THREE.Path();
    if (h.rect) {
      const hw = h.w / 2, hd = h.d / 2, rr = Math.min(h.r || 0.01, hw, hd), cx = h.x, cy = -h.z;
      p.moveTo(cx - hw + rr, cy - hd);
      p.lineTo(cx + hw - rr, cy - hd); p.absarc(cx + hw - rr, cy - hd + rr, rr, -Math.PI / 2, 0);
      p.lineTo(cx + hw, cy + hd - rr); p.absarc(cx + hw - rr, cy + hd - rr, rr, 0, Math.PI / 2);
      p.lineTo(cx - hw + rr, cy + hd); p.absarc(cx - hw + rr, cy + hd - rr, rr, Math.PI / 2, Math.PI);
      p.lineTo(cx - hw, cy - hd + rr); p.absarc(cx - hw + rr, cy - hd + rr, rr, Math.PI, 1.5 * Math.PI);
    } else p.absarc(h.x, -h.z, h.d / 2, 0, Math.PI * 2, true);
    s.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2, curveSegments: 18 });
  geo.rotateX(-Math.PI / 2);
  const m = mesh(geo, M.acrylic, false);
  m.receiveShadow = false;
  // a borda do acrílico brilha levemente esverdeada, como vidro de verdade
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), new THREE.LineBasicMaterial({ color: 0x9fc9c0, transparent: true, opacity: 0.55 }));
  m.add(edges);
  return m;
}

// impressão/gravação na tampa (canvas transparente sobre a face de cima)
export function printLayer(w, d, ppm, draw) {
  const paint = (ctx, cw, ch, fn) => { ctx.clearRect(0, 0, cw, ch); ctx.save(); ctx.translate(cw / 2, ch / 2); ctx.scale(ppm, ppm); fn(ctx); ctx.restore(); };
  const tex = canvasTex(w, d, ppm, (ctx, cw, ch) => paint(ctx, cw, ch, draw));
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.8, metalness: 0, depthWrite: false, color: 0xffffff });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.userData.redraw = (fn) => { const { ctx, canvas } = tex.userData; paint(ctx, canvas.width, canvas.height, fn); tex.needsUpdate = true; };
  return m;
}

// ── header de pinos ──────────────────────────────────────────
export function header(n, { dir = 1, pinLen = 6 } = {}) {
  const g = new THREE.Group();
  const plastic = box(n * PITCH, 2.5, PITCH, M.plasticBlack); plastic.position.y = dir * 1.25; g.add(plastic);
  const pg = new THREE.BoxGeometry(0.64, pinLen + 2.5, 0.64);
  for (let i = 0; i < n; i++) { const p = mesh(pg, M.gold, false); p.position.set((i - (n - 1) / 2) * PITCH, dir * (2.5 + pinLen - (pinLen + 2.5) / 2), 0); g.add(p); }
  return g;
}

// ── ESP32 DevKit V1 (invertida: pinos pra cima). Eixo longo em X, USB em +X ──
export function esp32() {
  const g = new THREE.Group();
  const { l, w, pcb } = DIM.esp32;
  const tex = canvasTex(l, w, 16, (ctx, cw, ch, ppm) => {
    ctx.fillStyle = '#16171a'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(235,235,230,0.85)'; ctx.font = `600 ${ppm * 2.4}px "Space Mono", monospace`; ctx.textAlign = 'center';
    ctx.fillText('ESP32 DEVKIT V1', cw / 2, ch / 2 + ppm * 0.8);
    ctx.fillStyle = '#c9a85a';
    for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(cw / 2 + (i - 7) * PITCH * ppm, ch / 2 + s * 12.7 * ppm, ppm * 0.85, 0, Math.PI * 2); ctx.fill(); }
  });
  const side = M.pcbBlack;
  g.add(mesh(new THREE.BoxGeometry(l, pcb, w), [side, side, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 }), side, side, side]));
  const shield = box(18, 3.1, 16, M.steel, 0.3); shield.position.set(-l / 2 + 13.5, -pcb / 2 - 1.55, 0); g.add(shield);
  const usb = box(7.4, 3.2, 9, M.steel, 1.2); usb.position.set(l / 2 - 3.2, -pcb / 2 - 1.6, 0); g.add(usb);
  for (const s of [-1, 1]) { const h = header(15, { dir: 1 }); h.position.set(0, pcb / 2, s * 12.7); g.add(h); }
  return g;
}
export function cradle() {
  const g = new THREE.Group();
  const base = box(60, 4, 36, M.pla, 1.2); base.position.y = 2; g.add(base);
  for (const x of [-31, 31]) { const b = box(2, 7, 36, M.pla, 0.6); b.position.set(x, 3.5, 0); g.add(b); }
  return g;
}


// ── mini protoboard 170 pontos ───────────────────────────────
export function breadboard170() {
  const { w, d, h } = DIM.bb170;
  const tex = canvasTex(w, d, 14, (ctx, cw, ch, ppm) => {
    ctx.fillStyle = '#f4f3ee'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = '#dcdad2'; ctx.fillRect(0, ch / 2 - ppm * 1.2, cw, ppm * 2.4);
    for (let c = 0; c < 17; c++) for (let r = 0; r < 10; r++) {
      const off = r < 5 ? -(1.5 + (4 - r)) : 1.5 + (r - 5);
      ctx.fillStyle = '#2b2b2b'; ctx.fillRect(cw / 2 + (c - 8) * PITCH * ppm - ppm * 0.5, ch / 2 + off * PITCH * ppm - ppm * 0.5, ppm, ppm);
    }
  });
  const g = new THREE.Group();
  const m = mesh(new RoundedBoxGeometry(w, h, d, 2, 0.6), new THREE.MeshStandardMaterial({ color: 0xeeede8, roughness: 0.75 })); m.position.y = h / 2; g.add(m);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.6, d - 0.6), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
  top.rotation.x = -Math.PI / 2; top.position.y = h + 0.01; top.receiveShadow = true; g.add(top);
  return g;
}

// ── módulo potenciômetro pendurado na tampa (header em 90° pra trás) ──
// origem = centro do eixo na face de baixo da tampa
export function potModule() {
  const g = new THREE.Group();
  const P = DIM.pot;
  const pcb = box(P.pcbW, 1.6, P.pcbD, M.pcbBlack); pcb.position.set(0, -P.canH - 0.8, -1.5); g.add(pcb);
  const can = cyl(P.can / 2, P.canH, M.steel, 40); can.position.y = -P.canH / 2; g.add(can);
  const bush = cyl(P.bushing / 2, P.bushingH, M.brass, 24); bush.position.y = P.bushingH / 2; g.add(bush);
  const shaft = cyl(P.shaft / 2, P.shaftH, M.steel, 24); shaft.position.y = P.bushingH + P.shaftH / 2; g.add(shaft);
  const nut = mesh(new THREE.CylinderGeometry(5, 5, 2, 6), M.brass); nut.position.y = BOX.t + 1; g.add(nut);
  const h = header(3, { dir: 1, pinLen: 6 }); h.rotation.x = -Math.PI / 2; h.position.set(0, -P.canH - 1.6 - 1.3, -1.5 - P.pcbD / 2 + 1.3); g.add(h);
  return g;
}

// ── matriz de LED 32×8 (MAX7219, 4 em 1) colada EM CIMA da tampa ──
// origem = centro, na face de baixo da placa (sobre a fita dupla face). Pontos olhando pra cima.
export function matrixModule() {
  const g = new THREE.Group();
  const X = DIM.matrix;
  const pcb = box(X.w, X.pcb, X.d, M.pcbBlack); pcb.position.y = X.pcb / 2; g.add(pcb);
  const blocks = box(X.w - 0.4, X.led, X.d - 0.4, M.plasticBlack, 0.5); blocks.position.y = X.pcb + X.led / 2; g.add(blocks);
  for (let i = 1; i < 4; i++) { const seam = box(0.35, 0.1, X.d - 0.6, new THREE.MeshStandardMaterial({ color: 0x050505 })); seam.position.set(-X.w / 2 + i * 32, X.pcb + X.led + 0.02, 0); g.add(seam); }
  const tape = box(X.w - 6, 2, X.d - 6, new THREE.MeshStandardMaterial({ color: 0xe8e6df, roughness: 0.9 })); tape.position.y = -1; g.add(tape);
  const h = header(5, { dir: 1, pinLen: 6 }); h.rotation.set(0, Math.PI / 2, -Math.PI / 2); h.position.set(X.w / 2 + 1.3, X.pcb / 2, 0); g.add(h);
  const dotGeo = new THREE.CircleGeometry(1.5, 18); dotGeo.rotateX(-Math.PI / 2);
  const dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), 256);
  const m4 = new THREE.Matrix4();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 32; c++) {
    m4.makeTranslation(-62 + c * 4, X.pcb + X.led + 0.03, -14 + r * 4);
    dots.setMatrixAt(r * 32 + c, m4);
    dots.setColorAt(r * 32 + c, new THREE.Color(0x200604));
  }
  g.add(dots);
  g.userData.dots = dots;
  return g;
}

export function knob() {
  const g = new THREE.Group();
  const { d, h } = DIM.knob;
  const shape = new THREE.Shape();
  const N = 28;
  for (let i = 0; i <= N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, r = d / 2 - (i % 2 ? 0.45 : 0); if (i) shape.lineTo(Math.cos(a) * r, Math.sin(a) * r); else shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: h - 1.2, bevelEnabled: true, bevelThickness: 1.2, bevelSize: 0.9, bevelSegments: 4 });
  geo.rotateX(-Math.PI / 2);
  g.add(mesh(geo, M.knob));
  const dimple = mesh(new THREE.CylinderGeometry(6.6, 7, 0.6, 40), new THREE.MeshStandardMaterial({ color: 0xe2dbcd, roughness: 0.85 })); dimple.position.y = h - 0.05; g.add(dimple);
  const mark = cyl(1.1, 0.8, M.red, 16); mark.position.set(0, h + 0.2, d / 2 - 3); g.add(mark);
  return g;
}

// ── LM386 e falante ──────────────────────────────────────────
export function lm386() {
  const g = new THREE.Group();
  const { w, d, pcb } = DIM.lm386;
  const b = box(w, pcb, d, M.pcbBlue); b.position.y = pcb / 2; g.add(b);
  const chip = box(9.4, 3.3, 6.4, M.chip, 0.3); chip.position.set(2, pcb + 1.65, 0); g.add(chip);
  const trim = box(6.5, 4.5, 6.5, M.trimBlue, 0.6); trim.position.set(-9, pcb + 2.25, 0); g.add(trim);
  for (const [x, z, r, h] of [[11, -3.5, 2.5, 7], [11, 3.5, 2, 5]]) { const c = cyl(r, h, M.capSleeve, 20); c.position.set(x, pcb + h / 2, z); g.add(c); }
  const inH = header(3, { dir: 1 }); inH.rotation.y = Math.PI / 2; inH.position.set(-18.2, pcb, 0); g.add(inH);
  const outH = header(2, { dir: 1 }); outH.rotation.y = Math.PI / 2; outH.position.set(18.2, pcb, 0); g.add(outH);
  return g;
}
export function speaker() {
  const g = new THREE.Group();
  const R = DIM.speaker.d / 2;
  const magnet = cyl(11, 6, M.steelDark, 32); magnet.position.y = 3; g.add(magnet);
  const basket = mesh(new THREE.CylinderGeometry(R - 1, 12, 8, 48, 1, true), M.steel); basket.position.y = 9.5; g.add(basket);
  const rim = mesh(new THREE.TorusGeometry(R - 1.2, 1.2, 10, 64), M.steel); rim.rotation.x = Math.PI / 2; rim.position.y = 13.6; g.add(rim);
  const cone = mesh(new THREE.CylinderGeometry(R - 3, 9, 5, 64, 1, true), M.cone); cone.position.y = 11.5; g.add(cone);
  const cap = mesh(new THREE.SphereGeometry(8, 32, 12, 0, Math.PI * 2, 0, Math.PI / 4.5), M.plaBlack); cap.position.y = 3.5; g.add(cap);
  return g;
}
export function speakerCradle() {
  const g = new THREE.Group();
  const R = DIM.speaker.d / 2;
  const ring = mesh(new THREE.CylinderGeometry(R + 2.5, R + 2.5, 6, 64, 1, true), M.stand); ring.position.y = 3; g.add(ring);
  const lip = mesh(new THREE.RingGeometry(R + 0.4, R + 2.5, 64), M.stand); lip.rotation.x = -Math.PI / 2; lip.position.y = 6; g.add(lip);
  return g;
}
// ── parafusos, espaçadores, pés ──────────────────────────────
export function touchScrew() {
  const g = new THREE.Group();
  const T = DIM.screw;
  const head = mesh(new THREE.SphereGeometry(T.head / 2, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.steel);
  head.scale.y = T.headH / (T.head / 2); head.position.y = 3; g.add(head);
  const shank = cyl(1.5, T.len, M.steel, 16); shank.position.y = 3 - T.len / 2; g.add(shank);
  const nut = mesh(new THREE.CylinderGeometry(3.15, 3.15, 2.4, 6), M.steel); nut.position.y = -2.2; g.add(nut);
  return g;
}
export function standoff(h = BOX.standoff, r = 2.75, mat = M.brass) { const g = new THREE.Group(); const s = mesh(new THREE.CylinderGeometry(r, r, h, 6), mat); s.position.y = h / 2; g.add(s); return g; }
export function capScrew() { const g = new THREE.Group(); const h = cyl(2.75, 1.8, M.steel, 24); h.position.y = 0.9; g.add(h); return g; }
export function foot() { const f = cyl(5, BOX.footH, M.plaBlack, 24, 4.4); f.position.y = -BOX.footH / 2; return f; }

// ── componentes de protoboard ────────────────────────────────
const BAND = { black: '#111', brown: '#6b3a1e', red: '#c4221a', orange: '#e2731b', yellow: '#e9c21a', gold: '#c9a24a' };
export function resistor(a, b, bands) {
  const g = new THREE.Group();
  const span = a.distanceTo(b), lift = 3.2;
  const body = cyl(1.2, 6.3, M.resistor, 20); body.rotation.z = Math.PI / 2; body.position.y = lift; g.add(body);
  bands.forEach((col, i) => { const ring = cyl(1.26, 0.55, new THREE.MeshStandardMaterial({ color: BAND[col], roughness: 0.5 }), 20); ring.rotation.z = Math.PI / 2; ring.position.set(-2.2 + i * 1.25 + (i === 3 ? 0.6 : 0), lift, 0); g.add(ring); });
  for (const s of [-1, 1]) {
    const pts = [new THREE.Vector3(s * 3.4, lift, 0), new THREE.Vector3(s * span / 2, lift, 0), new THREE.Vector3(s * span / 2, lift - 1, 0), new THREE.Vector3(s * span / 2, -2, 0)];
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.05), 12, 0.3, 6), M.wireLead, false));
  }
  g.position.copy(a).lerp(b, 0.5);
  g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  return g;
}
export function capacitor(a, b) {
  const g = new THREE.Group();
  const lift = 2.5;
  const body = cyl(2.5, 11, M.capSleeve, 24); body.position.set(0, lift + 5.5, 0); g.add(body);
  const top = cyl(2.45, 0.3, M.steel, 24); top.position.y = lift + 11.05; g.add(top);
  const half = a.distanceTo(b) / 2;
  for (const s of [-1, 1]) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(s, lift, 0), new THREE.Vector3(s * half, lift - 1.2, 0), new THREE.Vector3(s * half, -2, 0)]), 10, 0.25, 6), M.wireLead, false));
  g.position.copy(a).lerp(b, 0.5);
  g.rotation.y = -Math.atan2(b.z - a.z, b.x - a.x);
  return g;
}

// ── jumper dupont ────────────────────────────────────────────
const housingGeo = new THREE.BoxGeometry(DIM.dupont.sq, DIM.dupont.housing, DIM.dupont.sq);
const pinGeo = new THREE.BoxGeometry(0.64, DIM.dupont.pin, 0.64);
export function dupontEnd(male) {
  const g = new THREE.Group();
  const h = mesh(housingGeo, M.plasticBlack, false); h.position.y = DIM.dupont.housing / 2; g.add(h);
  if (male) { const p = mesh(pinGeo, M.steel, false); p.position.y = -DIM.dupont.pin / 2; g.add(p); }
  return g;
}
