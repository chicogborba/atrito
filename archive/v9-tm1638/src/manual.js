import { logoSVG } from './dotmatrix.js';
import { STEPS } from './data/steps.js';
import { WIRES, BB_PARTS } from './data/layout.js';
import { createViewer } from './three/viewer.js';
import { thumb, partName } from './three/thumbs.js';
import { synth } from './synth/synth.js';

const $ = (s) => document.querySelector(s);
document.querySelectorAll('[data-logo]').forEach((el) => { el.innerHTML = logoSVG(3.2); });

let viewer;
try {
  viewer = createViewer($('#mgl'), { theme: 'paper', cam: [300, 400, 500], target: [0, 0, 0] });
} catch (err) {
  console.warn(err);
  $('#mgl').innerHTML = '<p class="gl-fallback">Seu navegador não liberou WebGL. O texto de cada passo continua aqui ao lado.</p>';
}

// pontos de progresso
$('#dots').innerHTML = STEPS.map((s, i) => `<li><button aria-label="Passo ${s.n}: ${s.title}" data-i="${i}"></button></li>`).join('');

let cur = 0;
// as câmeras dos passos são escritas perto; afasta conforme a largura da área 3D
const camFor = (s) => {
  // mantém a direção do passo, mas garante distância mínima pra ver o contexto
  const d = s.cam.map((c, i) => c - s.target[i]);
  const len = Math.hypot(...d);
  const want = Math.max(len * 1.3, innerWidth < 900 ? 520 : 400);
  return d.map((v, i) => s.target[i] + (v / len) * want);
};
function go(i, animate = true) {
  cur = Math.max(0, Math.min(STEPS.length - 1, i));
  const s = STEPS[cur];
  $('#stepN').textContent = String(s.n).padStart(2, '0');
  $('#stepMeta').textContent = `PASSO ${s.n} DE ${STEPS.length} · ${s.time}`;
  $('#stepTitle').textContent = s.title;
  $('#stepText').textContent = s.text;
  $('#stepTip').hidden = !s.tip;
  $('#stepTip').textContent = s.tip || '';
  $('#milestone').hidden = !s.milestone;
  $('#milestone').textContent = s.milestone || '';
  $('#callout').innerHTML = s.parts.length
    ? s.parts.map((p) => `<figure><img alt="" src="${viewer ? thumb(p.ref) : ''}" /><figcaption><b>${p.qty}×</b>${partName(p.ref)}</figcaption></figure>`).join('')
    : '<p class="m-callout-empty">nenhuma peça nova</p>';
  document.querySelectorAll('#dots button').forEach((b, k) => { b.classList.toggle('on', k === cur); b.classList.toggle('done', k < cur); b.setAttribute('aria-current', k === cur ? 'step' : 'false'); });
  $('#prev').disabled = cur === 0;
  $('#next').disabled = cur === STEPS.length - 1;
  if (viewer) {
    viewer.device.setStep(s.n, animate);
    viewer.device.setLift(s.lift);
    viewer.flyTo(camFor(s), s.target, animate ? 1000 : 1);
  }
  history.replaceState(null, '', `#passo-${s.n}`);
  // passo 7: o primeiro som
  if (s.n === 7 && animate) synth.start().then(() => { if (!synth.state.playing) { synth.pad('play', true); synth.pad('play', false); setTimeout(() => { if (synth.state.playing) { synth.pad('play', true); synth.pad('play', false); } }, 3500); } });
}

$('#prev').addEventListener('click', () => go(cur - 1));
$('#next').addEventListener('click', () => go(cur + 1));
$('#dots').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) go(Number(b.dataset.i)); });
addEventListener('keydown', (e) => {
  if (e.key === 'ArrowRight') go(cur + 1);
  if (e.key === 'ArrowLeft') go(cur - 1);
});
const fromHash = Number((location.hash.match(/passo-(\d+)/) || [])[1]);
go(fromHash ? fromHash - 1 : 0, false);

// tabela de ligações completa
const endTxt = (e) => ({
  esp: () => `ESP32 ${e.pin}`, bb: () => `protoboard ${e.col}${e.row}`, lm: () => `amplificador ${e.pin}`,
  mx: () => `matriz ${['VCC', 'GND', 'DIN', 'CS', 'CLK'][e.pin]}`,
  pot: () => `knob ${['TOM', 'TEMPO', 'TIMBRE', 'ECO'][e.k]} · ${['GND', 'VCC', 'SINAL'][e.pin]}`,
  pad: () => `pad ${['PLAY', 'MUTAR', 'BATIDA', 'ATRITO'][e.k]}`,
}[e.t]());
$('#wiringTable').innerHTML = `<table><thead><tr><th>passo</th><th>fio</th><th>de</th><th>para</th></tr></thead><tbody>${
  WIRES.map((w) => `<tr><td>${w.step}</td><td><i class="sw" style="--c:var(--w-${w.color})"></i>${w.kind}</td><td>${endTxt(w.a)}</td><td>${endTxt(w.b)}</td></tr>`).join('')
}${BB_PARTS.map((p) => `<tr><td>5</td><td>${p.label}</td><td>protoboard ${p.a.join('')}</td><td>protoboard ${p.b.join('')}</td></tr>`).join('')}</tbody></table>`;

// ── manual impresso: renderiza cada passo e monta as páginas ──
$('#printBtn').addEventListener('click', async () => {
  if (!viewer) return window.print();
  const btn = $('#printBtn');
  btn.textContent = 'gerando…'; btn.disabled = true;
  const book = $('#printBook');
  const keep = cur;
  const pages = [];
  for (const s of STEPS) {
    viewer.device.setStep(s.n, false);
    viewer.device.setLift(s.lift, true);
    viewer.jumpTo(camFor(s), s.target);
    viewer.renderNow();
    await new Promise((r) => requestAnimationFrame(r));
    const img = viewer.snapshot();
    pages.push(`<article class="pb-page"><header><span class="pb-n">${String(s.n).padStart(2, '0')}</span><div><h2>${s.title}</h2><p>${s.text}</p>${s.tip ? `<p class="pb-tip">${s.tip}</p>` : ''}</div></header>
      <div class="pb-parts">${s.parts.map((p) => `<figure><img src="${thumb(p.ref)}" alt=""/><figcaption><b>${p.qty}×</b> ${partName(p.ref)}</figcaption></figure>`).join('')}</div>
      <img class="pb-view" src="${img}" alt="Passo ${s.n}" /><footer>${logoSVG(2)}<span>FAÍSCA-01 · ${s.n}/${STEPS.length}</span></footer></article>`);
  }
  book.innerHTML = `<article class="pb-page pb-cover">${logoSVG(9)}<h1>FAÍSCA-01</h1><p>sintetizador de encaixar · manual</p></article>` + pages.join('');
  btn.textContent = 'imprimir'; btn.disabled = false;
  go(keep, false);
  viewer.device.setLift(STEPS[keep].lift, true);
  await new Promise((r) => setTimeout(r, 100));
  window.print();
});
