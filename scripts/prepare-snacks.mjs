// Cuts single snacks out of the photos in brand-source/snacks. Run: npm run assets
// at: top-left of the traced area in the photo, k: zoom used while tracing, pts: outline, light: target brightness.
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const OUT = 'public/assets/snacks';
await mkdir(OUT, { recursive: true });
const cuts = {
  gujiya: { f: 21, at: [285, 170], k: 400 / 520, light: 188, pts: [[15,205],[25,180],[45,140],[75,90],[100,55],[140,25],[185,13],[225,13],[270,25],[320,55],[350,90],[368,125],[378,150],[394,166],[388,183],[340,183],[250,188],[150,195],[90,201],[45,213]] },
  spiral: { f: 19, at: [215, 575], k: 400 / 245, light: 150, pts: [[110,50],[170,30],[240,32],[310,62],[355,112],[370,180],[363,250],[333,320],[283,363],[220,385],[150,381],[90,352],[45,308],[27,250],[27,180],[47,115]] },
  banana: { f: 18, at: [265, 325], k: 400 / 260, light: 190, pts: [[24,163],[27,130],[47,102],[77,77],[120,50],[180,34],[250,29],[310,37],[353,57],[375,85],[367,110],[330,120],[270,120],[210,126],[150,143],[100,163],[60,184],[37,184]] },
  bananaLong: { f: 18, at: [75, 155], k: 400 / 250, light: 190, pts: [[77,30],[57,57],[32,130],[24,153],[80,168],[140,188],[185,223],[215,268],[252,308],[285,314],[328,288],[362,250],[352,220],[318,170],[278,122],[228,78],[170,53],[110,33]] },
  moon: { f: 8, at: [280, 745], k: 400 / 150, light: 178, pts: [[67,45],[100,62],[128,77],[138,112],[163,148],[213,173],[270,181],[320,168],[350,153],[367,175],[362,225],[342,278],[298,322],[240,352],[190,355],[147,337],[103,298],[68,253],[53,200],[53,130]] },
  papdi: { f: 20, at: [255, 610], k: 400 / 210, light: 178, pts: [[62,87],[100,54],[160,40],[230,48],[298,63],[342,98],[375,150],[382,200],[362,258],[318,302],[250,322],[190,319],[132,292],[78,248],[48,190],[41,130]] },
  thekua: { f: 12, at: [285, 395], k: 400 / 375, light: 140, pts: [[22,112],[60,93],[110,68],[180,41],[250,25],[310,23],[348,37],[377,62],[385,95],[372,128],[328,162],[260,182],[190,202],[130,209],[72,192],[32,163],[18,135]] },
  laddoo: { f: 11, at: [555, 5], k: 1, light: 112, pts: [[406,200],[391,273],[348,334],[284,376],[208,390],[132,376],[68,334],[25,273],[10,200],[25,127],[68,66],[132,24],[208,10],[284,24],[348,66],[391,127]] },
  stick: { f: 25, at: [730, 415], k: 400 / 255, light: 185, pts: [[40,57],[70,38],[140,31],[220,31],[290,43],[343,68],[367,100],[357,127],[320,129],[270,107],[200,95],[130,107],[80,122],[40,127],[33,95]] },
  makhana: { f: 15, at: [425, 890], k: 400 / 110, light: 205, pts: [[53,112],[92,68],[150,46],[220,49],[288,78],[332,132],[351,200],[341,268],[307,326],[250,351],[190,346],[132,317],[83,263],[54,200]] },
  makhanaPlain: { f: 15, at: [90, 415], k: 400 / 115, light: 205, pts: [[102,63],[170,46],[240,52],[298,92],[341,150],[351,210],[336,278],[298,316],[240,336],[180,321],[112,287],[68,228],[54,170],[68,107]] },
  cashew: { f: 10, at: [410, 350], k: 400 / 160, light: 188, pts: [[102,182],[132,153],[175,146],[212,163],[231,200],[226,250],[197,298],[149,337],[100,366],[52,371],[39,350],[48,312],[82,287],[113,250],[99,215]] },
  cornflake: { f: 13, at: [235, 350], k: 400 / 210, light: 175, pts: [[60,75],[100,32],[160,55],[200,28],[260,22],[300,60],[365,80],[378,140],[350,200],[310,240],[240,250],[180,280],[110,283],[40,268],[18,230],[35,170],[45,120]] },
};

// Indoor light made some snacks look grey: red, green, blue multipliers bring the fried colour back.
const warm = { gujiya: [1.1, 0.99, 0.74], moon: [1.12, 0.98, 0.76], stick: [1.12, 0.99, 0.72], papdi: [1.1, 1, 0.72], cashew: [1.08, 1, 0.8], banana: [1.08, 1, 0.85], bananaLong: [1.08, 1, 0.9], makhana: [1.04, 1, 0.9], makhanaPlain: [1.04, 1, 0.88], laddoo: [1.1, 0.98, 0.85] };

// Rounds the hand-traced corners (Catmull-Rom).
const soften = (p) => p.flatMap((b, i) => {
  const n = p.length, a = p[(i + n - 1) % n], c = p[(i + 1) % n], d = p[(i + 2) % n];
  return [0, 0.25, 0.5, 0.75].map((t) => [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
});

const S = 512, shapes = {};
await Promise.all(Object.entries(cuts).map(async ([name, c]) => {
  const p = soften(c.pts).map(([x, y]) => [c.at[0] + x / c.k, c.at[1] + y / c.k]);
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  const x0 = Math.floor(Math.min(...xs)) - 2, y0 = Math.floor(Math.min(...ys)) - 2;
  const w = Math.ceil(Math.max(...xs)) + 2 - x0, h = Math.ceil(Math.max(...ys)) + 2 - y0;
  const img = sharp(`brand-source/snacks/${c.f}.jpg`).removeAlpha().extract({ left: x0, top: y0, width: w, height: h });
  const uv = p.map(([x, y]) => [+((x - x0) / w).toFixed(4), +((y - y0) / h).toFixed(4)]);
  const path = `<polygon points="${uv.map(([x, y]) => `${x * S},${y * S}`).join(' ')}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`;
  const mask = await sharp(Buffer.from(`<svg width="${S}" height="${S}">${path}</svg>`)).ensureAlpha().extractChannel(3).raw().toBuffer();
  const px = await img.resize(S, S, { fit: 'fill', kernel: 'lanczos3' }).raw().toBuffer();
  let sum = 0, n = 0;
  for (let i = 0; i < S * S; i++) if (mask[i] > 128) { sum += px[i * 3] * 0.3 + px[i * 3 + 1] * 0.59 + px[i * 3 + 2] * 0.11; n++; }
  const gain = c.light / (sum / n), out = Buffer.alloc(S * S * 4);
  for (let i = 0; i < S * S; i++) {
    for (let j = 0; j < 3; j++) { const v = px[i * 3 + j] * gain * (warm[name]?.[j] ?? 1); out[i * 4 + j] = Math.min(255, v > 215 ? 215 + (v - 215) * 0.45 : v); }
    out[i * 4 + 3] = mask[i];
  }
  await sharp(out, { raw: { width: S, height: S, channels: 4 } }).removeAlpha().webp({ quality: 88 }).toFile(`${OUT}/${name}.webp`);
  shapes[name] = { aspect: +(w / h).toFixed(3), pts: uv };
}));
await writeFile('src/snack-shapes.json', JSON.stringify(shapes));
console.log('snacks:', Object.keys(shapes).join(', '));

/* ---------- square product photos for the shop grid and the cart ---------- */
const photos = {
  gujiya: [21, 290, 0, 860], laddoo: [11, 150, 0, 860], thekua: [12, 40, 200, 780], spiral: [19, 0, 560, 700],
  moon: [8, 60, 190, 740], namakpare: [25, 560, 560, 420], papdi: [20, 110, 940, 430], banana: [18, 120, 90, 560],
  makhana: [15, 60, 420, 600], sabudana: [7, 430, 60, 620], cornflakes: [13, 230, 340, 450], poha: [10, 200, 330, 600],
  sevmix: [17, 440, 60, 600], chivda: [22, 350, 250, 800],
};
await mkdir('public/assets/products', { recursive: true });
await Promise.all([
  ...Object.entries(photos).map(([id, [f, left, top, s]]) =>
    sharp(`brand-source/snacks/${f}.jpg`).extract({ left, top, width: s, height: s }).resize(480, 480).modulate({ brightness: 1.08, saturation: 1.08 }).webp({ quality: 80 }).toFile(`public/assets/products/${id}.webp`)),
  ...['saloni', 'chuda'].map((id) =>
    sharp(`public/assets/${id === 'chuda' ? 'chivda-pouch' : id}-cut.webp`).resize(480, 440, { fit: 'contain', background: '#ffd05e' }).extend({ top: 20, bottom: 20, background: '#ffd05e' }).flatten({ background: '#ffd05e' }).webp({ quality: 80 }).toFile(`public/assets/products/${id}.webp`)),
]);
