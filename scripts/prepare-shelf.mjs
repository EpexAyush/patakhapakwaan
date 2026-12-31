// Copies of the pouch cut-outs sized for the screen, so they arrive quickly: 160 px for the counter, menu, search and cart,
// 460 px for the opening screen. Runs last in: npm run assets
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { products } from '../src/config.js';

await mkdir('public/assets/shelf', { recursive: true });
await Promise.all([{ id: 'classic' }, ...products].flatMap((p) => (p.id === 'classic' ? [460, 700] : [160, 460]).map((width) =>
  sharp(`public/assets/${p.pack ? `packs/${p.id}` : p.photo ?? p.id}-cut.webp`).resize({ width }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toFile(`public/assets/shelf/${p.id}-${width}.webp`))));
await mkdir('public/assets/share', { recursive: true });
// The home page's share picture, and the icons phones and Google show.
const lineUp = ['saloni', 'gujiya', 'classic', 'banana', 'chuda'], tall = [380, 430, 500, 430, 380];
const cutOf = (id) => { const p = products.find((q) => q.id === id); return `public/assets/${p?.pack ? `packs/${id}` : p?.photo ?? id}-cut.webp`; };
const row = await Promise.all(lineUp.map((id, i) => sharp(cutOf(id)).resize({ height: tall[i] }).toBuffer({ resolveWithObject: true })));
const logo = await sharp('public/assets/logo.webp').resize({ width: 250 }).toBuffer();
let x = Math.round((1200 - row.reduce((s, r) => s + r.info.width - 34, 34)) / 2);
const spots = row.map((r) => { const left = x; x += r.info.width - 34; return { input: r.data, left, top: 612 - r.info.height }; });
const rays = Buffer.from(`<svg width="1200" height="630"><polygon fill="#fbc27a" points="${Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * 2 * Math.PI, r = i % 2 ? 400 : 620; return `${600 + Math.cos(a) * r},${350 + Math.sin(a) * r}`; }).join(' ')}"/></svg>`);
await sharp({ create: { width: 1200, height: 630, channels: 3, background: '#f8ae2b' } })
  .composite([{ input: rays }, spots[0], spots[4], spots[1], spots[3], spots[2], { input: logo, left: 24, top: 20 }]).jpeg({ quality: 86 }).toFile('public/assets/share/home.jpg');
await Promise.all([180, 192, 512].map(async (n) => sharp({ create: { width: n, height: n, channels: 3, background: '#f8ae2b' } })
  .composite([{ input: await sharp('public/assets/logo.webp').resize({ width: Math.round(n * 0.86) }).toBuffer() }]).png({ palette: true }).toFile(`public/assets/icon-${n}.png`)));
// Round pictures for the shop's category buttons, cropped from the product photos (npm run photos).
await mkdir('public/assets/kinds', { recursive: true });
const crop = (id, left, top, size, to) => sharp(`public/assets/photos/${id}-flat-1200.webp`).extract({ left, top, width: size, height: size }).resize(to).toBuffer();
const save = (image, name) => image.webp({ quality: 80, effort: 6 }).toFile(`public/assets/kinds/${name}.webp`);
const quarters = await Promise.all([['chuda', 740, 330], ['spiral', 690, 330], ['gujiya', 690, 300], ['makhana', 720, 400]].map(([id, x, y]) => crop(id, x, y, 330, 88)));
await save(sharp({ create: { width: 176, height: 176, channels: 3, background: '#4a1508' } }).composite(quarters.map((input, i) => ({ input, left: (i % 2) * 88, top: (i >> 1) * 88 }))), 'all');
await save(sharp(await crop('chuda', 690, 330, 440, 176)), 'mix');
await save(sharp(await crop('spiral', 690, 300, 440, 176)), 'crisp');
await save(sharp(await crop('gujiya', 700, 300, 440, 176)), 'sweet');
console.log('shelf ok');
