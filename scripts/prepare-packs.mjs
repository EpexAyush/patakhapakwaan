// Designs the pouch of every snack from its `pack` line in src/config.js. Run: npm run assets, or for some snacks only:
// node scripts/prepare-packs.mjs saloni chuda
// A photo of the first Chuda pouch (brand-source/pouch-body.webp) supplies the folds, zip and shading; the artwork is drawn here.
import sharp from 'sharp';
import opentype from 'opentype.js';
import { decompress } from 'wawoff2';
import { readFile, mkdir } from 'node:fs/promises';
import { products } from '../src/config.js';

const OUT = 'public/assets/packs';
await mkdir(OUT, { recursive: true });
const json = async (f) => JSON.parse(await readFile(f, 'utf8'));
const shapes = await json('src/snack-shapes.json'), { edges } = (await json('src/pouch-shapes.json')).pack;
const font = async (f) => { const b = await decompress(await readFile('node_modules/@fontsource/' + f)); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const [bold, plain] = await Promise.all([font('baloo-2/files/baloo-2-latin-800-normal.woff2'), font('mukta/files/mukta-latin-600-normal.woff2')]);

/* ---------- blank pouch: keep the shading, remove the printing ---------- */
const { data, info: { width: w, height: h } } = await sharp('brand-source/pouch-body.webp').removeAlpha().raw().toBuffer({ resolveWithObject: true });
const light = new Float32Array(w * h), keep = new Float32Array(w * h);
const printed = [[118, 635, 620, 885], [255, 160, 465, 330], [640, 172, 692, 226], [545, 925, 662, 1012]]; // pill + window, bowl, veg mark, price
const edgeAt = (y) => { const e = edges[Math.round((y / (h - 1)) * (edges.length - 1))]; return [Math.ceil(e[0] * w) + 5, Math.floor(e[1] * w) - 6]; };
for (let y = 0; y < h; y++) {
  const [l, r] = edgeAt(y);
  for (let x = 0; x < w; x++) {
    const q = Math.max(l, Math.min(r, x)), i = (y * w + q) * 3, [R, G, B] = [data[i], data[i + 1], data[i + 2]];
    light[y * w + x] = R * 0.3 + G * 0.59 + B * 0.11;
    const label = y > 150 && x > 85 && x < 700;
    const paper = B / R > 0.4 && B / R < 0.66 && G / R > 0.68 && R > 110;
    keep[y * w + x] = !label || (paper && !printed.some(([a, b, c, d]) => x > a && x < c && y > b && y < d)) ? 1 : 0;
  }
}
// grow the holes a little so no text edges survive
const solid = keep.slice();
for (let y = 4; y < h - 4; y++) for (let x = 4; x < w - 4; x++) if (!keep[y * w + x]) for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) solid[(y + j) * w + x + i] = 0;
const blur = (src, r) => {
  let a = src;
  for (let pass = 0; pass < 3; pass++) for (const [n, m, s, t] of [[h, w, 1, w], [w, h, w, 1]]) {
    const b = new Float64Array(w * h);
    for (let k = 0; k < n; k++) {
      let sum = 0;
      const at = (q) => a[k * t + Math.max(0, Math.min(m - 1, q)) * s];
      for (let q = -r; q <= r; q++) sum += at(q);
      for (let q = 0; q < m; q++) { b[k * t + q * s] = sum / (2 * r + 1); sum += at(q + r + 1) - at(q - r); }
    }
    a = b;
  }
  return a;
};
const known = light.map((v, i) => v * solid[i]), mix = blur(solid, 5);
// near neighbours decide the fill; the wide blur only helps in the middle of big holes
const top = blur(known, 26), under = blur(solid, 26), top2 = blur(known, 80), under2 = blur(solid, 80);
let mid = 0;
const shade = new Float32Array(w * h);
for (let i = 0; i < w * h; i++) { const fill = (top[i] + 0.04 * top2[i]) / Math.max(1e-6, under[i] + 0.04 * under2[i]), k = solid[i] * mix[i]; shade[i] = light[i] * k + fill * (1 - k); }
for (let x = 200; x < 500; x++) mid += shade[Math.round(h * 0.5) * w + x] / 300;

/* ---------- artwork ---------- */
const W = 900, H = Math.round((W * h) / w);
const text = (f, str, size, x, y, fill, extra = '') => {
  const width = f.getAdvanceWidth(str, size);
  return `<path d="${f.getPath(str, x - width / 2, y, size).toPathData(1)}" fill="${fill}" ${extra}/>`;
};
const fit = (f, str, max, room) => Math.min(max, (max * room) / f.getAdvanceWidth(str, max));
const spark = (cx, cy, R, n = 16) => Array.from({ length: n * 2 }, (_, i) => { const a = (i / n) * Math.PI, r = R * (i % 2 ? 0.79 : 1 + 0.05 * Math.sin(i * 1.7)); return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`; }).join(' ');

// Big tonal snack shapes behind everything, like the swirls on the brown pouch.
const motifOf = { saloni: ['peanut', 'sev'], chuda: ['almond', 'flake'], gujiya: ['gujiya'], spiral: ['swirl'], laddoo: ['laddoo'], banana: ['banana'], thekua: ['thekua'], moon: ['moon'], namakpare: ['stick'], papdi: ['disc'], makhana: ['makhana', 'cashew'], sabudana: ['pearl'], cornflakes: ['cornflake'], poha: ['flake', 'cashew'], sevmix: ['sev'], chivda: ['chilli', 'cornflake'] };
function motif(kind, s, ink) {
  const dots = (list) => list.map(([x, y, r]) => `<ellipse cx="${x * s}" cy="${y * s}" rx="${s * 0.045}" ry="${s * 0.022}" transform="rotate(${r} ${x * s} ${y * s})" fill="${ink}"/>`).join('');
  const line = (d, k = 0.07, color = 'currentColor') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${s * k}" stroke-linecap="round"/>`;
  // Curves are written for a snack one unit long, then scaled.
  const blob = (d) => `<path d="${d.replace(/-?[\d.]+/g, (v) => (v * s).toFixed(1))}" fill="currentColor"/>`;
  if (kind === 'peanut') return blob('M-.5 0C-.5 -.28 -.16 -.31 0 -.15C.16 -.33 .5 -.29 .5 0C.5 .29 .16 .33 0 .15C-.16 .31 -.5 .28 -.5 0Z') + dots([[-0.33, -0.08, 0], [-0.2, 0.08, 0], [-0.32, 0.12, 0], [0.18, -0.1, 0], [0.34, -0.04, 0], [0.22, 0.1, 0]]);
  if (kind === 'almond') return blob('M-.46 0C-.32 -.29 .14 -.32 .5 0C.14 .32 -.32 .29 -.46 0Z') + line(`M${-s * 0.24} ${-s * 0.08}Q${s * 0.04} ${-s * 0.14} ${s * 0.24} ${-s * 0.04}`, 0.026, ink) + line(`M${-s * 0.24} ${s * 0.08}Q${s * 0.04} ${s * 0.14} ${s * 0.24} ${s * 0.04}`, 0.026, ink);
  if (kind === 'swirl') { let d = ''; for (let i = 0; i <= 90; i++) { const a = i * 0.19, r = s * (0.04 + i * 0.0051); d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; } return line(d, 0.085); }
  if (kind === 'sev') return line(`M${-s * 0.5} 0C${-s * 0.25} ${-s * 0.3} ${s * 0.1} ${s * 0.3} ${s * 0.5} ${-s * 0.05}`, 0.1);
  if (kind === 'chilli') return `<path d="M${-s * 0.42} ${-s * 0.14}C${-s * 0.2} ${s * 0.22} ${s * 0.2} ${s * 0.2} ${s * 0.5} ${-s * 0.16}C${s * 0.2} ${s * 0.02} ${-s * 0.1} 0 ${-s * 0.3} ${-s * 0.24}Z" fill="currentColor"/>` + line(`M${-s * 0.38} ${-s * 0.2}Q${-s * 0.46} ${-s * 0.32} ${-s * 0.56} ${-s * 0.3}`, 0.04);
  if (kind === 'pearl') return `<circle r="${s * 0.24}" fill="currentColor"/><circle cx="${s * 0.42}" cy="${s * 0.2}" r="${s * 0.13}" fill="currentColor"/><circle cx="${-s * 0.34}" cy="${s * 0.32}" r="${s * 0.09}" fill="currentColor"/>`;
  if (kind === 'disc') return `<circle r="${s * 0.42}" fill="currentColor"/>` + dots([[-0.2, -0.16, 60], [0, -0.22, 60], [0.2, -0.12, 60], [-0.08, 0, 60], [0.12, 0.07, 60], [-0.22, 0.12, 60], [0, 0.24, 60]]);
  if (kind === 'flake') return `<ellipse rx="${s * 0.4}" ry="${s * 0.2}" fill="currentColor"/>` + line(`M${-s * 0.2} 0Q0 ${-s * 0.06} ${s * 0.2} 0`, 0.001);
  const { aspect, pts } = shapes[kind], sw = aspect > 1 ? s : s * aspect, sh = sw / aspect;
  return `<polygon points="${pts.map(([x, y]) => `${((x - 0.5) * sw).toFixed(1)},${((y - 0.5) * sh).toFixed(1)}`).join(' ')}" fill="currentColor"/>`
    + (kind === 'moon' ? '' : dots([[-0.2, 0.05, 60], [-0.07, -0.09, 60], [0.05, 0.07, 60], [0.18, -0.06, 60]]));
}
function pattern(p) {
  const list = motifOf[p.id], small = ['sev', 'pearl', 'flake', 'moon', 'chilli'].includes(list[0]), step = small ? 170 : 235;
  let out = '', n = 0;
  for (let r = 0; 225 + r * step * 0.82 < H + step; r++) for (let c = -1; c < W / step + 1; c++, n++)
    out += `<g transform="translate(${(c * step + (r % 2) * step * 0.5 + 20).toFixed(0)} ${(270 + r * step * 0.82).toFixed(0)}) rotate(${(n * 67) % 360})">${motif(list[n % list.length], step * 0.86, p.pack.base)}</g>`;
  return `<clipPath id="body"><rect y="196" width="${W}" height="${H}"/></clipPath><g clip-path="url(#body)" color="${p.pack.accent}" opacity=".3">${out}</g>`;
}
const weightTag = (p) => { const room = bold.getAdvanceWidth(p.weight, 36) + 40; return `<rect x="100" y="226" width="${room}" height="56" rx="18" fill="${p.pack.accent}"/>${text(bold, p.weight, 36, 100 + room / 2, 267, '#fff8e8')}`; };
const veg = `<g transform="translate(772 226)"><rect width="56" height="56" fill="#fff" stroke="#2f8f4e" stroke-width="6"/><circle cx="28" cy="28" r="13" fill="#2f8f4e"/></g>`;

const logo = await sharp('public/assets/logo.webp').resize({ width: 390 }).png().toBuffer({ resolveWithObject: true });
const flatArt = async (svg, layers) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${svg}</svg>`)).composite(layers).removeAlpha().png().toBuffer();

const big = await sharp(Buffer.from(Uint8Array.from(shade, (v) => Math.max(0, Math.min(255, (v / mid) * 170)))), { raw: { width: w, height: h, channels: 1 } }).resize(W, H, { kernel: 'cubic', fit: 'fill' }).extractChannel(0).raw().toBuffer();
async function print(art) { // artwork x folds of the real pouch
  const px = await sharp(art).raw().toBuffer();
  for (let i = 0; i < W * H; i++) {
    const k = big[i] / 170, grain = ((i * 7919) % 13) / 13 - 0.5;
    for (let c = 0; c < 3; c++) { const v = px[i * 3 + c]; px[i * 3 + c] = Math.max(0, Math.min(255, (k > 1 ? v + (255 - v) * (k - 1) * 0.9 : v * k ** 1.15) + grain * 5)); }
  }
  return sharp(px, { raw: { width: W, height: H, channels: 3 } }).png().toBuffer();
}
const outline = [...edges.map(([l], i) => [l * W, (i / (edges.length - 1)) * H]), ...edges.map(([, r], i) => [r * W, (i / (edges.length - 1)) * H]).reverse()];
const cutter = Buffer.from(`<svg width="${W}" height="${H}"><polygon points="${outline.map((q) => q.map((v) => v.toFixed(1)).join()).join(' ')}"/></svg>`);

async function design(p) {
  const { base, ink, accent, pill } = p.pack, cx = W / 2, single = !p.parts;
  let y = 212, svg = `<rect width="${W}" height="${H}" fill="${base}"/>${pattern(p)}${veg}${p.weight && weightTag(p)}`;
  const logoTop = y; y += logo.info.height + 46;
  // a calm patch behind the words, so the pattern never fights the lettering
  svg += `<defs><radialGradient id="calm"><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient></defs><ellipse cx="${cx}" cy="${y + 105}" rx="470" ry="215" fill="url(#calm)"/>`;
  svg += text(plain, 'Taste ka Patakha, Har Bite Mein Mazaa!', 34, cx, y, ink, `transform="translate(${(y * 0.16).toFixed(1)} 0) skewX(-9)"`);
  const words = p.name.toUpperCase().split(' ');
  const lines = words.length < 2 || bold.getAdvanceWidth(words.join(' '), 104) <= 700 ? [words.join(' ')] : [words.slice(0, -1).join(' '), words.at(-1)];
  const size = Math.min(...lines.map((l) => fit(bold, l, lines.length > 1 ? 112 : 158, 700)));
  for (const l of lines) { y += size * 0.86; svg += text(bold, l, size, cx, y, ink); }
  y += 34;
  const pw = bold.getAdvanceWidth(pill, 40) + 84;
  svg += `<rect x="${cx - pw / 2}" y="${y}" width="${pw}" height="70" rx="35" fill="${accent}"/>${text(bold, pill, 40, cx, y + 49, '#fff8e8')}`;
  y += 92;
  const foot = p.parts ? H - 92 : H - 60, room = foot - y, layers = [{ input: logo.data, left: Math.round(cx - logo.info.width / 2), top: logoTop }];
  if (single) { // round window inside the logo's spark
    const r = Math.min(205, room / 2.42), cy = y + room / 2;
    svg += `<polygon points="${spark(cx, cy, r * 1.4)}" fill="${accent}"/><circle cx="${cx}" cy="${cy}" r="${r + 9}" fill="#fff8e8"/>`;
    const d = Math.round(r * 2), hole = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${d / 2}" cy="${d / 2}" r="${d / 2}"/></svg>`);
    const pic = await sharp(await sharp(`public/assets/products/${p.id}.webp`).resize(d, d).png().toBuffer()).ensureAlpha().composite([{ input: hole, blend: 'dest-in' }]).png().toBuffer();
    layers.push({ input: pic, left: Math.round(cx - r), top: Math.round(cy - r) });
  } else { // wide window, as on Saloni Mix and Chuda
    const ww = 610, wh = Math.round(Math.min(300, room - 40)), x = cx - ww / 2, yy = Math.round(y + (room - 36 - wh) / 2);
    svg += `<rect x="${x - 10}" y="${yy - 10}" width="${ww + 20}" height="${wh + 20}" rx="44" fill="${accent}"/>`;
    const hole = Buffer.from(`<svg width="${ww}" height="${wh}"><rect width="${ww}" height="${wh}" rx="34"/></svg>`);
    const pic = await sharp(await sharp(`public/assets/products/${p.id}.webp`).resize(ww, wh, { fit: 'cover' }).png().toBuffer()).ensureAlpha().composite([{ input: hole, blend: 'dest-in' }]).png().toBuffer();
    layers.push({ input: pic, left: Math.round(x), top: yy });
    const list = p.parts.join('  •  '), ls = fit(plain, list, 38, 640);
    svg += `<rect x="${cx - 345}" y="${foot - 22}" width="690" height="58" rx="29" fill="${base}"/>${text(plain, list, ls, cx, foot + 20, ink)}`;
  }
  const front = await print(await flatArt(svg, layers));
  const back = await print(await flatArt(`<rect width="${W}" height="${H}" fill="${base}"/>${pattern(p)}`, [{ input: logo.data, left: Math.round(cx - logo.info.width / 2), top: 480 }]));
  await Promise.all([
    sharp(front).resize(760).webp({ quality: 86 }).toFile(`${OUT}/${p.id}-front.webp`),
    sharp(back).resize(400).webp({ quality: 80 }).toFile(`${OUT}/${p.id}-back.webp`),
    sharp(await sharp(front).ensureAlpha().composite([{ input: cutter, blend: 'dest-in' }]).png().toBuffer()).resize(460).webp({ quality: 84 }).toFile(`${OUT}/${p.id}-cut.webp`),
  ]);
}
const asked = process.argv.slice(2), list = products.filter((p) => !asked.length || asked.includes(p.id));
await Promise.all(list.map(design));
console.log('packs:', list.length);
