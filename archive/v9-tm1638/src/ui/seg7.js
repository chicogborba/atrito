// Display de 7 segmentos (8 dígitos vermelhos do módulo TM1638), desenhado em canvas.
// Segmentos: a (cima) b (dir. cima) c (dir. baixo) d (baixo) e (esq. baixo) f (esq. cima) g (meio)
const SEG = {
  0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg',
  A: 'abcefg', b: 'cdefg', C: 'adef', c: 'deg', d: 'bcdeg', E: 'adefg', F: 'aefg', G: 'acdef', H: 'bcefg', h: 'cefg',
  I: 'ef', i: 'c', J: 'bcde', L: 'def', n: 'ceg', N: 'abcef', o: 'cdeg', O: 'abcdef', P: 'abefg', r: 'eg', S: 'acdfg',
  t: 'defg', U: 'bcdef', u: 'cde', V: 'bcdef', y: 'bcdfg', '-': 'g', '_': 'd', ' ': '', X: 'bcefg', T: 'defg', K: 'bcefg', M: 'abcef',
};
const lookup = (ch) => SEG[ch] ?? SEG[ch.toUpperCase()] ?? SEG[ch.toLowerCase()] ?? '';

// "1.2  120" → 8 células { segs, dp }
export function segCells(text, n = 8) {
  const cells = [];
  for (const ch of String(text)) {
    if (ch === '.' && cells.length) { cells[cells.length - 1].dp = true; continue; }
    cells.push({ segs: lookup(ch), dp: false });
  }
  while (cells.length < n) cells.push({ segs: '', dp: false });
  return cells.slice(0, n);
}

// desenha os dígitos inclinados num retângulo (x, y, w, h)
export function drawSeg(ctx, text, x, y, w, h, { on = '#ff2a1c', off = 'rgba(255,40,28,0.07)', n = 8, gap = 0.18, glow = true } = {}) {
  const cw = w / n, dh = h, dw = cw * (1 - gap), t = Math.max(1.2, dw * 0.15), sk = dw * 0.12;
  const cells = segCells(text, n);
  ctx.save();
  ctx.lineCap = 'round';
  cells.forEach((c, i) => {
    const x0 = x + i * cw + cw * gap * 0.5, top = y + t / 2, mid = y + dh / 2, bot = y + dh - t / 2, l = x0 + t / 2, r = x0 + dw - t / 2 - sk * 0.3;
    const sx = (yy) => ((y + dh - yy) / dh) * sk;        // inclinação
    const L = {
      a: [[l + sx(top), top], [r + sx(top), top]], g: [[l + sx(mid), mid], [r + sx(mid), mid]], d: [[l + sx(bot), bot], [r + sx(bot), bot]],
      f: [[l + sx(top), top], [l + sx(mid), mid]], b: [[r + sx(top), top], [r + sx(mid), mid]],
      e: [[l + sx(mid), mid], [l + sx(bot), bot]], c: [[r + sx(mid), mid], [r + sx(bot), bot]],
    };
    for (const [k, [[x1, y1], [x2, y2]]] of Object.entries(L)) {
      const lit = c.segs.includes(k);
      ctx.strokeStyle = lit ? on : off; ctx.lineWidth = t;
      ctx.shadowColor = lit && glow ? on : 'transparent'; ctx.shadowBlur = lit && glow ? t * 1.6 : 0;
      const ix = (x2 - x1) * 0.1, iy = (y2 - y1) * 0.1;
      ctx.beginPath(); ctx.moveTo(x1 + ix, y1 + iy); ctx.lineTo(x2 - ix, y2 - iy); ctx.stroke();
    }
    ctx.fillStyle = c.dp ? on : off; ctx.shadowBlur = c.dp && glow ? t * 1.6 : 0;
    ctx.beginPath(); ctx.arc(x0 + dw - t * 0.1, bot, t * 0.55, 0, Math.PI * 2); ctx.fill();
  });
  ctx.restore();
}
