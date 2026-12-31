// Loading that survives weak mobile networks: anything that fails is tried again until it arrives,
// and the pictures for the pouch on screen come first.
const pause = (n) => new Promise((go) => {
  const done = () => { clearTimeout(timer); removeEventListener('online', done); go(); };
  const timer = setTimeout(done, Math.min(8000, 500 * 2 ** n));
  addEventListener('online', done);
});

export async function persist(attempt) {
  for (let n = 0; ; n++) {
    try { return await attempt(); } catch { await pause(n); }
  }
}

async function fetchPicture(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url}: ${r.status}`);
  return r.blob();
}
// Unpacks a picture away from the main thread, so scrolling does not stutter.
export async function unpack(blob) {
  try { return await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }); } catch { /* older browser */ }
  const img = new Image(), url = URL.createObjectURL(blob);
  img.src = url;
  await new Promise((done) => { img.onload = img.onerror = done; });
  URL.revokeObjectURL(url);
  return img;
}

export function createQueue() {
  const waiting = [];
  let busy = 0, held = false, now = null, lanes = 2; // the opening pouch gets the whole connection to itself first
  function next() {
    while (!held && busy < lanes && waiting.length) {
      const job = waiting.splice(Math.max(0, waiting.findIndex((j) => j.view === now)), 1)[0]; // what is on screen comes first
      busy++;
      const free = () => { busy--; next(); };
      // A failed picture gives its lane to others while it waits to try again.
      fetchPicture(job.url).then((blob) => { free(); job.done(blob); }, () => { free(); pause(job.tries++).then(() => { waiting.push(job); next(); }); });
    }
  }
  return {
    picture: (url, view) => new Promise((done) => { waiting.push({ url, view, done, tries: 0 }); queueMicrotask(next); }),
    first(view) { now = view; next(); },
    open() { lanes = 6; next(); },
    // Pauses 3D downloads while the shop is on screen, so its photos get the whole connection.
    hold(on) { if (on !== held) { held = on; next(); } },
  };
}

// The same patience for ordinary <img> pictures. Hidden while missing, so no broken-picture icon shows.
export function healImages() {
  const tries = new WeakMap();
  const retry = (img) => {
    const n = tries.get(img) ?? 0;
    tries.set(img, n + 1);
    img.style.opacity = 0;
    img.addEventListener('load', () => { img.style.opacity = ''; }, { once: true });
    pause(n).then(() => { if (img.isConnected) img.src = img.getAttribute('src'); });
  };
  document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) retry(e.target); }, true);
  for (const img of document.images) if (img.complete && !img.naturalWidth && img.loading !== 'lazy') retry(img);
}
