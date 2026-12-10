// O que a matriz de pontos 32×8 mostra — mesma lógica do firmware.
import { synth } from './synth.js';
import { glyphDots } from '../font5x7.js';

export const MW = 32, MH = 8;
const textCache = new Map();
function textCols(s) {
  if (textCache.has(s)) return textCache.get(s);
  const { dots, width } = glyphDots(s, { upper: true });
  const r = { dots, width };
  textCache.set(s, r);
  return r;
}
function blitText(f, s, x0, y0 = 1) {
  const { dots } = textCols(s);
  for (const d of dots) { const x = x0 + d.x, y = y0 + d.y; if (x >= 0 && x < MW && y >= 0 && y < MH) f[y * MW + x] = 1; }
}
const centerX = (s) => Math.floor((MW - textCols(s).width) / 2);

export function matrixFrame(s = synth.state, now = performance.now()) {
  const f = new Uint8Array(MW * MH);
  const set = (x, y) => { if (x >= 0 && x < MW && y >= 0 && y < MH) f[y * MW + x] = 1; };
  if (synth.bootAt && now - synth.bootAt < 2400) {             // "a trito" passando
    blitText(f, 'a trito', Math.round(MW - ((now - synth.bootAt) / 2400) * (MW + 42)));
    return f;
  }
  const ev = synth.lastEvent;
  if (ev && now - ev.t < 1000) {
    const txt = (now - ev.t < 400 && ev.label.length <= 5 ? ev.label : ev.value).slice(0, 5);
    blitText(f, txt, centerX(txt));
    return f;
  }
  // grade viva: 4 faixas (2 linhas cada) × 16 passos (2 colunas cada)
  for (let t = 0; t < 4; t++) {
    const sel = t === s.sel, y = t * 2;
    for (let i = 0; i < 16; i++) {
      const x = i * 2;
      if (s.steps[t][i]) { set(x, y + 1); if (sel) set(x, y); }
      else if (sel && i % 4 === 0) set(x, y + 1);               // guia nos tempos da faixa escolhida
    }
  }
  // cursor: coluna fina; pisca se estiver gravando
  if (s.playing && s.step >= 0 && (!s.rec || Math.floor(now / 120) % 2 === 0)) {
    for (let y = 0; y < 8; y++) set(s.step * 2 + 1, y);
  }
  // cada batida acende a linha do som por um instante
  for (let t = 0; t < 4; t++) if (synth.flash[t] > 0.5 && s.step >= 0) { set(s.step * 2, t * 2); set(s.step * 2, t * 2 + 1); }
  if (s.rec && !s.playing && Math.floor(now / 300) % 2 === 0) { set(31, 0); set(30, 0); }
  if (s.atrito) for (let n = 0; n < 20; n++) f[(Math.random() * MW * MH) | 0] ^= 1;
  return f;
}

// desenha pontos redondos (aceso vermelho, apagado quase invisível)
export function drawMatrix(ctx, frame, w, h, { on = '#ff2e1f', off = 'rgba(255,46,31,0.08)', bg = null, glow = true } = {}) {
  if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); } else ctx.clearRect(0, 0, w, h);
  const cw = w / MW, ch = h / MH, r = Math.min(cw, ch) * 0.36;
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const lit = frame[y * MW + x];
    ctx.fillStyle = lit ? on : off;
    if (glow && lit) { ctx.shadowColor = on; ctx.shadowBlur = r * 2.2; } else ctx.shadowBlur = 0;
    ctx.beginPath(); ctx.arc((x + 0.5) * cw, (y + 0.5) * ch, r, 0, 6.2832); ctx.fill();
  }
  ctx.shadowBlur = 0;
}
