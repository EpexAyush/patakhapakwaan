import { defineConfig } from 'vite';
import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { products, slug } from './src/config.js';

const SITE = 'https://patakhapakwaan.vercel.app'; // change this if the site moves to its own domain

// Every snack gets its own page, /snacks/<name>.html, made from snack.html.
const details = (html, p) => html
  .replace(/<title>.*?<\/title>/, `<title>${p.name} | Patakha Pakwaan</title>`)
  .replace(/<!-- snack details.*?-->/, `<meta name="description" content="${p.text}">
  <link rel="canonical" href="${SITE}/snacks/${slug(p)}.html">
  <meta property="og:title" content="${p.name} | Patakha Pakwaan">
  <meta property="og:description" content="${p.text}">
  <meta property="og:image" content="${SITE}/assets/share/${slug(p)}.jpg">`);
const snackPages = {
  name: 'snack-pages',
  configureServer(server) {
    server.middlewares.use((req, res, next) => { if (/^\/snacks\/[\w-]+\.html/.test(req.url)) req.url = '/snack.html'; next(); });
  },
  async closeBundle() {
    const html = await readFile('dist/snack.html', 'utf8').catch(() => null);
    if (!html) return;
    await mkdir('dist/snacks', { recursive: true });
    await Promise.all(products.map((p) => writeFile(`dist/snacks/${slug(p)}.html`, details(html, p))));
    await rm('dist/snack.html');
  },
};

export default defineConfig({
  plugins: [snackPages],
  build: { target: ['es2020', 'chrome87', 'safari14'], rollupOptions: { input: ['index.html', 'about.html', 'returns.html', 'snack.html'] } },
});
