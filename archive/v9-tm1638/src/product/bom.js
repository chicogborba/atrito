// Lista de compras e custo do FAÍSCA-01 v9 — só módulos prontos (pinos já soldados de fábrica), lojas brasileiras,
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
    id: 'keys', group: 'tocar', qty: 7, name: 'Módulo botão 12 × 12 com capa preta',
    spec: 'pronto, 3 pinos (GND · VCC · OUT), resistor pull-down na placa · 12 × 20 × 13 mm', price: 34.3, checked: true,
    store: { name: 'Smartkits', url: SK + 'modulo-push-button-12x12-com-capa-preta' },
    alt: [{ name: 'Usinainfo (capa preta)', url: 'https://www.usinainfo.com.br/push-buttons/modulo-botao-push-button-12mm-com-capa-preta-8112.html' }],
    ship: '3–8 dias', note: 'R$ 4,90 cada. Os 7 acordes, todos pretos.',
  },
  {
    id: 'tm', group: 'tocar', qty: 1, name: 'Módulo TM1638 · 8 LEDs, 8 dígitos e 8 teclas',
    spec: 'pronto, 5 pinos (VCC GND STB CLK DIO), roda em 3,3 V · 76,5 × 50 × 10 mm', price: 20.48, checked: true,
    store: { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/display-arduino/modulo-display-7-segmentos-tm1638-com-8-leds-e-8-push-buttons-2625.html' },
    alt: [{ name: 'Eletrogate (sem estoque)', url: EG + 'modulo-tm1638-com-display-7-segmentos-8-digitos' }, { name: 'Mercado Livre (envio BR)', url: ml('modulo tm1638 8 digitos 8 leds 8 botoes') }],
    ship: '4–10 dias', note: 'Últimas unidades na Usinainfo: pra lote, combine com a loja ou use o Mercado Livre com envio nacional.',
  },
  {
    id: 'enc', group: 'controles', qty: 2, name: 'Encoder rotativo KY-040',
    spec: 'pronto, gira sem fim, com clique · porca M7 pra prender na tampa · 32 × 19 × 30 mm', price: 17.8, checked: true,
    store: { name: 'Eletrogate', url: EG + 'encoder-decoder-rotacional-ky-040' },
    alt: [{ name: 'MakerHero (R$ 7,90)', url: 'https://www.makerhero.com/produto/encoder-decoder-ky-040-rotacional/' }, { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/modulo-potenciometro/modulo-encoder-360-sem-limite-ky-040-5604.html' }],
    ship: '3–8 dias', note: 'R$ 8,90 cada: TEMPO·VOLUME (apertar troca) e EFEITO.',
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
    alt: [], ship: '3–8 dias',
  },
  {
    id: 'jff20', group: 'montagem', qty: 1, name: 'Jumpers fêmea-fêmea 20 cm (20 vias)',
    spec: 'completa as 60 vias · sobram ~10 de reposição', price: 7.0, checked: true,
    store: { name: 'Smartkits', url: SK + 'jumpers-femeafemea-20-unidades' },
    alt: [], ship: '3–8 dias',
  },
  {
    id: 'standoff', group: 'chassi', qty: 4, name: 'Espaçador sextavado latão M3 × 25',
    spec: 'as 4 colunas que seguram a tampa', price: 7.6, checked: true,
    store: { name: 'Smartkits', url: SK + 'espacador-sextavado-latao-m3-femea-x-femea-25mm' },
    alt: [], ship: '3–8 dias',
  },
  {
    id: 'screws', group: 'chassi', qty: 2, name: 'Parafusos M3 × 8 (kit com 10)',
    spec: 'usa 14: 4 na tampa, 4 embaixo, 2 na tela, 4 na faixa de LEDs', price: 4.7, checked: true,
    store: { name: 'Usinainfo', url: 'https://www.usinainfo.com.br/parafuso-metalico-m3-a-m5/parafuso-m3-x-8mm-metalico-kit-com-10-unidades-3408.html' },
    alt: [], ship: '4–10 dias',
  },
  {
    id: 'acrylic', group: 'chassi', qty: 1, name: 'Tampa de acrílico cristal 3 mm, cortada a laser',
    spec: '220 × 150 mm com recorte em U, furos, fenda e impressão UV das legendas', price: 26.0, checked: false,
    store: { name: 'Corte a laser local', url: ml('corte laser acrilico cristal 3mm sob medida') },
    alt: [], ship: '2–5 dias',
  },
  {
    id: 'print', group: 'chassi', qty: 1, name: 'Peças impressas em PLA',
    spec: 'base com pedestal e berços · 3 knobs pretos · capa MOOD · moldura da tela · 4 espaçadores · ~85 g', price: 22.0, checked: false,
    store: { name: 'Impressão 3D sob demanda', url: ml('servico impressao 3d pla sob demanda') },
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
export const PRICE_CAP = 380;
const ideal = Math.ceil((COST * (1 + MARGIN)) / 10) * 10 - 1;              // termina em 9
const price = Math.min(ideal, PRICE_CAP - 1);
export const PRODUCT = { name: 'FAÍSCA-01', tagline: 'pocket chord looper', price, profit: price - COST, batch: 20, leadDays: '10–14 dias úteis', cables: CABLES.length };
export const SAVINGS = [
  { text: '2 encoders na MakerHero (R$ 7,90 cada)', save: 2 },
  { text: 'Peças impressas e tampa num makerspace', save: 12 },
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
