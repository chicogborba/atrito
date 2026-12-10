// Arte da tampa do FAÍSCA-01: só pontos, linhas finas e um ponto vermelho.
// Uma "caneta" abstrata vira textura no 3D (canvas) e arquivo de produção (SVG).
//   'uv'    → impressão UV preta (com o ponto vermelho)
//   'laser' → gravação a laser (branco fosco)
import { glyphDots } from '../font5x7.js';
import { CONTROLS, KNOB_X, KNOB_Z, PAD_X, PAD_Z, POS, BOX, DIM } from './layout.js';

export const INK = { ink: '#111111', dim: 'rgba(17,17,17,0.38)', red: '#ff2e1f' };

export function drawArt(pen, { mode = 'uv' } = {}) {
  const C = (c) => (mode === 'laser' ? (c === INK.dim ? 'dim' : 'ink') : c);
  const text = (s, x, z, cell, opt = {}) => {
    const { dots, width } = glyphDots(s);
    const ox = opt.align === 'left' ? x : opt.align === 'right' ? x - width * cell : x - (width * cell) / 2;
    for (const d of dots) pen.circle(ox + (d.x + 0.5) * cell, z - 3.5 * cell + (d.y + 0.5) * cell, cell * 0.42, C(opt.accent?.(d) || opt.color || INK.ink));
  };
  // knobs: escala de pontos + nome
  CONTROLS.knobs.forEach((k, i) => {
    const x = KNOB_X[i];
    for (let j = 0; j <= 10; j++) {
      const a = (-150 + j * 30) * Math.PI / 180;
      pen.circle(x + Math.sin(a) * 11.6, KNOB_Z - Math.cos(a) * 11.6, j % 5 === 0 ? 0.5 : 0.28, C(j % 5 === 0 ? INK.ink : INK.dim));
    }
    text(k.label, x, KNOB_Z + 15, 0.4, { color: k.id === 'tempo' ? INK.ink : INK.ink });
  });
  // pads: anel de pontos + nome; os 4 sons ganham um traço embaixo
  CONTROLS.pads.forEach((p, i) => {
    const x = PAD_X[i];
    for (let j = 0; j < 18; j++) { const a = (j / 18) * Math.PI * 2; pen.circle(x + Math.cos(a) * 5.4, PAD_Z + Math.sin(a) * 5.4, 0.26, C(INK.ink)); }
    text(p.label, x, PAD_Z + 9, 0.36, { color: p.id === 'atrito' || p.id === 'rec' ? INK.red : INK.ink });
  });
  pen.line(PAD_X[0] - 7, PAD_Z + 12.5, PAD_X[3] + 7, PAD_Z + 12.5, 0.25, C(INK.ink));
  // três regras, pequenas
  const rx = 42, rz = 0;
  [['SEGURE UM SOM + GIRE', 'EDITA ESSE SOM'], ['PLAY + SOM', 'TROCA O TIMBRE'], ['APAGA + SOM', 'LIMPA A FAIXA']].forEach(([a, b], k) => {
    text(a, rx, rz + k * 7, 0.3, { align: 'left' });
    text(b, rx, rz + k * 7 + 2.8, 0.3, { align: 'left', color: INK.dim });
  });
  // moldura fina onde a tela é colada
  const mx = POS.matrix.x, mz = POS.matrix.z, hw = DIM.matrix.w / 2 + 2.5, hd = DIM.matrix.d / 2 + 2.5;
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    pen.line(mx + sx * hw, mz + sz * hd, mx + sx * (hw - 3), mz + sz * hd, 0.25, C(INK.ink));
    pen.line(mx + sx * hw, mz + sz * hd, mx + sx * hw, mz + sz * (hd - 3), 0.25, C(INK.ink));
  }
  // assinatura — o pingo do i é a faísca
  const L = { x: 76, z: 22 };
  text('a', L.x - 12.5, L.z - 2, 0.9);
  text('trito', L.x + 3.5, L.z - 2, 0.9, { accent: (d) => (d.ch === 'i' && d.r === 0 ? INK.red : null) });
  text('FAÍSCA-01', L.x, L.z + 5.5, 0.34, { color: INK.dim });
}

export function canvasPen(ctx, { inkColor = null } = {}) {
  const col = (c) => (c === 'ink' ? inkColor || 'rgba(255,255,255,0.86)' : c === 'dim' ? 'rgba(255,255,255,0.45)' : c);
  return {
    circle(x, z, r, c) { ctx.fillStyle = col(c); ctx.beginPath(); ctx.arc(x, z, r, 0, 6.2832); ctx.fill(); },
    line(x1, z1, x2, z2, w, c) { ctx.strokeStyle = col(c); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x1, z1); ctx.lineTo(x2, z2); ctx.stroke(); },
  };
}
export function svgPen(out, ox, oz) {
  const f = (n) => +n.toFixed(3);
  const col = (c) => (c === 'ink' || c === 'dim' ? '#000' : c);
  return {
    circle(x, z, r, c) { out.push(`<circle cx="${f(x + ox)}" cy="${f(z + oz)}" r="${f(r)}" fill="${col(c)}"/>`); },
    line(x1, z1, x2, z2, w, c) { out.push(`<line x1="${f(x1 + ox)}" y1="${f(z1 + oz)}" x2="${f(x2 + ox)}" y2="${f(z2 + oz)}" stroke="${col(c)}" stroke-width="${f(w)}" stroke-linecap="round"/>`); },
  };
}
