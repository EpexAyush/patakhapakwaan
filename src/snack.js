// One snack's own page: photos, price, cart and details. The HTML comes from views.js.
import { healImages } from './load.js';
import { setupShop } from './shop.js';

healImages();
setupShop();
const $ = (s) => document.querySelector(s);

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

// Phones: a bar above the bottom tabs holds the buttons whenever the page's own ones are out of sight.
new IntersectionObserver((all) => {
  const on = all.at(-1).intersectionRatio < 0.95;
  $('#quick').classList.toggle('on', on);
  $('#quick').inert = !on;
}, { rootMargin: '0px 0px -64px', threshold: [0, 0.95] }).observe($('#act'));
