// On every page: the cart, and the panels under the header (search, menu and contact).
import { shop, products } from './config.js';
import { rupees, packOf, pageOf, says, chat, addButton, icon } from './views.js';
import { search } from './search.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const onScreen = (el) => el.getClientRects().length > 0;
const dialog = `
  <dialog id="cart" aria-labelledby="cart-title">
    <form id="order-form">
      <div class="bar"><h2 id="cart-title">Your cart</h2><button type="button" class="x" id="close-cart" aria-label="Close cart">×</button></div>
      <div id="lines"></div>
      <div class="empty" id="empty">
        <img src="/assets/shelf/classic-460.webp" alt="" width="460" height="729" loading="lazy">
        <p>Nothing here yet.</p>
        <a class="pill" href="${document.getElementById('shop') ? '' : '/'}#shop">Pick your snacks</a>
      </div>
      <div class="sum" id="sum">
        <p class="total"><span>Total</span> <output id="total"></output></p>
        <p id="note"></p>
        <button class="pill" id="send" type="submit">${shop.whatsapp ? `${icon('whatsapp')}Order on WhatsApp` : 'Copy order'}</button>
        <p id="status" role="status"></p>
      </div>
    </form>
  </dialog>
  <p id="said" class="sr" role="status"></p>`;

export function setupShop() {
  document.body.insertAdjacentHTML('beforeend', dialog);

  /* ---------- cart ---------- */
  const KEY = 'patakha-cart', cart = $('#cart'), qty = {};
  const load = () => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode or old data */ }
    for (const p of products) qty[p.id] = Math.min(99, Math.max(0, Math.floor(Number(saved[p.id])) || 0));
  };
  load();
  const inCart = () => products.filter((p) => qty[p.id]);
  const total = () => inCart().reduce((s, p) => s + (p.price ?? 0) * qty[p.id], 0);
  const unpriced = () => inCart().filter((p) => p.price == null);

  const stepper = (p) => `<span class="step"><button type="button" data-less="${p.id}" aria-label="One less ${p.name}">−</button><output>${qty[p.id]}</output><button type="button" data-more="${p.id}" aria-label="One more ${p.name}">+</button></span>`;
  // Each [data-buy] place holds an Add to cart button, or the - 1 + control once the snack is in the cart.
  const control = (p) => (qty[p.id] ? stepper(p) : addButton(p));
  function refresh() {
    const count = inCart().reduce((s, p) => s + qty[p.id], 0);
    for (const el of $$('[data-buy]')) el.innerHTML = control(products.find((p) => p.id === el.dataset.buy));
    for (const el of $$('[data-now]')) el.textContent = qty[el.dataset.now] ? 'View cart' : 'Buy now';
    for (const el of $$('[data-count]')) { el.textContent = count; el.hidden = !count; }
    $('#lines').innerHTML = inCart().map((p) => `<div class="line"><span class="tile" style="--bg:${p.bg}"><img src="${packOf(p)}" alt="" width="160" height="249"></span>
      <div><b>${p.name}</b>${p.price == null ? 'Price to be confirmed' : rupees(p.price * qty[p.id])}</div>${stepper(p)}</div>`).join('');
    $('#empty').hidden = !!count;
    $('#sum').hidden = !count;
    $('#total').textContent = total() || !unpriced().length ? rupees(total()) : 'Ask us';
    $('#note').textContent = unpriced().length ? `${total() ? 'Plus ' : ''}${unpriced().map((p) => p.name).join(', ')}. We will confirm the price and delivery on WhatsApp.` : 'We will confirm delivery with you on WhatsApp.';
    $('#status').textContent = '';
  }
  function change(id, by) {
    qty[id] = Math.min(99, Math.max(0, qty[id] + by));
    try { localStorage.setItem(KEY, JSON.stringify(qty)); } catch { /* cart still works for this visit */ }
    refresh();
  }
  // The pouch hops from the button into the cart.
  function hop(p, from) {
    const to = $$('[data-cart]').find(onScreen);
    if (calm || !to?.animate) return;
    const b = to.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    const img = Object.assign(new Image(), { src: packOf(p), alt: '', className: 'hop' });
    const at = (left, top, more) => ({ transform: `translate(${left}px, ${top}px) translate(-50%, -50%) ${more}` });
    document.body.append(img);
    img.animate([at(from.x, from.y, 'scale(.5)'), { ...at((from.x + x) / 2, Math.min(from.y, y) - 70, 'scale(1.15) rotate(-14deg)'), offset: 0.45 }, at(x, y, 'scale(.25) rotate(20deg)')], { duration: 720, easing: 'cubic-bezier(.35, .1, .6, 1)' })
      .onfinish = () => { img.remove(); to.animate([{ transform: 'scale(1.18) rotate(-4deg)' }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, 2.6, .4, 1)' }); };
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const id = b?.dataset.more ?? b?.dataset.less;
    if (!id) return;
    const more = 'more' in b.dataset, home = b.closest('[data-buy], #lines'), p = products.find((q) => q.id === id), r = b.getBoundingClientRect();
    change(id, more ? 1 : -1);
    // The buttons were redrawn, so give focus back to the matching one.
    (home.querySelector(`[data-${more ? 'more' : 'less'}="${id}"]`) ?? home.querySelector('button') ?? $('#close-cart')).focus({ preventScroll: true });
    $('#said').textContent = `${p.name}: ${qty[id]} in cart`;
    if (more && !b.closest('dialog')) hop(p, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
  });
  const open = () => { panel(null); if (!cart.open) cart.showModal(); };
  document.addEventListener('click', (e) => {
    const now = e.target.closest('[data-now]')?.dataset.now;
    if (now && !qty[now]) change(now, 1);
    if (now || e.target.closest('[data-cart]')) open();
  });
  // The close button, the link in an empty cart, or a tap outside
  cart.addEventListener('click', (e) => { if (e.target === cart || e.target.closest('#close-cart, #empty a')) cart.close(); });
  $('#order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const lines = inCart().map((p) => `${qty[p.id]} x ${p.name}${p.weight ? ` (${p.weight})` : ''}: ${p.price == null ? 'please tell me the price' : rupees(qty[p.id] * p.price)}`);
    const text = ['Hello Patakha Pakwaan, I would like to order:', ...lines, ...(total() ? [`Total${unpriced().length ? ' so far' : ''}: ${rupees(total())}`] : [])].join('\n');
    if (shop.whatsapp) return void window.open(chat(text), '_blank', 'noopener');
    try { await navigator.clipboard.writeText(text); $('#status').textContent = 'Order copied. Paste it into a message to us.'; }
    catch { $('#status').textContent = 'Your browser blocked copying. Please note your order down.'; }
  });

  /* ---------- panels under the header: one at a time ---------- */
  const header = $('header'), input = $('#find'), clear = $('#clear');
  let shown = null, opener = null;
  // The x in the search field empties it first, then closes the list.
  const mark = () => { clear.hidden = !input.value && shown !== 'found'; clear.setAttribute('aria-label', input.value ? 'Clear search' : 'Close search'); };
  function panel(id, by) {
    if (shown === id) return;
    shown = id;
    if (!by?.closest('.panel')) opener = by ?? null; // where the focus goes back to
    for (const p of $$('.panel')) p.hidden = p.id !== id;
    for (const b of $$('[data-panel]')) b.setAttribute('aria-expanded', b.dataset.panel === id);
    header.classList.toggle('open', !!id);
    header.classList.toggle('finding', id === 'found');
    mark();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-panel]');
    if (b) return panel(shown === b.dataset.panel ? null : b.dataset.panel, b);
    // The dimmed page around a panel belongs to the header itself. Links close the panel on their way.
    // (An Add button is redrawn when pressed, so ask the event where it was, not the button.)
    if (shown && (e.target === header || !e.composedPath().includes(header) || e.target.closest('a'))) panel(null);
  });
  document.addEventListener('focusin', (e) => { if (shown && !e.target.closest('header, .tabs')) panel(null); });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !shown) return;
    const back = opener;
    panel(null);
    if (back) back.focus(); else document.activeElement.blur();
  });
  addEventListener('pagehide', () => panel(null)); // closed when the visitor comes back

  /* ---------- search ---------- */
  function find() {
    const text = input.value.trim(), hits = search(text), note = $('#found-note');
    mark();
    note.textContent = !text ? 'All our snacks' : hits.length ? `${hits.length} ${hits.length === 1 ? 'snack' : 'snacks'} for "${text}"` : `We do not have "${text}" on the site yet. `;
    if (!hits.length) note.append(Object.assign(document.createElement('a'), { className: 'pill', target: '_blank', rel: 'noopener', href: chat(`Hello Patakha Pakwaan, do you have ${text}?`), textContent: 'Ask us on WhatsApp' }));
    $('#found-list').innerHTML = hits.map((p) => `<li><a href="${pageOf(p)}"><span class="tile" style="--bg:${p.bg}"><img src="${packOf(p)}" alt="" width="160" height="249"></span><span><b>${p.name}</b>${says(p)}</span></a><span class="cta" data-buy="${p.id}">${control(p)}</span></li>`).join('');
    $('#found').scrollTop = 0;
    return hits;
  }
  input.addEventListener('focus', () => { find(); panel('found'); });
  input.addEventListener('input', () => { find(); panel('found'); });
  clear.addEventListener('click', () => {
    if (!input.value) return panel(null);
    input.value = '';
    input.focus();
    find();
  });
  $('#search').addEventListener('submit', (e) => {
    e.preventDefault();
    const hits = find();
    if (input.value.trim() && hits.length) location.href = pageOf(hits[0]);
  });
  $('#search').addEventListener('keydown', (e) => { // arrow keys walk through the results
    const by = { ArrowDown: 1, ArrowUp: -1 }[e.key], rows = $$('#found-list li'), at = rows.findIndex((li) => li.contains(document.activeElement));
    if (!by || !rows.length) return;
    e.preventDefault();
    (at + by < 0 ? input : rows[Math.min(rows.length - 1, at + by)].querySelector('a')).focus();
  });
  // Keeps the results above a phone's keyboard. Not asked for at the start: the answer costs a full page layout.
  window.visualViewport?.addEventListener('resize', () => document.documentElement.style.setProperty('--seen', `${visualViewport.height}px`));

  refresh();
  // The cart may have changed on another page or tab since this one was last on screen.
  addEventListener('pageshow', (e) => { if (e.persisted) { load(); refresh(); } });
  addEventListener('storage', (e) => { if (e.key === KEY) { load(); refresh(); } });
  if (location.hash === '#cart') { open(); history.replaceState(null, '', location.pathname); } // a link straight to the cart
  return { refresh, close: () => panel(null) };
}
