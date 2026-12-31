// The home page: the opening screen with its 3D pouch, and the shop filters.
import { products } from './config.js';
import { picked, packOf } from './views.js';
import { setupShop } from './shop.js';
import { healImages } from './load.js';

healImages();
const { refresh } = setupShop();
const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;

/* ---------- opening screen: tap a pouch on the counter to meet that snack ---------- */
const hero = $('.hero'), box = $('#window'), flat = $('#flat'), words = $('#picked'), row = $('#line-up'), tap = $('#tap');
let view = 'brand', stage = null;

// Until the 3D is here, or where it cannot run, a plain picture stands in its place.
function plain() {
  const p = products.find((q) => q.id === view);
  if (!p || root.classList.contains('live')) return;
  flat.removeAttribute('srcset');
  flat.src = packOf(p, 460);
  flat.alt = `${p.name} pouch`;
}
function pick(id, still) {
  if (id === view) return stage?.pop();
  const p = products.find((q) => q.id === id), b = $(`[data-view="${id}"]`);
  view = id;
  hero.style.setProperty('--bg', p.bg);
  hero.style.setProperty('--ink', p.ink);
  $('meta[name=theme-color]').content = p.bg;
  words.innerHTML = picked(p);
  refresh();
  hero.classList.add('met');
  tap.hidden = true;
  for (const x of $$('[data-view]')) x.setAttribute('aria-pressed', x === b);
  row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: calm || still ? 'auto' : 'smooth' });
  if (!calm && !still) [...words.children].forEach((el, i) => el.animate?.([{ opacity: 0, transform: 'translateY(18px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: (stage ? 280 : 60) + i * 70, easing: 'cubic-bezier(.2, .8, .2, 1)', fill: 'backwards' }));
  plain();
  stage?.show(id);
}
row.addEventListener('click', (e) => { const b = e.target.closest('[data-view]'); if (b) pick(b.dataset.view); });
tap.addEventListener('click', () => {
  tap.hidden = true;
  if (stage) stage.pop();
  else flat.animate?.([{ scale: 1 }, { scale: 0.92, offset: 0.4 }, { scale: 1.08, offset: 0.6 }, { scale: 1 }], 500);
});
if (products.some((p) => `#${p.id}` === location.hash)) pick(location.hash.slice(1), true); // a link to one snack

/* ---------- 3D ---------- */
// It is the heaviest part, so it loads on its own: the shop, search and cart never wait for it.
async function loadStage(tries = 0) {
  try { return await import('./scene.js'); } catch (err) {
    if (tries === 4) throw err;
    await new Promise((go) => setTimeout(go, 1000 * 2 ** tries));
    return loadStage(tries + 1);
  }
}
let seen = true, running = false;
function frame(ms) {
  running = seen && !!stage;
  if (!running) return;
  stage.render(ms / 1000);
  requestAnimationFrame(frame);
}
const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
const fit = () => { const c = $('#stage').getBoundingClientRect(), b = box.getBoundingClientRect(); stage?.fit({ x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }); };
loadStage().then(({ createStage }) => {
  stage = createStage($('#stage'), {
    calm, view, handle: box,
    onReady: () => root.classList.add('live'),
    onLost: () => { stage = null; root.classList.remove('live'); plain(); },
  });
  if (import.meta.env.DEV) window.__stage = stage; // for testing from the console
  stage.here.then(() => setTimeout(() => { if (view === 'brand') stage?.pop(); }, 250)); // the first bang
  fit();
  new ResizeObserver(fit).observe(hero);
  new ResizeObserver(fit).observe(box);
  new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; stage?.hold(!seen); if (seen) run(); }).observe(hero);
  run();
}).catch((err) => { console.warn('3D is not available, showing photos.', err); stage = null; });

// Scrolling away sets the pouch off once more.
let armed = true;
addEventListener('scroll', () => {
  const k = scrollY / hero.offsetHeight;
  if (armed && k > 0.1 && k < 0.7) { armed = false; stage?.pop(); } else if (k < 0.02) armed = true;
}, { passive: true });

/* ---------- shop filters ---------- */
const chips = $$('[data-show]');
for (const chip of chips) chip.addEventListener('click', () => {
  for (const c of chips) c.setAttribute('aria-pressed', c === chip);
  for (const li of $$('#grid [data-kind]')) li.hidden = !!chip.dataset.show && li.dataset.kind !== chip.dataset.show;
});
