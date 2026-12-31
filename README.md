# Patakha Pakwaan website

    npm install        first time only
    npm run dev        open http://localhost:5173 while editing
    npm run build      makes the finished site in dist/

| To change | Edit |
| --- | --- |
| Products, names, prices, weights, WhatsApp, FSSAI | `src/config.js` |
| Words on the home page | `index.html` and `hero()` in `src/views.js` |
| Snack pages (one per snack, made automatically) | words and prices in `src/config.js`, layout in `src/views.js` and `src/snack.css` |
| Order of the home page sections | `index.html`; the opening screen, shop cards, filters and ordering steps are in `src/views.js` |
| What the search understands (other spellings, Hindi names) | `src/search.js` |
| Search box, contact panel, menu and cart | how they work in `src/shop.js`, words in `src/views.js` |
| Product photos on the snack pages and in the shop | `studio/studio.js`, then `npm run photos` (needs Chrome; add a snack id to retake just that one) |
| About page, founder story | `about.html`, `src/about.css` |
| Founder and co-founder photos | `founder.jpg`, `cofounder.webp`, `founder-mother.jpg` in `brand-source/`, then `npm run assets` |
| Return and refund terms | `returns.html` |
| Header, menu, footer, phone, email, address | `src/views.js`, look in `src/shell.css` (contact also in `returns.html` and `src/seo.js`) |
| Google titles, descriptions, sitemap, site address | `src/seo.js` |
| Colours and layout | `src/style.css` |
| 3D movement | `moves` and `placePouch()` in `src/scene.js` |
| How each snack moves in its own scene | `src/formations.js` |
| Snack shapes | `src/snacks.js` |
| Pouch designs for the newer snacks | `pack` colours in `src/config.js`, layout in `scripts/prepare-packs.mjs`, then `npm run assets` |
| Snack photos | `brand-source/snacks/` and `scripts/prepare-snacks.mjs`, then `npm run assets` |
| Pack photos | replace files in `brand-source/`, then `npm run assets` |

Built with Three.js and GSAP. Studio lighting: Poly Haven `studio_small_09` (CC0).
