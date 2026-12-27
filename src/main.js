import gsap from 'gsap';
import Lenis from 'lenis';
import { products, range } from './config.js';
import { card, rupees, setupCart } from './shop.js';
import { createScene } from './scene.js';
import { healImages } from './load.js';

healImages();

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- page: one section per snack, then the shop grid ---------- */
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
$('#grid').innerHTML = products.map(card).join('');
for (const p of products.filter((q) => !q.show)) {
  $(`[data-price=${p.id}]`).textContent = rupees(p.price);
  $(`[data-weight=${p.id}]`).textContent = p.weight;
  $(`#${p.id} .lead`).textContent = p.text;
  $(`#${p.id} ul`).innerHTML = p.parts.map((x) => `<li>${x}</li>`).join('');
}

setupCart({ onOpen: () => lenis?.stop(), onClose: () => lenis?.start() });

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
