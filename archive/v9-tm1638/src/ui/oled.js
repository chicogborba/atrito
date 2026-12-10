// Tela OLED 128 × 64 do FAÍSCA-01 v9 — o "mapa" da música.
//  em cima:  P2 · timbre · [ARP]  ……………  efeito + barrinha da quantidade
//  meio:     o acorde, grande (ou o aviso do momento)
//  embaixo:  as 4 pistas, cada uma uma linha com os blocos gravados e a agulha passando
import { glyphDots } from '../font5x7.js';
import { STEPS } from '../audio/engine.js';

const W = 128, H = 64;
// algarismos 3 × 5 pras etiquetas das pistas
const MINI = { 1: '010110010010111', 2: '111001111100111', 3: '111001011001111', 4: '101101111001001' };
const LANE_X = 9, LANE_W = W - LANE_X, LANE_Y = 40, LANE_H = 5, LANE_GAP = 1;
const sx = (s) => LANE_X + Math.round((s / STEPS) * LANE_W);

export class Oled {
  constructor() { this.fb = new Uint8Array(W * H); }
  px(x, y, v = 1) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < W && y < H) this.fb[y * W + x] = v; }
  rect(x, y, w, h, v = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, v); }
  frame(x, y, w, h) { for (let i = 0; i < w; i++) { this.px(x + i, y); this.px(x + i, y + h - 1); } for (let j = 0; j < h; j++) { this.px(x, y + j); this.px(x + w - 1, y + j); } }
  text(s, x, y, size = 1, v = 1) {
    const { dots, width } = glyphDots(s);
    for (const d of dots) for (let i = 0; i < size; i++) for (let j = 0; j < size; j++) this.px(x + d.x * size + i, y + d.y * size + j, v);
    return width * size;
  }
  width(s, size = 1) { return glyphDots(s).width * size; }
  mini(n, x, y, v = 1) { const m = MINI[n]; for (let i = 0; i < 15; i++) if (m[i] === '1') this.px(x + (i % 3), y + Math.floor(i / 3), v); }
  center(s, y, size) { this.text(s, Math.round((W - this.width(s, size)) / 2), y, size); }

  render(engine) {
    this.fb.fill(0);
    const st = engine.status(), now = performance.now(), blink = Math.floor(now / 220) % 2;
    if (!st.started) {
      this.center('FAÍSCA-01', 12, 2);
      this.center('by atrito', 32);
      this.center('aperte um acorde', 50);
      return this.fb;
    }
    // ── linha de cima: pista · timbre · ARP | efeito ──
    this.rect(0, 0, 13, 9); this.text(`P${st.sel + 1}`, 1, 1, 1, 0);
    let x = 16 + this.text(st.sound.label, 16, 1);
    if (st.arp) { x += 3; this.frame(x, 0, this.width(st.arpShort) + 4, 9); this.text(st.arpShort, x + 2, 1); }
    const fx = st.fx.label, bw = 14, fxw = this.width(fx) + 3 + bw;
    const fxX = W - fxw;
    this.text(fx, fxX, 1);
    this.frame(W - bw, 2, bw, 5); this.rect(W - bw + 1, 3, Math.round((bw - 2) * st.amt), 3);
    if (st.fxShow && blink) this.rect(fxX - 3, 3, 2, 3);
    for (let i = 0; i < W; i += 2) this.px(i, 11);
    // ── meio: aviso, ou o acorde ──
    if (st.message) {
      const m = st.message.toUpperCase(), size = this.width(m, 2) <= W ? 2 : 1;
      this.center(m, size === 2 ? 18 : 22, size);
    } else {
      const name = st.chord.name, size = this.width(name, 3) <= W - 4 ? 3 : 2;
      this.center(name, size === 3 ? 14 : 17, size);
    }
    // estado à direita do acorde: REC piscando / play
    if (st.recording) { if (blink) { this.rect(1, 31, 5, 5); } this.text('REC', 8, 30); }
    else if (st.armed) { if (blink) this.text('REC', 8, 30); }
    else if (st.playing) { for (let b = 0; b < 4; b++) { const on = Math.floor((st.pos % 16) / 4) === b; if (on) this.rect(W - 23 + b * 6, 31, 4, 5); else this.frame(W - 23 + b * 6, 31, 4, 5); } }
    if (!st.drums) this.text('SEM BATIDA', 1, 30);
    // ── as 4 pistas ──
    st.tracks.forEach((tr, i) => {
      const y = LANE_Y + i * (LANE_H + LANE_GAP), sel = i === st.sel, rec = st.recording && st.recTrack === i;
      if (sel) { this.rect(0, y, 7, LANE_H); this.mini(i + 1, 2, y, 0); } else this.mini(i + 1, 2, y);
      // trilho: pontinho a cada tempo
      for (let s = 0; s < STEPS; s += 4) this.px(sx(s), y + 2);
      for (let s = 0; s < STEPS; s++) {
        const e = tr.ev[s]; if (!e) continue;
        const x0 = sx(s), x1 = sx(Math.min(STEPS, s + e.len)) - 1;
        if (tr.mute) { for (let xx = x0; xx <= x1; xx += 2) { this.px(xx, y); this.px(xx, y + LANE_H - 1); } this.px(x0, y + 2); }
        else this.rect(x0, y, Math.max(1, x1 - x0), LANE_H);
      }
      if (rec && blink) this.frame(LANE_X - 1, y - 1, LANE_W + 1, LANE_H + 2);
    });
    // agulha
    if (st.playing) { const xx = sx(st.pos); for (let y = LANE_Y - 2; y < H; y++) this.px(xx, y, this.fb[y * W + xx] ? 0 : 1); }
    return this.fb;
  }

  // pixels quadradinhos levemente acesos, como um OLED de verdade
  paint(ctx, cw, ch, { on = '#f4f7ff', bg = '#030405', glow = true } = {}) {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, cw, ch);
    const kx = cw / W, ky = ch / H;
    ctx.fillStyle = on;
    if (glow) { ctx.shadowColor = 'rgba(200,225,255,0.55)'; ctx.shadowBlur = kx * 1.4; }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (this.fb[y * W + x]) ctx.fillRect(x * kx + kx * 0.06, y * ky + ky * 0.06, kx * 0.88, ky * 0.88);
    ctx.shadowBlur = 0;
  }
}
