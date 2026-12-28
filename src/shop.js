// The cart and the menu, on every page.
import gsap from 'gsap';
import { shop, products } from './config.js';
import { rupees, packOf } from './views.js';

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dialog = `
  <dialog id="cart" aria-labelledby="cart-title" data-lenis-prevent>
    <form id="order-form">
      <div class="bar"><h2 id="cart-title">Your cart</h2><button type="button" class="x" id="close-cart" aria-label="Close cart">×</button></div>
      <div id="lines"></div>
      <div class="sum">
        <p class="total"><span>Total</span> <output id="total"></output></p>
        <p id="note"></p>
        <button class="pill" id="send" type="submit"></button>
        <p id="status" role="status"></p>
      </div>
    </form>
  </dialog>
  <p id="said" class="sr" role="status"></p>`;

// The snacks panel under the header. On phones it is the whole menu.
export function setupMenu({ onOpen, onClose } = {}) {
  const menu = $('#menu'), button = $('#open-menu');
  const set = (on) => {
    if (menu.hidden !== on) return;
    menu.hidden = !on;
    button.setAttribute('aria-expanded', on);
    on ? onOpen?.() : onClose?.();
  };
  button.addEventListener('click', () => set(menu.hidden));
  document.addEventListener('click', (e) => { if (!e.target.closest('header') || e.target.closest('header a, #open-cart')) set(false); });
  document.addEventListener('focusin', (e) => { if (!e.target.closest('header')) set(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) { set(false); button.focus(); } });
  addEventListener('pagehide', () => set(false)); // closed when the visitor comes back
}

// Each [data-buy] place becomes an Add to cart button.
export function setupCart({ onOpen, onClose } = {}) {
  document.body.insertAdjacentHTML('beforeend', dialog);
  const KEY = 'patakha-cart', cart = $('#cart');
  const qty = {};
  const load = () => {
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode or old data */ }
    for (const p of products) qty[p.id] = Math.min(99, Math.max(0, Math.floor(Number(saved[p.id])) || 0));
  };
  load();
  const picked = () => products.filter((p) => qty[p.id]);
  const total = () => picked().reduce((s, p) => s + (p.price ?? 0) * qty[p.id], 0);
  const pieces = () => picked().reduce((s, p) => s + qty[p.id], 0);
  const unpriced = () => picked().filter((p) => p.price == null);

  const stepper = (p) => `<span class="step"><button type="button" data-less="${p.id}" aria-label="One less ${p.name}">−</button><output>${qty[p.id]}</output><button type="button" data-more="${p.id}" aria-label="One more ${p.name}">+</button></span>`;
  function refresh() {
    for (const el of document.querySelectorAll('[data-buy]')) {
      const p = products.find((q) => q.id === el.dataset.buy);
      el.innerHTML = qty[p.id] ? stepper(p) : `<button type="button" class="pill" data-more="${p.id}" aria-label="Add ${p.name} to cart">Add to cart</button>`;
    }
    $('#lines').innerHTML = picked().map((p) => `<div class="line"><img src="${packOf(p)}" alt="" width="50" height="78">
      <div><b>${p.name}</b>${p.price == null ? 'Price to be confirmed' : rupees(p.price * qty[p.id])}</div>${stepper(p)}</div>`).join('')
      || '<p class="empty">Nothing here yet. Add a snack and it will show up.</p>';
    $('#cart-count').textContent = pieces();
    $('#total').textContent = total() || !unpriced().length ? rupees(total()) : 'Ask us';
    $('#note').textContent = unpriced().length ? `Plus ${unpriced().map((p) => p.name).join(', ')}. We will confirm the price.` : '';
    $('#send').disabled = !pieces();
    $('#send').textContent = shop.whatsapp ? 'Order on WhatsApp' : 'Copy order';
    $('#status').textContent = '';
  }
  function change(id, by) {
    qty[id] = Math.min(99, Math.max(0, qty[id] + by));
    try { localStorage.setItem(KEY, JSON.stringify(qty)); } catch { /* cart still works for this visit */ }
    refresh();
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    const id = b?.dataset.more ?? b?.dataset.less;
    if (!id) return;
    const more = 'more' in b.dataset, home = b.closest('[data-buy], #lines'), p = products.find((q) => q.id === id);
    change(id, more ? 1 : -1);
    // The buttons were redrawn, so give focus back to the matching one.
    (home.querySelector(`[data-${more ? 'more' : 'less'}="${id}"]`) ?? home.querySelector('button') ?? $('#close-cart')).focus({ preventScroll: true });
    $('#said').textContent = `${p.name}: ${qty[id]} in cart`;
    if (more && !calm) gsap.fromTo('#open-cart', { scale: 1.22, rotate: -5 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', clearProps: 'transform' });
  });
  const open = () => { cart.showModal(); onOpen?.(); };
  $('#open-cart').addEventListener('click', open);
  $('#close-cart').addEventListener('click', () => cart.close());
  cart.addEventListener('close', () => onClose?.());
  cart.addEventListener('click', (e) => { if (e.target === cart) cart.close(); }); // tap outside
  $('#order-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const lines = picked().map((p) => `${qty[p.id]} x ${p.name}${p.weight ? ` (${p.weight})` : ''}: ${p.price == null ? 'please tell me the price' : rupees(qty[p.id] * p.price)}`);
    const text = ['Hello Patakha Pakwaan, I would like to order:', ...lines, ...(total() ? [`Total${unpriced().length ? ' so far' : ''}: ${rupees(total())}`] : [])].join('\n');
    if (shop.whatsapp) return void window.open(`https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
    try { await navigator.clipboard.writeText(text); $('#status').textContent = 'Order copied. Paste it into a message to us.'; }
    catch { $('#status').textContent = 'Your browser blocked copying. Please note your order down.'; }
  });
  refresh();
  // The cart may have changed on another page or tab since this one was last on screen.
  addEventListener('pageshow', (e) => { if (e.persisted) { load(); refresh(); } });
  addEventListener('storage', (e) => { if (e.key === KEY) { load(); refresh(); } });

  if (location.hash === '#cart') { cart.showModal(); history.replaceState(null, '', location.pathname); } // a link straight to the cart
  return { open, add(id) { if (!qty[id]) change(id, 1); } };
}
