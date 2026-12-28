import gsap from 'gsap';
import Lenis from 'lenis';
import { setupCart, setupMenu } from './shop.js';
import { createScene } from './scene.js';
import { healImages } from './load.js';

healImages();

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

const still = { onOpen: () => lenis?.stop(), onClose: () => lenis?.start() }; // no page scrolling behind the cart or menu
setupCart(still);
setupMenu(still);

/* ---------- 3D stage ---------- */
let scene = null;
const linked = [...document.querySelectorAll('[data-stop]')].findIndex((s) => s.id && '#' + s.id === location.hash);
function showPhotos() { // plain photos instead of 3D
  const y = scrollY, over = y > cover.from - innerHeight && y < cover.to + innerHeight;
  const here = scene && y > innerHeight && (over ? $('#counter') : stops[Math.min(stops.length - 2, Math.round(storyTime(along(y))))]);
  const was = here && here.getBoundingClientRect().top;
  scene = null;
  document.documentElement.classList.add('no-3d');
  if (here) over ? scrollBy(0, here.getBoundingClientRect().top - was) : here.scrollIntoView(); // the page just got shorter: stay in the same place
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
let anchors = [];
// The shop, ordering and family sections hide the stage from `from` to `to`. The story waits while they do.
const cover = { from: Infinity, to: Infinity, shopEnd: Infinity };
const along = (y) => (y < cover.from ? y : y < cover.to ? cover.from : y - (cover.to - cover.from));
const nav = $('.strip'), headline = $('h1 span:last-child'), intro = $('.hero .lead');
const measure = () => {
  // The stage keeps its height while a phone's address bar slides, so the story does not jump.
  const vh = $('#stage').clientHeight || innerHeight, y = scrollY;
  const box = $('#counter').getBoundingClientRect();
  cover.from = box.top + y;
  cover.to = Math.max(cover.from, box.bottom + y - vh);
  cover.shopEnd = $('#shop').getBoundingClientRect().bottom + y;
  const spots = stops.map((s, i) => {
    const r = s.getBoundingClientRect(), top = r.top + y;
    return i === 0 ? 0 : i === stops.length - 1 ? top : top + (r.height - vh) / 2;
  });
  anchors = spots.map(along);
  const ceiling = nav.getBoundingClientRect().bottom + 6;
  scene?.fit(stops.map((s, i) => {
    if (i === 0) return [headline.getBoundingClientRect().bottom + y, intro.getBoundingClientRect().top + y - 6];
    return copies[i] && [ceiling, copies[i].getBoundingClientRect().top + y - spots[i] - 6];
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
// The page has only now got its full height, so go to the linked section again.
if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();

gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time) => {
  lenis?.raf(time * 1000);
  if (!scene) return;
  const at = scrollY, y = along(at);
  copies.forEach((c, i) => { if (!c) return; const d = (y - anchors[i]) / innerHeight; c.style.opacity = d > 0 ? 1 - clamp((d - 0.2) / 0.25) : 1 - clamp((-d - 0.35) / 0.25); });
  scene.hold(at > cover.from - innerHeight && at < cover.shopEnd - innerHeight); // shop photos first
  if (at < cover.from || at > cover.to) scene.render(storyTime(y), time); // nothing to draw while the stage is hidden
});

/* ---------- shop filters ---------- */
const chips = [...document.querySelectorAll('[data-show]')];
chips.forEach((chip) => chip.addEventListener('click', () => {
  chips.forEach((c) => c.setAttribute('aria-pressed', c === chip));
  document.querySelectorAll('#grid [data-kind]').forEach((li) => (li.hidden = !!chip.dataset.show && li.dataset.kind !== chip.dataset.show));
}));
