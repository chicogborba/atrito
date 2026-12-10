// Lista de compras e custo do FAÍSCA-01 v10 — só módulos prontos (pinos já soldados de fábrica), alumínio, acrílico e latão,
// sem impressão 3D, lojas brasileiras,
// entrega abaixo de 14 dias. price: total da linha (R$) · checked: true = visto na página da loja em dez/2026; false = estimativa
import { JUMPERS_USED, CABLES } from './spec.js';

const ml = (q) => `https://lista.mercadolivre.com.br/${encodeURIComponent(q).replace(/%20/g, '-')}`;
const SK = 'https://www.smartkits.com.br/';
const EG = 'https://www.eletrogate.com/';

export const BOM = [
  {
    id: 'esp32', group: 'cérebro', qty: 1, name: 'ESP32 DevKit V1 · 30 pinos · USB-C',
    spec: 'ESP-WROOM-32, CH340C, pinos já soldados · ~55 × 28 mm', price: 59.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'placa-esp32-wifi-bluetooth-usb-tipo-c' },
    alt: [{ name: 'Usinainfo (CH340)', url: 'https://www.usinainfo.com.br/esp32/esp32-wifi-e-bluetooth-com-usb-c-30-pinos-e-ch340-8770.html' }],
    ship: '3–8 dias', note: 'Tem que ser a de 30 pinos. A de 38 não encaixa na placa de expansão.',
  },
  {
    id: 'board', group: 'cérebro', qty: 1, name: 'Placa de expansão ESP32 30 pinos',
    spec: 'trinca G · V · S em cada pino, jumper 3,3/5 V · 53,4 × 68,6 mm', price: 22.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'placa-de-expansao-para-modulo-esp32-30-pinos' },
    alt: [{ name: 'Usinainfo', url: 'https://www.usinainfo.com.br/expansores-esp32/expansor-para-esp32-devkit-v1-30-pinos-usb-c-e-micro-8795.html' }],
    ship: '3–8 dias', note: 'Cada cabo vai numa trinca numerada. Jumper em 3V3.',
  },
  {
    id: 'keys', group: 'tocar', qty: 9, name: 'Módulo botão 12 × 12 com capa preta',
    spec: 'pronto, 3 pinos (GND · VCC · OUT), resistor pull-down na placa · 12 × 20 × 13 mm', price: 44.1, checked: true,
    store: { name: 'Smartkits', url: SK + 'modulo-push-button-12x12-com-capa-preta' },
    alt: [{ name: 'Usinainfo (capa preta)', url: 'https://www.usinainfo.com.br/push-buttons/modulo-botao-push-button-12mm-com-capa-preta-8112.html' }, { name: 'Eletrogate (capa vermelha, troque a capa)', url: EG + 'modulo-interruptor-botao-12x12-com-capa-vermelha' }, { name: 'Casa da Robótica', url: 'https://www.casadarobotica.com/ver-mais/modulo-interruptor-botao-12x12-com-capa' }],
    ship: '3–8 dias', note: 'R$ 4,90 cada: 7 acordes + REC + PLAY. Vendido por 4 lojas. A capa preta é trocada pela branca (linha abaixo).',
  },
  {
    id: 'caps', group: 'tocar', qty: 9, name: 'Capa branca pra chave 12 × 12 × 7,3 mm',
    spec: 'troca a capa preta dos 9 botões: puxa uma, encaixa a outra', price: 3.6, checked: true,
    store: { name: 'Smartkits', url: SK + 'tampa-plastica-circular-para-chave-tactil-12x12x7-3mm-branca' },
    alt: [{ name: 'Usinainfo (kit com 5)', url: 'https://www.usinainfo.com.br/push-buttons/capa-para-push-button-12x12mm-branca-kit-com-5-unidades-9067.html' }],
    ship: '3–8 dias', note: 'R$ 0,40 cada. As capas pretas que sobram viram reposição.',
  },
  {
    id: 'enc', group: 'controles', qty: 3, name: 'Encoder rotativo KY-040',
    spec: 'pronto, gira sem fim, com clique · porca M7 pra prender na tampa · 32 × 19 × 30 mm', price: 26.7, checked: true,
    store: { name: 'Eletrogate', url: EG + 'encoder-decoder-rotacional-ky-040' },
    alt: [{ name: 'MakerHero (R$ 7,90)', url: 'https://www.makerhero.com/produto/encoder-decoder-ky-040-rotacional/' }, { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/modulo-potenciometro/modulo-encoder-360-sem-limite-ky-040-5604.html' }],
    ship: '3–8 dias', note: 'R$ 8,90 cada: TEMPO, PISTA e EFEITO. Vendido por 3 lojas.',
  },
  {
    id: 'joy', group: 'controles', qty: 1, name: 'Joystick analógico KY-023',
    spec: 'X/Y + clique (o clique liga o arpejo) · placa ~34 × 26 mm', price: 5.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'joystick-arduino-3-eixos' },
    alt: [{ name: 'Usinainfo', url: 'https://usinainfo.com.br/joystick-e-controles-ir/joystick-arduino-ky023-3-eixos-2305.html' }],
    ship: '3–8 dias', note: 'A capinha original sai puxando; no lugar entra a capa MOOD impressa.',
  },
  {
    id: 'oled', group: 'telas', qty: 1, name: 'Display OLED 0,96" I2C branco',
    spec: '128 × 64, 4 pinos (GND VCC SCL SDA) · 27,3 × 27,8 mm', price: 23.9, checked: true,
    note: 'Não achei a versão de placa preta nas lojas daqui: a placa costuma ser azul. A moldura de acrílico preto cobre a placa toda e só o vidro (preto) aparece.',
    store: { name: 'Smartkits', url: SK + 'display-oled-128x64-0-96-i2c-branco' },
    alt: [{ name: 'Usinainfo', url: 'https://www.usinainfo.com.br/display-arduino/display-oled-096-i2c-128x64-branco-5366.html' }],
    ship: '3–8 dias',
  },
  {
    id: 'lm', group: 'som', qty: 1, name: 'Módulo amplificador LM386',
    spec: 'pronto, borne de parafuso pro alto-falante, trimpot · 5 V · 41 × 14 × 12 mm', price: 6.8, checked: true,
    store: { name: 'Eletrogate', url: EG + 'modulo-amplificador-de-audio-com-lm386' },
    alt: [{ name: 'Smartkits (R$ 7,90)', url: SK + 'modulo-amplificador-de-audio-lm386' }],
    ship: '3–8 dias', note: 'Entra direto no DAC do ESP32 (pino 26). O alto-falante vai no borne: é só apertar o parafuso.',
  },
  {
    id: 'speaker', group: 'som', qty: 1, name: 'Mini alto-falante 8 Ω 2 W',
    spec: 'com fios · Ø 40 mm', price: 6.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'mini-alto-falante-8-ohms-2w-rms' },
    alt: [{ name: 'Smartkits 0,5 W (R$ 3,90)', url: SK + 'mini-alto-falante-0-5-w-8ohms' }],
    ship: '3–8 dias',
  },
  {
    id: 'jff40', group: 'montagem', qty: 1, name: 'Jumpers fêmea-fêmea 20 cm (40 vias)',
    spec: `usa ${JUMPERS_USED} de 60 com o pacote de 20 · cabo flat que você destaca em fitas`, price: 9.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'jumpers-femeafemea-40-unidades' },
    alt: [], ship: '3–8 dias', note: 'Atenção: 4 cabos (acordes III e VII, REC e PLAY) pedem 20–21 cm com as pontas. Se o jumper não chegar, troque só esses por 30 cm. Os cabos curtos (joystick, knobs, amplificador) pedem 8–12 cm: prenda a sobra com abraçadeira.',
  },
  {
    id: 'jff20', group: 'montagem', qty: 1, name: 'Jumpers fêmea-fêmea 20 cm (20 vias)',
    spec: 'completa as 60 vias · sobram ~10 de reposição', price: 7.0, checked: true,
    store: { name: 'Smartkits', url: SK + 'jumpers-femeafemea-20-unidades' },
    alt: [], ship: '3–8 dias',
  },
  {
    id: 'alu', group: 'chassi', qty: 1, name: 'Base de alumínio 2 mm, cortada a laser',
    spec: '236 × 158 mm, cantos R14, furos das colunas e dos suportes, 28 rasgos pras abraçadeiras · acabamento escovado', price: 52.0, checked: false,
    store: { name: 'Corte a laser de metal', url: ml('corte laser chapa aluminio 2mm sob medida') },
    alt: [], ship: '3–7 dias', note: 'Mande o DXF da base. No lote de 20 o preço por peça cai bastante.',
  },
  {
    id: 'lid', group: 'chassi', qty: 1, name: 'Tampa de acrílico fumê 3 mm + impressão UV branca',
    spec: '236 × 158 mm com recorte em U, furos e as legendas em branco', price: 37.0, checked: false,
    store: { name: 'Corte a laser de acrílico', url: ml('corte laser acrilico fume 3mm sob medida') },
    alt: [], ship: '2–5 dias',
  },
  {
    id: 'black', group: 'chassi', qty: 1, name: 'Peças de acrílico preto 3 mm',
    spec: '2 suportes dos botões, moldura da tela e o anel do alto-falante (cabe tudo numa chapa de 20 × 15 cm)', price: 14.0, checked: false,
    store: { name: 'Corte a laser de acrílico', url: ml('corte laser acrilico preto 3mm sob medida') },
    alt: [], ship: '2–5 dias',
  },
  {
    id: 'standoffs', group: 'chassi', qty: 1, name: 'Espaçadores de latão M3 (kit de 300, rateado)',
    spec: 'cada aparelho usa ~33: colunas 20 + 8 mm, placa 10 + 8, suportes 20, joystick 10, amplificador 6', price: 13.32, checked: true,
    store: { name: 'Smartkits', url: SK + 'kit-espacadores-m3-300-unidades' },
    alt: [{ name: 'Kit de 120 (R$ 49,90)', url: SK + 'kit-de-espacadores-latao-m3-x120-unidades' }],
    ship: '3–8 dias', note: 'R$ 119,90 o kit de 300 dá pra 9 aparelhos. Confira se vêm as medidas 6, 8, 10 e 20 mm.',
  },
  {
    id: 'screws', group: 'chassi', qty: 1, name: 'Parafusos M3 × 8 (kit com 10)',
    spec: 'tampa, tela e anel do alto-falante', price: 2.35, checked: true,
    store: { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/parafuso-metalico-m3-a-m5/parafuso-m3-x-8mm-metalico-kit-com-10-unidades-3408.html' },
    alt: [], ship: '4–10 dias',
  },
  {
    id: 'knobs', group: 'chassi', qty: 3, name: 'Knobs de alumínio MF-A (eixo 6 mm)',
    spec: '2× MF-A01 20 mm (TEMPO, PISTA) + 1× MF-A02 23 mm (EFEITO)', price: 14.7, checked: true,
    store: { name: 'Smartkits', url: SK + 'knob-mf-a02-23x13mm-eixo-6mm-para-potenciometro' },
    alt: [{ name: 'MF-A01 20 mm', url: SK + 'knob-mf-a01-20x11-3mm-eixo-6mm-para-potenciometro' }, { name: 'Usinainfo MF-A03 27 mm', url: 'https://www.usinainfo.com.br/knob-para-potenciometro/knob-para-potenciometro-6mm-mf-a03-27mm-5873.html' }],
    ship: '3–8 dias', note: 'R$ 4,90 cada. A página não diz o material: o MF-A padrão é de alumínio, confira antes do lote.',
  },
  {
    id: 'feet', group: 'chassi', qty: 4, name: 'Pés de borracha 9 mm',
    spec: 'presos pelos mesmos parafusos das colunas', price: 8.94, checked: true,
    store: { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/parafusos-e-espacadores/pe-isolador-9mm-borracha-kit-com-4-unidades-5017.html' },
    alt: [], ship: '4–10 dias',
  },
  {
    id: 'ties', group: 'montagem', qty: 1, name: 'Abraçadeiras de nylon 100 × 2,5 mm (100 un.)',
    spec: 'usa ~14 nos rasgos da base: as fitas ficam presas e retas', price: 3.9, checked: true,
    store: { name: 'Smartkits', url: SK + 'abracadeira-de-nylon-100x2-5mm-preta-100-unidades' },
    alt: [], ship: '3–8 dias',
  },
  {
    id: 'tape', group: 'montagem', qty: 1, name: 'Fita dupla-face de espuma (rateada)',
    spec: 'prende os 9 botões nos suportes de acrílico', price: 2.0, checked: false,
    store: { name: 'Papelaria ou loja de ferragens', url: ml('fita dupla face espuma 3m 12mm') },
    alt: [], ship: '1–5 dias',
  },
];

export const TOTAL = BOM.reduce((s, b) => s + b.price, 0);
export const TOTAL_CHECKED = BOM.filter((b) => b.checked).reduce((s, b) => s + b.price, 0);
// o que vai além das peças, por kit (lote de 20)
export const EXTRAS = [
  { name: 'Caixa kraft + espuma', price: 7 },
  { name: 'Manual impresso e etiquetas numeradas nos cabos', price: 3 },
  { name: 'Frete das compras (3 lojas), dividido pelo lote', price: 10 },
  { name: 'Teste de cada kit antes de enviar', price: 1 },
];
export const COST = TOTAL + EXTRAS.reduce((s, e) => s + e.price, 0);
export const MARGIN = 0.2;
export const PRICE_CAP = 450;
const ideal = Math.ceil((COST * (1 + MARGIN)) / 10) * 10 - 1;              // termina em 9
const price = Math.min(ideal, PRICE_CAP - 1);
export const PRODUCT = { name: 'FAÍSCA-01', tagline: 'pocket chord looper', price, profit: price - COST, batch: 20, leadDays: '10–14 dias úteis', cables: CABLES.length };
export const SAVINGS = [
  { text: '3 encoders na MakerHero (R$ 7,90 cada)', save: 3 },
  { text: 'Corte de alumínio e acrílico num makerspace', save: 25 },
  { text: 'Alto-falante 0,5 W em vez de 2 W (soa mais fraco)', save: 3 },
];
export const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', minimumFractionDigits: v % 1 ? 2 : 0 });

export function byStore() {
  const map = new Map();
  for (const b of BOM) {
    const k = b.store.name;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(b);
  }
  return [...map.entries()].map(([store, items]) => ({ store, items, total: items.reduce((s, b) => s + b.price, 0) })).sort((a, b) => b.total - a.total);
}
