// The HTML every page is built from. vite.config.js writes it into the pages, so search engines
// and visitors get the full content without waiting for any script. No browser code in here.
import { shop, people, products, kinds, slug } from './config.js';

export const rupees = (n) => '₹' + n.toLocaleString('en-IN');
// Raise the number after changing pouches or photos: visitors then get the new ones instead of copies their phone kept.
const NEW = '?v=2';
// Product photos, taken in studio/ with: npm run photos
export const photoOf = (p, shot, width = 1200) => `/assets/photos/${p.id}-${shot}-${width}.webp${NEW}`;
export const closeUpOf = (p) => `/assets/products/${p.id}.webp${NEW}`;
export const packOf = (p, width = 160) => `/assets/shelf/${p.id}-${width}.webp${NEW}`;
export const pageOf = (p) => `/snacks/${slug(p)}.html`;
export const chat = (text) => `https://wa.me/${shop.whatsapp}?text=${encodeURIComponent(text)}`;

// A snack without a price is not on sale yet. The whole site then says "Launching soon" and offers a message instead of the cart.
export const isSoon = (p) => p.price == null;
export const ready = products.filter((p) => !isSoon(p)), coming = products.filter(isSoon);
// "Saloni Mix and Chivda", or "Gujiya, Papdi, Thekua and more" when there are too many to name
export const named = (list, most = 3) => new Intl.ListFormat('en-GB').format([...list.slice(0, most).map((p) => p.name), ...(list.length > most ? ['more'] : [])]);
const cost = (p) => (isSoon(p) ? 'Launching soon' : rupees(p.price));
export const says = (p) => [cost(p), p.weight].filter(Boolean).join(', ');
export const addButton = (p) => `<button type="button" class="pill" data-more="${p.id}" aria-label="Add ${p.name} to cart">Add<span> to cart</span></button>`;
// In the page from the start. shop.js swaps the Add to cart button for the - 1 + control once a snack is in the cart.
export const cta = (p) => (isSoon(p)
  ? `<span class="cta"><a class="pill notify" href="${chat(`Hello Patakha Pakwaan, please tell me when ${p.name} launches.`)}" target="_blank" rel="noopener" aria-label="Notify me on WhatsApp when ${p.name} launches">${icon('whatsapp')}Notify me</a></span>`
  : `<span class="cta" data-buy="${p.id}">${addButton(p)}</span>`);
const HELLO = chat('Hello Patakha Pakwaan, I would like to order some snacks.');
const call = `tel:${shop.phone.replace(/ /g, '')}`, mail = `mailto:${shop.email}`;

/* ---------- icons ---------- */
const lines = {
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m15.7 15.7 5.1 5.1"/>',
  cart: '<path d="M4.6 8.4h14.8l-1.2 12H5.8Z"/><path d="M8.4 11V7.2a3.6 3.6 0 0 1 7.2 0V11"/>',
  home: '<path d="M3.2 11.4 12 3.8l8.8 7.6"/><path d="M5.8 9.6v10.6h12.4V9.6"/>',
  bowl: '<path d="M2.8 11.6h18.4a9.2 9.2 0 0 1-18.4 0Z"/><path d="M5.4 11.4a3.1 3.1 0 0 1 4.2-3.8 3.4 3.4 0 0 1 6-.4 3 3 0 0 1 3.2 4.2"/>',
  menu: '<path d="M4 6.6h16M4 12h16M4 17.4h16"/>',
  mail: '<rect x="3" y="5.4" width="18" height="13.4" rx="2.6"/><path d="m4.2 7.8 7.8 5.8 7.8-5.8"/>',
  instagram: '<rect x="3.4" y="3.4" width="17.2" height="17.2" rx="5.2"/><circle cx="12" cy="12" r="3.9"/><path d="M16.9 7.1h.01"/>',
  pin: '<path d="M12 21.2s7-6.2 7-11.6a7 7 0 1 0-14 0c0 5.4 7 11.6 7 11.6Z"/><circle cx="12" cy="9.6" r="2.4"/>',
};
const solid = {
  linkedin: 'M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452z',
  phone: 'M21 16.5v2.8a1.9 1.9 0 0 1-2.1 1.9 18.6 18.6 0 0 1-8.1-2.9 18.3 18.3 0 0 1-5.6-5.6 18.6 18.6 0 0 1-2.9-8.2A1.9 1.9 0 0 1 4.2 2.5H7a1.9 1.9 0 0 1 1.9 1.6c.1.9.3 1.8.7 2.6a1.9 1.9 0 0 1-.4 2L8 9.9a15 15 0 0 0 5.6 5.6l1.2-1.2a1.9 1.9 0 0 1 2-.4c.8.3 1.7.5 2.6.7A1.9 1.9 0 0 1 21 16.5Z',
  whatsapp: 'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z',
};
export const icon = (name) => (solid[name]
  ? `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${solid[name]}"/></svg>`
  : `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${lines[name]}</svg>`);

/* ---------- header, menu and footer ---------- */
const ways = `<div class="ways">
      <a href="${HELLO}" target="_blank" rel="noopener"><i class="wa">${icon('whatsapp')}</i><span><b>Chat on WhatsApp</b>Order, or ask us anything</span></a>
      <a href="${call}"><i>${icon('phone')}</i><span><b>${shop.phone}</b>Call us</span></a>
      <a href="${mail}"><i>${icon('mail')}</i><span><b>${shop.email.replace('@', '<wbr>@')}</b>Send an email</span></a>
      <p>${icon('pin')} ${shop.place}</p>
    </div>`;
// The people at the top of the story page
export const team = () => people.map((p) => `<figure>
          <div class="portrait"><img src="/assets/${p.photo}.webp" alt="${p.name}" width="${p.size[0]}" height="${p.size[1]}"></div>
          <figcaption><span class="role">${p.role}</span> <strong>${[p.name, p.after].filter(Boolean).join(', ')}</strong>
            <span class="social">${[['linkedin', 'LinkedIn'], ['instagram', 'Instagram']].filter(([k]) => p[k]).map(([k, site]) => `<a href="${p[k]}" target="_blank" rel="noopener" aria-label="${p.name} on ${site}">${icon(k)}</a>`).join('')}</span></figcaption>
        </figure>`).join('\n        ');
// The last part of the story page
export const contact = () => `<section class="contact" id="contact">
      <h2>Talk to us</h2>
      ${ways}
    </section>`;

export function header(page) {
  const home = page === 'home' ? '' : '/', here = (name) => (page === name ? ' aria-current="page"' : '');
  return `<a class="skip" href="#content">Skip to content</a>
  <header>
    <div class="strip">
      <a href="${home || '#top'}" class="home" aria-label="Patakha Pakwaan, home"><img src="/assets/logo.webp" alt="" width="560" height="506"></a>
      <nav aria-label="Main">
        <button type="button" class="link" data-panel="menu" aria-expanded="false" aria-controls="menu">Snacks</button>
        <a class="link" href="/about.html"${here('about')}>Our story</a>
      </nav>
      <form class="search" id="search" role="search">
        ${icon('search')}
        <input type="search" id="find" placeholder="Search snacks" aria-label="Search snacks" aria-controls="found" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">
        <button type="button" class="x" id="clear" aria-label="Close search" hidden>×</button>
        <div class="panel found" id="found" hidden>
          <p id="found-note" role="status"></p>
          <ul id="found-list"></ul>
        </div>
      </form>
      <button type="button" class="link talk-link" data-panel="talk" aria-expanded="false" aria-controls="talk" aria-label="Contact us">${icon('phone')}<span>Contact</span></button>
      <button type="button" class="pill cart-link" data-cart aria-haspopup="dialog">${icon('cart')}Cart <b data-count aria-label="items in cart">0</b></button>
    </div>
    <div class="panel menu" id="menu" hidden>
      <ul class="menu-pages">
        <li><a href="${home}#shop">All snacks</a></li>
        <li><a href="/about.html"${here('about')}>Our story</a></li>
        <li><a href="/returns.html"${here('returns')}>Returns and refunds</a></li>
        <li><button type="button" data-panel="talk" aria-controls="talk">Contact us</button></li>
      </ul>
      ${Object.entries(kinds).map(([kind, name]) => `<div class="menu-kind">
        <h2>${name}</h2>
        <ul>${products.filter((p) => p.kind === kind).map((p) => `
          <li><a href="${pageOf(p)}"><span style="--bg:${p.bg}"><img loading="lazy" src="${packOf(p)}" alt="" width="160" height="249"></span>${p.name}</a></li>`).join('')}
        </ul>
      </div>`).join('')}
    </div>
    <div class="panel talk" id="talk" hidden>
      <h2>Talk to us</h2>
      ${ways}
    </div>
  </header>
  <nav class="tabs" aria-label="Quick links">
    <a href="${home || '#top'}"${here('home')}>${icon('home')}Home</a>
    <a href="${home}#shop">${icon('bowl')}Snacks</a>
    <a class="wa" href="${HELLO}" target="_blank" rel="noopener">${icon('whatsapp')}WhatsApp</a>
    <button type="button" data-panel="menu" aria-expanded="false" aria-controls="menu">${icon('menu')}Menu</button>
    <button type="button" class="cart-link" data-cart aria-haspopup="dialog">${icon('cart')}Cart <b data-count aria-label="items in cart">0</b></button>
  </nav>`;
}

export function footer(page) {
  const here = (name) => (page === name ? ' aria-current="page"' : '');
  return `<footer>
    <div class="foot-top">
      <img src="/assets/logo.webp" alt="Patakha Pakwaan" width="560" height="506" loading="lazy">
      <p class="shout">Taste ka Patakha, Har Bite Mein Mazaa!</p>
      <a class="pill" href="${HELLO}" target="_blank" rel="noopener">${icon('whatsapp')}Order on WhatsApp</a>
    </div>
    <div class="foot-links">
      <nav aria-label="Snacks">
        <h2>Snacks</h2>
        <ul class="many">${products.map((p) => `<li><a href="${pageOf(p)}">${p.name}</a></li>`).join('')}</ul>
      </nav>
      <nav aria-label="More pages">
        <h2>Explore</h2>
        <ul>
          <li><a href="${page === 'home' ? '' : '/'}#shop">All snacks</a></li>
          <li><a href="/about.html"${here('about')}>Our story</a></li>
          <li><a href="/returns.html"${here('returns')}>Returns and refunds</a></li>
        </ul>
      </nav>
      <address>
        <h2>Contact</h2>
        <a href="${call}">${shop.phone}</a>
        <a href="${mail}">${shop.email}</a>
        <span>${shop.place}</span>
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
// The opening screen: the 3D pouch, and all the pouches standing on the counter below it.
// main.js puts a snack's own words in #picked when its pouch is tapped.
export const hero = () => `<section id="top" class="hero">
      <canvas id="stage" aria-hidden="true"></canvas>
      <div class="window" id="window">
        <img class="flat" id="flat" src="${packOf({ id: 'classic' }, 700)}" srcset="${packOf({ id: 'classic' }, 460)} 460w, ${packOf({ id: 'classic' }, 700)} 700w" sizes="(max-width: 760px) 50vw, 30vw" alt="Patakha Pakwaan 250 g pouch" width="700" height="1109" fetchpriority="high">
        <button type="button" class="tap" id="tap" aria-label="Pop the pouch open">Tap!</button>
      </div>
      <div class="tell" id="brand">
        <h1><span>Taste ka Patakha,</span> <span>Har Bite Mein Mazaa!</span></h1>
        <p class="lead">${coming.length
          ? `Order ${named(ready)} on WhatsApp today. ${coming.length} more ${coming.length === 1 ? 'snack is' : 'snacks are'} launching soon.`
          : `${products.length} namkeen, crisps and mithai. Fill your cart and send it to us on WhatsApp.`}</p>
        <p class="act"><a class="pill" href="#shop">Order now</a></p>
      </div>
      <div class="tell" id="picked" aria-live="polite"></div>
      <div class="line-up" id="line-up" role="group" aria-label="Tap a pouch to see it up close">${products.map((p, i) => `
        <button type="button" data-view="${p.id}" style="--n:${i}" aria-pressed="false" aria-label="${p.name}"><img src="${packOf(p)}" alt="" width="160" height="249"></button>`).join('')}
      </div>
    </section>`;
export const picked = (p) => `<h2>${p.name}</h2>
  <p class="lead">${p.text} <a href="${pageOf(p)}">See details</a></p>
  <p class="act"><span class="cost${isSoon(p) ? ' later' : ''}"><strong>${cost(p)}</strong> ${p.weight ? `<span>${p.weight}</span>` : ''}</span>${cta(p)}</p>`;

const pic = (p, sizes) => `<img loading="lazy" src="${photoOf(p, 'hero', 640)}" srcset="${photoOf(p, 'hero', 640)} 640w, ${photoOf(p, 'hero')} 1200w" sizes="${sizes}" alt="${p.name} pouch with the snack in front" width="1200" height="1200">`;
export const card = (p) => `
  <li data-kind="${p.kind}"><a class="card" href="${pageOf(p)}"><div class="shelf" style="--bg:${p.bg};--bowl:url(${photoOf(p, 'bowl', 640)})">${pic(p, '(max-aspect-ratio: 1/1) 45vw, 23vw')}${isSoon(p) ? '<b class="soon">Launching soon</b>' : ''}</div>
    <h3>${p.name}</h3>
    <p>${isSoon(p) ? p.pack.pill : says(p)}</p></a>
    ${cta(p)}</li>`;
const lead = (p) => `
  <li class="lead-card" data-kind="${p.kind}" style="--bg:${p.bg};--ink:${p.ink}"><a class="card" href="${pageOf(p)}"><div class="shelf">${pic(p, '(max-aspect-ratio: 1/1) 46vw, 24vw')}</div>
    <div class="say"><h3>${p.name}</h3><p class="lead-text">${p.text}</p><p class="cost"><strong>${cost(p)}</strong> <span>${p.weight}</span></p></div></a>
    ${cta(p)}</li>`;
// Snacks on sale come first, the top two in double-width cards.
export function grid() {
  const [title, text, link, label] = coming.length
    ? ['Which one should launch first?', 'Tell us the snack you are waiting for.', chat('Hello Patakha Pakwaan, the snack I am waiting for is: '), 'Tell us on WhatsApp']
    : ["Can't decide?", 'Tell us what you like, sweet, salty or spicy, and we will help you pick.', HELLO, 'Ask on WhatsApp'];
  return `${ready.map((p, i) => (i < 2 ? lead(p) : card(p))).join('')}${coming.map(card).join('')}
  <li class="ask-card"><h3>${title}</h3><p>${text}</p><a class="pill" href="${link}" target="_blank" rel="noopener">${icon('whatsapp')}${label}</a></li>`;
}
// Pictures: npm run assets makes them from the product photos.
export const filters = () => [['', 'All snacks', products.length], ...Object.entries(kinds).map(([k, name]) => [k, name, products.filter((p) => p.kind === k).length])]
  .map(([k, name, n]) => `<button type="button" data-show="${k}" aria-pressed="${!k}"><img src="/assets/kinds/${k || 'all'}.webp${NEW}" alt="" width="176" height="176"><span>${name} <b>${n}</b></span></button>`).join('');

// The message in the example is what the cart really writes (see shop.js).
export function ordering() {
  const [a, b] = ready;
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

/* ---------- a snack's own page ---------- */
export const SHOTS = [['hero', 'pouch with the snack in front'], ['bowl', 'in a bowl beside its pouch'], ['flat', 'spread out next to its pouch, from above'], ['pair', 'pouch, front and back']];
export function snack(p) {
  const at = products.indexOf(p), others = [...products.slice(at + 1), ...products.slice(0, at)];
  // Below: the ones on sale first, then the same kind of snack
  const near = [...new Set([...others.filter((q) => !isSoon(q)).slice(0, 2), ...others.filter((q) => q.kind === p.kind), ...others])].slice(0, 4);
  const photos = [...SHOTS.map(([shot, about]) => ({ src: photoOf(p, shot), set: `${photoOf(p, shot, 640)} 640w, ${photoOf(p, shot)} 1200w`, small: photoOf(p, shot, 200), says: `${p.name} ${about}` })),
    { src: closeUpOf(p), small: closeUpOf(p), says: `${p.name}, close up` }];
  const askLink = `<a href="${chat(`Hello Patakha Pakwaan, I have a question about ${p.name}: `)}" target="_blank" rel="noopener">Ask us on WhatsApp</a>`;
  const act = cta(p) + (isSoon(p) ? '' : `<button type="button" class="pill line-pill" data-now="${p.id}">Buy now</button>`);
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
        <p class="price${isSoon(p) ? ' later' : ''}"><strong>${cost(p)}</strong> <span>${p.weight}</span></p>
        ${isSoon(p) ? '<p>Send us a message on WhatsApp and we will tell you when it is ready.</p>' : ''}
        <div class="act" id="act">${act}</div>
        <div class="folds">
          ${fold('What is inside', p.parts
            ? `<ul class="parts">${p.parts.map((x) => `<li>${x}</li>`).join('')}</ul><p>Have an allergy? ${askLink} for the full ingredient list before you order.</p>`
            : `<p>${askLink} for the full ingredient list, especially if you have an allergy.</p>`, true)}
          ${fold('Storage and best before', '<p>Best before 6 months from packaging. Store in a cool, dry place.</p>')}
          ${isSoon(p) ? '' : fold('Delivery and returns', '<p>We confirm delivery with you on WhatsApp when you order.</p><p>If something arrives damaged, missing or wrong, tell us within 2 days. <a href="/returns.html">Read about returns and refunds</a></p>')}
          ${fold('Who makes it', `<p>Manufactured and marketed by Patakha Pakwaan Foods, Dindori, Madhya Pradesh.${isSoon(p) ? '' : ' MRP inclusive of all taxes.'}</p><p><a href="/about.html">Read our story</a></p>`)}
        </div>
      </div>
    </section>
    <section class="more">
      <h2>More snacks</h2>
      <ul class="grid">${near.map(card).join('')}</ul>
      <p><a class="pill" href="/#shop">See all snacks</a></p>
    </section>
  </main>
  <div class="quick" id="quick" inert>${act}</div>`;
}
