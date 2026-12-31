// Our story: the shared shop parts, and three pouches in 3D near the end of the page.
import { healImages } from './load.js';
import { setupShop } from './shop.js';

healImages();
setupShop();

const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;
const born = $('#born'), box = $('#window');
// A busy phone reports several changes at once: only the last one counts.
const near = (margin, share) => new Promise((go) => new IntersectionObserver((all, watch) => { if (all.at(-1).isIntersecting) { watch.disconnect(); go(); } }, { rootMargin: margin, threshold: share }).observe(born));

// The 3D code is large, so it is fetched only when the visitor gets close.
near('900px 0px', 0).then(() => import('./scene.js')).then(async ({ createStage }) => {
  let stage = createStage($('#stage'), { calm, handle: box, view: 'lineup', onReady: () => root.classList.add('live'), onLost: () => { stage = null; root.classList.remove('live'); } });
  const fit = () => { const c = $('#stage').getBoundingClientRect(), b = box.getBoundingClientRect(); stage?.fit({ x: b.left - c.left, y: b.top - c.top, w: b.width, h: b.height }); };
  let seen = false, running = false;
  const frame = (ms) => { running = seen && !!stage; if (running) { stage.render(ms / 1000); requestAnimationFrame(frame); } };
  fit();
  new ResizeObserver(fit).observe(born);
  new IntersectionObserver((all) => { seen = all.at(-1).isIntersecting; if (seen && !running) { running = true; requestAnimationFrame(frame); } }).observe(born);
  await stage.here;
  await near('0px', 0.35);
  stage?.show('lineup');
}).catch((err) => console.warn('3D is not available, showing a photo.', err));
