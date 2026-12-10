// FAÍSCA-01 v9 · rotas dos fios — com volume de verdade (fio de 1,3 mm), sem dois fios no mesmo lugar.
//
// Cada cabo é uma fita de jumpers lado a lado (passo 1,32 mm). Na placa, os fios saem dos jumpers e fazem
// arcos encaixados (S por cima de V por cima de G) até a "raia", ao lado do pedestal, onde a fita desce em pé.
// Daí ela vai pela peça de dois jeitos:
//   · pelo fundo (acordes, faixa de LEDs, tela): deita e corre no chão; onde cruza outra fita, passa por cima
//   · pelo ar (knobs, joystick, amplificador): desce só até a altura do conector e vai reta até ele
// No fim a fita gira devagar até ficar na ordem dos pinos da peça e abre um leque até os jumpers.
import {
  BOX, BOARD, BOARD_HOLES, DECKS, deckPosts, DIM, PITCH, BOARD_Y, LID_TOP, BTN_Y, ENC_Y, POS, CABLES, CHORD_X, BTN_PCB_Z, FN_X, FN_PCB_Z, JOY_PCB, knobById,
  BTN_PINS, OLED_PINS, JOY_PINS, ENC_PINS,
} from './spec.js';

export const PIN_TOP = BOARD_Y + DIM.exp.pcb + 2.5;        // 22,1 · boca do jumper na trinca
export const HOUSE_TOP = PIN_TOP + DIM.housing.len;        // 36,6 · onde o fio sai do jumper
export const WIRE_STEP = 1.32;
export const FY = 1.45;     // centro da fita deitada no fundo
const Y_E = 33.4;           // onde a fita deixa de ser arco e vira descida
const APEX = { G: 38.6, V: 40.0, S: 41.4 };
const H = DIM.housing.len;
const MIN = 1.32;           // folga entre centros ao deitar uma fita sobre a outra
const colOf = (b) => { const d = Math.abs(b.x); return d > 21.6 ? 'G' : d > 19 ? 'V' : 'S'; };

// ── vetores ──
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const orth = (v, t) => sub(v, mul(t, dot(v, t)));
const mean = (list) => mul(list.reduce((s, p) => add(s, p), [0, 0, 0]), 1 / list.length);
const rot = (v, axis, a) => {    // Rodrigues
  const c = Math.cos(a), s = Math.sin(a);
  return add(add(mul(v, c), mul(cross(axis, v), s)), mul(axis, dot(axis, v) * (1 - c)));
};

// arredonda as quinas com arcos de círculo de raio r (mínimo garantido) e reamostra a cada `step` mm
export function smoothPath(pts, r = 4, step = 1) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[i - 1], b = pts[i], c = pts[i + 1];
    const d1 = norm(sub(b, a)), d2 = norm(sub(c, b)), li = len(sub(b, a)), lo = len(sub(c, b));
    const th = Math.acos(Math.max(-1, Math.min(1, dot(d1, d2))));
    if (th < 0.02) { out.push(b); continue; }
    let t = r * Math.tan(th / 2);
    const tMax = Math.min(li, lo) / 2.05;
    if (t > tMax) t = tMax;
    const R = t / Math.tan(th / 2);
    const p0 = add(b, d1, -t), nrm = norm(sub(d2, mul(d1, dot(d1, d2))));
    const ctr = add(p0, nrm, R), v0 = sub(p0, ctr), ax = norm(cross(d1, d2));
    const m = Math.max(2, Math.ceil((th * R) / 0.5));
    for (let j = 0; j <= m; j++) out.push(add(ctr, rot(v0, ax, (th * j) / m)));
  }
  out.push(pts[pts.length - 1]);
  const res = [out[0]];
  let acc = 0;
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i], L = len(sub(b, a));
    if (L < 1e-6) continue;
    let s = step - acc;
    while (s < L) { res.push(add(a, sub(b, a), s / L)); s += step; }
    acc = L - (s - step);
  }
  const last = out[out.length - 1];
  if (len(sub(last, res[res.length - 1])) > 0.2) res.push(last);
  return res;
}

// ── conectores das peças: boca do jumper (onde entra o pino) + direção em que o fio sai ──
const LIDDED = new Set(['oled', 'tempo', 'pista', 'fx']);   // peças presas na tampa (sobem com ela)
export function connector(c) {
  const top = LIDDED.has(c.id);
  return c.wires.map((w) => {
    const pin = w.a.pin;
    if (c.id[0] === 'c' && c.id.length === 2) {
      const j = BTN_PINS.indexOf(pin), B = DIM.btn;
      return { mouth: [CHORD_X[Number(c.id[1])] + (j - 1) * PITCH, BTN_Y + B.pcb + 1.27, BTN_PCB_Z - B.l / 2 - 2.5], dir: [0, 0, -1], top };
    }
    if (c.id === 'rec' || c.id === 'play') {
      const j = BTN_PINS.indexOf(pin), B = DIM.btn;
      return { mouth: [FN_X[c.id] + (j - 1) * PITCH, BTN_Y + B.pcb + 1.27, FN_PCB_Z - B.l / 2 - 2.5], dir: [0, 0, -1], top };
    }
    if (c.id === 'oled') {
      const j = OLED_PINS.indexOf(pin), O = DIM.oled;
      return { mouth: [POS.oled.x + (j - 1.5) * PITCH, LID_TOP + O.lift - 2.5, POS.oled.z - O.d / 2 + 1.6], dir: [0, -1, 0], top };
    }
    if (c.id === 'joy') {
      const j = JOY_PINS.indexOf(pin), J = DIM.joy;
      return { mouth: [JOY_PCB.x - (j - 2) * PITCH, J.pcbY + J.pcb + 1.27, JOY_PCB.z - J.d / 2], dir: [0, 0, -1], top };
    }
    if (knobById[c.id]) {
      const k = knobById[c.id], j = ENC_PINS.indexOf(pin), s = k.side, N = DIM.enc;
      return { mouth: [k.x - s * (N.l - N.shaftOff), ENC_Y + N.pcb + 1.27, k.z + s * (j - 2) * PITCH], dir: [-s, 0, 0], top };
    }
    if (c.id === 'audio' || c.id === 'power') {
      const j = c.id === 'audio' ? { IN: 0, GND: 1 }[pin] : { GND: 2, VCC: 3 }[pin], L = DIM.lm;
      return { mouth: [POS.lm.x - L.w / 2, L.pad + L.pcb + 1.27, POS.lm.z + (1.5 - j) * PITCH], dir: [-1, 0, 0], top };
    }
    throw new Error('conector desconhecido: ' + c.id);
  });
}

// ── plano de cada cabo: raia (x da descida), e o caminho até a peça ──
// floor: pontos [x, z] no fundo · air: altura da corrida pelo ar · up: pontos [x, y, z] antes do leque
const AIR_ENC = ENC_Y + DIM.enc.pcb + 1.27, AIR_LM = DIM.lm.pad + DIM.lm.pcb + 1.27, AIR_JOY = DIM.joy.pcbY + DIM.joy.pcb + 1.27;
const PLANS = {
  oled: { L: 31, floor: [[-31, -4], [-24, 5.6], [-6, 5.6], [0, 1.8]], up: [[0, 6, -1.8]] },
  c1: { L: 31, floor: [[-36.5, -41], [-36.5, 14], [-40, 21]], up: [[-40, 8, 25]] },
  c0: { L: 31, floor: [[-41, -47], [-44, -38], [-44, 15], [-56, 22]], up: [[-60, 8, 24.5]] },
  rec: { L: 30, floor: [[-60, -58.7], [-100, -50], [-100, -14]], up: [[-100, 6, -3]] },
  play: { L: 31, floor: [[-55, -35.8], [-80, -26], [-80, -12]], up: [[-80, 6, -3]] },
  pista: { L: 31, air: AIR_ENC, up: [], endLen: 0, fan: 6, airTwist: 44 },
  tempo: { L: 31, air: AIR_ENC, up: [], endLen: 0, fan: 11, airTwist: 40 },
  c2: { L: 31, floor: [[31, -18], [29.5, 9], [23, 13.5], [-16, 13.5], [-20, 17.5]], up: [[-20, 8, 24.5]] },
  c3: { L: 31, floor: [[35.5, -35.5], [35.5, 13], [30, 18], [3, 18], [0, 20.5]], up: [[0, 8, 25]] },
  c4: { L: 31, floor: [[40, -38.5], [40, 17], [34, 22.5], [22, 22.5], [20, 24]], up: [[20, 8, 26]] },
  c5: { L: 31, floor: [[44.5, -42.5], [44.5, 22]], up: [[40, 8, 26]] },
  joy: { L: 31, air: AIR_JOY, up: [[60, AIR_JOY, -44]], endLen: 14, fan: 9, wrun: [0, 0, 1] },
  audio: { L: 31, air: AIR_LM, up: [[37.5, AIR_LM, -48.5]], endLen: 0, airTwist: true },
  fx: { L: 31, air: AIR_ENC, up: [], endLen: 0, fan: 12, airTwist: 36 },
  c6: { L: 31, floor: [[42, -52.5], [55, -50], [55, 22], [60, 29]], up: [[60, 12, 29]] },
  power: { L: 31, air: AIR_LM, up: [], endLen: 0, airTwist: true },
};
// ordem em que as fitas são assentadas (as primeiras ficam embaixo)
const ORDER = ['oled', 'c2', 'c3', 'c4', 'c5', 'c1', 'c0', 'play', 'rec', 'c6', 'joy', 'tempo', 'pista', 'fx', 'audio', 'power', 'spk'];

// orientação da largura da fita em cada ponto: gira no máximo `maxA` por mm, sem nunca virar de supetão
function frames(S, Wb, We, endLen, rmax, { wrun = null, airTwist = false } = {}) {
  const N = S.length, T = [], W = [];
  for (let i = 0; i < N; i++) T.push(norm(sub(S[Math.min(N - 1, i + 1)], S[Math.max(0, i - 1)])));
  const maxA = (11 * Math.PI) / 180, endStart = N - 1 - endLen;
  W.push(norm(orth(Wb, T[0])));
  for (let i = 1; i < N; i++) {
    let w = orth(W[i - 1], T[i]);
    w = len(w) < 1e-4 ? norm(orth(Wb, T[i])) : norm(w);
    let tgt = null;
    if (i >= endStart || (airTwist != null && airTwist !== false && i > 2 && Math.abs(T[i][1]) < 0.995 && Math.abs(S[i][0]) > (airTwist === true ? 0 : airTwist))) tgt = orth(We, T[i]);
    else if (Math.abs(T[i][1]) > 0.75) tgt = i < N / 2 ? orth(Wb, T[i]) : null;
    else if (wrun) tgt = orth(wrun, T[i]);
    else { const h = norm([T[i][2], 0, -T[i][0]]); tgt = dot(h, w) >= 0 ? h : mul(h, -1); }
    if (tgt && len(tgt) > 1e-3) {
      tgt = norm(tgt);
      let a = Math.atan2(dot(cross(w, tgt), T[i]), dot(w, tgt));
      if (Math.abs(a) > Math.PI - 0.2) a = rot(w, T[i], Math.PI / 2)[1] >= 0 ? Math.abs(a) : -Math.abs(a);   // meia volta: pelo alto
      w = norm(rot(w, T[i], Math.max(-maxA, Math.min(maxA, a))));
    }
    W.push(w);
  }
  return { T, W };
}

// grade espacial dos fios já assentados
const grid = new Map(), CELL = 2;
const gkey = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
function place(points) { for (const p of points) { const k = gkey(p[0], p[2]); (grid.get(k) || grid.set(k, []).get(k)).push(p); } }
function near(p) {
  const out = [], gx = Math.floor(p[0] / CELL), gz = Math.floor(p[2] / CELL);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const l = grid.get(`${gx + dx},${gz + dz}`); if (l) out.push(...l); }
  return out;
}

function ribbonRoute(c) {
  const P = PLANS[c.id], n = c.wires.length;
  const rows = [...new Set(c.wires.map((w) => w.b.z))];
  const zc = rows.reduce((a, b) => a + b, 0) / rows.length;
  const sx = Math.sign(c.wires[0].b.x);
  const u = (k) => (k - (n - 1) / 2) * WIRE_STEP, rmax = u(n - 1);
  const conn = connector(c);
  const exits = conn.map((q) => add(q.mouth, q.dir, H));
  const dAvg = norm(mean(conn.map((q) => q.dir)));
  const E = add(mean(exits), dAvg, P.fan ?? (/^c\d$/.test(c.id) ? 4.2 : 5 + 0.6 * n));
  const We = norm(sub(exits[n - 1], exits[0]));
  const E0 = [sx * P.L, Y_E, zc];
  const C = P.air != null
    ? [E0, [sx * P.L, P.air, zc], ...P.up, E]
    : [E0, [sx * P.L, P.ramp ?? 8, zc], ...P.floor.map(([x, z]) => [x, FY, z]), ...P.up, E];
  const S = smoothPath(C, P.r ?? (rmax + 2.6), 1);
  const N = S.length;
  const { W } = frames(S, [sx, 0, 0], We, P.endLen ?? 22, rmax, { wrun: P.wrun, airTwist: P.airTwist });
  // fita em pé no fundo: sobe o centro pra o fio de baixo não entrar no chão
  const floorIdx = [];
  for (let i = 0; i < N; i++) { if (S[i][1] < FY + 0.3) floorIdx.push(i); S[i][1] = Math.max(S[i][1], 0.72 + Math.abs(W[i][1]) * rmax); }
  if (globalThis.WIRE_DEBUG) { const a = Math.acos(Math.max(-1, Math.min(1, dot(W[N - 1], norm(orth(We, sub(S[N - 1], S[N - 2]))))))); if (a > 0.2) console.log('fita', c.n, c.id, 'termina torcida', (a * 180 / Math.PI).toFixed(0) + '°'); }
  // deita por cima das fitas já assentadas
  const lift = new Array(N).fill(0);
  for (let i = 0; i < N; i++) {
    if (S[i][1] > 9) continue;
    for (let k = 0; k < n; k++) {
      const p = add(S[i], W[i], u(k));
      for (const q of near(p)) {
        const h = Math.hypot(p[0] - q[0], p[2] - q[2]);
        if (h >= MIN || q[1] > p[1] + 3.2 || q[1] < p[1] - MIN) continue;
        const need = q[1] + Math.sqrt(MIN * MIN - h * h) - p[1];
        if (need > lift[i]) lift[i] = need;
      }
    }
  }
  for (let pass = 0; pass < 2; pass++) {
    for (let i = 1; i < N; i++) lift[i] = Math.max(lift[i], lift[i - 1] - 0.4);
    for (let i = N - 2; i >= 0; i--) lift[i] = Math.max(lift[i], lift[i + 1] - 0.4);
  }
  for (let i = 0; i < N; i++) if (S[i][1] <= 9 + lift[i]) S[i][1] += lift[i];
  // onde a fita passa a pertencer à peça presa na tampa
  let topFrom = N;
  if (conn[0].top) {
    if (P.air != null) topFrom = S.findIndex((p, i) => i > 3 && Math.abs(p[1] - P.air) < 0.6);
    else { const last = floorIdx.length ? floorIdx[floorIdx.length - 1] : 0; topFrom = S.findIndex((p, i) => i > last && p[1] > LID_TOP - 6); }
    if (topFrom < 0) topFrom = N;
  }
  const houses = [];
  const paths = c.wires.map((w, k) => {
    const pts = S.map((s, i) => ({ p: add(s, W[i], u(k)), top: i >= topFrom }));
    const b = w.b, col = colOf(b), s0 = pts[0].p, ap = APEX[col];
    const boardEnd = [
      [b.x, HOUSE_TOP, b.z], [b.x, HOUSE_TOP + 0.9, b.z], [b.x + sx * 1.2, ap - 0.35, b.z],
      [b.x + (s0[0] - b.x) * 0.55, ap, b.z], [s0[0], ap - 2.2, (b.z + zc) / 2], [s0[0], Y_E + 1.2, s0[2]],
    ].map((p) => ({ p, top: false }));
    houses.push({ at: [b.x, PIN_TOP, b.z], dir: [0, 1, 0], top: false });
    const q = conn[k], ex = exits[k];
    houses.push({ at: q.mouth, dir: q.dir, top: q.top });
    const fan = [add(ex, q.dir, 3.4), add(ex, q.dir, 1.4), ex].map((p) => ({ p, top: q.top }));
    return [...boardEnd, ...pts, ...fan];
  });
  place(paths.flatMap((p) => p.map((q) => q.p)));
  return { paths, houses };
}

// alto-falante: os 2 fios descem pela borda de fora e entram no borne pelo lado
function speakerRoute(c) {
  const S = POS.speaker, R = DIM.speaker.d / 2, L = DIM.lm;
  const paths = c.wires.map((w, k) => {
    const x0 = S.x + R - 2.5, z0 = S.z + (k ? 3 : -3), y0 = BOARD_Y + 10 - 5;
    const xt = POS.lm.x + L.w / 2, zt = POS.lm.z + (k ? 1.9 : -1.9), yt = L.pad + L.pcb + 3, lane = 105.2 - k * 1.6;
    const pts = [[x0, y0 + 0.5, z0], [x0 + 1.4, y0 - 1.5, z0], [lane, FY + 6, z0], [lane, FY, z0 - 4], [lane, FY, zt + 3], [lane - 1, FY + 1, zt], [xt + 2.6, yt - 0.6, zt], [xt + 1.2, yt, zt], [xt - 0.4, yt, zt]];
    return smoothPath(pts, 2.5, 1).map((p) => ({ p, top: false }));
  });
  place(paths.flatMap((p) => p.map((q) => q.p)));
  return { paths, houses: [] };
}

const ROUTES = new Map();
function buildAll() {
  grid.clear();
  for (const id of ORDER) {
    const c = CABLES.find((x) => x.id === id);
    ROUTES.set(c.n, c.id === 'spk' ? speakerRoute(c) : ribbonRoute(c));
  }
}
// { paths: [[{p, top}]...] (por fio, da placa até a peça), houses: [{at, dir, top}] }
export function cableRoute(c) {
  if (!ROUTES.size) buildAll();
  return ROUTES.get(c.n);
}
export const wireRoute = (w, ci) => cableRoute(CABLES[ci]).paths[w.slot];

// ── furos pras fitas Hellermann (abraçadeiras): dois furos compridos, um de cada lado da fita, a cada ~25 mm ──
// A abraçadeira passa por baixo da base e por cima da fita. Os furos só vão onde não tem peça, berço, coluna nem outro fio.
const SLOT = { l: 6, w: 2.8 };
let TIES = null;
export function tieSlots() {
  if (TIES) return TIES;
  if (!ROUTES.size) buildAll();
  const E = DIM.exp, Lm = DIM.lm;
  const rects = [
    [BOARD.x - (E.w - 6) / 2, BOARD.x + (E.w - 6) / 2, BOARD.z - (E.l - 8) / 2, BOARD.z + (E.l - 8) / 2],
    [POS.lm.x - (Lm.w + 3) / 2, POS.lm.x + (Lm.w + 3) / 2, POS.lm.z - (Lm.d + 3) / 2, POS.lm.z + (Lm.d + 3) / 2],
    ...DECKS.map((d) => [d.x - d.w / 2, d.x + d.w / 2, d.z - d.d / 2, d.z + d.d / 2]),
  ];
  const discs = [];
  for (const [x, z] of BOX.posts) discs.push([x, z, 9]);                                              // coluna + pé de silicone
  for (const [lx, lz] of [[-10.5, -14], [10.5, -14], [-10.5, 10], [10.5, 10]]) discs.push([JOY_PCB.x - lx, JOY_PCB.z - lz, 5]);
  for (const [x, z] of BOARD_HOLES) discs.push([x, z, 5]);
  for (const d of DECKS) for (const [x, z] of deckPosts(d)) discs.push([x, z, 5]);
  for (const sx of [-1, 1]) discs.push([POS.lm.x + sx * 14, POS.lm.z, 5]);
  const wiresLow = [];                                           // amostras dos fios perto do fundo, por cabo
  for (const c of CABLES) { const R = ROUTES.get(c.n); R.paths.forEach((pa) => pa.forEach((q) => { if (q.p[1] < 6) wiresLow.push([q.p[0], q.p[2], c.n]); })); }
  const okSpot = (x, z, cn) => {
    if (Math.abs(x) > 110 - 9 || Math.abs(z) > 75 - 9) return false;
    for (const [x0, x1, z0, z1] of rects) if (x > x0 - 4 && x < x1 + 4 && z > z0 - 4 && z < z1 + 4) return false;
    for (const [cx, cz, r] of discs) if (Math.hypot(x - cx, z - cz) < r + 3) return false;
    for (const [wx, wz, n] of wiresLow) if (n !== cn && Math.hypot(x - wx, z - wz) < 3.6) return false;
    return true;
  };
  const out = [];
  for (const c of CABLES) {
    const R = ROUTES.get(c.n), n = c.wires.length;
    const P = R.paths[0].map((_, i) => mean(R.paths.map((pa) => pa[Math.min(i, pa.length - 1)].p)));
    const floor = P.map((p, i) => (p[1] < 3.2 ? i : -1)).filter((i) => i >= 0);
    if (floor.length < 20) continue;
    const off = ((n - 1) * WIRE_STEP) / 2 + 3.4;
    let acc = 0, since = 14;
    for (let k = floor[0] + 1; k <= floor[floor.length - 1]; k++) {
      const d = len(sub(P[k], P[k - 1])); acc += d; since += d;
      if (P[k][1] > 3.2 || since < 24 || acc < 12) continue;
      const a = sub(P[Math.min(P.length - 1, k + 2)], P[Math.max(0, k - 2)]);
      const t = norm([a[0], 0, a[2]]), nx = -t[2], nz = t[0];
      if (len([t[0], 0, t[2]]) < 0.5 || Math.abs(t[1]) > 0.1) continue;
      const pair = [[P[k][0] + nx * off, P[k][2] + nz * off], [P[k][0] - nx * off, P[k][2] - nz * off]];
      if (!pair.every(([x, z]) => okSpot(x, z, c.n))) continue;
      if (pair.some(([x, z]) => out.some((s) => Math.hypot(s.x - x, s.z - z) < 7))) continue;
      const ang = Math.atan2(t[2], t[0]);
      for (const [x, z] of pair) out.push({ x: +x.toFixed(2), z: +z.toFixed(2), l: SLOT.l, w: SLOT.w, a: +ang.toFixed(3), cable: c.n });
      since = 0;
    }
  }
  TIES = out;
  return out;
}

// comprimento do jumper que o cabo pede, em cm (caminho do fio + os dois corpos de 14,5 mm das pontas)
export function cableLengthCm(c) {
  const R = cableRoute(c);
  const L = R.paths.map((p) => { let t = 0; for (let i = 1; i < p.length; i++) { const a = p[i - 1].p, b = p[i].p; t += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); } return t; });
  return Math.max(...L) / 10 + (2 * DIM.housing.len) / 10;
}
