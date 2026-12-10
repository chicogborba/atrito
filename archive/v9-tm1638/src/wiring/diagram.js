// Esquema elétrico interativo do FAÍSCA-01 v9 (SVG), desenhado como a vista de cima em escala real.
// Cada cabo tem um número; a trinca da placa onde ele encaixa tem o mesmo número (igual à impressão da tampa).
import {
  BOX, BOARD, DIM, POS, PITCH, NOTCH, ESP_L, ESP_R, ESP_Z, GPIO, CHORDS, CHORD_X, CAP_Z, BTN_PCB_Z, KNOBS, CABLES, STEPS, PARTS, DECKS,
  JOY_PCB, JOY_PINS, OLED_PINS, BTN_PINS, TM_PINS, ENC_PINS, LM_PINS, TM_SLOT, triplet, tmCol, KIND_LABEL, WIRE_COLORS,
} from '../product/spec.js';
import { wireRoute } from '../product/wiring.js';
import { TM_KEYS } from '../audio/engine.js';

const NS = 'http://www.w3.org/2000/svg';
const K = 5, X0 = -114, Z0 = -78;
const X = (x) => +((x - X0) * K).toFixed(2), Y = (z) => +((z - Z0) * K).toFixed(2);
const VB = { w: 228 * K, h: 162 * K };
const COLOR_NAME = { red: 'vermelho', black: 'preto', white: 'branco' };
const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); parent?.appendChild(e); return e; };
const txt = (parent, s, x, y, cls, attrs = {}) => { const t = el('text', { x, y, class: cls, ...attrs }, parent); t.textContent = s; return t; };

// rota do fio vista de cima: os mesmos pontos do 3D, sem os que caem em cima uns dos outros, suavizados
function wirePath(w, ci) {
  const pts = [];
  for (const q of wireRoute(w, ci)) {
    const x = q.p[0], z = q.p[2], last = pts[pts.length - 1];
    if (!last || Math.hypot(last[0] - x, last[1] - z) > 0.6) pts.push([x, z]);
  }
  const P = pts.map(([x, z]) => [X(x), Y(z)]);
  let d = `M${P[0][0]} ${P[0][1]}`;
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[i - 1] || P[i], p1 = P[i], p2 = P[i + 1], p3 = P[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0]} ${p2[1]}`;
  }
  return { d, a: P[0], b: P[P.length - 1] };
}
const nOf = (id) => CABLES.find((c) => c.id === id).n;
const partLabel = (c) => ({ keys: 'botão', tm: 'LEDs', oled: 'tela', joy: 'joystick', tempo: 'knob', fx: 'knob', lm: 'amp', speaker: 'alto-falante' })[c.part];
// contorno da tampa com o recorte em U (em px)
function lidPath() {
  const W = BOX.w / 2, D = BOX.d / 2, n = NOTCH.w / 2, f = NOTCH.front, r = BOX.r, nr = NOTCH.r, m = NOTCH.mouth;
  const p = [[-W, D, r], [W, D, r], [W, -D, r], [n, -D, m], [n, f, nr], [-n, f, nr], [-n, -D, m], [-W, -D, r]];
  let d = '';
  p.forEach(([x, z, rr], i) => {
    const [px, pz] = p[(i + p.length - 1) % p.length], [nx, nz] = p[(i + 1) % p.length];
    const li = Math.hypot(px - x, pz - z), lo = Math.hypot(nx - x, nz - z), k = Math.min(rr, li / 2, lo / 2);
    const a = [x + ((px - x) / li) * k, z + ((pz - z) / li) * k], b = [x + ((nx - x) / lo) * k, z + ((nz - z) / lo) * k];
    d += `${i ? 'L' : 'M'}${X(a[0])} ${Y(a[1])} Q${X(x)} ${Y(z)} ${X(b[0])} ${Y(b[1])} `;
  });
  return d + 'Z';
}

export function mountDiagram(root, { onStep } = {}) {
  root.innerHTML = '';
  const wrap = document.createElement('div'); wrap.className = 'dg';
  const bar = document.createElement('div'); bar.className = 'dg-steps'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Passos de montagem');
  const svgBox = document.createElement('div'); svgBox.className = 'dg-svg';
  const info = document.createElement('aside'); info.className = 'dg-info'; info.setAttribute('aria-live', 'polite');
  wrap.append(bar, svgBox, info);
  root.append(wrap);

  const svg = el('svg', { viewBox: `0 0 ${VB.w} ${VB.h}`, role: 'img', 'aria-label': 'Esquema de ligação do FAÍSCA-01 visto de cima' }, svgBox);
  const gComp = el('g', {}, svg), gWire = el('g', {}, svg);
  const comps = {};
  const comp = (id, key) => { const g = el('g', { class: 'dg-comp', 'data-part': id, tabindex: 0, ...(key ? { 'data-key': key } : {}) }, gComp); comps[key || id] = g; return g; };
  const badge = (g, n, x, y) => { el('circle', { cx: x, cy: y, r: 8.5, class: 'dg-badge', 'data-n': n }, g); txt(g, String(n), x, y + 3.4, 'dg-badgetext', { 'text-anchor': 'middle' }); };

  // tampa, degraus e presilhas
  el('path', { d: lidPath(), class: 'dg-lid' }, gComp);
  txt(gComp, 'recorte · USB-C entra por aqui', X(0), Y(-BOX.d / 2) - 10, 'dg-title', { 'text-anchor': 'middle' });
  txt(gComp, 'frente · quem toca', X(0), Y(BOX.d / 2) + 20, 'dg-title', { 'text-anchor': 'middle' });
  for (const D of DECKS) el('rect', { x: X(D.x - D.w / 2), y: Y(D.z - D.d / 2), width: D.w * K, height: D.d * K, rx: 3 * K, class: 'dg-deck' }, gComp);

  // placa de expansão + ESP32
  {
    const g = comp('board'), E = DIM.exp;
    el('rect', { x: X(BOARD.x - E.w / 2), y: Y(BOARD.z - E.l / 2), width: E.w * K, height: E.l * K, rx: 6, class: 'dg-board' }, g);
    txt(g, 'PLACA DE EXPANSÃO · PEDESTAL', X(BOARD.x), Y(BOARD.z + E.l / 2) + 14, 'dg-title', { 'text-anchor': 'middle' });
    const used = new Map();
    for (const c of CABLES) for (const w of c.wires) if (w.b.t === 'board') used.set(`${w.b.x.toFixed(2)}:${w.b.z.toFixed(2)}`, c.n);
    for (const [side, list] of [[1, ESP_L], [-1, ESP_R]]) {
      for (const [c, x] of [['S', E.s], ['V', E.v], ['G', E.g]]) txt(g, c, X(BOARD.x + side * x), Y(triplet(list[14]).z) + 18, 'dg-colhead', { 'text-anchor': 'middle' });
      list.forEach((name) => {
        const t = triplet(name);
        let n = null;
        for (const p of [t.S, t.V, t.G]) { const k = used.get(`${p.x.toFixed(2)}:${p.z.toFixed(2)}`); if (k) n = k; el('circle', { cx: X(p.x), cy: Y(p.z), r: 3.4, class: k ? 'dg-pin on' : 'dg-pin' }, g); }
        if (n) badge(g, n, X(BOARD.x + side * (NOTCH.w / 2 + 3.4)), Y(t.z));
      });
    }
    const e = comp('esp32'), D = DIM.esp32;
    el('rect', { x: X(BOARD.x - D.w / 2), y: Y(ESP_Z - D.l / 2), width: D.w * K, height: D.l * K, rx: 5, class: 'dg-esp' }, e);
    el('rect', { x: X(BOARD.x - 8), y: Y(ESP_Z + D.l / 2 - 25.5), width: 16 * K, height: 17.6 * K, rx: 3, class: 'dg-shield' }, e);
    el('rect', { x: X(BOARD.x - 4.5), y: Y(ESP_Z - D.l / 2) - 6, width: 9 * K, height: 7 * K, rx: 6, class: 'dg-usb' }, e);
    txt(e, 'ESP32', X(BOARD.x), Y(ESP_Z + 4), 'dg-esptext', { 'text-anchor': 'middle' });
    for (const [side, list] of [[1, ESP_L], [-1, ESP_R]]) list.forEach((name) => {
      const t = triplet(name);
      txt(e, name.replace(/^D(?=\d)/, ''), X(BOARD.x + side * 10.2), Y(t.z) + 3.2, 'dg-pinlabel inv', { 'text-anchor': side > 0 ? 'end' : 'start' });
    });
  }

  // 7 botões prontos (acordes)
  CHORDS.forEach((ch, k) => {
    const g = comp('keys', 'c' + k), B = DIM.btn, x = CHORD_X[k];
    el('rect', { x: X(x - B.w / 2), y: Y(BTN_PCB_Z - B.l / 2), width: B.w * K, height: B.l * K, rx: 3, class: 'dg-mod' }, g);
    el('rect', { x: X(x - 6), y: Y(CAP_Z - 6), width: 12 * K, height: 12 * K, rx: 3, class: 'dg-sw' }, g);
    el('circle', { cx: X(x), cy: Y(CAP_Z), r: (B.cap / 2) * K, fill: '#1b1b1d', class: 'dg-cap' }, g);
    txt(g, ch, X(x), Y(CAP_Z + 9) + 4, 'dg-btnlabel', { 'text-anchor': 'middle' });
    BTN_PINS.forEach((_, j) => el('rect', { x: X(x + (j - 1) * PITCH) - 2.6, y: Y(BTN_PCB_Z - B.l / 2) - 3, width: 5.2, height: 6, class: 'dg-hdr' }, g));
    badge(g, CABLES.find((c) => c.id === 'c' + k).n, X(x + B.w / 2) + 4, Y(BTN_PCB_Z - B.l / 2) - 4);
  });
  // faixa de LEDs (TM1638), em cima da tampa
  {
    const g = comp('tm'), T = DIM.tm, p = POS.tm;
    el('rect', { x: X(p.x - T.w / 2), y: Y(p.z - T.d / 2), width: T.w * K, height: T.d * K, rx: 4, class: 'dg-tmpcb' }, g);
    el('rect', { x: X(tmCol(0) - 4), y: Y(p.z - 8.5), width: (8 * T.pitch) * K, height: 14 * K, rx: 3, class: 'dg-seg' }, g);
    txt(g, '1.1  096', X(p.x + T.colX), Y(p.z + 0.5) + 6, 'dg-segtext', { 'text-anchor': 'middle' });
    TM_KEYS.forEach((key, i) => {
      el('circle', { cx: X(tmCol(i)), cy: Y(p.z - T.d / 2 + 7.2), r: 1.6 * K, class: 'dg-led' }, g);
      el('circle', { cx: X(tmCol(i)), cy: Y(p.z + T.d / 2 - 8), r: 2.2 * K, class: 'dg-tmkey' }, g);
      txt(g, key.label, X(tmCol(i)), Y(p.z + T.d / 2 + 2.6), 'dg-pinlabel', { 'text-anchor': 'middle' });
    });
    TM_PINS.forEach((_, j) => el('rect', { x: X(p.x - T.w / 2 + 2.2) - 2.6, y: Y(p.z + (j - 2) * PITCH) - 2.6, width: 5.2, height: 5.2, class: 'dg-hdr' }, g));
    el('rect', { x: X(TM_SLOT.x - TM_SLOT.w / 2), y: Y(TM_SLOT.z - TM_SLOT.l / 2), width: TM_SLOT.w * K, height: TM_SLOT.l * K, rx: 6, class: 'dg-slot' }, g);
    txt(g, 'FAIXA DE LEDs · fenda pro cabo', X(p.x - T.w / 2), Y(p.z - T.d / 2) - 8, 'dg-title');
    badge(g, nOf('tm'), X(p.x - T.w / 2) - 4, Y(p.z - T.d / 2) + 4);
  }
  // joystick (conector virado pro cérebro, −z)
  {
    const g = comp('joy'), J = DIM.joy, s = POS.joy;
    el('rect', { x: X(JOY_PCB.x - J.w / 2), y: Y(JOY_PCB.z - J.d / 2), width: J.w * K, height: J.d * K, rx: 3, class: 'dg-mod' }, g);
    el('rect', { x: X(s.x - 8.5), y: Y(s.z - 8.5), width: 17 * K, height: 17 * K, rx: 4, class: 'dg-joyframe' }, g);
    el('circle', { cx: X(s.x), cy: Y(s.z), r: (DIM.joyCap.d / 2) * K, class: 'dg-joycap' }, g);
    el('circle', { cx: X(s.x), cy: Y(s.z), r: 8, class: 'dg-joydot' }, g);
    JOY_PINS.forEach((_, j) => el('rect', { x: X(JOY_PCB.x - (j - 2) * PITCH) - 2.6, y: Y(JOY_PCB.z - J.d / 2) - 3, width: 5.2, height: 6, class: 'dg-hdr' }, g));
    txt(g, 'MOOD · clique = ARPEJO', X(s.x), Y(s.z + J.d / 2 + 2) + 6, 'dg-fnlabel', { 'text-anchor': 'middle' });
    badge(g, nOf('joy'), X(JOY_PCB.x + J.w / 2) + 4, Y(JOY_PCB.z - J.d / 2) + 4);
  }
  // knobs (encoders KY-040 presos na tampa)
  for (const k of KNOBS) {
    const g = comp(k.id), N = DIM.enc, xa = k.x + k.side * N.shaftOff, xb = k.x - k.side * (N.l - N.shaftOff);
    el('rect', { x: X(Math.min(xa, xb)), y: Y(k.z - N.w / 2), width: N.l * K, height: N.w * K, rx: 3, class: 'dg-mod' }, g);
    el('circle', { cx: X(k.x), cy: Y(k.z), r: ((k.big ? DIM.knobBig.d : DIM.knob.d) / 2) * K, class: 'dg-knob' }, g);
    el('line', { x1: X(k.x), y1: Y(k.z) - 10, x2: X(k.x), y2: Y(k.z) - 38, class: 'dg-knobmark' }, g);
    ENC_PINS.forEach((_, j) => el('rect', { x: X(xb) - 3, y: Y(k.z + k.side * (j - 2) * PITCH) - 2.6, width: 6, height: 5.2, class: 'dg-hdr' }, g));
    txt(g, k.label, X(k.x), Y(k.z + (k.big ? 17 : 14)), 'dg-fnlabel', { 'text-anchor': 'middle' });
    badge(g, CABLES.find((c) => c.id === k.id).n, X(k.x - k.side * 4), Y(k.z - N.w / 2) - 6);
  }
  // tela (por cima da tampa, pinos caindo no recorte)
  {
    const g = comp('oled'), O = DIM.oled, p = POS.oled;
    el('rect', { x: X(p.x - O.w / 2 - 2), y: Y(p.z - O.d / 2), width: (O.w + 4) * K, height: (O.d + 2) * K, rx: 6, class: 'dg-mframe' }, g);
    el('rect', { x: X(p.x - O.w / 2), y: Y(p.z - O.d / 2), width: O.w * K, height: O.d * K, rx: 3, class: 'dg-oledpcb' }, g);
    el('rect', { x: X(p.x - O.glassW / 2), y: Y(p.z + O.glassZ - O.glassD / 2), width: O.glassW * K, height: O.glassD * K, rx: 2, class: 'dg-glass' }, g);
    txt(g, 'P1 PIANO   ECO', X(p.x), Y(p.z + O.glassZ - 5.5), 'dg-oledtext', { 'text-anchor': 'middle' });
    txt(g, 'Am7', X(p.x), Y(p.z + O.glassZ + 1.5), 'dg-oledtext big', { 'text-anchor': 'middle' });
    for (let i = 0; i < 4; i++) el('rect', { x: X(p.x - 11), y: Y(p.z + O.glassZ + 3.5 + i * 1.3), width: (6 + i * 4) * K, height: 0.8 * K, class: 'dg-lane' }, g);
    OLED_PINS.forEach((_, j) => { const x = X(p.x + (j - 1.5) * PITCH); el('rect', { x: x - 2.6, y: Y(p.z - O.d / 2 + 1.6) - 3, width: 5.2, height: 6, class: 'dg-hdr' }, g); });
    badge(g, nOf('oled'), X(p.x + O.w / 2) + 6, Y(p.z - O.d / 2) + 4);
  }
  // amplificador + alto-falante
  {
    const g = comp('lm'), L = DIM.lm, p = POS.lm;
    el('rect', { x: X(p.x - L.w / 2), y: Y(p.z - L.d / 2), width: L.w * K, height: L.d * K, rx: 3, class: 'dg-ampcb' }, g);
    LM_PINS.forEach((n, j) => { const y = Y(p.z + (1.5 - j) * PITCH); el('circle', { cx: X(p.x - L.w / 2 + 1.4), cy: y, r: 3, class: 'dg-hdr' }, g); txt(g, n, X(p.x - L.w / 2 + 3.4), y + 3, 'dg-pinlabel tiny inv'); });
    el('rect', { x: X(p.x + L.w / 2 - 7.1), y: Y(p.z - 3.8), width: 7 * K, height: 7.6 * K, rx: 2, class: 'dg-term' }, g);
    txt(g, 'LM386', X(p.x), Y(p.z + L.d / 2) + 16, 'dg-fnlabel', { 'text-anchor': 'middle' });
    badge(g, nOf('audio'), X(p.x - L.w / 2) - 2, Y(p.z + L.d / 2) + 6); badge(g, nOf('power'), X(p.x - L.w / 2) + 18, Y(p.z + L.d / 2) + 6);
    const sp = comp('speaker'), S = POS.speaker;
    for (const [r, cls] of [[20, 'dg-spk'], [14, 'dg-spkin'], [6, 'dg-spkin']]) el('circle', { cx: X(S.x), cy: Y(S.z), r: r * K, class: cls }, sp);
    txt(sp, 'ALTO-FALANTE', X(S.x), Y(S.z - 20) - 8, 'dg-fnlabel', { 'text-anchor': 'middle' });
    badge(sp, nOf('spk'), X(S.x + 16), Y(S.z + 15));
  }

  // fios
  const wires = CABLES.map((c, ci) => {
    const g = el('g', { class: 'dg-wire', 'data-n': c.n, 'data-part': c.part, tabindex: 0 }, gWire);
    for (const w of c.wires) {
      const { d, a, b } = wirePath(w, ci);
      el('path', { d, class: 'dg-hit' }, g);
      el('path', { d, class: `dg-outline w-${w.color}` }, g);
      el('path', { d, class: 'dg-core', stroke: WIRE_COLORS[w.color] }, g);
      for (const p of [a, b]) el('circle', { cx: p[0], cy: p[1], r: 2.4, class: `dg-end w-${w.color}`, fill: WIRE_COLORS[w.color] }, g);
    }
    return { c, g };
  });

  // ── interação ──
  let step = 0;
  const legend = `<ul class="dg-list"><li><i class="sw-black"></i>preto → G (terra)</li><li><i class="sw-red"></i>vermelho → V (3,3 V) · no cabo 15, S do VIN (5 V)</li><li><i class="sw-white"></i>branco → S (sinal)</li></ul>`;
  function idle() {
    const s = STEPS.find((x) => x.n === step);
    info.innerHTML = s
      ? `<p class="mono">passo ${s.n} de ${STEPS.length}</p><h3>${s.title}</h3><p class="dg-route">${s.text}</p>${legend}<p class="dg-hint">toque num cabo ou numa peça pra ver de onde sai e onde entra</p>`
      : `<p class="mono">${CABLES.length} cabos · ${CABLES.reduce((s, c) => s + c.wires.length, 0)} fios · 0 solda</p><h3>Um cabo, um número.</h3><p class="dg-route">Cada peça pronta ganha um cabo em fita. Ele corre pelo fundo (ou reto pelo ar, nos knobs), sobe em pé pelo recorte da tampa e encaixa na trinca com o mesmo número impresso na borda.</p>${legend}<p class="dg-hint">toque num cabo ou numa peça pra ver de onde sai e onde entra</p>`;
  }
  function showCable(c) {
    const rows = c.wires.map((w) => `<li><i class="sw-${w.color}"></i>${partLabel(c)} ${w.aLabel} → ${w.bLabel}<span class="mono">${COLOR_NAME[w.color]}</span></li>`).join('');
    const gp = GPIO[c.gpio] !== undefined ? ` · GPIO ${GPIO[c.gpio]}` : '';
    info.innerHTML = `<p class="mono">cabo ${c.n} · passo ${c.step}</p><h3>${c.label}</h3><p class="dg-route">porta ${c.gpio}${gp}</p><ul class="dg-list">${rows}</ul><p class="dg-tags mono">${KIND_LABEL[c.kind]}</p><p class="dg-hint">${PARTS[c.part]?.desc || ''}</p>`;
  }
  function showPart(id) {
    const p = PARTS[id]; if (!p) return;
    const list = CABLES.filter((c) => c.part === id).map((c) => `<li><b class="dg-n">${c.n}</b>${c.label} → ${c.gpio}</li>`).join('');
    info.innerHTML = `<p class="mono">peça</p><h3>${p.name}</h3><p class="dg-route">${p.desc}</p>${list ? `<ul class="dg-list">${list}</ul>` : ''}`;
  }
  function setFocus(f) {
    svg.classList.toggle('focus', !!f);
    for (const { c, g } of wires) g.classList.toggle('on', !!f && (f.n ? c.n === f.n : c.part === f.part));
    const fc = f?.n ? CABLES.find((c) => c.n === f.n) : null;
    for (const g of Object.values(comps)) {
      const part = g.dataset.part, key = g.dataset.key;
      let hit = false;
      if (fc) hit = part === 'board' || part === 'esp32' || (key ? key === fc.id : part === fc.part);
      else if (f) hit = part === f.part;
      g.classList.toggle('on', hit);
    }
    svg.querySelectorAll('.dg-badge').forEach((b) => b.classList.toggle('on', !!f?.n && Number(b.dataset.n) === f.n));
    if (!f) idle(); else if (f.n) showCable(fc); else showPart(f.part);
  }
  for (const { c, g } of wires) {
    g.addEventListener('pointerenter', () => setFocus({ n: c.n }));
    g.addEventListener('focus', () => setFocus({ n: c.n }));
    g.addEventListener('click', () => setFocus({ n: c.n }));
  }
  for (const g of Object.values(comps)) {
    const f = () => setFocus({ part: g.dataset.part });
    g.addEventListener('pointerenter', f); g.addEventListener('focus', f); g.addEventListener('click', f);
  }
  svg.addEventListener('pointerleave', () => setFocus(null));

  const chips = [{ n: 0, title: 'Todos' }, ...STEPS].map((s) => {
    const b = document.createElement('button'); b.className = 'tag'; b.type = 'button';
    b.textContent = s.n ? `${s.n} · ${s.title}` : s.title;
    b.setAttribute('aria-pressed', String(s.n === 0));
    b.addEventListener('click', () => {
      step = s.n;
      chips.forEach((x, i) => x.setAttribute('aria-pressed', String(i === s.n)));
      for (const { c, g } of wires) { g.classList.toggle('hidden', !!step && c.step > step); g.classList.toggle('done', !!step && c.step < step); }
      setFocus(null);
      onStep?.(step);
    });
    bar.append(b);
    return b;
  });
  idle();
}
