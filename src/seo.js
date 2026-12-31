// What search engines and link previews read about each page.
import { products, slug } from './config.js';
import { pageOf, photoOf, closeUpOf, isSoon, ready, coming, named, SHOTS } from './views.js';

export const SITE = 'https://patakhapakwaan.vercel.app'; // change this if the site moves to its own domain
const ORG = `${SITE}/#business`;

const business = {
  '@type': 'Organization', '@id': ORG, name: 'Patakha Pakwaan', legalName: 'Patakha Pakwaan Foods', url: `${SITE}/`,
  logo: `${SITE}/assets/icon-512.png`, image: `${SITE}/assets/share/home.jpg`, slogan: 'Taste ka Patakha, Har Bite Mein Mazaa!',
  telephone: '+919691734301', email: 'Patakhapakwaan@gmail.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Dindori', addressRegion: 'Madhya Pradesh', addressCountry: 'IN' },
  founder: [['Dr. Anish Kumar Dubey', 'Founder and Managing Director'], ['CA Ravi Jain', 'Co-Founder and CFO'], ['Ayush Kumar', 'Co-Founder and COO']]
    .map(([name, jobTitle]) => ({ '@type': 'Person', name, jobTitle })),
};
const crumbs = (...steps) => ({
  '@type': 'BreadcrumbList',
  itemListElement: steps.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});
// Google wants a price for a product listing, so snacks without one are described only by their page.
const product = (p) => ({
  '@type': 'Product', name: p.name, description: p.text, sku: slug(p), url: SITE + pageOf(p),
  image: [`${SITE}/assets/share/${slug(p)}.jpg`, ...SHOTS.slice(1).map(([shot]) => SITE + photoOf(p, shot))],
  brand: { '@type': 'Brand', name: 'Patakha Pakwaan' },
  ...(p.weight && { size: p.weight }),
  offers: { '@type': 'Offer', url: SITE + pageOf(p), price: p.price, priceCurrency: 'INR', availability: 'https://schema.org/InStock', itemCondition: 'https://schema.org/NewCondition', seller: { '@id': ORG } },
});

const pages = {
  home: {
    path: '/', title: 'Patakha Pakwaan | Namkeen, Mithai and Snacks Online',
    text: `Order ${named(ready)} online from Patakha Pakwaan, Dindori, Madhya Pradesh.${coming.length ? ` Launching soon: ${named(coming)}.` : ''}`,
    data: [business, { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Patakha Pakwaan', url: `${SITE}/`, inLanguage: 'en-IN', publisher: { '@id': ORG } },
      { '@type': 'ItemList', name: 'All snacks', itemListElement: products.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.name, url: SITE + pageOf(p) })) }],
  },
  about: {
    path: '/about.html', title: 'Our Story and Founders | Patakha Pakwaan', image: 'home',
    text: "How Dr. Anish Kumar Dubey, MBBS, turned the taste of his mother's cooking into Patakha Pakwaan, a snack brand from Dindori, Madhya Pradesh.",
    data: [business, crumbs(['Home', '/'], ['Our story', '/about.html'])],
  },
  returns: {
    path: '/returns.html', title: 'Returns and Refunds | Patakha Pakwaan', image: 'home',
    text: 'Damaged, missing or wrong snacks in your Patakha Pakwaan order? Tell us within 2 days. See how refunds and replacements work.',
    data: [crumbs(['Home', '/'], ['Returns and refunds', '/returns.html'])],
  },
};
export const snackPage = (p) => ({
  path: pageOf(p), title: `${isSoon(p) ? `${p.name}, Launching Soon` : `Buy ${p.name} Online at ₹${p.price}`} | Patakha Pakwaan`, image: slug(p), heading: `${p.name} by Patakha Pakwaan`,
  text: `${p.text} ${isSoon(p) ? `${p.name}, launching soon` : `Order ${p.name}${p.weight ? ` (${p.weight})` : ''} online`} from Patakha Pakwaan, Dindori, Madhya Pradesh.`,
  data: [...(isSoon(p) ? [] : [product(p)]), crumbs(['Home', '/'], ['All snacks', '/#shop'], [p.name, pageOf(p)])],
});

const safe = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
export function head(page) {
  const { path, title, text, image = 'home', data, heading = title } = typeof page === 'string' ? pages[page] : page;
  const url = SITE + path, wide = image === 'home', picture = `${SITE}/assets/share/${image}.jpg`;
  return `<title>${safe(title)}</title>
  <meta name="description" content="${safe(text)}">
  <link rel="canonical" href="${url}">
  <meta name="robots" content="index, follow, max-image-preview:large">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Patakha Pakwaan">
  <meta property="og:locale" content="en_IN">
  <meta property="og:url" content="${url}">
  <meta property="og:title" content="${safe(heading)}">
  <meta property="og:description" content="${safe(text)}">
  <meta property="og:image" content="${picture}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="${wide ? 630 : 1200}">
  <meta property="og:image:alt" content="${safe(heading)}">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data }).replace(/</g, '\\u003c')}</script>
  ${ICONS}`;
}
export const ICONS = `<link rel="icon" href="/assets/favicon.png" sizes="64x64" type="image/png">
  <link rel="icon" href="/assets/icon-192.png" sizes="192x192" type="image/png">
  <link rel="apple-touch-icon" href="/assets/icon-180.png">`;

export const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`;
export function sitemap() {
  const entry = (path, pictures = []) => `  <url><loc>${SITE}${path}</loc>${pictures.map((x) => `<image:image><image:loc>${SITE}${x}</image:loc></image:image>`).join('')}</url>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[entry('/', ['/assets/share/home.jpg']), ...products.map((p) => entry(pageOf(p), [...SHOTS.map(([shot]) => photoOf(p, shot)), closeUpOf(p)])),
    entry('/about.html', ['/assets/founder.webp', '/assets/cofounder.webp', '/assets/ayush-kumar.webp', '/assets/founder-mother.webp']), entry('/returns.html')].join('\n')}
</urlset>
`;
}
