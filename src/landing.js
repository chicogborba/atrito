// Landing ultraminimalista: imagens, a demo e o emulador. O 3D e os detalhes ficam em /detalhes.html.
import { engine } from './audio/engine.js';
import { mountPanel } from './ui/panel.js';
import { Oled } from './ui/oled.js';
import { PRODUCT, brl } from './product/bom.js';
import { WHATSAPP } from './config.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

$$('[data-price]').forEach((e) => { e.textContent = brl(PRODUCT.price); });

const oled = new Oled();
const play = $('#play');
const panel = mountPanel(play, { onFullscreen: () => toggleEmu() });
function toggleEmu(force) {
  const on = force ?? !play.classList.contains('emu');
  play.classList.toggle('emu', on);
  document.documentElement.classList.toggle('emu-open', on);
  if (on) Promise.resolve(play.requestFullscreen?.()).catch(() => {});
  else if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && play.classList.contains('emu')) toggleEmu(false); });

$$('[data-demo]').forEach((b) => b.addEventListener('click', () => engine.playDemo()));
const demoLabels = $$('[data-demo-label]');

(function loop() {
  requestAnimationFrame(loop);
  if (document.hidden) return;
  engine.frame(1 / 60);
  oled.render(engine);
  panel.frame(oled);
  const t = engine.demo ? 'parar demo' : 'ouvir demo';
  demoLabels.forEach((e) => { if (e.textContent !== t) e.textContent = t; });
  document.body.classList.toggle('demo-on', !!engine.demo);
})();

$$('[data-order]').forEach((a) => {
  const msg = `Oi! Quero o kit ${PRODUCT.name} (${brl(PRODUCT.price)}).`;
  a.href = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}` : '/detalhes.html#pedido';
});
