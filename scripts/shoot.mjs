// Takes the product photos for the snack pages with the installed Chrome or Edge. Run: npm run photos [snack ids] [--views hero,bowl]
// The view called close is the close-up in the pouch window. Take it first, then npm run assets, then the other views.
import { createServer } from 'vite';
import { spawn } from 'node:child_process';
import { mkdtempSync, existsSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { products, slug } from '../src/config.js';

const args = process.argv.slice(2), opt = (name, or) => { const i = args.indexOf(`--${name}`); return i < 0 ? or : args.splice(i, 2)[1]; };
const views = opt('views', 'hero,bowl,flat,pair').split(','), samples = +opt('samples', 320), size = +opt('size', 1200), out = opt('out', 'public/assets/photos'), share = out.startsWith('public/');
const ids = args.length ? args : products.map((p) => p.id);
mkdirSync(out, { recursive: true });

const server = await createServer({ server: { port: 0, hmr: false, watch: null }, logLevel: 'error' });
await server.listen();
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(existsSync);
const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'studio-'))}`, '--no-first-run', '--ignore-gpu-blocklist', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
const address = await new Promise((ok) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); });
const sock = new WebSocket(address);
await new Promise((ok) => (sock.onopen = ok));
let n = 0; const waiting = {};
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (m.method === 'Runtime.exceptionThrown') console.error(m.params.exceptionDetails.exception?.description); waiting[m.id]?.(m); };
const send = (method, params = {}, sessionId) => new Promise((ok) => { waiting[++n] = ok; sock.send(JSON.stringify({ id: n, method, params, sessionId })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Runtime.enable', {}, sessionId);
const run = async (expression) => { const r = (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result; if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
const open = async () => {
  await send('Page.navigate', { url: `http://localhost:${server.httpServer.address().port}/studio/index.html` }, sessionId);
  do await new Promise((r) => setTimeout(r, 300)); while (!(await run('window.studioReady').catch(() => false)));
};
await open();
let failed = 0;
for (const id of ids) for (const view of views) {
  const t = Date.now();
  for (let tries = 1; ; tries++) {
    try {
      const png = Buffer.from((await run(`shoot('${id}', '${view}', { size: ${size}, samples: ${samples} })`)).split(',')[1], 'base64');
      if (view === 'close') await sharp(png).resize(860).modulate({ saturation: 1.06 }).linear(1.22, -26).webp({ quality: 82, effort: 6 }).toFile(share ? `public/assets/products/${id}.webp` : `${out}/${id}-close.webp`);
      else await Promise.all([[1200, 82], [640, 80], [200, 78]].map(([w, quality]) => sharp(png).resize(w).webp({ quality, effort: 6 }).toFile(`${out}/${id}-${view}-${w}.webp`)));
      if (view === 'hero' && share) await sharp(png).resize(1200).jpeg({ quality: 82, mozjpeg: true }).toFile(`public/assets/share/${slug(products.find((p) => p.id === id))}.jpg`); // for link previews
      console.log(id, view, `${((Date.now() - t) / 1000).toFixed(1)}s`);
      break;
    } catch (err) {
      console.error(id, view, err.message.split('\n')[0]);
      if (tries === 3) { failed++; break; }
      await open(); // a fresh page, then try again
    }
  }
}
await send('Browser.close'); await server.close();
process.exit(failed ? 1 : 0);
