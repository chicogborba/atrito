// Emulador do FAÍSCA-01 v9: o aparelho visto de cima, em 2D. Toca igual ao 3D, com multitoque.
// No site fica embaixo do 3D; no celular abre em tela cheia (main.js liga a classe .emu).
import { engine, KNOB_MODES } from '../audio/engine.js';
import { MOODS, MOOD_DIRS } from '../audio/theory.js';
import { CHORDS, KNOBS, FN } from '../product/spec.js';

const h = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
// knobs sem fim: quanto cada pixel arrastado gira, e o valor que o anel mostra
const KNOB = {
  tempo: { per: 1 / 3, get: () => engine.knobValue('tempo') },
  pista: { per: 1 / 22, get: () => engine.knobValue('pista') },
  fx: { per: 1 / 7, get: () => engine.knobValue('fx') },
};

export function mountPanel(root, { onPress, onFullscreen, onJoyClick } = {}) {
  root.innerHTML = '';
  const keys = {};
  const bindKey = (el, id) => {
    const down = (e) => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.classList.add('down'); press(id, true); };
    const up = () => { if (!el.classList.contains('down')) return; el.classList.remove('down'); press(id, false); };
    el.addEventListener('pointerdown', down); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    keys[id] = el;
  };

  // barra de cima: marca + tela cheia
  const bar = h('div', 'pp-bar', `<span class="pp-brand"><b>FAÍSCA-01</b><i>by atrito</i></span>`);
  const fsBtn = h('button', 'pp-fs', '<span>tela cheia</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>');
  fsBtn.type = 'button'; fsBtn.addEventListener('click', () => onFullscreen?.());
  const demoBtn = h('button', 'pp-fs pp-demo'), demoLbl = h('span', null, 'ouvir demo'); demoBtn.append(demoLbl); demoBtn.type = 'button'; demoBtn.setAttribute('data-demo', '');
  const tools = h('div', 'pp-tools'); tools.append(demoBtn, fsBtn);
  bar.append(tools);

  // tela de pontos
  const scr = h('div', 'pp-screen'); const cv = h('canvas'); cv.width = 512; cv.height = 256; scr.append(cv);

  // joystick MOOD com a bússola em volta
  const joy = h('div', 'pp-joy');
  const pad = h('div', 'pp-joypad', '<i class="pp-puck"></i>');
  pad.setAttribute('role', 'slider'); pad.setAttribute('aria-label', 'joystick MOOD'); pad.tabIndex = 0;
  MOOD_DIRS.forEach((k, i) => { const l = h('span', 'pp-dir', MOODS[k].short); l.style.setProperty('--a', `${i * 45}deg`); pad.append(l); });
  joy.append(pad, h('b', 'pp-cap', 'MOOD'), h('small', 'pp-joyhint', 'arraste · toque = arpejo'));
  const puck = pad.querySelector('.pp-puck');
  let drag = null, spring = null;
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); pad.setPointerCapture(e.pointerId); drag = { x: e.clientX, y: e.clientY, moved: false }; cancelAnimationFrame(spring); engine.start(); });
  pad.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
    drag.moved = true;
    const r = pad.getBoundingClientRect(), R = r.width * 0.36;
    let x = (e.clientX - (r.left + r.width / 2)) / R, y = -(e.clientY - (r.top + r.height / 2)) / R;
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    engine.setMood(x, y);
  });
  const release = () => { if (!drag) return; const tap = !drag.moved; drag = null; if (tap) { engine.joyClick(); onJoyClick?.(); } else springBack(); };
  pad.addEventListener('pointerup', release); pad.addEventListener('pointercancel', release);
  function springBack() {
    const step = () => { const { x, y } = engine.mood; if (Math.hypot(x, y) < 0.01) { engine.setMood(0, 0); return; } engine.setMood(x * 0.7, y * 0.7); spring = requestAnimationFrame(step); };
    step();
  }

  // knobs sem fim (encoders): arraste pra girar; no EFEITO, toque = troca o efeito
  const knobs = h('div', 'pp-knobs');
  const trk = h('div', 'pp-trk');          // as 4 pistas, ao lado do knob PISTA
  const pills = [0, 1, 2, 3].map((i) => { const b = h('button', 'pp-pill', String(i + 1)); b.type = 'button'; b.setAttribute('aria-label', `pista ${i + 1}`); b.addEventListener('click', () => { engine.start(); engine.tapTrack(i); }); trk.append(b); return b; });
  const dials = KNOBS.map((k) => {
    const d = h('div', `dial${k.big ? ' big' : ''}`);
    d.tabIndex = 0; d.setAttribute('role', 'slider'); d.setAttribute('aria-label', k.label);
    const dots = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return `<circle cx="${(30 + 27 * Math.sin(a)).toFixed(2)}" cy="${(30 - 27 * Math.cos(a)).toFixed(2)}" r="${i % 6 ? 0.8 : 1.3}"/>`; }).join('');
    d.innerHTML = `<svg viewBox="-2 -2 64 64"><g class="ticks">${dots}</g><g class="knob"><circle cx="30" cy="30" r="20"/><rect x="29" y="12" width="2" height="8" rx="1"/></g></svg><span>${k.label}</span><small>${k.hint}</small>`;
    let dd = null;
    d.addEventListener('pointerdown', (e) => { e.preventDefault(); d.setPointerCapture(e.pointerId); dd = { y: e.clientY, x: e.clientX, acc: 0, moved: false }; engine.start(); if (k.id === 'pista') engine.pistaDown(); });
    d.addEventListener('pointermove', (e) => {
      if (!dd) return;
      const delta = (dd.y - e.clientY) + (e.clientX - dd.x); dd.y = e.clientY; dd.x = e.clientX;
      dd.acc += Math.abs(delta); if (dd.acc > 5) dd.moved = true;
      engine.turn(k.id, delta * KNOB[k.id].per);
    });
    const end = () => {
      if (dd && k.id === 'pista') { if (dd.moved) { clearTimeout(engine.hold.pista?.timer); delete engine.hold.pista; } else engine.pistaUp(); }
      else if (dd && !dd.moved) { k.id === 'fx' ? engine.fxPress() : engine.knobPress(); }
      dd = null;
    };
    d.addEventListener('pointerup', end); d.addEventListener('pointercancel', () => { if (k.id === 'pista') { clearTimeout(engine.hold.pista?.timer); delete engine.hold.pista; } dd = null; });
    d.addEventListener('keydown', (e) => { const dv = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (dv) { e.preventDefault(); engine.start(); engine.turn(k.id, dv); } if (e.key === 'Enter') { k.id === 'fx' ? engine.fxPress() : k.id === 'pista' ? (engine.pistaDown(), engine.pistaUp()) : engine.knobPress(); } });
    d.addEventListener('wheel', (e) => { e.preventDefault(); engine.turn(k.id, -Math.sign(e.deltaY)); }, { passive: false });
    knobs.append(d);
    return { k, d, knob: d.querySelector('.knob'), name: d.querySelector('span') };
  });

  // REC e PLAY: dois botões pretos
  const tm = h('div', 'pp-fn');
  FN.forEach((f) => {
    const b = h('button', 'pp-key pp-chord', `<span class="pp-keycap"></span><b>${f.label}</b>`); b.type = 'button';
    b.setAttribute('aria-label', f.label);
    bindKey(b, f.id); tm.append(b);
  });
  // acordes: 7 teclas pretas
  const chords = h('div', 'pp-chords');
  CHORDS.forEach((c, k) => {
    const b = h('button', 'pp-key pp-chord', `<span class="pp-keycap"></span><b>${c}</b>`); b.type = 'button';
    b.setAttribute('aria-label', `acorde ${c}`);
    bindKey(b, 'c' + k); chords.append(b);
  });
  const hint = h('p', 'pp-hint', 'gire <b>PISTA</b> (1–4) · <b>REC</b> e toque os acordes: ela grava 2 compassos e repete · clique no joystick = modos de arpejo · aperte o knob EFEITO = troca o efeito · aperte o TEMPO = tempo, volume, som, estilo');

  function press(id, down) {
    onPress?.(id, down);
    if (id[0] === 'c' && id.length === 2) return down ? engine.chordDown(Number(id[1])) : engine.chordUp(Number(id[1]));
    return down ? engine.keyDown(id) : engine.keyUp(id);
  }
  function pressFromOutside(id, down) { keys[id]?.classList.toggle('down', down); press(id, down); }

  const dev = h('div', 'pp-dev');
  const grid = h('div', 'pp-grid');
  const ctl = h('div', 'pp-ctl'); ctl.append(trk, tm);
  grid.append(knobs, scr, joy, ctl, chords);
  dev.append(bar, grid, hint);
  root.append(dev);

  const ctx = cv.getContext('2d');
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(root);
  return {
    press: pressFromOutside,
    frame(oled) {
      if (!visible && !root.classList.contains('emu')) return;
      oled.paint(ctx, cv.width, cv.height);
      pad.classList.toggle('arp', engine.tracks[engine.sel].arp);
      const { x, y } = engine.mood;
      const R = pad.clientWidth * 0.3;
      puck.style.transform = `translate(${(x * R).toFixed(1)}px, ${(-y * R).toFixed(1)}px)`;
      pad.dataset.zone = engine.zone;
      for (const { k, d, knob, name } of dials) {
        const v = KNOB[k.id].get();
        if (k.id === 'tempo') { const t = ({ tempo: 'TEMPO', vol: 'VOLUME', som: 'SOM', style: 'ESTILO' })[engine.status().knobMode]; if (name.textContent !== t) name.textContent = t; }
        knob.setAttribute('transform', `rotate(${(v * 288).toFixed(1)} 30 30)`);
        d.setAttribute('aria-valuenow', String(Math.round(v * 100)));
      }
      pills.forEach((p, i) => {
        const tr = engine.tracks[i], has = tr.ev.some(Boolean);
        p.classList.toggle('sel', i === engine.sel); p.classList.toggle('has', has && !tr.mute); p.classList.toggle('mute', tr.mute);
        p.classList.toggle('rec', engine.recording && engine.recTrack === i);
      });
      keys.rec?.classList.toggle('live', engine.recording || engine.armed);
      keys.play?.classList.toggle('live', engine.playing);
      demoBtn.classList.toggle('on', !!engine.demo); const dl = engine.demo ? 'parar demo' : 'ouvir demo'; if (demoLbl.textContent !== dl) demoLbl.textContent = dl;
    },
  };
}
