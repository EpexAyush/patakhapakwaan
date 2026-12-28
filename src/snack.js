// One snack's own page: photos, price, cart and details. The HTML comes from views.js.
import { healImages } from './load.js';
import { setupCart, setupMenu } from './shop.js';

healImages();
setupMenu();
const cart = setupCart(), $ = (s) => document.querySelector(s);
$('#now').addEventListener('click', () => { cart.add($('#product').dataset.id); cart.open(); });

// Photos: swipe or use the arrow keys, or pick one below.
const photos = $('#photos'), thumbs = [...document.querySelectorAll('.thumbs button')];
let shown = 0;
const mark = (i) => { shown = i; thumbs.forEach((b, j) => (j === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'))); };
const go = (i) => { photos.scrollLeft = i * photos.clientWidth; mark(i); };
thumbs.forEach((b, i) => b.addEventListener('click', () => go(i)));
photos.addEventListener('scroll', () => mark(Math.round(photos.scrollLeft / photos.clientWidth)), { passive: true });
photos.addEventListener('keydown', (e) => {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (by) { e.preventDefault(); go(Math.min(thumbs.length - 1, Math.max(0, shown + by))); }
});
let width = photos.clientWidth;
addEventListener('resize', () => { if (photos.clientWidth !== width) { width = photos.clientWidth; go(shown); } }); // same photo after turning the phone

// Phones: a small bar keeps the price and button in reach once they scroll away.
new IntersectionObserver(([e]) => {
  const on = !e.isIntersecting && e.boundingClientRect.top < 0;
  $('#quick').classList.toggle('on', on);
  $('#quick').inert = !on;
}).observe($('#act'));
