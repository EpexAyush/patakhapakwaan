// The HTML every page is built from. vite.config.js writes it into the pages, so search engines
// and visitors get the full content without waiting for any script. No browser code in here.
import { shop, products, range, kinds, slug } from './config.js';

export const rupees = (n) => '₹' + n.toLocaleString('en-IN');
// Product photos, taken in studio/ with: npm run photos
export const photoOf = (p, shot, width = 1200) => `/assets/photos/${p.id}-${shot}-${width}.webp`;
export const packOf = (p, width = 340) => `/assets/shelf/${p.id}-${width}.webp`;
export const pageOf = (p) => `/snacks/${slug(p)}.html`;
const cost = (p) => (p.price == null ? 'Ask for price' : rupees(p.price));
const chat = (text) => `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`;
const HELLO = chat('Hello Patakha Pakwaan, I would like to order some snacks.');

/* ---------- header, menu and footer ---------- */
export function header(page) {
  const home = page === 'home' ? '' : '/', here = (name) => (page === name ? ' aria-current="page"' : '');
  return `<a class="skip" href="#content">Skip to content</a>
  <header>
    <div class="strip">
      <a href="${home || '#top'}" class="home" aria-label="Patakha Pakwaan, home"><img src="/assets/logo.webp" alt="" width="560" height="506"></a>
      <nav aria-label="Main">
        <button type="button" class="link" id="open-menu" aria-expanded="false" aria-controls="menu"><span class="wide">Snacks</span><span class="slim">Menu</span></button>
        <a class="link shop-link" href="${home}#shop">Shop all</a>
        <a class="link wide" href="/about.html"${here('about')}>Our story</a>
        <a class="link wide" href="${page === 'about' ? '' : '/about.html'}#contact">Contact</a>
      </nav>
      <button type="button" class="pill" id="open-cart" aria-haspopup="dialog">Cart <b id="cart-count" aria-label="items in cart">0</b></button>
    </div>
    <div class="menu" id="menu" data-lenis-prevent hidden>
      <ul class="menu-snacks">${products.map((p) => `
        <li><a href="${pageOf(p)}"><span style="--bg:${p.bg}"><img loading="lazy" src="${packOf(p)}" alt="" width="340" height="529"></span>${p.name}</a></li>`).join('')}
      </ul>
      <ul class="menu-pages">
        <li><a href="${home}#shop">Shop all</a></li>
        <li><a href="/about.html"${here('about')}>Our story</a></li>
        <li><a href="/returns.html"${here('returns')}>Returns and refunds</a></li>
        <li><a href="${page === 'about' ? '' : '/about.html'}#contact">Contact</a></li>
      </ul>
    </div>
  </header>`;
}

export function footer(page) {
  const here = (name) => (page === name ? ' aria-current="page"' : '');
  return `<footer>
    <div class="foot-top">
      <img src="/assets/logo.webp" alt="Patakha Pakwaan" width="560" height="506" loading="lazy">
      <p class="shout">Taste ka Patakha, Har Bite Mein Mazaa!</p>
      <a class="pill" href="${HELLO}" target="_blank" rel="noopener">Order on WhatsApp</a>
    </div>
    <div class="foot-links">
      <nav aria-label="Snacks">
        <h2>Snacks</h2>
        <ul class="two">${products.map((p) => `<li><a href="${pageOf(p)}">${p.name}</a></li>`).join('')}</ul>
      </nav>
      <nav aria-label="More pages">
        <h2>Explore</h2>
        <ul>
          <li><a href="${page === 'home' ? '' : '/'}#shop">Shop all</a></li>
          <li><a href="/about.html"${here('about')}>Our story</a></li>
          <li><a href="/returns.html"${here('returns')}>Returns and refunds</a></li>
        </ul>
      </nav>
      <address>
        <h2>Contact</h2>
        <a href="tel:+919691734301">+91 96917 34301</a>
        <a href="mailto:Patakhapakwaan@gmail.com">Patakhapakwaan@gmail.com</a>
        <span>Dindori, Madhya Pradesh, India 484001</span>
      </address>
    </div>
    <div class="foot-end">
      <p>Manufactured and marketed by Patakha Pakwaan Foods.</p>
      <p>Best before 6 months from packaging. Store in a cool, dry place. MRP inclusive of all taxes.</p>
      ${shop.fssai ? `<p>FSSAI Lic. No. ${shop.fssai}</p>` : ''}
    </div>
  </footer>`;
}

/* ---------- home page ---------- */
const says = (p) => [cost(p), p.weight].filter(Boolean).join(', ');
const pic = (p, sizes) => `<img loading="lazy" src="${photoOf(p, 'hero', 640)}" srcset="${photoOf(p, 'hero', 640)} 640w, ${photoOf(p, 'hero')} 1200w" sizes="${sizes}" alt="${p.name} pouch with the snack in front" width="1200" height="1200">`;
export const card = (p) => `
  <li data-kind="${p.kind}"><a class="card" href="${pageOf(p)}"><div class="shelf" style="--bg:${p.bg};--bowl:url(${photoOf(p, 'bowl', 640)})">${pic(p, '(max-aspect-ratio: 1/1) 45vw, 23vw')}</div>
    <h3>${p.name}</h3>
    <p>${says(p)}</p></a>
    <span class="cta" data-buy="${p.id}"></span></li>`;
// Snacks with a price can be ordered straight away, so they lead the shop in a double-width card.
const lead = (p) => `
  <li class="lead-card" data-kind="${p.kind}" style="--bg:${p.bg};--ink:${p.ink}"><a class="card" href="${pageOf(p)}"><div class="shelf">${pic(p, '(max-aspect-ratio: 1/1) 92vw, 24vw')}</div>
    <div class="say"><h3>${p.name}</h3><p>${p.text}</p><p class="cost"><strong>${cost(p)}</strong> <span>${p.weight}</span></p></div></a>
    <span class="cta" data-buy="${p.id}"></span></li>`;
export const grid = () => products.map((p) => (p.price == null ? card(p) : lead(p))).join('') + `
  <li class="ask-card"><h3>Can't decide?</h3><p>Tell us what you like, sweet, salty or spicy, and we will help you pick.</p><a class="pill" href="${HELLO}" target="_blank" rel="noopener">Ask on WhatsApp</a></li>`;
export const filters = () => [['', 'All snacks', products.length], ...Object.entries(kinds).map(([k, name]) => [k, name, products.filter((p) => p.kind === k).length])]
  .map(([k, name, n]) => `<button type="button" data-show="${k}" aria-pressed="${!k}">${name} <b>${n}</b></button>`).join('');

// The message in the example is what the cart really writes (see shop.js).
export function ordering() {
  const [a, b] = products.filter((p) => p.price != null);
  return `<section class="ordering" id="how-to-order">
      <div>
        <h2>Order in one message</h2>
        <ol>
          <li><h3>Fill your cart</h3><p>Add as many snacks as you like. No account needed.</p></li>
          <li><h3>Send it on WhatsApp</h3><p>We write the whole order for you. You just press send.</p></li>
          <li><h3>We confirm</h3><p>We reply with the total and the delivery details before anything is final.</p></li>
        </ol>
      </div>
      <figure class="chat">
        <figcaption>Your order will look like this</figcaption>
        <p>Hello Patakha Pakwaan, I would like to order:<br>2 x ${a.name} (${a.weight}): ${rupees(a.price * 2)}<br>1 x ${b.name} (${b.weight}): ${rupees(b.price)}<br>Total: ${rupees(a.price * 2 + b.price)}</p>
      </figure>
    </section>`;
}

// One scrolling section per snack: Saloni Mix and Chivda first, then the rest.
const pouchOf = (p) => `/assets/${p.pack ? `packs/${p.id}` : p.photo ?? p.id}`;
export const story = () => products.map((p) => `
    <section id="${p.id}" class="item ${p.show ? 'snack ' : ''}${(p.show ? range.indexOf(p) : products.indexOf(p)) % 2 ? 'left' : 'right'}" style="--bg:${p.bg};--ink:${p.ink}" data-stop>
      <img class="flat" loading="lazy" src="${pouchOf(p)}-cut.webp" alt="${p.name} pouch">
      <div class="copy">
        <h2>${p.name}</h2>
        <p class="lead">${p.text}</p>
        ${p.parts ? `<ul>${p.parts.map((x) => `<li>${x}</li>`).join('')}</ul>` : ''}
        <p class="buy ${p.price == null ? 'ask' : ''}"><strong>${cost(p)}</strong> <span>${p.weight}</span> <span class="cta" data-buy="${p.id}"></span></p>
      </div>
    </section>`).join('');

/* ---------- a snack's own page ---------- */
export const SHOTS = [['hero', 'pouch with the snack in front'], ['bowl', 'in a bowl beside its pouch'], ['flat', 'spread out next to its pouch, from above'], ['pair', 'pouch, front and back']];
export function snack(p) {
  const at = products.indexOf(p);
  const photos = [...SHOTS.map(([shot, says]) => ({ src: photoOf(p, shot), set: `${photoOf(p, shot, 640)} 640w, ${photoOf(p, shot)} 1200w`, small: photoOf(p, shot, 200), says: `${p.name} ${says}` })),
    ...(p.show ? [{ src: `/assets/products/${p.id}.webp`, small: `/assets/products/${p.id}.webp`, says: `${p.name}, close up` }] : [])];
  const askLink = `<a href="${chat(`Hello Patakha Pakwaan, I have a question about ${p.name}: `)}" target="_blank" rel="noopener">Ask us on WhatsApp</a>`;
  const fold = (title, text, open) => `<details${open ? ' open' : ''}><summary>${title}</summary><div>${text}</div></details>`;
  return `<main id="content">
    <section class="product" id="product" data-id="${p.id}">
      <nav class="trail" aria-label="You are here"><a href="/">Home</a> <a href="/#shop">All snacks</a> <span aria-current="page">${p.name}</span></nav>
      <div class="look" style="--bg:${p.bg}">
        <div class="frame" id="photos" tabindex="0" role="group" aria-label="Photos of ${p.name}">${photos.map((f, i) => `
          <img src="${f.src}"${f.set ? ` srcset="${f.set}" sizes="(max-width: 900px) and (max-aspect-ratio: 1/1) 92vw, 50vw"` : ''} alt="${f.says}" width="1200" height="1200"${i ? ' loading="lazy"' : ' fetchpriority="high"'}>`).join('')}
        </div>
        <div class="thumbs">${photos.map((f, i) => `<button type="button" aria-label="Photo ${i + 1}: ${f.says}"${i ? '' : ' aria-current="true"'}><img src="${f.small}" alt="" width="200" height="200"></button>`).join('')}</div>
      </div>
      <div class="info">
        <h1>${p.name}</h1>
        <p class="lead">${p.text}</p>
        <p class="price ${p.price == null ? 'ask' : ''}"><strong>${cost(p)}</strong> <span>${p.weight}</span></p>
        ${p.price == null ? '<p>Add it to your cart and we will confirm the price on WhatsApp.</p>' : ''}
        <div class="act" id="act"><span class="cta" data-buy="${p.id}"></span><button type="button" class="pill line-pill" id="now">Buy now</button></div>
        <div class="folds">
          ${fold('What is inside', p.parts
            ? `<ul class="parts">${p.parts.map((x) => `<li>${x}</li>`).join('')}</ul><p>Have an allergy? ${askLink} for the full ingredient list before you order.</p>`
            : `<p>${askLink} for the full ingredient list, especially if you have an allergy.</p>`, true)}
          ${fold('Storage and best before', '<p>Best before 6 months from packaging. Store in a cool, dry place.</p>')}
          ${fold('Delivery and returns', '<p>We confirm delivery with you on WhatsApp when you order.</p><p>If something arrives damaged, missing or wrong, tell us within 2 days. <a href="/returns.html">Read about returns and refunds</a></p>')}
          ${fold('Who makes it', `<p>Manufactured and marketed by Patakha Pakwaan Foods, Dindori, Madhya Pradesh.${p.price == null ? '' : ' MRP inclusive of all taxes.'}</p><p><a href="/about.html">Read our story</a></p>`)}
        </div>
      </div>
    </section>
    <section class="more">
      <h2>More snacks</h2>
      <ul class="grid">${[1, 2, 3, 4].map((n) => card(products[(at + n) % products.length])).join('')}</ul>
      <p><a class="pill" href="/#shop">See all snacks</a></p>
    </section>
  </main>
  <div class="quick" id="quick" inert><div><b>${p.name}</b><span>${cost(p)}</span></div><span class="cta" data-buy="${p.id}"></span></div>`;
}
