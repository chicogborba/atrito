// Gera os arquivos de produção da tampa/base (SVG em mm) a partir de src/data/layout.js e src/data/art.js
//   faisca01-tampa.svg → vermelho = corte · grupo "arte" = impressão UV preta (ou gravação a laser)
//   faisca01-base.svg  → só corte
// Também copia firmware e .scad pra public/hardware e gera o favicon.
import { mkdirSync, writeFileSync, copyFileSync } from 'node:fs';
import { BOX, topHoles, BASE_HOLES } from '../src/data/layout.js';
import { drawArt, svgPen } from '../src/data/art.js';
import { glyphDots } from '../src/font5x7.js';

const root = new URL('..', import.meta.url).pathname;
const out = root + 'public/hardware/';
mkdirSync(out, { recursive: true });

const W = BOX.w, D = BOX.d, f = (n) => +n.toFixed(3);
const OX = W / 2, OZ = D / 2;

function cutLayer(holes) {
  const s = [`<rect x="0" y="0" width="${W}" height="${D}" rx="${BOX.radius}" ry="${BOX.radius}" class="cut"/>`];
  for (const h of holes) {
    if (h.rect) s.push(`<rect x="${f(h.x - h.w / 2 + OX)}" y="${f(h.z - h.d / 2 + OZ)}" width="${f(h.w)}" height="${f(h.d)}" rx="${f(h.r || 0)}" class="cut"/>`);
    else s.push(`<circle cx="${f(h.x + OX)}" cy="${f(h.z + OZ)}" r="${f(h.d / 2)}" class="cut"/>`);
  }
  return s.join('\n    ');
}
function artLayer(mode) {
  const items = [];
  drawArt(svgPen(items, OX, OZ), { mode });
  return items.join('');
}
const svg = (title, note, body) => `<?xml version="1.0" encoding="UTF-8"?>
<!-- atrito · FAÍSCA-01 · ${title} · acrílico cristal 3 mm · unidades em mm
     ${note} -->
<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${D}mm" viewBox="0 0 ${W} ${D}">
  <style>.cut{fill:none;stroke:#ff0000;stroke-width:0.05}</style>
  ${body}
</svg>
`;

const holes = topHoles();
writeFileSync(out + 'faisca01-tampa.svg', svg('tampa', 'vermelho #ff0000 = corte · grupo "arte" = impressão UV preta (o ponto vermelho do i em vermelho) — ou grave a laser no lugar',
  `<g id="arte">${artLayer('uv')}</g>\n  <g id="corte">\n    ${cutLayer(holes)}\n  </g>`));
writeFileSync(out + 'faisca01-base.svg', svg('base', 'vermelho #ff0000 = corte vetorial', `<g id="corte">\n    ${cutLayer(BASE_HOLES)}\n  </g>`));
copyFileSync(root + 'firmware/faisca01/faisca01.ino', out + 'faisca01.ino');
copyFileSync(root + 'hardware/faisca01-pecas.scad', out + 'faisca01-pecas.scad');
for (const n of ['faisca01-tampa.svg', 'faisca01-base.svg']) copyFileSync(out + n, root + 'hardware/' + n);

// favicon: o "a" em pontos com a faísca
const a = glyphDots('a');
writeFileSync(root + 'public/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 9 9"><rect x="-1" y="-1" width="9" height="9" rx="2" fill="#0b0b0b"/>${a.dots.map((d) => `<circle cx="${d.x + 1.5}" cy="${d.y + 0.5}" r="0.42" fill="#f7f7f5"/>`).join('')}<circle cx="6.6" cy="0.6" r="0.55" fill="#ff2e1f"/></svg>`);

console.log(`tampa: ${holes.length} furos · base: ${BASE_HOLES.length} furos · arquivos em public/hardware/`);
