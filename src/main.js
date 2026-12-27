import gsap from 'gsap';
import Lenis from 'lenis';
import { shop, products, range } from './config.js';
import { createScene } from './scene.js';
import { healImages } from './load.js';

healImages();

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rupees = (n) => '₹' + n.toLocaleString('en-IN');

/* ---------- page: one section per snack, then the shop grid ---------- */
const packOf = (p, width = 340) => `/assets/shelf/${p.id}-${width}.webp`;
const shelf = { saloni: '#4a1508', chuda: '#14699c' };
const buy = (p) => `<strong>${p.price == null ? 'Ask for price' : rupees(p.price)}</strong> <span>${p.weight}</span>`;
$('#finale').insertAdjacentHTML('beforebegin', range.map((p, i) => `
  <section id="${p.id}" class="item snack ${i % 2 ? 'left' : 'right'}" style="--bg:${p.bg};--ink:${p.ink}" data-stop>
    <img class="flat" loading="lazy" src="/assets/packs/${p.id}-cut.webp" alt="${p.name} pouch">
    <div class="copy">
      <h2>${p.name}</h2>
      <p class="lead">${p.text}</p>
      ${p.parts ? `<ul>${p.parts.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
      <p class="buy ${p.price == null ? 'ask' : ''}">${buy(p)} <span class="cta" data-buy="${p.id}"></span></p>
    </div>
  </section>`).join(''));
$('#grid').innerHTML = products.map((p) => `
  <li><div class="shelf" style="--bg:${p.bg ?? shelf[p.id]}"><img loading="lazy" src="${packOf(p, 460)}" srcset="${packOf(p)} 340w, ${packOf(p, 460)} 460w" sizes="(max-width: 599px) and (max-aspect-ratio: 1/1) 30vw, 210px" alt="" width="460" height="716"></div>
    <h3>${p.name}</h3>
    <p>${[p.price == null ? 'Ask for price' : rupees(p.price), p.weight].filter(Boolean).join(', ')}</p>
    <span class="cta" data-buy="${p.id}"></span></li>`).join('');
for (const p of products.filter((q) => !q.show)) {
  $(`[data-price=${p.id}]`).textContent = rupees(p.price);
  $(`[data-weight=${p.id}]`).textContent = p.weight;
}

/* ---------- cart ---------- */
const KEY = 'patakha-cart', cart = $('#cart');
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY)) ?? {}; } catch { /* private mode or old data */ }
const qty = Object.fromEntries(products.map((p) => [p.id, Math.min(99, Math.max(0, Math.floor(Number(saved[p.id])) || 0))]));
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
document.addEventListener('click', (e) => {
  const b = e.target.closest('button');
  const id = b?.dataset.more ?? b?.dataset.less;
  if (!id) return;
  const more = 'more' in b.dataset, home = b.closest('[data-buy], #lines'), p = products.find((q) => q.id === id);
  qty[id] = Math.min(99, Math.max(0, qty[id] + (more ? 1 : -1)));
  try { localStorage.setItem(KEY, JSON.stringify(qty)); } catch { /* cart still works for this visit */ }
  refresh();
  // The buttons were redrawn, so give focus back to the matching one.
  (home.querySelector(`[data-${more ? 'more' : 'less'}="${id}"]`) ?? home.querySelector('button') ?? $('#close-cart')).focus({ preventScroll: true });
  $('#said').textContent = `${p.name}: ${qty[id]} in cart`;
  if (more && !calm) gsap.fromTo('#open-cart', { scale: 1.22, rotate: -5 }, { scale: 1, rotate: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)', clearProps: 'transform' });
});
$('#open-cart').addEventListener('click', () => { cart.showModal(); lenis?.stop(); });
$('#close-cart').addEventListener('click', () => cart.close());
cart.addEventListener('close', () => lenis?.start());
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
if (shop.fssai) { $('#fssai').textContent = 'FSSAI Lic. No. ' + shop.fssai; $('#fssai').hidden = false; }

if (location.hash === '#cart') { cart.showModal(); history.replaceState(null, '', '/'); } // Cart link on the About page

/* ---------- 3D stage ---------- */
let scene = null;
const linked = [...document.querySelectorAll('[data-stop]')].findIndex((s) => s.id && '#' + s.id === location.hash);
function showPhotos() { // plain photos instead of 3D
  const here = scene && scrollY > innerHeight && stops[Math.min(stops.length - 2, Math.round(storyTime(scrollY)))];
  scene = null;
  document.documentElement.classList.add('no-3d');
  if (here && scrollY < shopTop) here.scrollIntoView(); // the page just got shorter: stay on the same snack
  document.querySelectorAll('.copy').forEach((c) => (c.style.opacity = ''));
}
try { scene = createScene($('#stage'), { calm, start: Math.max(0, linked), onLost: showPhotos }); }
catch (err) { console.warn('3D is not available, showing photos.', err); showPhotos(); }

if (import.meta.env.DEV) window.__stage = scene; // for testing from the console

// Once the 3D has what it needs, fetch the shop photos ahead of time, a few at a time.
scene?.whenIdle(async () => {
  for (const img of document.querySelectorAll('#grid img')) {
    img.loading = 'eager';
    if (!img.complete) await Promise.race([new Promise((ok) => img.addEventListener('load', ok, { once: true })), new Promise((ok) => setTimeout(ok, 1500))]);
  }
});

/* ---------- scrolling ---------- */
const lenis = calm ? null : new Lenis({ lerp: 0.1, anchors: true });
const stops = [...document.querySelectorAll('[data-stop]')];
const copies = stops.map((s) => s.querySelector('.copy'));
let anchors = [], shopTop = Infinity;
const nav = $('header nav'), headline = $('h1 span:last-child'), intro = $('.hero .lead');
const measure = () => {
  // The stage keeps its height while a phone's address bar slides, so the story does not jump.
  const vh = $('#stage').clientHeight || innerHeight, y = scrollY;
  anchors = stops.map((s, i) => {
    const r = s.getBoundingClientRect(), top = r.top + y;
    return i === 0 ? 0 : i === stops.length - 1 ? top : top + (r.height - vh) / 2;
  });
  shopTop = $('#shop').getBoundingClientRect().top + y;
  const ceiling = nav.getBoundingClientRect().bottom + 6;
  scene?.fit(stops.map((s, i) => {
    if (i === 0) return [headline.getBoundingClientRect().bottom + y, intro.getBoundingClientRect().top + y - 6];
    return copies[i] && [ceiling, copies[i].getBoundingClientRect().top + y - anchors[i] - 6];
  }));
};
const clamp = gsap.utils.clamp(0, 1);
// Scroll position -> story time: one whole number per stop, in page order.
function storyTime(y) {
  let i = 0;
  while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
  const u = clamp((y - anchors[i]) / (anchors[i + 1] - anchors[i]));
  return i + (i < 2 ? u : clamp((u - 0.1) / 0.8)); // rest a little on each product
}
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
document.fonts?.ready.then(measure);
measure();
// The snack sections above were added after load, so go to the linked one again.
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time) => {
  lenis?.raf(time * 1000);
  if (!scene) return;
  const y = scrollY;
  copies.forEach((c, i) => { if (!c) return; const d = (y - anchors[i]) / innerHeight; c.style.opacity = d > 0 ? 1 - clamp((d - 0.2) / 0.25) : 1 - clamp((-d - 0.35) / 0.25); });
  scene.hold(y > shopTop - innerHeight);
  if (y < shopTop) scene.render(storyTime(y), time); // the shop covers the stage
});
