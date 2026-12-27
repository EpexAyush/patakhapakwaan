// One snack's own page: its pouch in 3D, price, cart and details.
import gsap from 'gsap';
import { shop, products, range, slug } from './config.js';
import { createScene } from './scene.js';
import { healImages } from './load.js';
import { card, rupees, packOf, setupCart } from './shop.js';

healImages();
const $ = (s) => document.querySelector(s);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const name = location.pathname.split('/').pop().replace('.html', '');
const at = products.findIndex((p) => slug(p) === name), p = products[at];
if (p) show(); else location.replace('/#shop');

function show() {
  document.title = `${p.name} | Patakha Pakwaan`;
  const pouch = `/assets/${p.pack ? `packs/${p.id}` : p.photo ?? p.id}`;
  const views = [['front', packOf(p), 'Front of the pouch'], ['back', `${pouch}-back.webp`, 'Back of the pouch'], ...(p.show ? [['photo', `/assets/products/${p.id}.webp`, `Photo of ${p.name}`]] : [])];
  const ask = `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(`Hello Patakha Pakwaan, I have a question about ${p.name}: `)}`;
  const askLink = `<a href="${ask}" target="_blank" rel="noopener">Ask us on WhatsApp</a>`;
  const price = p.price == null ? 'Ask for price' : rupees(p.price);
  const fold = (title, text) => `<details><summary>${title}</summary><div>${text}</div></details>`;

  $('#product').innerHTML = `
    <div class="look" style="--bg:${p.bg};--ink:${p.ink}">
      <div class="frame">
        <canvas id="stage" role="img" aria-label="${p.name} pouch in 3D"></canvas>
        <img class="still" src="${packOf(p, 460)}" alt="${p.name} pouch" width="460" height="716">
        ${p.show ? `<img class="photo" loading="lazy" src="/assets/products/${p.id}.webp" alt="${p.name}, close up" hidden>` : ''}
      </div>
      <div class="views">${views.map(([v, src, label], i) => `<button type="button" data-view="${v}" aria-pressed="${!i}" aria-label="${label}"><img src="${src}" alt=""></button>`).join('')}<p class="hint" aria-hidden="true">Drag the pouch to spin it</p></div>
    </div>
    <div class="info">
      <h1>${p.name}</h1>
      <p class="lead">${p.text}</p>
      <p class="price ${p.price == null ? 'ask' : ''}"><strong>${price}</strong> <span>${p.weight}</span></p>
      ${p.price == null ? '<p>Add it to your cart and we will confirm the price on WhatsApp.</p>' : ''}
      <div class="act" id="act"><span class="cta" data-buy="${p.id}"></span><button type="button" class="pill line-pill" id="now">Buy now</button></div>
      <div class="folds">
        ${fold('What is inside', p.parts
          ? `<ul class="parts">${p.parts.map((x) => `<li>${x}</li>`).join('')}</ul><p>Have an allergy? ${askLink} for the full ingredient list before you order.</p>`
          : `<p>${askLink} for the full ingredient list, especially if you have an allergy.</p>`)}
        ${fold('Storage and best before', '<p>Best before 6 months from packaging. Store in a cool, dry place.</p>')}
        ${fold('Delivery and returns', '<p>We confirm delivery with you on WhatsApp when you order.</p><p>If something arrives damaged, missing or wrong, tell us within 2 days. <a href="/returns.html">Read about returns and refunds</a></p>')}
        ${fold('Who makes it', `<p>Manufactured and marketed by Patakha Pakwaan Foods, Dindori, Madhya Pradesh.${p.price == null ? '' : ' MRP inclusive of all taxes.'}</p><p><a href="/about.html">Read our story</a></p>`)}
      </div>
    </div>`;
  $('.folds details').open = true;
  $('#more').innerHTML = [1, 2, 3, 4].map((n) => card(products[(at + n) % products.length])).join('');
  $('#quick').innerHTML = `<div><b>${p.name}</b><span>${price}</span></div><span class="cta" data-buy="${p.id}"></span>`;

  const cart = setupCart();
  $('#now').addEventListener('click', () => { cart.add(p.id); cart.open(); });

  // Phones: a small bar keeps the price and button in reach once they scroll away.
  new IntersectionObserver(([e]) => {
    const on = !e.isIntersecting && e.boundingClientRect.top < 0;
    $('#quick').classList.toggle('on', on);
    $('#quick').inert = !on;
  }).observe($('#act'));

  /* ---------- the pouch in 3D ---------- */
  const frame = $('.frame'), photo = $('.photo'), still = $('.still');
  const stop = p.show ? 4 + range.indexOf(p) : at + 2; // this snack's place in the story told by scene.js
  const story = { t: stop - 0.56 };
  let scene = null, seen = true;
  const flat = () => { scene = null; frame.parentElement.classList.remove('live'); };
  const enter = () => {
    frame.parentElement.classList.add('live'); // the photo makes way for the real thing
    calm ? (story.t = stop) : gsap.to(story, { t: stop, duration: 1.5, ease: 'power1.out' });
  };
  try { scene = createScene($('#stage'), { calm, solo: stop, onReady: enter, onLost: flat }); }
  catch (err) { console.warn('3D is not available, showing photos.', err); flat(); }

  document.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => {
    const v = b.dataset.view;
    document.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', x === b));
    if (photo) photo.hidden = v !== 'photo';
    if (v !== 'photo') { scene?.turn(v === 'back'); still.src = v === 'back' ? `${pouch}-back.webp` : packOf(p, 460); }
  }));
  $('#stage').addEventListener('pointerdown', () => $('.hint').classList.add('done'), { once: true });
  new ResizeObserver(() => scene?.fit([])).observe(frame);
  new IntersectionObserver(([e]) => (seen = e.isIntersecting)).observe(frame);
  gsap.ticker.lagSmoothing(0);
  gsap.ticker.add((time) => { if (scene && seen && !$('#cart').open) scene.render(story.t, time); });
}
