// v9: nenhum fio atravessa peça, tampa ou outro fio.

const root = new URL('../../src/', import.meta.url).pathname;
const THREE = await import(new URL('../../node_modules/', import.meta.url).pathname + 'three/build/three.module.js');
const S = await import(root + 'product/spec.js');
const Wr = await import(root + 'product/wiring.js');
const { DIM, POS, BOARD, ESP_Z, LID_Y, LID_TOP, BOARD_Y, BTN_Y, ENC_Y, DECKS, CABLES, JOY_PCB, inNotch, KNOBS, CHORD_X, BTN_PCB_Z, FN_X, FN_PCB_Z } = S;
const r = DIM.wire / 2, MIN = 1.2;
const boxes = [], cyls = [];
const B = (name, x0, x1, y0, y1, z0, z1, own) => boxes.push({ name, x0, x1, y0, y1, z0, z1, own });
const E = DIM.exp;
B('placa', -E.w / 2, E.w / 2, BOARD_Y, BOARD_Y + E.pcb, BOARD.z - E.l / 2, BOARD.z + E.l / 2);
B('ESP32', -14, 14, BOARD_Y + 10.1, BOARD_Y + 17.6, ESP_Z - 27.5, ESP_Z + 27.5);
B('soquetes', -14, 14, BOARD_Y + 1.6, BOARD_Y + 10.1, BOARD.z - 6 - 19, BOARD.z - 6 + 19);
B('P4', 9.5, 18.5, BOARD_Y + 1.6, BOARD_Y + 12.6, BOARD.z + E.l / 2 - 13.4, BOARD.z + E.l / 2);
for (const D of DECKS) { B('suporte acrílico', D.x - D.w / 2, D.x + D.w / 2, BTN_Y - 3, BTN_Y, D.z - D.d / 2, D.z + D.d / 2); for (const [x, z] of S.deckPosts(D)) cyls.push({ name: 'espaçador suporte', x, z, rad: 3.2, y0: 0, y1: BTN_Y - 3 }); }
for (const [x, z] of S.BOARD_HOLES) cyls.push({ name: 'espaçador placa', x, z, rad: 3.2, y0: 0, y1: BOARD_Y });
for (const sx of [-1, 1]) cyls.push({ name: 'espaçador amp', x: POS.lm.x + sx * 14, z: POS.lm.z, rad: 3.2, y0: 0, y1: DIM.lm.pad });
cyls.push({ name: 'anel do falante', x: POS.speaker.x, z: POS.speaker.z, rad: 23.6, y0: LID_Y - 4.4, y1: LID_Y - 1.4, own: 'spk' });
const Bt = DIM.btn; CHORD_X.forEach((x, k) => B('botão ' + k, x - Bt.w / 2, x + Bt.w / 2, BTN_Y, BTN_Y + 6, BTN_PCB_Z - Bt.l / 2, BTN_PCB_Z + Bt.l / 2, 'c' + k));
const J = DIM.joy; B('joystick', JOY_PCB.x - J.w / 2, JOY_PCB.x + J.w / 2, J.pcbY, J.pcbY + 17, JOY_PCB.z - J.d / 2, JOY_PCB.z + J.d / 2, 'joy');
const L = DIM.lm; B('amp', POS.lm.x - L.w / 2, POS.lm.x + L.w / 2, L.pad, L.pad + 12, POS.lm.z - L.d / 2, POS.lm.z + L.d / 2, 'lm');
const O = DIM.oled; B('tela', POS.oled.x - O.w / 2, POS.oled.x + O.w / 2, LID_TOP, LID_TOP + 4, POS.oled.z - O.d / 2, POS.oled.z + O.d / 2, 'oled');
for (const id of ['rec', 'play']) B('botão ' + id, FN_X[id] - Bt.w / 2, FN_X[id] + Bt.w / 2, BTN_Y, BTN_Y + 6, FN_PCB_Z - Bt.l / 2, FN_PCB_Z + Bt.l / 2, id);
const N = DIM.enc;
for (const k of KNOBS) { const x0 = k.x + k.side * N.shaftOff, x1 = k.x - k.side * (N.l - N.shaftOff); B('knob ' + k.id, Math.min(x0, x1), Math.max(x0, x1), ENC_Y - 1, LID_Y, k.z - N.w / 2, k.z + N.w / 2, k.id); }
cyls.push({ name: 'falante', x: POS.speaker.x, z: POS.speaker.z, rad: 19.5, y0: 18, y1: LID_Y, own: 'spk' }, { name: 'ímã do falante', x: POS.speaker.x, z: POS.speaker.z, rad: 11.2, y0: 9, y1: 18, own: 'spk' });
for (const [lx, lz] of [[-10.5, -14], [10.5, -14], [-10.5, 10], [10.5, 10]]) cyls.push({ name: 'pilar joystick', x: JOY_PCB.x - lx, z: JOY_PCB.z - lz, rad: 2.4, y0: 0, y1: J.pcbY });
for (const [x, z] of S.BOX.posts) cyls.push({ name: 'coluna', x, z, rad: 4.6, y0: 0, y1: LID_Y });
const wires = [];
CABLES.forEach((c) => { const R = Wr.cableRoute(c); c.wires.forEach((w, k) => {
  const pts = R.paths[k].map((q) => new THREE.Vector3(...q.p));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
  const Ln = curve.getLength(), n = Math.max(20, Math.round(Ln / 0.5));
  wires.push({ c, w, k, samples: curve.getSpacedPoints(n), L: Ln });
}); });
const hits = new Map(), where = new Map(); const hit = (k, at) => { if (!hits.has(k) && at) where.set(k, at); hits.set(k, (hits.get(k) || 0) + 1); };
for (const { c, w, samples } of wires) {
  samples.forEach((p) => {
    const tag = `cabo ${c.n} ${w.aLabel}`, at = `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})`;
    if (p.y - r < 0) hit(`${tag} abaixo do fundo`, at);
    if (p.y + r > LID_Y && p.y - r < LID_TOP && !inNotch(p.x, p.z)) hit(`${tag} atravessa a tampa`, at);
    for (const b of boxes) { if (b.own === c.id || (b.own === 'lm' && c.id === 'spk')) continue; if (p.x > b.x0 - r && p.x < b.x1 + r && p.y > b.y0 - r && p.y < b.y1 + r && p.z > b.z0 - r && p.z < b.z1 + r) hit(`${tag} × ${b.name}`, at); }
    for (const q of cyls) { if (q.own === c.id) continue; if (p.y > q.y0 - r && p.y < q.y1 + r && Math.hypot(p.x - q.x, p.z - q.z) < q.rad + r) hit(`${tag} × ${q.name}`, at); }
  });
}
let worst = 99, worstPair = '';
const cell = 3, grid = new Map();
wires.forEach((W, wi) => W.samples.forEach((p, i) => {
  const s = i * (W.L / W.samples.length); if (s < 2 || s > W.L - 2) return;
  const key = `${Math.floor(p.x / cell)},${Math.floor(p.y / cell)},${Math.floor(p.z / cell)}`;
  (grid.get(key) || grid.set(key, []).get(key)).push([wi, p]);
}));
for (const [key, list] of grid) {
  const [gx, gy, gz] = key.split(',').map(Number);
  for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
    const other = grid.get(`${gx + dx},${gy + dy},${gz + dz}`); if (!other) continue;
    for (const [a, pa] of list) for (const [b, pb] of other) {
      if (a >= b) continue;
      const d = pa.distanceTo(pb);
      if (d < worst) { worst = d; worstPair = `cabo ${wires[a].c.n} ${wires[a].w.aLabel} × cabo ${wires[b].c.n} ${wires[b].w.aLabel} em (${pa.x.toFixed(1)}, ${pa.y.toFixed(1)}, ${pa.z.toFixed(1)})`; }
      if (d < MIN) hit(`fio×fio: cabo ${wires[a].c.n} ${wires[a].w.aLabel} × cabo ${wires[b].c.n} ${wires[b].w.aLabel}`, `(${pa.x.toFixed(1)}, ${pa.y.toFixed(1)}, ${pa.z.toFixed(1)}) d=${d.toFixed(2)}`);
    }
  }
}
console.log(`fios: ${wires.length} · menor distância: ${worst.toFixed(2)} mm · ${worstPair}`);
for (const [k, v] of [...hits].sort((a, b) => b[1] - a[1]).slice(0, Number(process.argv[2] || 40))) console.log(String(v).padStart(4), k, where.get(k) || '');
if (!hits.size) console.log('nenhuma colisão');
