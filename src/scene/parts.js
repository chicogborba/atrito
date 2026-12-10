// Peças do FAÍSCA-01 v9 em escala real (1 unidade = 1 mm), modeladas a partir das fichas das lojas.
// Origem de cada peça: centro, na face de baixo da placa (y = 0), salvo quando dito.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { DIM, PITCH, BOX, ESP_L, ESP_R, NOTCH, BOARD, BTN_PINS, ENC_PINS, LM_PINS } from '../product/spec.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
export const M = {
  // acrílico fumê 3 mm: dá pra ver o circuito, mas escuro — e as legendas brancas saltam
  acrylic: new THREE.MeshPhysicalMaterial({
    color: 0xffffff, metalness: 0, roughness: 0.16, transmission: 1, thickness: 3, ior: 1.49,
    attenuationColor: new THREE.Color(0x4a4d53), attenuationDistance: 9, specularIntensity: 0.8, envMapIntensity: 1.0,   // fumê acetinado: fosco de leve, ainda dá pra ver tudo
  }),
  acrylicBlack: new THREE.MeshPhysicalMaterial({ color: 0x0a0a0b, roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 }),
  pla: std({ color: 0xf0ece4, roughness: 0.84 }),
  plaShade: std({ color: 0xe6e1d6, roughness: 0.88 }),
  pcbBlack: std({ color: 0x141518, roughness: 0.5, metalness: 0.1 }),
  plastic: std({ color: 0x131315, roughness: 0.55 }),
  gold: std({ color: 0xdcb65f, metalness: 1, roughness: 0.26 }),
  tin: std({ color: 0xd4d8dd, metalness: 1, roughness: 0.32 }),
  steel: std({ color: 0xc9cdd3, metalness: 1, roughness: 0.24 }),
  steelDark: std({ color: 0x8a8f96, metalness: 1, roughness: 0.36 }),
  brass: new THREE.MeshPhysicalMaterial({ color: 0xd6b26a, metalness: 1, roughness: 0.28, clearcoat: 0.2 }),
  alu: std({ color: 0xdadde0, metalness: 1, roughness: 0.32 }),
  chip: std({ color: 0x1a1a1c, roughness: 0.42 }),
  glass: new THREE.MeshPhysicalMaterial({ color: 0x050607, roughness: 0.08, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 }),
  cone: std({ color: 0x232325, roughness: 0.95 }),
  rubber: std({ color: 0x1f1f21, roughness: 0.92 }),
  terminal: std({ color: 0x2f8a5d, roughness: 0.5 }),
  ledBody: std({ color: 0xf5f4ef, roughness: 0.35 }),
  amber: std({ color: 0xc98a2a, roughness: 0.45, metalness: 0.2 }),
  jumperBlue: std({ color: 0x2457c5, roughness: 0.45 }),
};
// alumínio escovado: listras finas numa direção (mapa de aspereza) + anisotropia
function brushedLines(size = 512, seed = 3) {
  let r = seed; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const c = document.createElement('canvas'); c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return c;
  ctx.fillStyle = '#8a8a8a'; ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 2600; i++) {
    const y = rnd() * size, l = 40 + rnd() * size, x = rnd() * size, v = 110 + rnd() * 70;
    ctx.fillStyle = `rgba(${v},${v},${v},${0.08 + rnd() * 0.16})`; ctx.fillRect(x, y, l, 0.6 + rnd());
  }
  return c;
}
export const aluMaterial = (() => {
  let m;
  return () => {
    if (m) return m;
    const t = new THREE.CanvasTexture(brushedLines()); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 90, 1 / 90);
    m = new THREE.MeshPhysicalMaterial({ color: 0xc9ccd1, metalness: 1, roughness: 0.42, roughnessMap: t, anisotropy: 0.75, anisotropyRotation: 0, envMapIntensity: 1.1 });
    return m;
  };
})();
export const CAP = {
  black: std({ color: 0x18181a, roughness: 0.38 }),
  white: new THREE.MeshPhysicalMaterial({ color: 0xf3f2ee, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5, sheen: 0.2 }),
};
const plaBlack = std({ color: 0x1b1b1d, roughness: 0.78 });
const markWhite = std({ color: 0xf2f0ea, roughness: 0.5 });

export const mesh = (geo, mat, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; return m; };
export const box = (w, h, d, mat, r = 0) => mesh(r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d), mat);
export const cyl = (r, h, mat, seg = 32, rt = r) => mesh(new THREE.CylinderGeometry(rt, r, h, seg), mat);
export const ledMat = () => new THREE.MeshStandardMaterial({ color: 0x1a1a1a, emissive: new THREE.Color(0xffffff), emissiveIntensity: 0, roughness: 0.3, toneMapped: false });

export function canvasTex(w, h, ppm, draw) {
  const c = document.createElement('canvas'); c.width = Math.round(w * ppm); c.height = Math.round(h * ppm);
  const ctx = c.getContext('2d');
  draw(ctx, c.width, c.height, ppm);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  t.userData = { canvas: c, ctx };
  return t;
}

// ── placa de circuito com serigrafia desenhada em mm, origem no centro ──
// k.X(x), k.Z(z) convertem mm → px · k.S(v) escala tamanhos
const SILK = 'rgba(244,244,238,0.92)';
function pcbTex(w, d, ppm, color, draw) {
  return canvasTex(w, d, ppm, (ctx, cw, ch, p) => {
    ctx.fillStyle = color; ctx.fillRect(0, 0, cw, ch);
    const g = ctx.createLinearGradient(0, 0, cw, ch); g.addColorStop(0, 'rgba(255,255,255,0.04)'); g.addColorStop(1, 'rgba(0,0,0,0.06)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    // trilhas de cobre por baixo da máscara (levemente mais claras), vias e um grão fino
    let r = Math.round(w * 131 + d * 71); const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
    ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (let i = 0; i < Math.round(w * d / 90); i++) {
      let x = rnd() * cw, y = rnd() * ch; ctx.lineWidth = p * (0.18 + rnd() * 0.3); ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 3; k++) { const L = p * (2 + rnd() * 9); if (rnd() < 0.5) x += (rnd() < 0.5 ? -L : L); else y += (rnd() < 0.5 ? -L : L); if (rnd() < 0.4) { x += L * 0.5; y += L * 0.5; } ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.fillStyle = 'rgba(214,180,98,0.55)'; ctx.beginPath(); ctx.arc(x, y, p * 0.32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.beginPath(); ctx.arc(x, y, p * 0.14, 0, Math.PI * 2); ctx.fill();
    }
    const img = ctx.getImageData?.(0, 0, cw, ch);
    if (img?.data) { const dd = img.data; for (let i = 0; i < dd.length; i += 4) { const n = (rnd() - 0.5) * 7; dd[i] += n; dd[i + 1] += n; dd[i + 2] += n; } ctx.putImageData(img, 0, 0); }
    const k = { ctx, p, X: (x) => (x + w / 2) * p, Z: (z) => (z + d / 2) * p, S: (v) => v * p };
    draw?.(k);
  });
}
const pad = (k, x, z, r = 0.85, hole = 0.45, sq = false) => {
  const { ctx } = k;
  ctx.fillStyle = '#d9b562';
  if (sq) ctx.fillRect(k.X(x - r), k.Z(z - r), k.S(r * 2), k.S(r * 2));
  else { ctx.beginPath(); ctx.arc(k.X(x), k.Z(z), k.S(r), 0, Math.PI * 2); ctx.fill(); }
  if (hole) { ctx.fillStyle = '#0c0c0c'; ctx.beginPath(); ctx.arc(k.X(x), k.Z(z), k.S(hole), 0, Math.PI * 2); ctx.fill(); }
};
const silk = (k, txt, x, z, size, { align = 'center', rot = 0, color = SILK, weight = 700 } = {}) => {
  const { ctx } = k;
  ctx.save(); ctx.translate(k.X(x), k.Z(z)); ctx.rotate(rot);
  ctx.fillStyle = color; ctx.font = `${weight} ${k.S(size)}px "Space Mono", ui-monospace, monospace`;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillText(txt, 0, 0);
  ctx.restore();
};
const silkRect = (k, x, z, w, d, lw = 0.15) => { k.ctx.strokeStyle = SILK; k.ctx.lineWidth = k.S(lw); k.ctx.strokeRect(k.X(x - w / 2), k.Z(z - d / 2), k.S(w), k.S(d)); };
const mountHole = (k, x, z, r = 1.6) => { pad(k, x, z, r + 0.9, r); };

function pcb(w, d, t, color, hex, draw, ppm = 16) {
  const tex = pcbTex(w, d, ppm, color, draw);
  const side = std({ color: hex, roughness: 0.55, metalness: 0.1 });
  const top = new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.5, metalness: 0.05, clearcoat: 0.55, clearcoatRoughness: 0.35, bumpMap: tex, bumpScale: 0.25 });
  const m = mesh(new THREE.BoxGeometry(w, t, d), [side, side, top, side, side, side]);
  m.position.y = t / 2;
  return m;
}

// ── barras de pinos ──
const pinGeo = new THREE.BoxGeometry(0.64, 1, 0.64);
function pins(list, mat = M.gold) {
  // list: [[x, y0, y1, z]] pinos verticais
  const im = new THREE.InstancedMesh(pinGeo, mat, list.length);
  const m4 = new THREE.Matrix4();
  list.forEach(([x, y0, y1, z], i) => { m4.makeScale(1, Math.abs(y1 - y0), 1); m4.setPosition(x, (y0 + y1) / 2, z); im.setMatrixAt(i, m4); });
  im.castShadow = true; im.receiveShadow = true;
  return im;
}
// barra macho reta: n pinos ao longo de x (ou z), plástico de 2,5 mm a partir de y0, pino `len` além do plástico
export function maleHeader(n, { up = true, len = 6, y0 = 0, axis = 'x' } = {}) {
  const g = new THREE.Group();
  const L = n * PITCH;
  const pl = box(axis === 'x' ? L : 2.5, 2.5, axis === 'x' ? 2.5 : L, M.plastic, 0.25);
  pl.position.y = y0 + (up ? 1.25 : -1.25); g.add(pl);
  const list = [];
  for (let i = 0; i < n; i++) {
    const o = (i - (n - 1) / 2) * PITCH;
    const [x, z] = axis === 'x' ? [o, 0] : [0, o];
    list.push(up ? [x, y0 - 0.5, y0 + 2.5 + len, z] : [x, y0 + 2.2, y0 - 2.5 - len, z]);
  }
  g.add(pins(list));
  return g;
}
// barra fêmea (soquete) de 15 ao longo de z, com os furinhos desenhados no topo
const sockTop = (() => {
  let t;
  return () => {
    if (t) return t;
    t = canvasTex(2.54, 2.54 * 15, 24, (ctx, cw, ch, p) => {
      ctx.fillStyle = '#18181a'; ctx.fillRect(0, 0, cw, ch);
      for (let i = 0; i < 15; i++) { ctx.fillStyle = '#050505'; ctx.fillRect(cw / 2 - p * 0.55, (i + 0.5) * 2.54 * p - p * 0.55, p * 1.1, p * 1.1); }
    });
    return t;
  };
})();
function femaleSocket15(h) {
  const side = std({ color: 0x17171a, roughness: 0.55 });
  const top = std({ map: sockTop(), roughness: 0.5 });
  return mesh(new THREE.BoxGeometry(2.54, h, 2.54 * 15), [side, side, top, side, side, side]);
}

// ── placa de expansão do ESP32 (G · V · S) ──
export function expansionBoard() {
  const g = new THREE.Group();
  const E = DIM.exp, w = E.w, l = E.l, t = E.pcb;
  const rowZ = (i) => E.sockShift + (7 - i) * PITCH;   // i = 0 no lado da antena (+z)
  g.add(pcb(w, l, t, '#16171a', 0x16171a, (k) => {
    silkRect(k, 0, E.sockShift + 3, 29, 56, 0.18);
    silk(k, 'ESP32 · 30P', 0, l / 2 - 13.5, 1.6);
    silk(k, 'EXPANSION BOARD', 0, l / 2 - 11.4, 1.0, { weight: 400 });
    for (const sx of [-1, 1]) {
      const list = sx > 0 ? ESP_L : ESP_R;
      for (const [c, x] of [['S', E.s], ['V', E.v], ['G', E.g]]) silk(k, c, sx * x, rowZ(15) - 0.4, 1.1);
      for (let i = 0; i < 15; i++) {
        for (const x of [E.s, E.v, E.g]) pad(k, sx * x, rowZ(i), 0.82, 0.42, x === E.g);
        pad(k, sx * 12.7, rowZ(i), 0.82, 0.42);
        silk(k, list[i].replace(/^D(?=\d)/, ''), sx * 15.25, rowZ(i), 0.9, { weight: 400 });
      }
    }
    silk(k, '5V  5V  G  3V3', 0, l / 2 - 7.6, 0.95, { weight: 400 });
    silk(k, '3V3 · 5V', -12.5, l / 2 - 1.9, 0.95, { weight: 400 });
    silk(k, 'DC 6.5–16V', 14, l / 2 - 15, 0.95, { weight: 400 });
    for (const [x, z] of [[-w / 2 + 3.5, -l / 2 + 3.5], [w / 2 - 3.5, -l / 2 + 3.5], [-w / 2 + 3.5, l / 2 - 3.5], [w / 2 - 3.5, l / 2 - 3.5]]) mountHole(k, x, z);
  }, 14));
  // soquetes do ESP32
  for (const sx of [-1, 1]) { const s = femaleSocket15(E.sock); s.position.set(sx * 12.7, t + E.sock / 2, E.sockShift); g.add(s); }
  // trincas G V S: 3 tiras de plástico por lado + 90 pinos
  const list = [];
  for (const sx of [-1, 1]) for (const x of [E.s, E.v, E.g]) {
    const strip = box(2.5, 2.5, 2.54 * 15, M.plastic, 0.2); strip.position.set(sx * x, t + 1.25, E.sockShift); g.add(strip);
    for (let i = 0; i < 15; i++) list.push([sx * x, t - 0.5, t + 2.5 + 6, rowZ(i)]);
  }
  for (let i = 0; i < 4; i++) list.push([(i - 1.5) * PITCH, t - 0.5, t + 2.5 + 6, l / 2 - 5]);
  g.add(pins(list));
  const pw = box(4 * PITCH, 2.5, 2.5, M.plastic, 0.2); pw.position.set(0, t + 1.25, l / 2 - 5); g.add(pw);
  // jumper 3V3/5V (capinha azul na posição 3V3)
  const jp = box(3 * PITCH, 2.5, 2.5, M.plastic, 0.2); jp.position.set(-12.5, t + 1.25, l / 2 - 4.4); g.add(jp);
  g.add(pins([[-12.5 - PITCH, t, t + 8, l / 2 - 4.4], [-12.5, t, t + 8, l / 2 - 4.4], [-12.5 + PITCH, t, t + 8, l / 2 - 4.4]]));
  const cap = box(5.1, 6, 2.6, M.jumperBlue, 0.4); cap.position.set(-12.5 - PITCH / 2, t + 2.5 + 3.2, l / 2 - 4.4); g.add(cap);
  // P4, regulador, capacitores, LED
  const dc = box(9, 11, 13.5, M.plastic, 0.8); dc.position.set(14, t + 5.5, l / 2 - 6.6); g.add(dc);
  const dcHole = cyl(3.1, 0.5, M.chip, 24); dcHole.rotation.x = Math.PI / 2; dcHole.position.set(14, t + 6, l / 2 + 0.2); g.add(dcHole);
  const reg = box(6.5, 1.7, 3.5, M.chip, 0.15); reg.position.set(2.5, t + 0.85, l / 2 - 13.5); g.add(reg);
  const tab = box(3, 0.4, 2.2, M.tin); tab.position.set(2.5, t + 0.2, l / 2 - 11.2); g.add(tab);
  const capMat = std({ color: 0x1d1d22, roughness: 0.35, metalness: 0.4 });
  for (const [x, z] of [[-6, l / 2 - 14], [8.5, l / 2 - 16.5]]) {
    const c = cyl(2.5, 5.4, capMat, 24); c.position.set(x, t + 2.7, z); g.add(c);
    const top = cyl(2.35, 0.2, M.steel, 24); top.position.set(x, t + 5.45, z); g.add(top);
  }
  const led = box(1.6, 0.6, 0.8, std({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.2, toneMapped: false })); led.position.set(-3, t + 0.3, l / 2 - 15); g.add(led);
  return g;
}

// ── ESP32 DevKit V1 30 pinos USB-C (CH340C) · pinos pra baixo, USB pra −z ──
export function esp32Dev() {
  const g = new THREE.Group();
  const D = DIM.esp32, w = D.w, l = D.l, t = D.pcb;
  const pz = (i) => D.pinShift + (7 - i) * PITCH;
  g.add(pcb(w, l, t, '#17181b', 0x17181b, (k) => {
    for (let i = 0; i < 15; i++) for (const sx of [-1, 1]) {
      pad(k, sx * 12.7, pz(i), 0.85, 0.42, i === 0);
      silk(k, (sx > 0 ? ESP_L : ESP_R)[i], sx * 9.6, pz(i), 0.95, { weight: 400 });
    }
    silk(k, 'ESP32 DEVKIT V1', 0, -6.5, 1.25, { rot: -Math.PI / 2 });
    silk(k, 'EN', -10.3, -l / 2 + 7.6, 0.9, { weight: 400 }); silk(k, 'BOOT', 10.3, -l / 2 + 7.6, 0.9, { weight: 400 });
  }, 18));
  // módulo WROOM-32: placa com a antena em zigue-zague + blindagem com o selo
  const mod = pcb(18, 25.5, 0.8, '#101114', 0x101114, (k) => {
    const { ctx } = k;
    ctx.strokeStyle = '#c9a85a'; ctx.lineWidth = k.S(0.5); ctx.beginPath();
    let x = -7; ctx.moveTo(k.X(x), k.Z(11.6));
    for (let i = 0; i < 6; i++) { ctx.lineTo(k.X(x), k.Z(9)); x += 1.2; ctx.lineTo(k.X(x), k.Z(9)); ctx.lineTo(k.X(x), k.Z(11.6)); x += 1.2; ctx.lineTo(k.X(x), k.Z(11.6)); }
    ctx.stroke();
  }, 16);
  mod.position.set(0, t + 0.4, l / 2 - 12.75); g.add(mod);
  const shTex = canvasTex(16, 17.6, 18, (ctx, cw, ch, p) => {
    ctx.fillStyle = '#c8ccd1'; ctx.fillRect(0, 0, cw, ch);
    ctx.fillStyle = 'rgba(60,62,66,.85)'; ctx.textAlign = 'center';
    ctx.font = `700 ${p * 1.7}px "Space Mono", monospace`; ctx.fillText('ESP-WROOM-32', cw / 2, p * 6.5);
    ctx.font = `400 ${p * 1.05}px "Space Mono", monospace`; ctx.fillText('Espressif · Wi-Fi BT', cw / 2, p * 8.6); ctx.fillText('FCC ID 2AC7Z-ESPWROOM32', cw / 2, p * 10.4);
    ctx.strokeStyle = 'rgba(60,62,66,.5)'; ctx.lineWidth = p * 0.2; ctx.strokeRect(p * 1.6, p * 13, p * 4, p * 3);
  });
  const shSide = std({ color: 0xc8ccd1, metalness: 1, roughness: 0.3 });
  const shield = mesh(new THREE.BoxGeometry(16, 2.4, 17.6), [shSide, shSide, std({ map: shTex, metalness: 0.85, roughness: 0.34 }), shSide, shSide, shSide]);
  shield.position.set(0, t + 0.8 + 1.2, l / 2 - 16.8); g.add(shield);
  // USB-C, CH340C, regulador, botões, LEDs
  const usb = box(8.9, 3.2, 7.3, M.steel, 1.4); usb.position.set(0, t + 1.6, -l / 2 + 3.3); g.add(usb);
  const usbIn = box(7, 1.6, 0.4, M.chip, 0.6); usbIn.position.set(0, t + 1.6, -l / 2 - 0.4); g.add(usbIn);
  const ch = box(4, 1.5, 9.9, M.chip, 0.12); ch.position.set(2.5, t + 0.75, -l / 2 + 15); g.add(ch);
  const legs = [];
  for (let i = 0; i < 8; i++) for (const sx of [-1, 1]) legs.push([2.5 + sx * 2.4, t, t + 0.4, -l / 2 + 15 + (i - 3.5) * 1.27]);
  g.add(pins(legs, M.tin));
  const reg = box(6.5, 1.7, 3.5, M.chip, 0.15); reg.position.set(-6.5, t + 0.85, -l / 2 + 15.5); g.add(reg);
  for (const sx of [-1, 1]) {
    const b = box(4, 1.5, 3, M.steel, 0.2); b.position.set(sx * 10, t + 0.75, -l / 2 + 5); g.add(b);
    const s = box(1.6, 0.8, 1.2, M.chip, 0.3); s.position.set(sx * 10, t + 1.8, -l / 2 + 5); g.add(s);
  }
  const lr = box(1.6, 0.6, 0.8, std({ color: 0xff3020, emissive: 0xff2010, emissiveIntensity: 1.2, toneMapped: false })); lr.position.set(-4.5, t + 0.3, -l / 2 + 9); g.add(lr);
  const lb = box(1.6, 0.6, 0.8, std({ color: 0x2050ff, emissive: 0x2040ff, emissiveIntensity: 0.6, toneMapped: false })); lb.position.set(4.5, t + 0.3, -l / 2 + 9); g.add(lb);
  // barras macho viradas pra baixo (entram nos soquetes) + pontos de solda em cima
  for (const sx of [-1, 1]) {
    const pl = box(2.5, 2.5, 2.54 * 15, M.plastic, 0.2); pl.position.set(sx * 12.7, -1.25, D.pinShift); g.add(pl);
    const list = [], tins = [];
    for (let i = 0; i < 15; i++) { list.push([sx * 12.7, 0.4, -2.5 - 6, pz(i)]); tins.push([sx * 12.7, t, t + 0.7, pz(i)]); }
    g.add(pins(list)); g.add(pins(tins, M.tin));
  }
  return g;
}

// ── capa das chaves 12 × 12 (corpo Ø11,5, aba Ø13) ──
const capGeo = (() => {
  let geo;
  return () => {
    if (geo) return geo;
    const B = DIM.btn, R = B.cap / 2, F = B.flange / 2, H = B.capH;
    const p = [new THREE.Vector2(0, H + 0.15)];
    for (let i = 1; i <= 10; i++) { const r = (i / 10) * (R - 1.1); p.push(new THREE.Vector2(r, H + 0.15 - Math.pow(r / R, 2) * 0.25)); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push(new THREE.Vector2(R - 1.1 + Math.sin(a) * 1.1, H - 1.1 + Math.cos(a) * 1.1)); }
    p.push(new THREE.Vector2(R, 1.1), new THREE.Vector2(F - 0.2, 1.0), new THREE.Vector2(F, 0.8), new THREE.Vector2(F, 0.15), new THREE.Vector2(F - 0.2, 0), new THREE.Vector2(2.2, 0));
    geo = new THREE.LatheGeometry(p.reverse(), 32);
    return geo;
  };
})();
// ── joystick KY-023 · conector em 90° na borda +z · o manche (grupo "stick") gira no pivô ──
export function joystickKY023() {
  const g = new THREE.Group();
  const J = DIM.joy, t = J.pcb, sz = J.stick;
  g.add(pcb(J.w, J.d, t, '#15161a', 0x15161a, (k) => {
    ['GND', '+5V', 'VRx', 'VRy', 'SW'].forEach((n, j) => { pad(k, (j - 2) * PITCH, J.d / 2 - 1.6, 0.8, 0.42, j === 0); silk(k, n, (j - 2) * PITCH, J.d / 2 - 3.6, 0.8, { rot: -Math.PI / 2 }); });
    silk(k, 'KY-023', -9, -J.d / 2 + 2.6, 1.0);
    for (const [x, z] of [[-10.5, -14], [10.5, -14], [-10.5, 10], [10.5, 10]]) mountHole(k, x, z, 1.5);
  }, 18));
  // mecanismo: base preta, os dois potenciômetros nas laterais e a moldura metálica com a cúpula
  const base = box(16.5, 5, 16.5, M.plastic, 0.5); base.position.set(0, t + 2.5, sz); g.add(base);
  const potMat = std({ color: 0x2b2c30, roughness: 0.5 });
  const px = box(4.4, 9, 11, potMat, 0.4); px.position.set(10.4, t + 4.5, sz); g.add(px);
  const pz = box(11, 9, 4.4, potMat, 0.4); pz.position.set(0, t + 4.5, sz - 10.4); g.add(pz);
  for (const [x, z] of [[12.8, sz], [0, sz - 12.8]]) { const sh = cyl(1.2, 3, M.steel, 12); sh.rotation.set(x ? 0 : Math.PI / 2, 0, x ? Math.PI / 2 : 0); sh.position.set(x ? x - 0.8 : 0, t + 5.5, x ? z : z + 0.8); g.add(sh); }
  const frame = box(17, 10.5, 17, M.steelDark, 0.6); frame.position.set(0, t + 5 + 5.25, sz); g.add(frame);
  const dome = mesh(new THREE.SphereGeometry(7, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), M.plastic); dome.position.set(0, t + 15.4, sz); g.add(dome);
  // conector em 90° na borda da frente
  const hp = box(5 * PITCH, 2.5, 2.5, M.plastic, 0.2); hp.position.set(0, t + 1.25, J.d / 2 - 1.25); g.add(hp);
  const hz = new THREE.BoxGeometry(0.64, 0.64, 8.5);
  for (let j = 0; j < 5; j++) { const m = mesh(hz, M.gold); m.position.set((j - 2) * PITCH, t + 1.27, J.d / 2 + 2.0); g.add(m); }
  // manche: pivô no centro da cúpula
  const stick = new THREE.Group(); stick.position.set(0, t + 9, sz);
  const ball = mesh(new THREE.SphereGeometry(5.6, 24, 12), M.plastic); ball.position.y = 6.4; stick.add(ball);
  const shaft = cyl(2, 10, M.plastic, 16); shaft.position.y = 12; stick.add(shaft);
  g.add(stick);
  g.userData.stick = stick;
  return g;
}
// capa MOOD impressa: cogumelo com topo côncavo, anéis de pegada e o ponto vermelho no meio
export function joyCap() {
  const g = new THREE.Group();
  const { d, h } = DIM.joyCap, R = d / 2, rim = R - 1.4;
  const dish = (r) => h - 1.3 * Math.sin((1 - r / rim) * Math.PI / 2);
  const p = [new THREE.Vector2(2.2, 0), new THREE.Vector2(6, 0), new THREE.Vector2(6.8, 1.2), new THREE.Vector2(8.8, 3.4),
    new THREE.Vector2(R - 0.8, h - 3), new THREE.Vector2(R, h - 2), new THREE.Vector2(R - 0.3, h - 0.8), new THREE.Vector2(rim, h)];
  for (let i = 1; i <= 12; i++) { const r = rim * (1 - i / 12); p.push(new THREE.Vector2(r, dish(r))); }
  g.add(mesh(new THREE.LatheGeometry(p, 64), plaBlack));
  for (const r of [4.5, 7.2]) { const ring = mesh(new THREE.TorusGeometry(r, 0.26, 6, 56), std({ color: 0x2a2a2d, roughness: 0.7 }), false); ring.rotation.x = Math.PI / 2; ring.position.y = dish(r) + 0.05; g.add(ring); }
  return g;
}

// ── OLED 0,96" I2C · vidro pra cima, pinos pra baixo na borda −z ──
export function oled096(screenTex) {
  const g = new THREE.Group();
  const O = DIM.oled, t = O.pcb;
  g.add(pcb(O.w, O.d, t, '#1c4fab', 0x1c4fab, (k) => {
    ['GND', 'VCC', 'SCL', 'SDA'].forEach((n, i) => { pad(k, (i - 1.5) * PITCH, -O.d / 2 + 1.6, 0.85, 0.42, i === 0); silk(k, n, (i - 1.5) * PITCH, -O.d / 2 + 3.5, 0.95); });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) mountHole(k, sx * O.hole[0], sz * O.hole[1], 1);
  }, 18));
  const glass = box(O.glassW, O.glassT, O.glassD, M.glass, 0.15); glass.position.set(0, t + O.glassT / 2, O.glassZ); g.add(glass);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(O.activeW, O.activeD), new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false, color: new THREE.Color(1.5, 1.5, 1.5) }));
  scr.rotation.x = -Math.PI / 2; scr.position.set(0, t + O.glassT + 0.02, O.glassZ - 1.3); g.add(scr);
  const flex = box(12, 0.15, 3.2, M.amber); flex.position.set(0, t + 0.1, O.glassZ + O.glassD / 2 + 1.4); g.add(flex);
  const head = maleHeader(4, { up: false, y0: 0, len: 6 }); head.position.z = -O.d / 2 + 1.6; g.add(head);
  return g;
}
// moldura preta impressa da tela, com as duas orelhas de parafuso na frente
export function oledBezel(screws, zOff) {
  const g = new THREE.Group(), O = DIM.oled, h = O.lift + O.pcb + O.glassT + 0.4;
  const mat = M.acrylicBlack, wall = 2;
  for (const sx of [-1, 1]) { const w = slab(wall, O.d + wall * 2, h, 0.6, mat, 0.4); w.position.set(sx * (O.w / 2 + wall / 2 + 0.2), 0, 0); g.add(w); }
  const front = slab(O.w + wall * 2 + 0.4, wall, h, 0.6, mat, 0.4); front.position.set(0, 0, O.d / 2 + wall / 2 + 0.2); g.add(front);
  const lip = slab(O.w + 0.4, 3.2, 0.8, 0.4, mat, 0.2); lip.position.set(0, h - 0.8, O.d / 2 - 1.4); g.add(lip);
  for (const [x, z] of screws) {
    const ear = slab(7, 7, 2.4, 2, mat, 0.6); ear.position.set(x, 0, z - zOff); g.add(ear);
    const hd = cyl(2.7, 1.6, M.steelDark, 20); hd.position.set(x, 3.2, z - zOff); g.add(hd);
    const hex = cyl(1.1, 0.3, M.chip, 6); hex.position.set(x, 4.05, z - zOff); g.add(hex);
  }
  const base = slab(O.w + 0.4, O.d - 6, O.lift, 0.6, mat, 0.2); base.position.set(0, 0, 3); g.add(base);
  // tampa da moldura: cobre a placa (azul na maioria dos módulos) e deixa só o vidro preto aparecendo
  const ow = O.w + wall * 2 + 0.4, zb = -O.d / 2 - 0.2, zf = O.d / 2 + wall + 0.2, ww = O.glassW - 1.4, wd = O.glassD - 1.2, wz = O.glassZ;
  const strip = (x0, x1, z0, z1) => { const s = slab(x1 - x0, z1 - z0, 0.8, 0.3, mat, 0.25); s.position.set((x0 + x1) / 2, h, (z0 + z1) / 2); g.add(s); };
  strip(-ow / 2, ow / 2, zb, wz - wd / 2); strip(-ow / 2, ow / 2, wz + wd / 2, zf);
  strip(-ow / 2, -ww / 2, wz - wd / 2, wz + wd / 2); strip(ww / 2, ow / 2, wz - wd / 2, wz + wd / 2);
  return g;
}

// knob de alumínio (MF-A01 / MF-A02): corpo serrilhado, topo escovado em círculos, risco marcador e parafuso de trava
export function printedKnob({ d = DIM.knob.d, h = DIM.knob.h } = {}) {
  const g = new THREE.Group();
  const alu = new THREE.MeshPhysicalMaterial({ color: 0xd3d6da, metalness: 1, roughness: 0.3, clearcoat: 0.3, envMapIntensity: 1.2 });
  const sh = new THREE.Shape(), N = Math.round(d * 3.2);
  for (let i = 0; i <= N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, r = d / 2 - (i % 2 ? 0.28 : 0); if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: h - 1.4, bevelEnabled: true, bevelThickness: 0.7, bevelSize: 0.35, bevelSegments: 2, curveSegments: 1 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0.7, 0);
  g.add(mesh(geo, alu));
  const topMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 1, roughness: 0.22, map: brushed(), anisotropy: 0.6, envMapIntensity: 1.25 });
  const top = mesh(new THREE.CylinderGeometry(d / 2 - 0.9, d / 2 - 0.6, 0.6, 64), topMat); top.position.y = h + 0.05; g.add(top);
  const mark = box(0.8, 0.25, d / 2 - 2.2, std({ color: 0x141416, roughness: 0.6 })); mark.position.set(0, h + 0.3, -(d / 4 - 0.1)); g.add(mark);
  const screw = cyl(1.3, 1.2, M.chip, 12); screw.rotation.z = Math.PI / 2; screw.position.set(d / 2 - 0.3, h * 0.35, 0); g.add(screw);
  return g;
}

const brushed = (() => {
  let tex;
  return () => {
    if (tex) return tex;
    tex = canvasTex(64, 64, 8, (ctx, cw) => {
      ctx.fillStyle = '#c9ccd0'; ctx.fillRect(0, 0, cw, cw);
      for (let r = 2; r < cw / 2; r += 0.8) { ctx.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,255,255' : '90,95,100'},${0.05 + Math.random() * 0.08})`; ctx.beginPath(); ctx.arc(cw / 2, cw / 2, r, 0, Math.PI * 2); ctx.stroke(); }
    });
    return tex;
  };
})();
// ── alto-falante 40 mm · origem no topo da borda, corpo pra baixo ──
export function speaker40() {
  const g = new THREE.Group();
  const R = DIM.speaker.d / 2;
  const frame = mesh(new THREE.RingGeometry(R - 2.6, R, 64), M.steelDark); frame.rotation.x = -Math.PI / 2; g.add(frame);
  const rim = mesh(new THREE.CylinderGeometry(R, R, 1.4, 64, 1, true), M.steelDark); rim.position.y = -0.7; g.add(rim);
  const surround = mesh(new THREE.TorusGeometry(R - 3.6, 1.1, 10, 64), M.rubber); surround.rotation.x = Math.PI / 2; surround.position.y = -0.9; g.add(surround);
  const cone = mesh(new THREE.CylinderGeometry(R - 4.5, 7.5, 5, 64, 1, true), M.cone); cone.position.y = -3.6; g.add(cone);
  const dust = mesh(new THREE.SphereGeometry(7.5, 32, 12, 0, Math.PI * 2, 0, Math.PI / 3.2), M.cone); dust.position.y = -9.2; g.add(dust);
  const basket = mesh(new THREE.CylinderGeometry(R - 1.5, 11, 9, 48, 1, true), M.steelDark); basket.position.y = -5.8; g.add(basket);
  const mag = cyl(11, 7, M.steel, 40); mag.position.y = -13.8; g.add(mag);
  const magTop = cyl(11.2, 1, M.steelDark, 40); magTop.position.y = -10.6; g.add(magTop);
  for (const sz of [-1, 1]) { const tab = box(3, 0.5, 2, M.tin); tab.position.set(-(R - 2.5), -4, sz * 3); g.add(tab); }
  return g;
}


// ── módulo de botão 12 × 12 com capa preta (pronto) · conector de 3 pinos em 90° na borda de trás (−z) ──
export function buttonModule() {
  const g = new THREE.Group();
  const B = DIM.btn, t = B.pcb;
  g.add(pcb(B.w, B.l, t, '#151619', 0x151619, (k) => {
    BTN_PINS.forEach((n, j) => { pad(k, (j - 1) * PITCH, -B.l / 2 + 1.4, 0.75, 0.4, j === 0); silk(k, n, (j - 1) * PITCH, -B.l / 2 + 3.2, 0.62, { weight: 400 }); });
    mountHole(k, -B.w / 2 + 2, B.l / 2 - 2, 1.0); mountHole(k, B.w / 2 - 2, B.l / 2 - 2, 1.0);
  }, 20));
  const sw = box(B.sw, B.swH, B.sw, M.plastic, 0.3); sw.position.set(0, t + B.swH / 2, B.swZ); g.add(sw);
  const plate = box(B.sw - 0.2, 0.3, B.sw - 0.2, M.steel, 0.1); plate.position.set(0, t + B.swH + 0.15, B.swZ); g.add(plate);
  const res = box(1.6, 0.5, 0.8, std({ color: 0x1d1d1f, roughness: 0.5 })); res.position.set(4.6, t + 0.25, -B.l / 2 + 5.4); g.add(res);
  const capG = new THREE.Group(); capG.position.set(0, t + B.swH + 0.9, B.swZ);
  const capMesh = mesh(capGeo(), CAP.white); capG.add(capMesh); g.add(capG);
  g.userData.cap = { g: capG, mesh: capMesh };
  const hp = box(3 * PITCH, 2.5, 2.5, M.plastic, 0.2); hp.position.set(0, t + 1.25, -B.l / 2 + 1.25); g.add(hp);
  const hz = new THREE.BoxGeometry(0.64, 0.64, 9);
  for (let j = 0; j < 3; j++) { const m = mesh(hz, M.gold); m.position.set((j - 1) * PITCH, t + 1.27, -B.l / 2 - 2.6); g.add(m); }
  return g;
}

// ── encoder KY-040 · origem na face de baixo da tampa · conector em 90° apontando pra −x ──
export function ky040() {
  const g = new THREE.Group();
  const N = DIM.enc, yT = -N.bodyH, x0 = -(N.l - N.shaftOff), x1 = N.shaftOff;
  const p = pcb(N.l, N.w, N.pcb, '#16171b', 0x16171b, (k) => {
    ENC_PINS.forEach((n, j) => { pad(k, -N.l / 2 + 1.6, (j - 2) * PITCH, 0.8, 0.42, j === 0); silk(k, n, -N.l / 2 + 3.4, (j - 2) * PITCH, 0.75, { align: 'left', weight: 400 }); });
    silk(k, 'KY-040', 4, N.w / 2 - 2, 0.9);
  }, 18);
  p.position.set((x0 + x1) / 2, yT - N.pcb + N.pcb / 2, 0); g.add(p);
  const body = box(N.body, N.bodyH, N.body, M.steelDark, 0.3); body.position.set(0, yT + N.bodyH / 2, 0); g.add(body);
  const bush = cyl(N.bushing / 2, N.bushingH, M.steel, 24); bush.position.y = N.bushingH / 2; g.add(bush);
  const washer = mesh(new THREE.CylinderGeometry(5, 5, 0.5, 32), M.steel); washer.position.y = BOX.lid + 0.25; g.add(washer);
  const nut = mesh(new THREE.CylinderGeometry(5, 5, 2, 6), M.steel); nut.position.y = BOX.lid + 1.5; g.add(nut);
  const shaft = cyl(N.shaft / 2, N.shaftL - N.bushingH, M.steel, 24); shaft.position.y = N.bushingH + (N.shaftL - N.bushingH) / 2; g.add(shaft);
  for (const z of [-3.5, 3.5]) { const r = box(1.6, 0.5, 0.8, std({ color: 0x1d1d1f })); r.position.set(-6, yT + 0.25, z); g.add(r); }
  const hp = box(2.5, 2.5, 5 * PITCH, M.plastic, 0.2); hp.position.set(x0 + 1.25, yT + 1.25, 0); g.add(hp);
  const hz = new THREE.BoxGeometry(9, 0.64, 0.64);
  for (let j = 0; j < 5; j++) { const m = mesh(hz, M.gold); m.position.set(x0 - 2.6, yT + 1.27, (j - 2) * PITCH); g.add(m); }
  return g;
}

// ── amplificador LM386 (pronto) · conector de 4 pinos em 90° na borda −x, borne de parafuso na borda +x ──
export function lm386Module() {
  const g = new THREE.Group();
  const L = DIM.lm, t = L.pcb;
  g.add(pcb(L.w, L.d, t, '#17181c', 0x17181c, (k) => {
    LM_PINS.forEach((n, j) => { const z = (1.5 - j) * PITCH; pad(k, -L.w / 2 + 1.4, z, 0.75, 0.4, j === 3); silk(k, n, -L.w / 2 + 3.2, z, 0.7, { align: 'left', weight: 400 }); });
    silk(k, 'LM386', 2, -L.d / 2 + 1.6, 0.9);
    silk(k, '+', L.w / 2 - 3.6, -5.6, 1.0); silk(k, '−', L.w / 2 - 3.6, 5.6, 1.0);
  }, 18));
  const dip = box(9.5, 3.4, 6.4, M.chip, 0.3); dip.position.set(1, t + 1.7, 0); g.add(dip);
  const capMat = std({ color: 0x1d1d22, roughness: 0.35, metalness: 0.4 });
  for (const [x, z, r, h] of [[9, 3.2, 3, 7], [-6, -3.5, 2.5, 5.5]]) { const c = cyl(r, h, capMat, 24); c.position.set(x, t + h / 2, z); g.add(c); const top = cyl(r - 0.15, 0.2, M.steel, 24); top.position.set(x, t + h + 0.1, z); g.add(top); }
  const pot = box(6.5, 4.5, 6.5, std({ color: 0x2c2d31, roughness: 0.5 }), 0.4); pot.position.set(-11, t + 2.25, 2.5); g.add(pot);
  const potK = cyl(1.6, 1.4, M.steel, 16); potK.position.set(-11, t + 5.2, 2.5); g.add(potK);
  const term = box(7, 8.5, 7.6, std({ color: 0x2a2b2f, roughness: 0.5 }), 0.4); term.position.set(L.w / 2 - 3.6, t + 4.25, 0); g.add(term);
  for (const sz of [-1, 1]) {
    const sc = cyl(1.35, 0.5, M.steel, 16); sc.position.set(L.w / 2 - 3.6, t + 8.6, sz * 1.9); g.add(sc);
    const slot = box(2.2, 0.2, 0.35, M.steelDark); slot.position.set(L.w / 2 - 3.6, t + 8.85, sz * 1.9); g.add(slot);
    const entry = box(0.3, 2.2, 2.4, M.chip); entry.position.set(L.w / 2 - 0.05, t + 3, sz * 1.9); g.add(entry);
  }
  const hp = box(2.5, 2.5, 4 * PITCH, M.plastic, 0.2); hp.position.set(-L.w / 2 + 1.25, t + 1.25, 0); g.add(hp);
  const hz = new THREE.BoxGeometry(9, 0.64, 0.64);
  for (let j = 0; j < 4; j++) { const m = mesh(hz, M.gold); m.position.set(-L.w / 2 - 2.6, t + 1.27, (1.5 - j) * PITCH); g.add(m); }
  return g;
}

// ── chassi ──
function roundRect(w, d, r) {
  const s = new THREE.Shape(), x0 = -w / 2, y0 = -d / 2;
  s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.absarc(x0 + w - r, y0 + r, r, -Math.PI / 2, 0);
  s.lineTo(x0 + w, y0 + d - r); s.absarc(x0 + w - r, y0 + d - r, r, 0, Math.PI / 2);
  s.lineTo(x0 + r, y0 + d); s.absarc(x0 + r, y0 + d - r, r, Math.PI / 2, Math.PI);
  s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, 1.5 * Math.PI);
  return s;
}
// bloco impresso de cantos arredondados (planta w × d, altura h, a partir de y = 0)
export function slab(w, d, h, r, mat = M.pla, bevel = 0.8, slots = []) {
  const b = Math.min(bevel, h / 3);
  const shape = roundRect(w - b * 2, d - b * 2, Math.max(0.5, r - b));
  // furos compridos pras fitas Hellermann: o chanfro encolhe o furo em b, então desenha maior
  for (const s of slots) {
    const hl = s.l / 2 + b, hw = s.w / 2 + b, c = Math.cos(s.a), sn = Math.sin(s.a);
    const pt = (u, v) => [s.x + u * c - v * sn, -(s.z + u * sn + v * c), hw - 0.01];
    shape.holes.push(roundedPoly(new THREE.Path(), [pt(-hl, -hw), pt(hl, -hw), pt(hl, hw), pt(-hl, hw)]));
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.1, h - b * 2), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 8 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, b, 0);
  return mesh(geo, mat);
}
// polígono com cantos arredondados (cada vértice com seu raio) → Shape/Path
function roundedPoly(target, pts) {
  const n = pts.length;
  pts.forEach(([x, y, r], i) => {
    const [px, py] = pts[(i - 1 + n) % n], [nx, ny] = pts[(i + 1) % n];
    const li = Math.hypot(px - x, py - y), lo = Math.hypot(nx - x, ny - y), rr = Math.min(r, li / 2, lo / 2);
    const ax = x + ((px - x) / li) * rr, ay = y + ((py - y) / li) * rr, bx = x + ((nx - x) / lo) * rr, by = y + ((ny - y) / lo) * rr;
    if (i === 0) target.moveTo(ax, ay); else target.lineTo(ax, ay);
    target.quadraticCurveTo(x, y, bx, by);
  });
  target.closePath();
  return target;
}
// tampa de acrílico: contorno com o recorte em U atrás (coordenadas da forma: X = x, Y = −z)
export function lidPlate(holes, mat = M.acrylic) {
  const { w, d, r, lid } = BOX, W = w / 2, D = d / 2, n = NOTCH.w / 2, f = -NOTCH.front, bx = BOARD.x;
  const s = roundedPoly(new THREE.Shape(), [
    [-W, -D, r], [W, -D, r], [W, D, r], [bx + n, D, NOTCH.mouth], [bx + n, f, NOTCH.r], [bx - n, f, NOTCH.r], [bx - n, D, NOTCH.mouth], [-W, D, r],
  ]);
  for (const h of holes) {
    if (h.slot) { s.holes.push(roundedPoly(new THREE.Path(), [[h.x - h.w / 2, -h.z - h.l / 2, h.w / 2 - 0.01], [h.x + h.w / 2, -h.z - h.l / 2, h.w / 2 - 0.01], [h.x + h.w / 2, -h.z + h.l / 2, h.w / 2 - 0.01], [h.x - h.w / 2, -h.z + h.l / 2, h.w / 2 - 0.01]])); continue; }
    const p = new THREE.Path(); p.absarc(h.x, -h.z, h.d / 2, 0, Math.PI * 2, true); s.holes.push(p);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: lid - 0.8, bevelEnabled: true, bevelThickness: 0.4, bevelSize: 0.4, bevelSegments: 1, curveSegments: 6 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0.4, 0);
  return mesh(geo, mat);
}
// espaçador sextavado de latão M3 (5,5 mm entre faces); `parts` empilha vários (ex.: [20, 8])
export function brassStandoff(h = BOX.standoff, parts = [h]) {
  const g = new THREE.Group();
  let y = 0;
  for (const p of parts) { const s = mesh(new THREE.CylinderGeometry(3.175, 3.175, p - 0.15, 6), M.brass); s.position.y = y + p / 2; g.add(s); y += p; }
  return g;
}
export function thumbScrew() {
  const g = new THREE.Group();
  const sh = new THREE.Shape(), N = 24, R = 5;
  for (let i = 0; i <= N * 2; i++) { const a = (i / (N * 2)) * Math.PI * 2, r = R - (i % 2 ? 0.35 : 0); if (i) sh.lineTo(Math.cos(a) * r, Math.sin(a) * r); else sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 3.4, bevelEnabled: true, bevelThickness: 0.5, bevelSize: 0.4, bevelSegments: 2, curveSegments: 3 });
  geo.rotateX(-Math.PI / 2); geo.translate(0, 0.5, 0);
  g.add(mesh(geo, M.alu));
  const top = mesh(new THREE.CircleGeometry(R - 0.9, 40), std({ color: 0xffffff, metalness: 1, roughness: 0.22, map: brushed() })); top.rotation.x = -Math.PI / 2; top.position.y = 4.42; g.add(top);
  return g;
}
export function siliconeFoot() { const f = cyl(4.5, BOX.foot, M.rubber, 24, 4.2); f.position.y = -BOX.foot / 2; return f; }

// ponta de jumper fêmea: corpo 2,5 × 2,5 × 14,5 ao longo de +y, origem na boca (onde entra o pino)
const housingGeo = new THREE.BoxGeometry(2.5, DIM.housing.len, 2.5);
housingGeo.translate(0, DIM.housing.len / 2, 0);
export const housingMat = std({ color: 0x151517, roughness: 0.5 });
export function housing(mat = housingMat) { return mesh(housingGeo, mat, false); }

// halo de luz atravessando o acrílico (sprite aditivo)
export const haloTex = (() => {
  let t;
  return () => {
    if (t) return t;
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const ctx = c.getContext('2d'), gr = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, 128, 128);
    t = new THREE.CanvasTexture(c);
    return t;
  };
})();
