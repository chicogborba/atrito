// ─────────────────────────────────────────────────────────────
//  FAÍSCA-01 · fonte única da verdade (mm)
//  Tela de pontos EM CIMA da tampa (colada com dupla face), fios descendo por uma fenda.
//  Embaixo: ESP32, protoboard, amplificador, alto-falante. 4 knobs + 8 parafusos de toque.
//  Eixos: X → direita · Y ↑ cima · Z → frente
// ─────────────────────────────────────────────────────────────

export const PITCH = 2.54;

export const BOX = {
  w: 184, d: 104, t: 3, radius: 6,
  standoff: 30,
  standoffXY: [[-86, -46], [86, -46], [-86, 46], [86, 46]],
  feet: [[-78, -38], [78, -38], [-78, 38], [78, 38]],
  footH: 4,
};
export const TOP_Y = BOX.standoff;
export const TOP_SURFACE = BOX.standoff + BOX.t;

export const SOUNDS = [
  { id: 'bumbo', label: 'BUMBO', voices: ['808', 'SECO', 'TOM', 'SUB'] },
  { id: 'caixa', label: 'CAIXA', voices: ['CAIXA', 'PALMA', 'ARO', 'LATA'] },
  { id: 'chimbal', label: 'CHIMBAL', voices: ['FECHA', 'ABRE', 'XEQUE', 'SINO'] },
  { id: 'nota', label: 'NOTA', voices: ['BAIXO', 'PLUCK', 'VIDRO', 'BIT'] },
];

export const PAD_X = [-70, -50, -30, -10, 10, 30, 50, 70];
export const PAD_Z = 34;
export const KNOB_X = [-60, -32, -4, 24];
export const KNOB_Z = 8;

export const CONTROLS = {
  knobs: [
    { id: 'tom', label: 'TOM', pin: 'VP', gpio: 36 },
    { id: 'cor', label: 'COR', pin: 'VN', gpio: 39 },
    { id: 'volume', label: 'VOLUME', pin: 'D34', gpio: 34 },
    { id: 'tempo', label: 'TEMPO', pin: 'D35', gpio: 35 },
  ],
  pads: [
    { id: 'bumbo', label: 'BUMBO', pin: 'D32', gpio: 32, kind: 'som' },
    { id: 'caixa', label: 'CAIXA', pin: 'D33', gpio: 33, kind: 'som' },
    { id: 'chimbal', label: 'CHIMBAL', pin: 'D27', gpio: 27, kind: 'som' },
    { id: 'nota', label: 'NOTA', pin: 'D14', gpio: 14, kind: 'som' },
    { id: 'play', label: 'PLAY', pin: 'D12', gpio: 12, kind: 'fn' },
    { id: 'rec', label: 'REC', pin: 'D13', gpio: 13, kind: 'fn' },
    { id: 'apaga', label: 'APAGA', pin: 'D15', gpio: 15, kind: 'fn' },
    { id: 'atrito', label: 'ATRITO', pin: 'D4', gpio: 4, kind: 'fn' },
  ],
  matrix: { din: 'D23', clk: 'D18', cs: 'D5' },
  dac: 'D25',
};

export const DIM = {
  esp32: { l: 51.5, w: 28.3, pcb: 1.6 },
  matrix: { w: 128, d: 32, led: 8, pcb: 1.6, lift: 2 },          // MAX7219 4 em 1 (FC-16), colada na tampa com fita de 2 mm
  pot: { pcbW: 24, pcbD: 21, can: 16, canH: 7, bushing: 7, bushingH: 7, shaft: 6, shaftH: 15 },
  knob: { d: 17, h: 15.5 },
  bb170: { w: 46.5, d: 34.5, h: 8.5 },
  lm386: { w: 41, d: 14, pcb: 1.6 },
  speaker: { d: 40, h: 12 },
  screw: { head: 5.7, headH: 1.65, len: 10 },
  dupont: { housing: 14, pin: 6, sq: 2.5 },
};

export const POS = {
  matrix: { x: -24, z: -27 },
  slot: { x: 58, z: -27, w: 5, d: 16 },          // fenda por onde os fios da tela descem
  speaker: { x: 74, z: -27 },
  esp32: { x: -40, z: -31 },
  bb: { x: 62, z: 25 },
  lm386: { x: 62, z: 0 },
};
export const CRADLE_FLOOR = 4;
export const MATRIX_TOP = TOP_SURFACE + DIM.matrix.lift + DIM.matrix.pcb + DIM.matrix.led;

// ESP32 de cabeça pra baixo, comprido em X, USB pra esquerda
export const ESP_L = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'];
export const ESP_R = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3'];
export function espPin(name, side) {
  for (const [s, list] of [['L', ESP_L], ['R', ESP_R]]) {
    if (side && s !== side) continue;
    const i = list.indexOf(name);
    if (i >= 0) return { x: POS.esp32.x + (7 - i) * PITCH, z: POS.esp32.z + (s === 'L' ? 12.7 : -12.7) };
  }
  throw new Error('pino desconhecido ' + name);
}

const ROWS = 'abcdefghij';
export function bbHole(col, row) {
  const r = ROWS.indexOf(row);
  const off = r < 5 ? -(1.5 + (4 - r)) : 1.5 + (r - 5);
  return { x: POS.bb.x + (col - 9) * PITCH, z: POS.bb.z + off * PITCH };
}

export const POT_PCB_Y = TOP_Y - DIM.pot.canH - 1.6;
export function potPin(k, pin) { return { x: KNOB_X[k] + (pin - 1) * PITCH, z: KNOB_Z - 10.5, y: POT_PCB_Y - 1.3 }; }
// cabos da tela: saem da ponta direita da placa (em cima da tampa) e descem pela fenda
export function matrixPin(pin) { return { x: POS.matrix.x + DIM.matrix.w / 2 + 1.5, z: POS.matrix.z - 5.08 + pin * PITCH, y: TOP_SURFACE + DIM.matrix.lift + 0.8 }; }
export function padPos(k) { return { x: PAD_X[k], z: PAD_Z }; }
export function lmPin(name) {
  const p = { VCC: 0, IN: 1, GND: 2 };
  if (name in p) return { x: POS.lm386.x - 18.2, z: POS.lm386.z + (p[name] - 1) * PITCH };
  return { x: POS.lm386.x + 18.2, z: POS.lm386.z + (name === 'SPK+' ? -0.5 : 0.5) * PITCH };
}

export const BB_PARTS = [
  { id: 'cap', kind: 'cap', label: 'Capacitor 10 µF', a: [3, 'c'], b: [5, 'c'] },
  { id: 'r10k', kind: 'resistor', bands: ['brown', 'black', 'orange', 'gold'], label: 'Resistor 10 kΩ', a: [5, 'd'], b: [9, 'd'] },
  { id: 'r2k2', kind: 'resistor', bands: ['red', 'red', 'red', 'gold'], label: 'Resistor 2,2 kΩ', a: [9, 'b'], b: [17, 'b'] },
];

// ligações: vermelho = 3,3 V / 5 V · preto = terra · branco = sinal. Só três cores, de propósito.
const bb = (col, row) => ({ t: 'bb', col, row });
const esp = (pin, side) => ({ t: 'esp', pin, side });
const W = (id, step, kind, color, a, b) => ({ id, step, kind, color, a, b });
export const WIRES = [
  W('l3v3', 4, 'MM', 'red', bb(1, 'e'), bb(1, 'f')),
  W('lgnd', 4, 'MM', 'black', bb(17, 'e'), bb(17, 'f')),
  W('e3v3', 6, 'MF', 'red', bb(1, 'a'), esp('3V3')),
  W('egnd', 6, 'MF', 'black', bb(17, 'a'), esp('GND', 'R')),
  W('evin', 6, 'MF', 'red', bb(15, 'a'), esp('VIN')),
  W('dac', 7, 'MF', 'white', bb(3, 'a'), esp('D25')),
  W('lmin', 7, 'MF', 'white', bb(9, 'a'), { t: 'lm', pin: 'IN' }),
  W('lmv', 7, 'MF', 'red', bb(15, 'b'), { t: 'lm', pin: 'VCC' }),
  W('lmg', 7, 'MF', 'black', bb(17, 'c'), { t: 'lm', pin: 'GND' }),
  W('mvcc', 9, 'MF', 'red', bb(15, 'c'), { t: 'mx', pin: 0 }),
  W('mgnd', 9, 'MF', 'black', bb(17, 'j'), { t: 'mx', pin: 1 }),
  W('mdin', 9, 'FF', 'white', esp('D23'), { t: 'mx', pin: 2 }),
  W('mcs', 9, 'FF', 'white', esp('D5'), { t: 'mx', pin: 3 }),
  W('mclk', 9, 'FF', 'white', esp('D18'), { t: 'mx', pin: 4 }),
  ...[0, 1, 2, 3].flatMap((k) => [
    W(`p${k}v`, 10, 'MF', 'red', bb(1, ['b', 'c', 'd', 'g'][k]), { t: 'pot', k, pin: 1 }),
    W(`p${k}g`, 10, 'MF', 'black', bb(17, ['d', 'g', 'h', 'i'][k]), { t: 'pot', k, pin: 0 }),
    W(`p${k}s`, 10, 'FF', 'white', esp(CONTROLS.knobs[k].pin), { t: 'pot', k, pin: 2 }),
  ]),
  ...CONTROLS.pads.map((p, k) => W(`pad${k}`, 11, 'MF', 'white', { t: 'pad', k }, esp(p.pin))),
];

export const WIRE_COLORS = { red: '#d8352c', black: '#1c1c1e', white: '#eeede8' };

export function topHoles() {
  const h = BOX.standoffXY.map(([x, z]) => ({ x, z, d: 3.4 }));
  KNOB_X.forEach((x) => h.push({ x, z: KNOB_Z, d: 7.6 }));
  PAD_X.forEach((x) => h.push({ x, z: PAD_Z, d: 3.4 }));
  h.push({ x: POS.slot.x, z: POS.slot.z, rect: true, w: POS.slot.w, d: POS.slot.d, r: 2.5 });
  for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) {
    const x = i * 4.4, z = j * 4.4;
    if (Math.hypot(x, z) < 12.5) h.push({ x: POS.speaker.x + x, z: POS.speaker.z + z, d: 2.4 });
  }
  return h;
}
export const BASE_HOLES = BOX.standoffXY.map(([x, z]) => ({ x, z, d: 3.4 }));
