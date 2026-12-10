// Texto de pontos que se transforma de uma palavra na outra.
// Cada ponto é uma partícula com mola; o cursor empurra os pontos (atrito!).
import { glyphDots } from './font5x7.js';

export function dotMorph(canvas, words, { interval = 2600, accent = '#ff3b1f', ink = '#0d0d0d', grid = 'rgba(13,13,13,0.07)', onWord } = {}) {
  const ctx = canvas.getContext('2d');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = 1, cell = 10, cols = 0, rows = 0, ox = 0, oy = 0;
  const sets = words.map((w) => glyphDots(w.text, { spacing: w.spacing ?? 1 }));
  const maxCols = Math.max(...sets.map((s) => s.width));
  const maxDots = Math.max(...sets.map((s) => s.dots.length));
  const parts = Array.from({ length: maxDots }, () => ({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, r: 0, tr: 0, red: false }));
  let idx = 0;
  const mouse = { x: -9999, y: -9999 };
  const gridCanvas = document.createElement('canvas');

  function layout() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2);
    W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    cell = Math.max(5, Math.floor(Math.min(W / (maxCols + 2), H / 9)));
    cols = Math.ceil(W / cell); rows = Math.ceil(H / cell);
    ox = Math.round((W - maxCols * cell) / 2 / cell) * cell;
    oy = Math.round((H - 7 * cell) / 2 / cell) * cell;
    // a grade de fundo é desenhada uma vez só
    gridCanvas.width = canvas.width; gridCanvas.height = canvas.height;
    const g = gridCanvas.getContext('2d');
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = grid;
    for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
      g.beginPath(); g.arc((i + 0.5) * cell + (ox % cell), (j + 0.5) * cell + (oy % cell), cell * 0.1, 0, 6.283); g.fill();
    }
    target(idx, true);
    if (reduce) draw();
  }

  function target(i, snap = false) {
    const set = sets[i], w = words[i];
    const shift = Math.round((maxCols - set.width) / 2);
    const dots = set.dots.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    const order = parts.map((p, k) => k).sort((a, b) => parts[a].x - parts[b].x);
    order.forEach((k, j) => {
      const p = parts[k];
      const d = dots[j];
      if (d) {
        p.tx = ox + (d.x + shift + 0.5) * cell; p.ty = oy + (d.y + 0.5) * cell; p.tr = cell * 0.4;
        p.red = !!(w.accent && w.accent(d));
      } else {
        // pontos sobrando somem dentro de um ponto vizinho
        const n = dots[(j * 7) % dots.length];
        p.tx = ox + (n.x + shift + 0.5) * cell; p.ty = oy + (n.y + 0.5) * cell; p.tr = 0; p.red = false;
      }
      if (snap) { p.x = p.tx; p.y = p.ty; p.r = p.tr; }
    });
    onWord?.(i);
  }

  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(gridCanvas, 0, 0);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const p of parts) {
      // mola até o alvo + empurrão do cursor
      const dx = p.x - mouse.x, dy = p.y - mouse.y, dd = dx * dx + dy * dy, R = cell * 5;
      if (dd < R * R) { const f = (1 - Math.sqrt(dd) / R) * 2.2; p.vx += (dx / (Math.sqrt(dd) + 0.01)) * f; p.vy += (dy / (Math.sqrt(dd) + 0.01)) * f; }
      p.vx += (p.tx - p.x) * 0.075; p.vy += (p.ty - p.y) * 0.075;
      p.vx *= 0.78; p.vy *= 0.78;
      p.x += p.vx; p.y += p.vy;
      p.r += (p.tr - p.r) * 0.16;
      if (p.r < 0.3) continue;
      ctx.fillStyle = p.red ? accent : ink;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }

  let raf, timer;
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(canvas);   // fora da tela, não desenha
  function loop() { raf = requestAnimationFrame(loop); if (onScreen && !document.hidden) draw(); }
  function next() { idx = (idx + 1) % words.length; target(idx); }

  new ResizeObserver(layout).observe(canvas);
  layout();
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  canvas.addEventListener('pointerleave', () => { mouse.x = mouse.y = -9999; });
  if (reduce) {
    // sem animação: troca a palavra de uma vez, devagar
    const snapNext = () => { idx = (idx + 1) % words.length; target(idx, true); draw(); };
    timer = setInterval(snapNext, interval * 1.6);
    return { next: snapNext, go: (i) => { idx = i; target(i, true); draw(); } };
  }
  loop();
  timer = setInterval(next, interval);
  return {
    next,
    go(i) { idx = i; target(i); clearInterval(timer); timer = setInterval(next, interval); },
    stop() { cancelAnimationFrame(raf); clearInterval(timer); },
  };
}

// logo pequeno em SVG de pontos: "a trito" com a faísca vermelha no i
export function logoSVG(cell = 3, color = 'currentColor') {
  const a = glyphDots('a'), t = glyphDots('trito');
  const gap = 2;
  const w = (a.width + gap + t.width) * cell, h = 7 * cell;
  let s = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-label="atrito" role="img">`;
  const dot = (x, y, c) => (s += `<circle cx="${(x + 0.5) * cell}" cy="${(y + 0.5) * cell}" r="${cell * 0.42}" fill="${c}"/>`);
  a.dots.forEach((d) => dot(d.x, d.y, color));
  t.dots.forEach((d) => dot(d.x + a.width + gap, d.y, d.ch === 'i' && d.r === 0 ? '#ff3b1f' : color));
  return s + '</svg>';
}

// Letreiro que alterna entre serifa orgânica (pontos finos amostrados da letra)
// e matriz de pontos (grade 5×7). Os pontos escorrem de uma forma pra outra.
export async function serifDots(canvas, words, { interval = 3200, ink = '#0b0b0b', accent = '#ff2e1f', font = '"Instrument Serif"' } = {}) {
  const ctx = canvas.getContext('2d');
  try { await document.fonts.load(`italic 200px ${font}`); } catch {}
  let W = 0, H = 0, dpr = 1, targets = [], idx = 0;
  const parts = [];
  const mouse = { x: -1e4, y: -1e4 };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  function sampleSerif(text, dotI) {
    const off = document.createElement('canvas');
    const fs = Math.min(H * 0.92, W / (text.length * 0.42));
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.fillStyle = '#000'; o.textAlign = 'center'; o.textBaseline = 'middle';
    o.font = `italic 400 ${fs}px ${font}`;
    o.fillText(text, W / 2, H * 0.52);
    o.lineWidth = fs * 0.018; o.strokeStyle = '#000'; o.strokeText(text, W / 2, H * 0.52);   // engrossa as hastes finas da serifa
    const img = o.getImageData(0, 0, W, H).data;
    const step = Math.max(3, Math.round(fs / 46));
    const pts = [];
    // onde fica o pingo do i (a faísca): centro do i e acima da altura-x
    let ix = -1e9;
    const k = text.indexOf('i');
    if (dotI && k >= 0) { const full = o.measureText(text).width; ix = W / 2 - full / 2 + o.measureText(text.slice(0, k)).width + o.measureText('i').width / 2 + fs * 0.06; }
    const yTop = H * 0.52 - fs * 0.26;
    for (let y = step / 2; y < H; y += step) for (let x = step / 2; x < W; x += step) {
      if (img[((y | 0) * W + (x | 0)) * 4 + 3] > 140) pts.push({ x, y, r: step * 0.42, red: y < yTop && Math.abs(x - ix) < fs * 0.11 });
    }
    return pts;
  }
  function sampleMatrix(text, accentFn) {
    const { dots, width } = glyphDots(text);
    const cell = Math.min(W / (width + 2), H / 9);
    const ox = (W - width * cell) / 2, oy = (H - 7 * cell) / 2;
    return dots.map((d) => ({ x: ox + (d.x + 0.5) * cell, y: oy + (d.y + 0.5) * cell, r: cell * 0.4, red: !!accentFn?.(d) }));
  }
  function build(i) {
    const w = words[i];
    return w.kind === 'serif' ? sampleSerif(w.text, w.dotI) : sampleMatrix(w.text, w.accent);
  }
  function assign(pts, snap) {
    // mantém a ordem espacial pra os pontos viajarem pouco
    const order = parts.map((_, k) => k).sort((a, b) => parts[a].x - parts[b].x || parts[a].y - parts[b].y);
    const sorted = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y);
    while (parts.length < sorted.length) { const p = { x: W / 2, y: H / 2, vx: 0, vy: 0, r: 0, tx: W / 2, ty: H / 2, tr: 0, red: false }; parts.push(p); order.push(parts.length - 1); }
    order.forEach((k, j) => {
      const p = parts[k];
      const t = sorted[Math.floor((j * sorted.length) / order.length)] || sorted[sorted.length - 1];
      const extra = j >= sorted.length;
      p.tx = t.x; p.ty = t.y; p.tr = extra && order.length > sorted.length * 1.05 ? t.r * 0.0 : t.r; p.red = t.red && !extra;
      if (snap) { p.x = p.tx; p.y = p.ty; p.r = p.tr; }
    });
  }
  function layout() {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio, 2); W = r.width; H = r.height;
    canvas.width = W * dpr; canvas.height = H * dpr;
    targets = words.map((_, i) => build(i));
    assign(targets[idx], true);
    if (reduce) draw();
  }
  function draw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const p of parts) {
      const dx = p.x - mouse.x, dy = p.y - mouse.y, d2 = dx * dx + dy * dy, R = 90;
      if (d2 < R * R) { const d = Math.sqrt(d2) + 0.01, f = (1 - d / R) * 2.4; p.vx += (dx / d) * f; p.vy += (dy / d) * f; }
      p.vx += (p.tx - p.x) * 0.06; p.vy += (p.ty - p.y) * 0.06;
      p.vx *= 0.8; p.vy *= 0.8; p.x += p.vx; p.y += p.vy;
      p.r += (p.tr - p.r) * 0.12;
      if (p.r < 0.25) continue;
      ctx.fillStyle = p.red ? accent : ink;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    }
  }
  new ResizeObserver(layout).observe(canvas);
  layout();
  canvas.addEventListener('pointermove', (e) => { const r = canvas.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; });
  canvas.addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e4; });
  const next = () => { idx = (idx + 1) % words.length; assign(targets[idx], reduce); if (reduce) draw(); };
  setInterval(next, interval);
  let onScreen = true;
  new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }).observe(canvas);
  if (!reduce) (function loop() { requestAnimationFrame(loop); if (onScreen && !document.hidden) draw(); })();
}
