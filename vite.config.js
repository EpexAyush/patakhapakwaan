import { defineConfig } from 'vite';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { products, slug } from './src/config.js';
import { header, footer, hero, grid, filters, ordering, team, contact, icon, snack } from './src/views.js';
import { head, snackPage, ICONS, robots, sitemap } from './src/seo.js';

// Fills the <!-- marks --> in the pages: shared header and footer, snack content, search details.
const fill = (html, marks) => Object.entries(marks).reduce((h, [mark, text]) => h.replace(`<!-- ${mark} -->`, () => text), html);
const kinds = { 'index.html': 'home', 'about.html': 'about', 'returns.html': 'returns' };
const forSnack = (html, p) => fill(html, { 'head': head(snackPage(p)), 'snack': snack(p) });

// Every snack gets its own page, /snacks/<name>.html, made from snack.html.
const site = {
  name: 'site-pages',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path, originalUrl }) {
      const file = path.split('/').pop() || 'index.html', kind = kinds[file];
      html = fill(html, { 'header': header(kind), 'footer': footer(kind), 'icons': ICONS });
      if (kind) return fill(html, { 'head': head(kind), 'hero': hero(), 'grid': grid(), 'filters': filters(), 'ordering': ordering(), 'people': team(), 'contact': contact(), 'whatsapp': icon('whatsapp') });
      const p = products.find((q) => originalUrl?.startsWith(`/snacks/${slug(q)}.html`));
      return p ? forSnack(html, p) : html;
    },
  },
  // Start fetching the home page's 3D code early, without making the shop wait for it.
  generateBundle: {
    order: 'post',
    handler(_, bundle) {
      const stage = Object.values(bundle).find((f) => f.type === 'chunk' && f.name === 'scene'), page = bundle['index.html'];
      if (!stage || !page) return this.warn('The 3D code is not fetched early: its file or the home page was not found.');
      page.source = String(page.source).replace('</head>', `  <link rel="modulepreload" crossorigin href="/${stage.fileName}" fetchpriority="low">\n</head>`);
    },
  },
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (products.some((p) => req.url.startsWith(`/snacks/${slug(p)}.html`))) req.url = '/snack.html';
      next();
    });
  },
  async closeBundle() {
    const html = await readFile('dist/snack.html', 'utf8').catch(() => null);
    if (!html) return;
    await mkdir('dist/snacks', { recursive: true });
    await Promise.all([
      ...products.map((p) => writeFile(`dist/snacks/${slug(p)}.html`, forSnack(html, p))),
      writeFile('dist/robots.txt', robots),
      writeFile('dist/sitemap.xml', sitemap()),
    ]);
    await rm('dist/snack.html');
  },
};

export default defineConfig({
  plugins: [site],
  build: { target: ['es2020', 'chrome87', 'safari14'], rollupOptions: { input: ['index.html', 'about.html', 'returns.html', 'snack.html', '404.html'] } },
});
