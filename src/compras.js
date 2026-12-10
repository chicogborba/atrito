// Página interna: compara o preço dos eletrônicos no Brasil e no AliExpress.
import { BOM, brl } from './product/bom.js';
import { ALI, BR_MAP, USD_BRL, TAX_NOTE, ali_link } from './product/aliexpress.js';

const $ = (s) => document.querySelector(s);
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('compras:' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('compras:' + k, JSON.stringify(v)); } catch {} } };
const inputs = { fx: USD_BRL, tax: 44, ship: 3, kits: 1 };
for (const [k, d] of Object.entries(inputs)) { const el = $('#' + k); el.value = store.get(k, d); el.addEventListener('input', () => { store.set(k, Number(el.value)); render(); }); }
const done = store.get('done', {});

function render() {
  const fx = Number($('#fx').value) || USD_BRL, tax = (Number($('#tax').value) || 0) / 100, ship = Number($('#ship').value) || 0, kits = Math.max(1, Number($('#kits').value) || 1);
  let br = 0, lo = 0, hi = 0;
  const row = (a) => {
    const b = BOM.find((x) => x.id === BR_MAP[a.id]);
    const brPrice = b ? b.price * kits : 0; br += brPrice;
    const l = a.usd[0] * a.qty * kits * fx, h = a.usd[1] * a.qty * kits * fx; lo += l; hi += h;
    const mid = (l + h) / 2, cls = brPrice && mid < brPrice ? 'cheap' : 'dear';
    return { b, brPrice, l, h, html: `<tr>
      <td>${a.name}</td><td class="n">${a.qty * kits}×</td><td><small>${a.tip || '—'}</small></td>
      <td class="n">${b ? `<a href="${b.store.url}" target="_blank" rel="noopener">abrir ↗</a><br>${brl(brPrice)}${b.checked ? ' ✓' : ' ~'}` : '—'}</td>
      <td class="n"><a href="${ali_link(a.q)}" target="_blank" rel="noopener">buscar ↗</a><br><span class="${cls}">${brl(l)}–${brl(h)}</span><small>US$ ${a.usd[0]}–${a.usd[1]} /un.</small></td>
      <td><input type="checkbox" data-id="${a.id}" ${done[a.id] ? 'checked' : ''} /></td>
    </tr>` };
  };
  // agrupa pela loja brasileira: um carrinho por loja
  const groups = new Map();
  for (const a of ALI) { const b = BOM.find((x) => x.id === BR_MAP[a.id]); const k = b?.store.name || 'outros'; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(a); }
  $('#rows').innerHTML = [...groups].map(([store, items]) => {
    const rows = items.map(row);
    const sb = rows.reduce((t, r) => t + r.brPrice, 0), sl = rows.reduce((t, r) => t + r.l, 0), sh = rows.reduce((t, r) => t + r.h, 0);
    return `<tr class="grp"><td colspan="3"><b>${store}</b> <small>${items.length} ${items.length > 1 ? 'itens' : 'item'}</small></td><td><b>${brl(sb)}</b></td><td><small>${brl(sl)}–${brl(sh)}</small></td><td></td></tr>` + rows.map((r) => r.html).join('');
  }).join('');
  const shipBRL = ship * fx, aliLo = (lo + shipBRL) * (1 + tax), aliHi = (hi + shipBRL) * (1 + tax);
  $('#foot').innerHTML = `<tr><td colspan="3">total eletrônicos (${kits} kit${kits > 1 ? 's' : ''})</td><td>${brl(br)}</td><td>${brl(lo)}–${brl(hi)}<small>sem imposto e frete</small></td><td></td></tr>`;
  $('#sum').innerHTML = `
    <div><span class="k">Brasil</span><b>${brl(br)}</b><small>3–10 dias · sem imposto extra</small></div>
    <div><span class="k">AliExpress com frete e imposto</span><b>${brl(aliLo)}–${brl(aliHi)}</b><small>10–30 dias · ${Math.round(tax * 100)}% estimado</small></div>
    <div><span class="k">diferença por kit</span><b class="${(aliLo + aliHi) / 2 < br ? 'cheap' : 'dear'}">${brl((br - (aliLo + aliHi) / 2) / kits)}</b><small>positivo = AliExpress mais barato</small></div>`;
  document.querySelectorAll('[data-id]').forEach((c) => c.addEventListener('change', () => { done[c.dataset.id] = c.checked; store.set('done', done); }));
}
render();

$('#notes').innerHTML = [
  TAX_NOTE,
  'Prazo: "AliExpress Choice" costuma chegar em 10–20 dias; vendedor comum, 20–40. Passa da regra de 14 dias do projeto — serve pra estoque, não pra pedido urgente.',
  'Avaliação do vendedor (≥ 95%), número de pedidos e fotos reais dos compradores.',
  'Variante certa no seletor do anúncio (30 pinos, cor, com/sem capa, pacote de 1/5/10): o preço da foto quase sempre é da opção mais barata.',
  'Frete: muitos anúncios só têm frete grátis acima de um valor; juntar tudo na mesma loja barateia.',
  'Defeito e devolução: no lote de 20, compre uns 10% a mais dos módulos baratos.',
].map((t) => `<li>${t}</li>`).join('');
