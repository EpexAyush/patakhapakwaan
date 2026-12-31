# Patakha Pakwaan website

    npm install        first time only
    npm run dev        open http://localhost:5173 while editing
    npm run build      makes the finished site in dist/

| To change | Edit |
| --- | --- |
| Products, names, prices, weights, WhatsApp, FSSAI | `src/config.js` |
| Put a snack on sale | give it a `price` (and a `weight`) in `src/config.js`. While its price is `null` the site says "Launching soon" and offers "Notify me" |
| Words on the home page | `index.html` and `hero()` in `src/views.js` |
| Snack pages (one per snack, made automatically) | words and prices in `src/config.js`, layout in `src/views.js` and `src/snack.css` |
| Order of the home page sections | `index.html`; the opening screen, shop cards, filters and ordering steps are in `src/views.js` |
| What the search understands (other spellings, Hindi names) | `src/search.js` |
| Search box, contact panel, menu and cart | how they work in `src/shop.js`, words in `src/views.js` |
| Product photos on the snack pages and in the shop | `studio/studio.js`, then `npm run photos` (needs Chrome; add `-- saloni` to retake just that one), then `npm run assets` |
| About page, founder story | `about.html`, `src/about.css` |
| People on the story page: names, titles, LinkedIn and Instagram | `people` in `src/config.js` |
| Their photos | `founder.jpg`, `cofounder.webp`, `ayush-kumar.jpg`, `founder-mother.jpg` in `brand-source/`, then `node scripts/prepare-assets.mjs` |
| Return and refund terms | `returns.html` |
| Header, menu, footer, phone, email, address | `src/views.js`, look in `src/shell.css` (contact also in `returns.html` and `src/seo.js`) |
| Google titles, descriptions, sitemap, site address | `src/seo.js` |
| Colours and layout | `src/style.css` |
| 3D movement | `moves` and `placePouch()` in `src/scene.js` |
| How each snack moves in its own scene | `src/formations.js` |
| Snack shapes | `src/snacks.js` |
| Pouch designs | `pack` colours in `src/config.js`, layout in `scripts/prepare-packs.mjs`, then `npm run assets` and new product photos |
| Making visitors' phones fetch changed pouches and photos | raise the number in `NEW` in `src/views.js` |
| Snack photos in the pouch window | `brand-source/snacks/` and `scripts/prepare-snacks.mjs`, then `npm run assets`. Saloni Mix and Chivda have none, so theirs come from the photo studio: `npm run photos -- saloni chuda --views close` |
| The big brand pouch | `brand-source/5.jpg`, then `npm run assets` |

Built with Three.js and GSAP. Studio lighting: Poly Haven `studio_small_09` (CC0).
