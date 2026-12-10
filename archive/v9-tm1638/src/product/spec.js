// FAÍSCA-01 · v9 — fonte única de medidas, posições e ligações. As rotas dos fios ficam em wiring.js.
// 1 unidade = 1 mm · x → direita · z → pra quem toca (frente) · y → cima · topo da base impressa em y = 0.
//
// 100% sem solda: só módulos prontos, com pinos já soldados de fábrica, ligados por jumpers fêmea-fêmea.
// O cérebro fica no meio, à mostra no recorte da tampa. Cada cabo tem um número; a trinca G · V · S da
// placa onde ele entra tem o mesmo número impresso na borda do recorte. Montagem estilo LEGO.

export const PITCH = 2.54;

export const BOX = {
  w: 220, d: 150, r: 12,
  base: 4, boss: 3, standoff: 25, lid: 3, foot: 4,
  posts: [[-104, -69], [104, -69], [-104, 69], [104, 69]],
};
export const LID_Y = BOX.boss + BOX.standoff;        // 28 · face de baixo da tampa
export const LID_TOP = LID_Y + BOX.lid;              // 31
export const HEIGHT = BOX.foot + BOX.base + LID_TOP; // 39 sem capas, knobs e telas
export const BOARD_Y = 18;                           // pedestal: o ESP32 fica acima do vidro
export const BTN_Y = 22;                             // placa dos botões (a capa encosta a aba embaixo da tampa)
export const ENC_Y = 19.9;                           // placa dos knobs (o corpo encosta embaixo da tampa)
export const NOTCH = { w: 74, front: -1.5, r: 7, mouth: 3 };

export const DIM = {
  esp32: { l: 55, w: 28, pcb: 1.6, rowGap: 25.4, pinShift: -3 },        // Smartkits "aprox. 55 × 28 × 13 mm"
  exp: { w: 53.4, l: 68.6, pcb: 1.6, sock: 8.5, sockShift: -6, s: 17.78, v: 20.32, g: 22.86 }, // "53,4 × 68,6 mm"
  btn: { w: 14, l: 20, pcb: 1.6, sw: 12, swH: 3.5, swZ: 3, cap: 11.5, flange: 13, capH: 7 },   // Smartkits "12 × 20 × 13 mm"
  tm: { w: 76.5, d: 50, pcb: 1.6, spacer: 4, pitch: 8.6, colX: 3 },      // Usinainfo "76,5 × 50 × 10 mm"
  enc: { w: 19, l: 26.5, pcb: 1.6, shaftOff: 9.5, body: 12.4, bodyH: 6.5, bushing: 7, bushingH: 6, shaft: 6, shaftL: 20 }, // KY-040 "32 × 19 × 30 mm" com pinos
  joy: { w: 26, d: 34, pcb: 1.6, stick: -3, pcbY: 10 },                   // KY-023
  joyCap: { d: 22, h: 9 },
  oled: { w: 27.3, d: 27.8, pcb: 1.6, glassW: 26.7, glassD: 19.3, glassT: 1.4, glassZ: 1.6, activeW: 21.74, activeD: 10.86, hole: [11.95, 12.15], lift: 0.6 },
  knob: { d: 19, h: 12 }, knobBig: { d: 26, h: 13 },
  lm: { w: 41, d: 14, pcb: 1.6, pad: 3 },                                 // LM386 "41 × 14 × 12 mm"
  speaker: { d: 40, h: 18 },
  housing: { sq: 2.54, len: 14.5 },
  wire: 1.3,                                                               // jumper 24 AWG com capa
};

// ── posições ──
export const BOARD = { x: 0, z: -40 };
export const PIN_Z0 = BOARD.z + DIM.exp.sockShift;        // −46
export const ESP_Z = PIN_Z0 - DIM.esp32.pinShift;         // −43
export const BOARD_FRONT = BOARD.z + DIM.exp.l / 2;       // −5,7

export const CHORDS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
export const CHORD_X = CHORDS.map((_, k) => -60 + k * 20);
export const CAP_Z = 63;                                  // centro das capas dos acordes
export const BTN_PCB_Z = CAP_Z - DIM.btn.swZ;             // centro da plaquinha
export const POS = {
  tm: { x: -61.75, z: 29 },          // faixa de LEDs, em cima da tampa
  oled: { x: 0, z: 9 },              // tela em cima da tampa; os pinos caem dentro do recorte
  joy: { x: 60, z: 12 },             // centro do manche
  speaker: { x: 86, z: -27 },
  lm: { x: 78, z: -60 },             // amplificador no fundo, embaixo do knob EFEITO
};
export const KNOBS = [
  { id: 'tempo', label: 'TEMPO·VOL', x: -80, z: -44, side: -1, hint: 'aperte: troca' },
  { id: 'fx', label: 'EFEITO', x: 80, z: -58.5, side: 1, big: true, hint: 'aperte: troca' },
];
export const knobById = Object.fromEntries(KNOBS.map((k) => [k.id, k]));
// placa do joystick: conector virado pra trás (−z)
export const JOY_PCB = { x: POS.joy.x, z: POS.joy.z + DIM.joy.stick };
export const DECKS = [{ id: 'keys', x: 0, z: BTN_PCB_Z, w: 154, d: 22 }];
export const OLED_SCREWS = [[-17.5, POS.oled.z + 10.1], [17.5, POS.oled.z + 10.1]];
export const TM_HOLES = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => [POS.tm.x + sx * (DIM.tm.w / 2 - 3), POS.tm.z + sz * (DIM.tm.d / 2 - 3)]);
export const TM_SLOT = { x: POS.tm.x - DIM.tm.w / 2 - 4.6, z: POS.tm.z, w: 3.4, l: 10 };
// colunas da faixa de LEDs (LED, dígito e tecla alinhados)
export const tmCol = (i) => POS.tm.x + DIM.tm.colX + (i - 3.5) * DIM.tm.pitch;

// ── ESP32 e placa de expansão ──
export const ESP_L = ['EN', 'VP', 'VN', 'D34', 'D35', 'D32', 'D33', 'D25', 'D26', 'D27', 'D14', 'D12', 'D13', 'GND', 'VIN'];
export const ESP_R = ['D23', 'D22', 'TX0', 'RX0', 'D21', 'D19', 'D18', 'D5', 'TX2', 'RX2', 'D4', 'D2', 'D15', 'GND', '3V3'];
export const GPIO = { VP: 36, VN: 39, D34: 34, D35: 35, D32: 32, D33: 33, D25: 25, D26: 26, D27: 27, D14: 14, D12: 12, D13: 13, D23: 23, D22: 22, D21: 21, D19: 19, D18: 18, D5: 5, TX2: 17, RX2: 16, D4: 4, D2: 2, D15: 15, VIN: 'VIN' };
export function triplet(name) {
  let side = 'L', i = ESP_L.indexOf(name);
  if (i < 0) { side = 'R'; i = ESP_R.indexOf(name); }
  const sx = side === 'L' ? 1 : -1, z = PIN_Z0 + (7 - i) * PITCH;
  const { s, v, g } = DIM.exp;
  return { name, side, i, z, sx, S: { x: BOARD.x + sx * s, z }, V: { x: BOARD.x + sx * v, z }, G: { x: BOARD.x + sx * g, z } };
}

// Mapa de pinos (23 GPIO, todos usados). Regras que o mapa respeita:
//  · joystick nos ADC · DAC só no 25/26 · D2 (LED da placa) só como saída · D12 nunca puxado pra cima no boot
//  · cada cabo pega trincas vizinhas, na ordem em que as peças estão em volta da placa
export const PINMAP = {
  chords: ['D19', 'D21', 'VP', 'VN', 'D34', 'D35', 'D27'],
  tm: { stb: 'D15', clk: 'D2', dio: 'D4' },
  oled: { scl: 'D23', sda: 'D22' },
  joy: { x: 'D32', y: 'D33', sw: 'D25' },
  tempo: { clk: 'TX2', dt: 'D5', sw: 'D18' },
  fx: { clk: 'D14', dt: 'D13', sw: 'D12' },
  dac: 'D26',
  power: 'VIN',
};

export const BTN_PINS = ['GND', 'VCC', 'OUT'];
export const TM_PINS = ['VCC', 'GND', 'STB', 'CLK', 'DIO'];
export const JOY_PINS = ['GND', '+5V', 'VRx', 'VRy', 'SW'];
export const OLED_PINS = ['GND', 'VCC', 'SCL', 'SDA'];
export const ENC_PINS = ['GND', '+', 'SW', 'DT', 'CLK'];
export const LM_PINS = ['IN', 'GND', 'GND', 'VCC'];     // da frente (+z) pra trás

export const PARTS = {
  esp32: { name: 'ESP32 DevKit V1', desc: 'O cérebro, à mostra no recorte da tampa. Grava as 4 pistas, toca a bateria, lê tudo e desenha as duas telas. O USB-C entra por trás.' },
  board: { name: 'Placa de expansão', desc: 'Cada pino do ESP32 vira uma trinca G · V · S (terra, 3,3 V, sinal). Os cabos encaixam nela, no número impresso ao lado. Jumper em 3V3.' },
  keys: { name: 'Acordes I–VII', desc: '7 módulos de botão com capa preta, prontos. Cada um encaixa no seu berço impresso e tem o seu cabo de 3 fios.' },
  tm: { name: 'Faixa de LEDs', desc: 'Módulo TM1638 pronto: 8 teclas, 8 LEDs vermelhos e 8 dígitos. Pistas 1–4, REC, PLAY, SOM e BATIDA. Só 3 fios de sinal.' },
  oled: { name: 'Tela OLED 0,96"', desc: 'O mapa da música: o acorde grande e as 4 pistas rodando, com a agulha passando.' },
  joy: { name: 'Joystick MOOD', desc: 'Empurre pra mudar a cor do acorde (sétima, nona, sus…). Clique pra ligar o arpejo na pista.' },
  tempo: { name: 'Knob TEMPO · VOLUME', desc: 'Encoder KY-040 preso na tampa pela porca. Gira sem fim: 60 a 160 BPM. Apertar troca pra VOLUME (e de volta).' },
  fx: { name: 'Knob EFEITO', desc: 'O knob grande. Girar = quanto efeito na pista; apertar = troca (eco, filtro, sweep, gate, drive, lo-fi, reverb, pump).' },
  lm: { name: 'Amplificador LM386', desc: 'Módulo pronto com borne de parafuso. Recebe o som do DAC do ESP32 (pino 26) e empurra o alto-falante.' },
  speaker: { name: 'Alto-falante 40 mm', desc: '8 Ω, 2 W, num anel impresso embaixo da grade de furinhos. Os fios entram no borne e você aperta o parafuso.' },
};

export const STEPS = [
  { n: 1, title: 'Acordes', text: 'Os 7 botões, um cabo de 3 fios cada (cabos 1 a 7). Preto no G, vermelho no V, branco no S.' },
  { n: 2, title: 'Faixa de LEDs e tela', text: 'A faixa de LEDs (cabo 8) desce pela fenda da tampa. A tela (cabo 9) cai direto no recorte.' },
  { n: 3, title: 'Joystick e knobs', text: 'Joystick (cabo 10) e os dois knobs: TEMPO·VOL (11) e EFEITO (12).' },
  { n: 4, title: 'Som', text: 'Amplificador: sinal (13) e força (14). Os 2 fios do alto-falante vão no borne (15): aperte com a chave.' },
];
export const ASSEMBLY = [
  { t: 'Cérebro', d: 'Encaixe o ESP32 na placa de expansão (jumper em 3V3) e a placa no pedestal da base.', min: 2 },
  { t: 'Peças de baixo', d: 'Os 7 botões caem nos berços, o joystick nos pilares, o amplificador no degrau e o alto-falante no anel.', min: 4 },
  { t: 'Peças da tampa', d: 'Os 2 knobs presos pela porca; a tela e a faixa de LEDs aparafusadas por cima.', min: 6 },
  { t: 'Fechar', d: 'Feche com 4 parafusos. As pontas dos cabos ficam soltas dentro do recorte.', min: 2 },
  { t: 'Ligar', d: 'Cada cabo vai na trinca com o mesmo número impresso na borda do recorte. Preto no G.', min: 8 },
  { t: 'Tocar', d: 'USB-C no recorte de trás. Aperte REC e toque: a pista 1 grava 2 compassos e já volta tocando.', min: 1 },
];

// ── cabos ──
// Os fios de cada cabo vão na ordem da fita: do fio de dentro (perto da placa) pro de fora.
// b = ponta na placa (trinca) · a = ponta na peça (pino pelo nome)
const W = (color, pin, b, aLabel, bLabel) => ({ color, a: { pin }, b, aLabel, bLabel });
const T = (name) => { const t = triplet(name); return { G: { t: 'board', ...t.G, row: name }, V: { t: 'board', ...t.V, row: name }, S: { t: 'board', ...t.S, row: name }, t }; };
const lab = (c, n) => `${c} ${n}`;
export const CABLES = [
  ...CHORDS.map((ch, k) => {
    const g = PINMAP.chords[k], P = T(g);
    return { n: k + 1, id: 'c' + k, step: 1, label: `acorde ${ch}`, part: 'keys', kind: 'FF', gpio: g, wires: [
      W('black', 'GND', P.G, 'GND', lab('G', g)), W('red', 'VCC', P.V, 'VCC', lab('V', g)), W('white', 'OUT', P.S, 'OUT', lab('S', g)),
    ] };
  }),
  (() => {
    const { stb, clk, dio } = PINMAP.tm, A = T(stb), B = T(clk), C = T(dio);
    return { n: 8, id: 'tm', step: 2, label: 'faixa de LEDs', part: 'tm', kind: 'FF', gpio: `${stb} · ${clk} · ${dio}`, wires: [
      W('red', 'VCC', A.V, 'VCC', lab('V', stb)), W('black', 'GND', C.G, 'GND', lab('G', dio)),
      W('white', 'STB', A.S, 'STB', lab('S', stb)), W('white', 'CLK', B.S, 'CLK', lab('S', clk)), W('white', 'DIO', C.S, 'DIO', lab('S', dio)),
    ] };
  })(),
  (() => {
    const { scl, sda } = PINMAP.oled, C = T(scl), D = T(sda);
    return { n: 9, id: 'oled', step: 2, label: 'tela', part: 'oled', kind: 'FF', gpio: `${scl} + ${sda}`, wires: [
      W('black', 'GND', C.G, 'GND', lab('G', scl)), W('red', 'VCC', C.V, 'VCC', lab('V', scl)),
      W('white', 'SCL', C.S, 'SCL', lab('S', scl)), W('white', 'SDA', D.S, 'SDA', lab('S', sda)),
    ] };
  })(),
  (() => {
    const { x, y, sw } = PINMAP.joy, X = T(x), Y = T(y), S = T(sw);
    return { n: 10, id: 'joy', step: 3, label: 'joystick', part: 'joy', kind: 'FF', gpio: `${x} · ${y} · ${sw}`, wires: [
      W('black', 'GND', X.G, 'GND', lab('G', x)), W('red', '+5V', X.V, '+5V', `V ${x} (3,3 V)`),
      W('white', 'VRx', X.S, 'VRx', lab('S', x)), W('white', 'VRy', Y.S, 'VRy', lab('S', y)), W('white', 'SW', S.S, 'SW', lab('S', sw)),
    ] };
  })(),
  (() => {
    const { clk, dt, sw } = PINMAP.tempo, A = T(clk), B = T(dt), S = T(sw);
    return { n: 11, id: 'tempo', step: 3, label: 'knob TEMPO·VOL', part: 'tempo', kind: 'FF', gpio: `${clk} · ${dt} · ${sw}`, wires: [
      W('black', 'GND', S.G, 'GND', lab('G', sw)), W('red', '+', S.V, '+', lab('V', sw)),
      W('white', 'SW', S.S, 'SW', lab('S', sw)), W('white', 'DT', B.S, 'DT', lab('S', dt)), W('white', 'CLK', A.S, 'CLK', lab('S', clk)),
    ] };
  })(),
  (() => {
    const { clk, dt, sw } = PINMAP.fx, A = T(clk), B = T(dt), S = T(sw);
    return { n: 12, id: 'fx', step: 3, label: 'knob EFEITO', part: 'fx', kind: 'FF', gpio: `${clk} · ${dt} · ${sw}`, wires: [
      W('black', 'GND', S.G, 'GND', lab('G', sw)), W('red', '+', S.V, '+', lab('V', sw)),
      W('white', 'SW', S.S, 'SW', lab('S', sw)), W('white', 'DT', B.S, 'DT', lab('S', dt)), W('white', 'CLK', A.S, 'CLK', lab('S', clk)),
    ] };
  })(),
  (() => {
    const g = PINMAP.dac, P = T(g);
    return { n: 13, id: 'audio', step: 4, label: 'som do amplificador', part: 'lm', kind: 'FF', gpio: `${g} (DAC)`, wires: [
      W('black', 'GND', P.G, 'GND', lab('G', g)), W('white', 'IN', P.S, 'IN', `S ${g} (DAC)`),
    ] };
  })(),
  (() => {
    const g = PINMAP.power, P = T(g);
    return { n: 14, id: 'power', step: 4, label: 'força do amplificador', part: 'lm', kind: 'FF', gpio: 'VIN (5 V do USB)', wires: [
      W('black', 'GND', P.G, 'GND', 'G VIN'), W('red', 'VCC', P.S, 'VCC', 'S VIN (5 V)'),
    ] };
  })(),
  { n: 15, id: 'spk', step: 4, label: 'alto-falante', part: 'speaker', kind: 'SPK', gpio: 'borne', wires: [
    { color: 'red', a: { t: 'spk', j: 0 }, b: { t: 'term', j: 0 }, aLabel: '+', bLabel: 'borne +' },
    { color: 'black', a: { t: 'spk', j: 1 }, b: { t: 'term', j: 1 }, aLabel: '−', bLabel: 'borne −' },
  ] },
];
CABLES.forEach((c) => c.wires.forEach((w, k) => { w.slot = k; }));
export const JUMPERS_USED = CABLES.filter((c) => c.kind === 'FF').reduce((s, c) => s + c.wires.length, 0);   // 52
export const WIRE_COLORS = { red: '#d4372c', black: '#1c1c1e', white: '#f1efe9' };
export const KIND_LABEL = { FF: 'jumpers fêmea-fêmea', SPK: 'fios do alto-falante, apertados no borne' };

// ── tampa ──
export const inNotch = (x, z) => Math.abs(x - BOARD.x) < NOTCH.w / 2 - 0.8 && z < NOTCH.front - 0.8;
export function lidHoles() {
  const holes = [];
  for (const [x, z] of BOX.posts) holes.push({ x, z, d: 3.4 });
  for (const x of CHORD_X) holes.push({ x, z: CAP_Z, d: 12.2 });
  holes.push({ x: POS.joy.x, z: POS.joy.z, d: 18 });
  for (const k of KNOBS) holes.push({ x: k.x, z: k.z, d: 7.4 });
  for (const [x, z] of OLED_SCREWS) holes.push({ x, z, d: 3.4 });
  for (const [x, z] of TM_HOLES) holes.push({ x, z, d: 3.4 });
  holes.push({ slot: true, x: TM_SLOT.x, z: TM_SLOT.z, w: TM_SLOT.w, l: TM_SLOT.l });
  const S = POS.speaker;
  for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) {
    const x = i * 3.2, z = j * 3.2;
    if (Math.hypot(x, z) <= 17) holes.push({ x: S.x + x, z: S.z + z, d: 1.6 });
  }
  return holes;
}
