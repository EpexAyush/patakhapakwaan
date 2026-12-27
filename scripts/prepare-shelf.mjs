// Shop-grid copies of the pouch cut-outs, sized for the screen so they arrive quickly. Runs last in: npm run assets
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { products, slug } from '../src/config.js';

await mkdir('public/assets/shelf', { recursive: true });
await Promise.all(products.flatMap((p) => [340, 460].map((width) =>
  sharp(`public/assets/${p.pack ? `packs/${p.id}` : p.photo ?? p.id}-cut.webp`).resize({ width }).webp({ quality: 86, alphaQuality: 90, effort: 6 }).toFile(`public/assets/shelf/${p.id}-${width}.webp`))));
// The picture people see when a snack's link is shared, for example on WhatsApp.
await mkdir('public/assets/share', { recursive: true });
await Promise.all(products.map(async (p) => sharp({ create: { width: 600, height: 600, channels: 3, background: p.bg } })
  .composite([{ input: await sharp(`public/assets/${p.pack ? `packs/${p.id}` : p.photo ?? p.id}-cut.webp`).resize({ height: 520 }).toBuffer() }])
  .jpeg({ quality: 84 }).toFile(`public/assets/share/${slug(p)}.jpg`)));
console.log('shelf ok');
