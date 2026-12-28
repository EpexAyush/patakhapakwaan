import gsap from 'gsap';
import Lenis from 'lenis';
import { range } from './config.js';
import { createScene } from './scene.js';
import { healImages } from './load.js';
import { setupCart, setupMenu } from './shop.js';

healImages();
const still = { onOpen: () => lenis?.stop(), onClose: () => lenis?.start() };
setupCart(still);
setupMenu(still);

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

let scene = null;
function showPhotos() { scene = null; document.documentElement.classList.add('no-3d'); $('#born .copy').style.opacity = ''; }
try { scene = createScene($('#stage'), { calm, start: 4 + range.length, onLost: showPhotos }); }
catch (err) { console.warn('3D is not available, showing photos.', err); showPhotos(); }

const lenis = calm ? null : new Lenis({ lerp: 0.1, anchors: true });
const born = $('#born'), copy = $('#born .copy'), end = 4 + range.length; // the line-up of pouches in scene.js
// Tell the stage how much room there is above the words.
const words = $('#born .lead');
const measure = () => {
  const rows = [];
  rows[end] = [$('.strip').getBoundingClientRect().bottom + 6, words.getBoundingClientRect().top - copy.getBoundingClientRect().top - 6];
  scene?.fit(rows);
};
new ResizeObserver(measure).observe(document.body);
addEventListener('resize', measure);
measure();
gsap.ticker.lagSmoothing(0);
gsap.ticker.add((time) => {
  lenis?.raf(time * 1000);
  if (!scene) return;
  const r = born.getBoundingClientRect(), vh = innerHeight;
  if (r.top > vh || r.bottom < 0) return; // other sections cover the 3D stage
  const k = gsap.utils.clamp(0, 1, (vh * 0.55 - r.top) / (vh * 0.95));
  copy.style.opacity = gsap.utils.clamp(0, 1, (k - 0.55) / 0.3); // wait for the yellow burst
  $('#stage').style.transform = `translateY(${Math.min(0, r.bottom - vh)}px)`; // leave together with the words
  scene.render(end - 0.56 * (1 - k), time);
});
