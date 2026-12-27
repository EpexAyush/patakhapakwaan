// Turns the photos in brand-source/ into website assets. Run: npm run assets
import sharp from 'sharp';
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const OUT = 'public/assets';
await mkdir(OUT, { recursive: true });
const raw = async (f) => {
  const { data, info } = await sharp(f).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { d: data, w: info.width, h: info.height };
};

/* ---------- logo: remove the black background, refill the letters ---------- */
async function logo() {
  const { d, w, h } = await raw('brand-source/2.jpg');
  const n = w * h, lum = (i) => (d[i * 3] + d[i * 3 + 1] + d[i * 3 + 2]) / 3;
  const min = (i) => Math.min(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]);
  const flood = (seeds, ok) => {
    const seen = new Uint8Array(n), st = seeds.filter(ok);
    st.forEach((i) => (seen[i] = 1));
    while (st.length) {
      const i = st.pop(), x = i % w;
      for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w])
        if (j >= 0 && j < n && !seen[j] && ok(j)) { seen[j] = 1; st.push(j); }
    }
    return seen;
  };
  const border = [];
  for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y++) border.push(y * w, y * w + w - 1);
  const outside = flood(border, (i) => min(i) < 225);

  // White patches left inside letters by an earlier background removal.
  const seeds = [[90,402],[135,404],[235,455],[495,480],[612,440],[625,490],[690,430],[675,490],[765,425],[738,446],[740,440],[766,418],[495,476]];
  for (let y = 414; y < 542; y += 3) for (let x = 600; x < 698; x += 3) seeds.push([x, y]); // the letter H
  const patch = new Uint8Array(n);
  for (const [x, y] of seeds) {
    if (patch[y * w + x]) continue;
    const part = flood([y * w + x], (i) => min(i) > 150 && !outside[i]);
    if (part.reduce((a, b) => a + b, 0) < 6000) part.forEach((v, i) => v && (patch[i] = 1)); // larger = the sticker border
  }
  const out = Buffer.alloc(n * 4);
  for (let i = 0; i < n; i++) {
    let near = patch[i];
    if (!near && lum(i) > 120) for (const j of [1, -1, w, -w, 2, -2, 2 * w, -2 * w]) near ||= patch[i + j];
    const g = ((i * 7919) % 23) - 11;
    out[i * 4] = near ? 226 + g : d[i * 3];
    out[i * 4 + 1] = near ? 146 + g : d[i * 3 + 1];
    out[i * 4 + 2] = near ? 30 + g : d[i * 3 + 2];
    out[i * 4 + 3] = outside[i] ? 0 : 255;
  }
  const png = await sharp(out, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
  await sharp(png).resize(560).webp({ quality: 92 }).toFile(`${OUT}/logo.webp`); // three times its largest size on screen
  await sharp(png).resize(64, 64, { fit: 'contain', background: '#0000' }).png().toFile(`${OUT}/favicon.png`);
  console.log('logo ok');
  return png;
}

/* ---------- pouches: find the outline, crop, build a matching back ---------- */
async function pouch(name, file, logoPng, erase = []) {
  const { d, w, h } = await raw(file);
  // Replace small print, following the shading of a clean strip just above it.
  for (const [x0, y0, x1, y1] of erase)
    for (let c = 0; c < 3; c++) {
      const avg = (x, y, R = 0) => { let t = 0, k = 0; for (let j = -R; j <= R; j++) for (let i = -4; i <= 4; i++) { t += d[((y + j) * w + x + i) * 3 + c]; k++; } return t / k; };
      const strip = []; for (let x = x0; x <= x1; x++) strip[x] = avg(x, 1007, 1);
      for (let y = y0; y < y1; y++) {
        const a = avg(x0, y) / strip[x0], b = avg(x1, y) / strip[x1];
        for (let x = x0; x < x1; x++) d[(y * w + x) * 3 + c] = Math.max(0, Math.min(255, strip[x] * (a + ((b - a) * (x - x0)) / (x1 - x0)) + ((x * 13 + y * 7) % 5) - 2));
      }
    }
  const sat = (x, y) => { const i = (y * w + x) * 3, M = Math.max(d[i], d[i+1], d[i+2]); return M ? (M - Math.min(d[i], d[i+1], d[i+2])) / M : 0; };
  const rows = [];
  for (let y = 0; y < h; y++) {
    let l = -1, r = -1;
    for (let x = 0; x < w; x++) if (sat(x, y) > 0.32) { if (l < 0) l = x; r = x; }
    if (r - l > 250) rows.push([y, l, r]);
  }
  const top = rows[0][0], bottom = rows.at(-1)[0];
  const X0 = Math.min(...rows.map((r) => r[1])), X1 = Math.max(...rows.map((r) => r[2]));
  const W = X1 - X0 + 1, H = bottom - top + 1;
  const med = (k, c) => { const s = rows.slice(Math.max(0, k - 12), k + 13).map((r) => r[c]).sort((a, b) => a - b); return s[s.length >> 1]; };
  const N = 110, edges = [];
  for (let i = 0; i <= N; i++) {
    const k = Math.round((i / N) * (rows.length - 1)), corner = k < 34 || k > rows.length - 34;
    const l = corner ? rows[k][1] : med(k, 1), r = corner ? rows[k][2] : med(k, 2);
    edges.push([+((l - X0) / W).toFixed(4), +((r - X0) / W).toFixed(4)]);
  }
  const front = sharp(d, { raw: { width: w, height: h, channels: 3 } }).extract({ left: X0, top, width: W, height: H });
  await front.clone().webp({ quality: 93 }).toFile(`${OUT}/${name}-front.webp`);

  // Alpha cut-out, for browsers without WebGL.
  const poly = [...edges.map(([l], i) => [l * W, (i / N) * H]), ...edges.map(([, r], i) => [r * W, (i / N) * H]).reverse()];
  const mask = Buffer.from(`<svg width="${W}" height="${H}"><polygon points="${poly.map((p) => p.join()).join(' ')}"/></svg>`);
  await sharp(await front.clone().png().toBuffer()).ensureAlpha().composite([{ input: mask, blend: 'dest-in' }]).webp({ quality: 85 }).toFile(`${OUT}/${name}-cut.webp`);

  // Back: stretch a clean strip under the zip down the pouch and add the logo.
  const zip = Math.round(H * 0.135);
  const head = await sharp(d, { raw: { width: w, height: h, channels: 3 } }).extract({ left: X0, top, width: W, height: zip }).png().toBuffer();
  const c = (await sharp(head).extract({ left: W >> 2, top: 20, width: W >> 1, height: 30 }).stats()).channels.map((k) => Math.round(k.mean));
  const mark = await sharp(logoPng).resize({ width: Math.round(W * 0.62) }).png().toBuffer();
  const m = await sharp(mark).metadata();
  await sharp({ create: { width: W, height: H, channels: 3, background: { r: c[0], g: c[1], b: c[2] } } })
    .composite([{ input: head, left: 0, top: 0 }, { input: mark, left: (W - m.width) >> 1, top: Math.round(H * 0.36) }])
    .webp({ quality: 88 }).toFile(`${OUT}/${name}-back.webp`);
  console.log(name, W, H);
  return { aspect: +(W / H).toFixed(4), edges };
}

/* ---------- the Chivda pouch photo was printed "CHUDA": respell it with its own letters ---------- */
async function respell(file) {
  const { d, w, h } = await raw(file), src = Buffer.from(d);
  // Each line: area to clean, ink colour, and the new word as letters copied from [left, right] or drawn as shapes.
  const lines = [
    { x0: 215, x1: 630, y0: 612, y1: 709, ink: [207, 84, 8], gap: 13, top: 622, foot: 698, stem: 18, word: [[235, 297], [307, 372], 'I', 'V', [464, 532], [535, 607]], v: 74 },
    { x0: 446, x1: 596, y0: 736, y1: 781, ink: [250, 236, 208], gap: 6, top: 749, foot: 772, stem: 6, word: [[451, 475], [481, 499], [369, 374], 'V', [529, 549], [554, 572]], v: 21 },
  ];
  for (const L of lines) {
    const at = (x, y, c) => src[(y * w + x) * 3 + c];
    const edge = (x, y, c) => { let t = 0; for (let j = -2; j <= 2; j++) for (let i = -3; i <= 3; i++) t += at(x + i, y + j, c); return t / 35; };
    const clean = (x, y, c) => { const k = (y - L.y0) / (L.y1 - L.y0); return edge(x, L.y0 - 1, c) * (1 - k) + edge(x, L.y1 + 1, c) * k; };
    const cover = (x, y) => { // how much ink sits on this pixel, 0 to 1
      let up = 0, down = 0;
      for (let c = 0; c < 3; c++) { const b = clean(x, y, c), v = L.ink[c] - b; up += (at(x, y, c) - b) * v; down += v * v; }
      return Math.max(0, Math.min(1, (up / down - 0.12) / 0.76));
    };
    const size = (g) => (g === 'I' ? L.stem : g === 'V' ? L.v : g[1] - g[0] + 1);
    const last = L.word.at(-1), kern = (a, b) => (a === 'V' || b === 'V' ? L.gap * 0.55 : b === last && L.stem > 9 ? 5 : L.gap);
    const span = L.word.reduce((t, g, i) => t + size(g) + (i ? kern(L.word[i - 1], g) : 0), 0);
    const small = L.stem < 10;
    let x = small ? L.word[0][0] : Math.round((L.word[0][0] + L.word.at(-1)[1]) / 2 - span / 2);
    const mask = new Float32Array(w * h);
    for (const [i, g] of L.word.entries()) {
      if (i) x += kern(L.word[i - 1], g);
      const X = Math.round(x), n = size(g);
      if (typeof g === 'string') {
        const s = L.stem * (small ? 1 : 1.12), m = n / 2, H = L.foot - L.top + 1;
        const pts = g === 'I' ? [[0, 0], [n, 0], [n, H], [0, H]] : [[0, 0], [s, 0], [m, H * 0.74], [n - s, 0], [n, 0], [m + s * 0.56, H], [m - s * 0.56, H]];
        const art = await sharp(Buffer.from(`<svg width="${n + 2}" height="${H + 2}"><polygon fill="#fff" points="${pts.map((p) => p.join()).join(' ')}"/></svg>`)).extractChannel('alpha').raw().toBuffer();
        for (let j = 0; j < H; j++) for (let k = 0; k < n; k++) mask[(L.top + j) * w + X + k] = art[j * (n + 2) + k] / 255;
      } else for (let y = L.y0; y < L.y1; y++) for (let k = i ? -1 : -5; k < n + 2; k++) mask[y * w + X + k] = Math.max(mask[y * w + X + k], cover(g[0] + k, y));
      x += n;
    }
    for (let y = L.y0; y < L.y1; y++) for (let px = L.x0; px < L.x1; px++) for (let c = 0; c < 3; c++) {
      const a = mask[y * w + px], grain = ((px * 13 + y * 7) % 5) - 2;
      d[(y * w + px) * 3 + c] = Math.max(0, Math.min(255, clean(px, y, c) * (1 - a) + L.ink[c] * a + grain));
    }
  }
  return sharp(d, { raw: { width: w, height: h, channels: 3 } }).png().toBuffer();
}

const l = await logo();
const [saloni, chuda, classic] = await Promise.all([
  // Placeholder licence number and cut-off small print are removed from the photo.
  pouch('saloni', 'brand-source/1.jpg', l, [[152, 1040, 410, 1092], [152, 1092, 700, 1212]]),
  pouch('chivda-pouch', await respell('brand-source/3.jpg'), l),
  pouch('classic', 'brand-source/5.jpg', l),
]);
await writeFile('src/pouch-shapes.json', JSON.stringify({ saloni, chuda, classic }));

// Founder portrait for the About page: a plain crop, nothing retouched.
await sharp('brand-source/founder.jpg').extract({ left: 196, top: 40, width: 856, height: 1070 }).resize(800).webp({ quality: 86 }).toFile('public/assets/founder.webp');
// The co-founder, also only cropped.
await sharp('brand-source/cofounder.webp').extract({ left: 180, top: 92, width: 440, height: 550 }).webp({ quality: 88 }).toFile('public/assets/cofounder.webp');
// The founder with his mother, beside her story. Also only cropped.
await sharp('brand-source/founder-mother.jpg').extract({ left: 200, top: 0, width: 1400, height: 1200 }).resize(1120).webp({ quality: 84 }).toFile('public/assets/founder-mother.webp');

// Studio lighting for the 3D stage. It only ever lights soft surfaces, so a quarter of the size looks the same.
{
  const { HDRLoader } = await import('three/examples/jsm/loaders/HDRLoader.js');
  const { FloatType } = await import('three');
  const file = await readFile('brand-source/studio_small_09_1k.hdr');
  const { data, width, height } = new HDRLoader().setDataType(FloatType).parse(file.buffer.slice(file.byteOffset, file.byteOffset + file.length));
  const K = 4, w = width / K, h = height / K, out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const sum = [0, 0, 0];
    for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) for (let c = 0; c < 3; c++) sum[c] += data[((y * K + j) * width + x * K + i) * 4 + c];
    const rgb = sum.map((v) => v / (K * K)), top = Math.max(...rgb), e = top > 1e-32 ? Math.ceil(Math.log2(top) + 1e-9) : 0;
    rgb.forEach((v, c) => (out[(y * w + x) * 4 + c] = top > 1e-32 ? Math.min(255, Math.floor((v / 2 ** e) * 256)) : 0));
    out[(y * w + x) * 4 + 3] = top > 1e-32 ? e + 128 : 0;
  }
  await writeFile('public/hdri/studio_small_09.hdr', Buffer.concat([Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`), out]));
}
