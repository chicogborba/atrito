import { serifDots, logoSVG } from './dotmatrix.js';
import { engine } from './audio/engine.js';
import { mountPanel } from './ui/panel.js';
import { Oled } from './ui/oled.js';
import { mountDiagram } from './wiring/diagram.js';
import { BOM, TOTAL, SAVINGS, PRODUCT, EXTRAS, COST, MARGIN, brl, byStore } from './product/bom.js';
import { BOX, HEIGHT, CABLES, ASSEMBLY, JUMPERS_USED } from './product/spec.js';
import { WHATSAPP } from './config.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

$$('[data-logo]').forEach((e) => { e.innerHTML = logoSVG(2.6); });
$$('[data-price]').forEach((e) => { e.textContent = brl(PRODUCT.price); });
$('[data-size]').textContent = `${BOX.w} × ${BOX.d} × ${HEIGHT} mm (sem capas, knobs e telas)`;
$('[data-wires]').textContent = `${CABLES.length} cabos numerados · 0 solda · ~25 min`;
$('[data-total]').textContent = `${brl(TOTAL)} comprando tudo avulso`;

// ── hero: FAÍSCA-01 em pontos ↔ by atrito ──
const isI = (d) => d.ch === 'i' && d.r === 0;
serifDots($('#word'), [
  { kind: 'dots', text: 'FAÍSCA-01' },
  { kind: 'serif', text: 'by atrito', dotI: true },
  { kind: 'dots', text: 'a trito', accent: isI },
]);

// ── tela compartilhada (3D, painel e emulador usam a mesma imagem) ──
const oled = new Oled();
const mCanvas = document.createElement('canvas'); mCanvas.width = 512; mCanvas.height = 256;
const mCtx = mCanvas.getContext('2d');
let mTex = null, device = null, studio = null;

// ── painel / emulador ──
const pressed = new Set();
const play = $('#play');
const panel = mountPanel(play, { onPress: (id, down) => { down ? pressed.add(id) : pressed.delete(id); }, onFullscreen: () => toggleEmu(), onJoyClick: () => device?.pulseJoy() });
// tela cheia: o painel vira o aparelho inteiro (no celular, deitado)
function toggleEmu(force) {
  const on = force ?? !play.classList.contains('emu');
  play.classList.toggle('emu', on);
  document.documentElement.classList.toggle('emu-open', on);
  if (on) {
    const req = play.requestFullscreen?.({ navigationUI: 'hide' }) ?? play.webkitRequestFullscreen?.();
    Promise.resolve(req).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});   // iPhone não tem tela cheia: fica a camada fixa
    history.replaceState(null, '', '#tocar');
  } else {
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    if (location.hash === '#tocar') history.replaceState(null, '', '#produto');
  }
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && play.classList.contains('emu')) toggleEmu(false); });
$$('[data-emu]').forEach((b) => b.addEventListener('click', () => toggleEmu(true)));
$$('[data-demo]').forEach((b) => b.addEventListener('click', () => engine.playDemo()));
if (location.hash === '#tocar') toggleEmu(true);

// ── 3D: carrega quando o palco aparece ──
const gl = $('#gl');
const HOME = () => (innerWidth < 980 ? { cam: [0, 330, 270], tgt: [0, 8, 4] } : { cam: [-30, 200, 196], tgt: [0, 12, 2] });
async function load3D() {
  if (studio) return;
  try {
    const THREE = await import('three');
    const { createStudio } = await import('./scene/studio.js');
    const { Device } = await import('./scene/device.js');
    const h = HOME();
    studio = createStudio(gl, { cam: h.cam, target: h.tgt, floorY: -BOX.base - BOX.foot });
    mTex = new THREE.CanvasTexture(mCanvas);
    mTex.colorSpace = THREE.SRGBColorSpace; mTex.magFilter = THREE.NearestFilter;
    device = new Device(mTex);
    studio.scene.add(device.root);
    studio.onFrame((dt) => { device.press = pressed; device.tick(dt, engine); });
    bind3D(THREE);
  } catch (err) {
    console.warn(err);
    studio = {};
    gl.innerHTML = '<p class="gl-fallback">sem WebGL aqui — o painel abaixo toca igual.</p>';
  }
}
new IntersectionObserver(([e], io) => { if (e.isIntersecting) { load3D(); io.disconnect(); } }, { rootMargin: '400px' }).observe(gl);

function bind3D(THREE) {
  const { camera, renderer, controls } = studio;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const pick = (ev) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const hit of ray.intersectObjects(device.root.children, true)) {
      if (!hit.object.visible) continue;
      const c = hit.object.userData.control;
      if (c) return c;
      if (hit.object === device.lid || hit.object === device.print) continue;   // o acrílico não bloqueia o clique
      if (hit.object.isMesh && !hit.object.material?.transparent) return null;
    }
    return null;
  };
  let drag = null, spring = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (ev) => {
    const c = pick(ev);
    if (!c) return;
    ev.preventDefault(); controls.enabled = false; el.setPointerCapture(ev.pointerId);
    engine.start();
    if (c.kind === 'key') { drag = c; panel.press(c.id, true); }
    else if (c.kind === 'knob') { drag = { ...c, y: ev.clientY, x: ev.clientX, acc: 0 }; if (c.id === 'pista') engine.pistaDown(); }
    else if (c.kind === 'joy') { cancelAnimationFrame(spring); drag = { ...c, x: ev.clientX, y: ev.clientY, moved: false }; }
  });
  el.addEventListener('pointermove', (ev) => {
    if (!drag) { el.style.cursor = pick(ev) ? 'pointer' : ''; return; }
    if (drag.kind === 'knob') {
      const d = (drag.y - ev.clientY) + (ev.clientX - drag.x); drag.y = ev.clientY; drag.x = ev.clientX; drag.acc += Math.abs(d);
      engine.turn(drag.id, d * (drag.id === 'tempo' ? 1 / 3 : drag.id === 'pista' ? 1 / 22 : 1 / 7));
    }
    if (drag.kind === 'joy') {
      if (!drag.moved && Math.hypot(ev.clientX - drag.x, ev.clientY - drag.y) < 6) return;
      drag.moved = true;
      let x = (ev.clientX - drag.x) / 60, y = -(ev.clientY - drag.y) / 60;
      const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
      engine.setMood(x, y);
    }
  });
  const up = () => {
    if (!drag) return;
    if (drag.kind === 'key') panel.press(drag.id, false);
    if (drag.kind === 'knob' && drag.id === 'pista') { if (drag.acc < 5) engine.pistaUp(); else { clearTimeout(engine.hold.pista?.timer); delete engine.hold.pista; } }
    else if (drag.kind === 'knob' && drag.acc < 5) { drag.id === 'fx' ? engine.fxPress() : engine.knobPress(); }   // apertar: EFEITO troca o efeito, TEMPO troca o que ele gira
    if (drag.kind === 'joy' && !drag.moved) { engine.joyClick(); device.pulseJoy(); }
    else if (drag.kind === 'joy') {
      const step = () => { const { x, y } = engine.mood; if (Math.hypot(x, y) < 0.01) { engine.setMood(0, 0); return; } engine.setMood(x * 0.72, y * 0.72); spring = requestAnimationFrame(step); };
      step();
    }
    drag = null; controls.enabled = true;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}

// botões do palco
const st = { explode: false, lid: true, top: false };
$$('[data-toggle]').forEach((b) => b.addEventListener('click', async () => {
  await load3D(); if (!device) return;
  const k = b.dataset.toggle; st[k] = !st[k]; b.setAttribute('aria-pressed', String(st[k]));
  const h = HOME();
  if (k === 'explode') { device.setLift(st.explode ? 60 : 0); studio.flyTo(st.explode ? [180, 240, 260] : h.cam, st.explode ? [0, 30, 4] : h.tgt); }
  if (k === 'lid') device.setLidVisible(st.lid);
  if (k === 'top') studio.flyTo(st.top ? [0, 400, 30] : h.cam, st.top ? [0, 0, 2] : h.tgt);
}));

// ── laço único: tela de pontos ──
let last = performance.now(), frameN = 0;
(function loop() {
  requestAnimationFrame(loop);
  const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (document.hidden) return;
  engine.frame(dt);
  oled.render(engine);
  panel.frame(oled);
  if (mTex && (frameN++ & 1) === 0) { oled.paint(mCtx, mCanvas.width, mCanvas.height, { glow: false }); mTex.needsUpdate = true; }   // a tela do 3D atualiza a 30 quadros
})();

// ── teclado ──
// A–J acordes · 1–4 pistas (de novo = mudo) · setas = joystick · E = clique (arpejo) · espaço PLAY · R REC
// Q som · B batida · −/= volume · [ ] tempo · , . efeito (quanto) · X troca o efeito · T troca o que o knob TEMPO gira
const KEYMAP = { a: 'c0', s: 'c1', d: 'c2', f: 'c3', g: 'c4', h: 'c5', j: 'c6', ' ': 'play', r: 'rec' };
const ARROWS = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const heldArrows = new Set();
const updateArrows = () => { let x = 0, y = 0; for (const k of heldArrows) { x += ARROWS[k][0]; y += ARROWS[k][1]; } const m = Math.hypot(x, y) || 1; engine.setMood(x / m, y / m); };
const inPlay = () => { if (play.classList.contains('emu')) return true; const r = $('#produto').getBoundingClientRect(); return r.top < innerHeight * 0.8 && r.bottom > innerHeight * 0.2; };
const held = new Set();
addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, [role="slider"]') || e.metaKey || e.ctrlKey || !inPlay()) return;
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k === 'Escape' && play.classList.contains('emu')) { toggleEmu(false); return; }
  if (k in ARROWS) { e.preventDefault(); if (!e.repeat) { engine.start(); heldArrows.add(k); updateArrows(); } return; }
  if (k === '-' || k === '=') { engine.start(); engine.turn('volume', k === '=' ? 1 : -1); return; }
  if (k === ',' || k === '.') { engine.start(); engine.turn('fx', k === '.' ? 1 : -1); return; }
  if (k === 'x' && !e.repeat) { engine.fxPress(); return; }
  if ('1234'.includes(k) && k.length === 1 && !e.repeat) { engine.start(); engine.tapTrack(Number(k) - 1); return; }
  if (k === 'q' && !e.repeat) { engine.start(); engine.nextSound(); return; }
  if (k === 'b' && !e.repeat) { engine.start(); engine.toggleDrums(); return; }
  if (k === 't' && !e.repeat) { engine.knobPress(); return; }
  if ((k === 'e' || k === 'Enter') && !e.repeat) { engine.joyClick(); device?.pulseJoy(); return; }
  if (k === '[' || k === ']') { engine.start(); engine.turn('tempo', k === ']' ? 2 : -2); return; }
  if (e.repeat || !(k in KEYMAP)) return;
  e.preventDefault(); held.add(k); panel.press(KEYMAP[k], true);
});
addEventListener('keyup', (e) => {
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (k in ARROWS) { heldArrows.delete(k); updateArrows(); return; }
  if (!held.has(k)) return;
  held.delete(k); panel.press(KEYMAP[k], false);
});

// ── montagem em 6 passos ──
$('#assembly').innerHTML = ASSEMBLY.map((s, i) => `<li><span class="as-n">${i + 1}</span><b>${s.t}</b><p>${s.d}</p><span class="mono">${s.min} min</span></li>`).join('');

// ── esquema elétrico (o passo escolhido também filtra os cabos no 3D) ──
mountDiagram($('#diagram'), { onStep: (n) => device?.highlightStep(n) });

// ── lista de compras ──
const groups = [...new Set(BOM.map((b) => b.group))];
$('#bom').innerHTML = `<div class="bom-row bom-head mono"><span class="q">qtd</span><span class="n">peça</span><span class="s">medida / detalhe</span><span class="w">onde comprar</span><span class="t">prazo</span><span class="p">R$</span></div>`
  + groups.map((g) => `<div class="bom-group mono">${g}</div>` + BOM.filter((b) => b.group === g).map((b) => `
  <div class="bom-row">
    <span class="q">${b.qty}×</span>
    <span class="n">${b.name}</span>
    <span class="s">${b.spec}${b.note ? `<small>${b.note}</small>` : ''}</span>
    <span class="w"><a href="${b.store.url}" target="_blank" rel="noopener">${b.store.name} ↗</a>${b.alt.map((a) => `<a class="alt" href="${a.url}" target="_blank" rel="noopener">${a.name} ↗</a>`).join('')}</span>
    <span class="t mono">${b.ship}</span>
    <span class="p mono">${brl(b.price)}${b.checked ? '' : '<i title="estimativa">~</i>'}</span>
  </div>`).join('')).join('')
  + `<div class="bom-total"><span class="mono">total avulso</span><span class="mono">~ = estimativa (serviço) · sem ~ = visto na loja em dez/2026</span><b>${brl(TOTAL)}</b></div>`;

$('#cost').innerHTML = `<h3 class="serif">Quanto custa fazer um</h3>
  <ul>
    <li><span>peças, tampa e impressão (lista acima)</span><b class="mono">${brl(TOTAL)}</b></li>
    ${EXTRAS.map((e) => `<li><span>${e.name}</span><b class="mono">${brl(e.price)}</b></li>`).join('')}
    <li class="sum"><span>custo por kit</span><b class="mono">${brl(COST)}</b></li>
    <li><span>lucro da atrito (~${Math.round(MARGIN * 100)}%)</span><b class="mono">${brl(PRODUCT.profit)}</b></li>
    <li class="total"><span>preço do kit</span><b>${brl(PRODUCT.price)}</b></li>
  </ul>
  <p class="mono">teto pedido: R$ 380 · lote de ${PRODUCT.batch} kits</p>`;

$('#notes').innerHTML = `
  <div><h3>100% sem solda</h3><p>Ninguém solda nada — nem a atrito. Todo módulo já vem de fábrica com os pinos soldados: botões, faixa de LEDs, encoders, joystick, tela e amplificador. Montar é encaixar ${CABLES.length} cabos numerados e apertar parafusos.</p></div>
  <div><h3>Cabo USB</h3><p>O kit não leva cabo USB-C: quase todo mundo já tem um de celular (R$ 9,90 na Smartkits se precisar). Alimenta pelo computador ou por qualquer carregador.</p></div>
  <div><h3>Prazo</h3><p>Smartkits, Eletrogate e Usinainfo mandam de SP, MG e RS em 3–10 dias úteis. Corte e impressão locais levam 1–5 dias. Evite anúncio com envio internacional, que passa de 20 dias.</p></div>
  <div><h3>Onde economizar</h3><ul>${SAVINGS.map((s) => `<li>${s.text} <span class="mono">−${brl(s.save)}</span></li>`).join('')}</ul></div>
  <div><h3>Regra das cores</h3><p>Os ${JUMPERS_USED} jumpers saem do cabo flat em fitas de 2 a 5. Preto no G (terra), vermelho no V, branco no S (sinal). Cada cabo vai na trinca com o mesmo número impresso na borda do recorte.</p></div>`;

$('#shoplist').innerHTML = `<h3 class="serif">Carrinho por loja</h3>` + byStore().map((s) => `
  <div class="store"><header><b>${s.store}</b><span class="mono">${brl(s.total)}</span></header>
  <ul>${s.items.map((b) => `<li><a href="${b.store.url}" target="_blank" rel="noopener">${b.qty}× ${b.name}</a><span class="mono">${brl(b.price)}</span></li>`).join('')}</ul></div>`).join('');

// ── pedido ──
const form = $('#orderForm');
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = new FormData(form);
  const name = String(f.get('name') || '').trim(), cep = String(f.get('cep') || '').replace(/\D/g, '');
  form.name.setAttribute('aria-invalid', String(!name)); form.cep.setAttribute('aria-invalid', String(cep.length !== 8));
  if (!name || cep.length !== 8) { $('#formMsg').textContent = 'falta nome ou cep'; return; }
  const msg = `Oi! Quero o kit ${PRODUCT.name}.\n• ${name} · CEP ${cep.replace(/(\d{5})(\d{3})/, '$1-$2')}\n${brl(PRODUCT.price)} + frete`;
  navigator.clipboard?.writeText(msg).catch(() => {});
  $('#formMsg').textContent = 'copiado · abrindo whatsapp';
  window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
});
