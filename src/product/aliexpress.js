// Comparação Brasil × AliExpress dos eletrônicos do FAÍSCA-01.
// ATENÇÃO: os preços do AliExpress são FAIXAS ESTIMADAS por unidade, em US$, tiradas de buscas gerais
// (o AliExpress bloqueia leitura automática). Confira no link antes de decidir. `q` = termo de busca.
export const USD_BRL = 5.5;   // cotação aproximada — ajuste na página

const ali = (q) => `https://pt.aliexpress.com/w/wholesale-${encodeURIComponent(q.replace(/ /g, '-'))}.html`;

export const ALI = [
  { id: 'esp32', name: 'ESP32 DevKit V1 30 pinos USB-C (CH340)', qty: 1, usd: [3.5, 5.5], q: 'ESP32 30pin type-c CH340', tip: 'Confira: 30 pinos (não 38) e largura que encaixa na placa de expansão.' },
  { id: 'board', name: 'Placa de expansão ESP32 30 pinos', qty: 1, usd: [1.5, 3], q: 'ESP32 30pin expansion board GPIO', tip: 'Tem que ser a de 30 pinos com trinca G V S.' },
  { id: 'keys', name: 'Módulo botão 12 × 12 (3 pinos)', qty: 9, usd: [0.3, 0.7], q: '12x12 big button module 3pin', tip: 'Veja se vem com capa; saída com resistor pull-down.' },
  { id: 'caps', name: 'Capa branca 12 × 12 × 7,3', qty: 9, usd: [0.02, 0.06], q: '12x12x7.3 tactile switch cap white', tip: 'Vende em pacote de 25–100.' },
  { id: 'enc', name: 'Encoder KY-040', qty: 3, usd: [0.6, 1.2], q: 'KY-040 rotary encoder module', tip: 'Pacotes de 5 saem mais baratos por unidade.' },
  { id: 'joy', name: 'Joystick KY-023', qty: 1, usd: [0.5, 1.2], q: 'KY-023 joystick module', tip: '' },
  { id: 'oled', name: 'OLED 0,96" I2C branco SSD1306', qty: 1, usd: [1.5, 2.8], q: '0.96 OLED I2C SSD1306 white 128x64', tip: 'Às vezes dá pra achar a versão de placa preta.' },
  { id: 'lm', name: 'Módulo LM386', qty: 1, usd: [0.4, 1.0], q: 'LM386 amplifier module', tip: 'Confira se tem borne de parafuso pro alto-falante.' },
  { id: 'speaker', name: 'Alto-falante 40 mm 8 Ω 2 W', qty: 1, usd: [0.5, 1.2], q: '40mm speaker 8 ohm 2W', tip: '' },
  { id: 'jff', name: 'Jumpers fêmea-fêmea 20 cm (40 vias)', qty: 2, usd: [0.9, 1.6], q: 'dupont jumper female female 20cm 40pin', tip: 'Dá pra pegar 30 cm pros 4 cabos longos.' },
  { id: 'knobs', name: 'Knob de alumínio eixo 6 mm (MF-A)', qty: 3, usd: [0.3, 0.8], q: 'aluminum knob 6mm D shaft potentiometer', tip: 'Eixo do KY-040 é D 6 mm.' },
  { id: 'standoffs', name: 'Kit espaçadores latão M3 (~120 pç)', qty: 1, usd: [3, 6], q: 'M3 brass standoff kit', tip: 'Rende vários aparelhos.' },
  { id: 'ties', name: 'Abraçadeiras nylon 100 × 2,5 (100 un.)', qty: 1, usd: [0.6, 1.2], q: 'cable tie 2.5x100 black 100pcs', tip: '' },
];

// Brasil: o mesmo item na lista principal (bom.js) pelo id
export const BR_MAP = { esp32: 'esp32', board: 'board', keys: 'keys', caps: 'caps', enc: 'enc', joy: 'joy', oled: 'oled', lm: 'lm', speaker: 'speaker', jff: 'jff40', knobs: 'knobs', standoffs: 'standoffs', ties: 'ties' };

// Regras gerais de importação (programa Remessa Conforme). Podem ter mudado — confira na Receita Federal.
export const TAX_NOTE = 'Compras até US$ 50: imposto de importação de 20% + ICMS (~17–20%) por dentro, o que dá ~44% a mais. Acima de US$ 50: 60% com desconto de US$ 20, mais ICMS. Loja dentro do Remessa Conforme já cobra no checkout.';
export const ali_link = ali;
