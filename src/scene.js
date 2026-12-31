// The 3D stage: the big brown brand pouch, or any snack from config.js with its pieces moving around it.
// main.js says which one to show and where on the screen it has room. The About page shows three pouches together.
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import gsap from 'gsap';
import { createPouch } from './pouch.js';
import { kinds, friedTexture } from './snacks.js';
import { formations } from './formations.js';
import { products } from './config.js';
import { createQueue, persist, unpack } from './load.js';

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2, BRAND = '#f8ae2b';
const spring = gsap.parseEase('back.out(1.5)'), bounce = gsap.parseEase('back.out(2.4)');
const lighter = (c) => { const k = new THREE.Color(c), h = k.getHSL({}); return k.setHSL(h.h, h.s * 0.95, Math.min(0.9, h.l + (h.l > 0.5 ? 0.09 : 0.06))); };
// What each view is made of.
const views = {
  brand: { color: BRAND, pouches: ['classic'] },
  lineup: { color: BRAND, pouches: ['saloni', 'chuda', 'classic'] },
  ...Object.fromEntries(products.map((p) => [p.id, { color: p.bg, pouches: [p.id], product: p }])),
};
const POP = 0.55; // seconds from the tap to the bang

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

// The logo's zigzag spark.
function spark() {
  const s = new THREE.Shape(), n = 13;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU, r = i % 2 ? 0.66 + 0.04 * Math.sin(i * 3.1) : 0.94 + 0.12 * Math.sin(i * 1.7);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

// handle: the part of the page people drag and tap. onReady: the first pouch is on screen.
// onLost: the phone took the 3D away for good. The stage's own promise, here, settles once the first snacks are loaded too.
export function createStage(canvas, { calm, handle, view = 'brand', onReady, onLost }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.debug.checkShaderErrors = !!import.meta.env.DEV; // checking makes the page wait for the graphics card
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BRAND);
  const DIST = 14, camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = DIST;
  const key = new THREE.DirectionalLight('#fff1d6', 1.15);
  key.position.set(-5, 7, 9);
  scene.add(key, new THREE.AmbientLight('#ffe9cc', 0.3));
  const lite = Math.min(innerWidth, innerHeight) < 600;

  /* ---------- pictures ---------- */
  const queue = createQueue(), aniso = renderer.capabilities.getMaxAnisotropy();
  let hdr = null, lost = false, gone = false; // gone: no graphics memory right now. lost: nothing to draw with yet
  // Turns the studio photo into light. Its three programs are built beforehand in the background, because waiting
  // for them holds up the whole page. That part uses three.js internals; without them it only gets slower.
  let studioLight = null;
  async function warmUp() {
    try {
      const g = new THREE.PMREMGenerator(renderer), box = new THREE.BoxGeometry();
      g._setSize(0);
      const target = g._getSourceTarget();
      g._applyPMREM({ texture: { mipmaps: [] } }); // makes the materials, draws nothing
      renderer.setRenderTarget(target);
      g.compileEquirectangularShader();
      const built = [g._ggxMaterial, g._integrationMaterial].map((m) => renderer.compileAsync(new THREE.Mesh(box, m), camera));
      renderer.setRenderTarget(null);
      await Promise.all(built);
      studioLight = g;
    } catch { renderer.setRenderTarget(null); }
  }
  const light = () => {
    if (!hdr || gone) return;
    studioLight ??= new THREE.PMREMGenerator(renderer);
    scene.environment = studioLight.fromEquirectangular(hdr).texture;
    studioLight.dispose();
    studioLight = null;
  };
  const studio = Promise.race([
    Promise.all([persist(() => new HDRLoader().loadAsync('/hdri/studio_small_09.hdr')), warmUp()]).then(([t]) => { hdr = t; light(); }),
    new Promise((go) => setTimeout(go, 9000)), // never hold the snacks back for the lighting alone
  ]);
  // Sends one picture per frame to the graphics card, unpacked beforehand, so nothing stutters.
  const onCard = new Map(); // which picture file each texture holds
  let turn = Promise.resolve();
  const send = (map, blob) => (turn = turn.then(async () => {
    onCard.set(map, blob);
    const picture = await unpack(blob);
    await new Promise(requestAnimationFrame);
    if (!gone) { map.image = picture; map.needsUpdate = true; renderer.initTexture(map); }
    map.image = null; // the card has its own copy now
    picture.close?.();
  }));
  const ready = (thing) => gone || renderer.compileAsync(thing, camera, scene); // the card gets ready to draw it, without holding up the page
  const prepare = (map, anisotropy) => { map.anisotropy = anisotropy; map.flipY = false; map.repeat.y = -1; map.offset.y = 1; }; // bitmaps arrive top row first

  // Pouches are made when first needed. Only the last few stay in graphics memory; the others wait, already downloaded.
  const pouches = {};
  let recent = [];
  function bring(name, forView) {
    let m = pouches[name];
    if (!m) {
      m = pouches[name] = createPouch(name);
      m.userData.maps.forEach((map) => prepare(map, aniso));
      m.userData.files = m.userData.urls.map((url) => queue.picture(url, forView));
      m.userData.size = 0;
      scene.add(m);
    }
    const d = m.userData;
    recent = [name, ...recent.filter((n) => n !== name)];
    if (!d.wanted) {
      d.wanted = true;
      d.here = studio.then(() => Promise.all(d.maps.map(async (map, i) => send(map, await d.files[i])))).then(() => ready(m)).then(() => {
        if (!d.wanted) return drop(m); // no longer needed by the time it arrived
        d.on = true;
        queue.open();
        gsap.to(d, { size: 1, duration: calm || !told ? 0 : 0.6, ease: 'back.out(1.6)' });
      });
    }
    for (const old of recent.splice(4)) { const o = pouches[old]; o.userData.wanted = false; if (o.userData.on) drop(o); }
    return d.here;
  }
  function drop(m) {
    m.visible = m.userData.on = false; m.userData.size = 0;
    for (const map of m.userData.maps) { onCard.delete(map); map.dispose(); }
  }
  // Phones reclaim graphics memory, for example after switching apps. three.js restores the rest by itself.
  canvas.addEventListener('webglcontextlost', () => {
    lost = gone = true;
    const giveUp = () => { if (lost) document.hidden ? setTimeout(giveUp, 3000) : onLost?.(); };
    setTimeout(giveUp, 5000);
  });
  canvas.addEventListener('webglcontextrestored', async () => {
    gone = false;
    light();
    await Promise.all([...onCard].map(([map, blob]) => send(map, blob)));
    lost = gone;
  });

  /* ---------- snacks ---------- */
  const cast = {}, all = []; // the pieces of each view
  const add = (id, move, list, count) => {
    for (let i = 0; i < count; i++) {
      const it = { move, kind: list[i % list.length], a: (i / count) * TAU + rnd(-0.2, 0.2), r: rnd(), h: rnd(-1, 1), z: rnd(-1, 1), k: rnd(), n: i, N: count,
        size: rnd(0.75, 1.2), rot: [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)], spin: [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)] };
      (cast[id] ??= []).push(it); all.push(it);
    }
  };
  const bigOnes = ['gujiya', 'spiral', 'banana', 'moon', 'laddoo', 'makhana', 'stick', 'papdi', 'thekua', 'bananaLong', 'cornflake', 'makhanaPlain', 'moon', 'cashew'];
  const crumbs = ['redPeanut', 'whitePoha', 'sev', 'leaf', 'whitePoha', 'redPeanut', 'sev', 'cashew', 'chilli', 'whitePoha', 'almond'];
  if (view === 'lineup') add('lineup', 'rain', bigOnes, 14);
  else {
    add('brand', 'orbit', ['gujiya', 'makhana', 'spiral', 'cashew', 'banana', 'redPeanut', 'moon', 'papdi', 'leaf', 'laddoo', 'cornflake', 'stick'], 12);
    add('brand', 'burst', bigOnes, lite ? 42 : 70);
    add('brand', 'burst', crumbs, lite ? 55 : 110);
    for (const p of products) add(p.id, 'dance', p.pieces, formations[p.show][lite ? 'lite' : 'count']);
  }

  const meshes = {}, tint = new THREE.Color();
  let fried = null;
  const kindsOf = (id) => [...new Set((cast[id] ?? []).map((it) => it.kind))];
  function make(name) {
    if (meshes[name]) return;
    const def = kinds[name], mine = all.filter((it) => it.kind === name), look = { roughness: def.rough, envMapIntensity: 0.8 };
    if (def.photo) {
      look.map = new THREE.Texture();
      look.map.colorSpace = THREE.SRGBColorSpace;
      prepare(look.map, 4);
      Object.assign(look, { bumpMap: look.map, bumpScale: 1.2, envMapIntensity: 0.45 });
    } else {
      if (!fried) { fried = { bump: friedTexture(), map: friedTexture() }; fried.map.colorSpace = THREE.SRGBColorSpace; }
      Object.assign(look, { map: def.plain ? null : fried.map, bumpMap: fried.bump, bumpScale: 2.5, side: def.thin ? THREE.DoubleSide : THREE.FrontSide });
    }
    const m = new THREE.InstancedMesh(def.geo(), new THREE.MeshStandardMaterial(look), mine.length);
    m.frustumCulled = m.visible = false;
    m.setColorAt(0, tint);
    for (const it of mine) it.color = tint.set(def.color).offsetHSL(rnd(-0.012, 0.012), 0, rnd(-0.05, 0.05)).toArray();
    m.userData.size = 0;
    scene.add((meshes[name] = m));
  }
  // Gets the pieces of a view on screen: each one grows in when its picture has arrived.
  const fill = (id) => Promise.all(kindsOf(id).map((name) => {
    make(name);
    const d = meshes[name].userData, { photo } = kinds[name];
    return (d.here ??= (photo ? queue.picture(`/assets/snacks/${photo}.webp`, id).then((blob) => studio.then(() => send(meshes[name].material.map, blob))) : Promise.resolve())
      .then(() => ready(meshes[name]))
      .then(() => { gsap.to(d, { size: 1, duration: calm ? 0 : 0.6 }); }));
  }));
  // They are made one per frame once the first pouch is up, so a slow phone never stalls.
  async function makeAll() {
    for (const name of new Set([...kindsOf(view), ...all.map((it) => it.kind)])) { await new Promise(requestAnimationFrame); make(name); }
    return fill(stack.at(-1)?.id ?? view);
  }

  /* ---------- views ---------- */
  // On screen now, oldest first. inn: how far it has arrived. out: how far it has left. b: seconds since it was tapped.
  let stack = [], layer = 0, told = false;
  const shape = spark();
  const flat = (color, order) => {
    const m = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ color, toneMapped: false, depthTest: false, depthWrite: false }));
    m.renderOrder = order - 1e6; // painted first, behind everything
    m.visible = false;
    scene.add(m);
    return m;
  };
  function remove(v) {
    gsap.killTweensOf(v);
    for (const m of [v.wipe, v.halo]) { scene.remove(m); m.material.dispose(); }
    stack = stack.filter((x) => x !== v);
  }
  function show(id, still) {
    const top = stack.at(-1), again = stack.find((v) => v.id === id);
    if (again === top && top) return;
    if (again) remove(again);
    if (top && top !== again) {
      top.leaving = true;
      gsap.killTweensOf(top, 'inn');
      if (id !== 'brand' && top.id === 'brand' && !calm) gsap.fromTo(top, { b: POP - 0.05 }, { b: 2.4, duration: 1.9, ease: 'none' });
      gsap.to(top, { out: 1, duration: calm ? 0 : top.id === 'brand' ? 1.7 : 0.8, ease: 'none', onComplete: () => remove(top) });
    }
    const { color, product, pouches: names } = views[id];
    const v = { id, product, names, color, inn: 0, out: 0, k: 0, b: -1, closed: id === 'brand' && still && !calm, wipe: flat(color, ++layer), halo: flat(lighter(color), ++layer), turn: layer % 4 < 2 ? 1 : -1 };
    stack.push(v);
    queue.first(id);
    names.forEach((name) => bring(name, id));
    if (told) fill(id);
    if (still || calm) { v.inn = v.k = 1; scene.background.set(color); }
    else {
      gsap.to(v, { k: 1, duration: 0.62, ease: 'power1.in', onComplete: () => scene.background.set(color) });
      gsap.to(v, { inn: 1, duration: 1.35, delay: 0.1, ease: 'none' });
    }
  }
  // Sucks the snacks into the pouch, shakes it, and bang.
  function pop() {
    const v = stack.at(-1);
    if (!v || calm || v.id === 'lineup' || (v.b >= 0 && v.b < 1.2) || v.inn < 0.8) return;
    gsap.killTweensOf(v, 'b');
    gsap.fromTo(v, { b: 0 }, { b: 2.4, duration: 2.4, ease: 'none', onUpdate: () => { if (v.b > POP) v.closed = false; }, onComplete: () => { v.b = -1; } });
  }
  // How far out the snacks are: 1 is their usual place, 0 is inside the pouch.
  const reach = (v, k) => (v.closed && v.b < POP ? 0 : v.b < 0 ? 1 : v.b < POP ? 1 - smoothstep(v.b, k * 0.12, 0.34 + k * 0.12) : bounce(clamp((v.b - POP - 0.02 - k * 0.12) / 1.1, 0, 1)));
  const squash = (b) => (b < 0 ? 1 : 1 - 0.2 * smoothstep(b, 0.2, POP - 0.05) * (1 - smoothstep(b, POP - 0.05, POP + 0.03)) + 0.16 * smoothstep(b, POP - 0.02, POP + 0.05) * (1 - smoothstep(b, POP + 0.05, POP + 0.3)));

  /* ---------- where things stand ---------- */
  // zone: the free part of the screen, in 3D units from its middle. room: half its smaller side.
  let W = 1, H = 1;
  const zone = { x: 0, y: 0, w: 1, h: 1 };
  const room = () => Math.min(zone.h * 1.02, zone.w) / 1.06;
  const tall = () => Math.min(zone.h * 0.96, (zone.w * 0.86) / 0.63); // half the brand pouch's height

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const tumble = (it, turn) => dummy.rotation.set(it.rot[0] + it.spin[0] * turn, it.rot[1] + it.spin[1] * turn, it.rot[2] + it.spin[2] * turn);
  // Each sets dummy's place for one piece and returns its size.
  const moves = {
    orbit(it, v, time) {
      const P = tall(), g = reach(v, it.k) * (1 + 4 * v.out), a = it.a + time * 0.07 + spin * 0.4;
      dummy.position.set(zone.x + Math.cos(a) * P * (0.76 + it.r * 0.34) * g, zone.y + Math.sin(a) * P * (0.86 + it.r * 0.28) * g, it.z * P * 0.6 * g);
      tumble(it, time * 0.35);
      return it.size * P * 0.3 * Math.min(1, g * 1.6) * (1 - v.out);
    },
    burst(it, v) {
      // Each snack leaves the mouth of the pouch on its own beat and scatters in a wide fan.
      const p = clamp((v.b - POP - it.k * 0.16) / 1.45, 0, 1);
      if (v.b < 0 || p <= 0 || p >= 1) return 0;
      const go = 1 - (1 - p) ** 2.8, fan = Math.PI * (0.5 + 0.62 * it.h), far = 0.35 + 0.95 * Math.sqrt(it.r), wide = Math.max(W * 1.15, H * 0.75), P = tall();
      dummy.position.set(
        zone.x + Math.sin(it.a) * P * 0.2 * (1 - go) + Math.cos(fan) * wide * far * go,
        zone.y + P * 0.45 + H * (Math.sin(fan) * 1.25 * far * go - 2.6 * p ** 2.4),
        it.z * 1.5 + (it.z * 2.2 + 1.4) * go,
      );
      tumble(it, p * 8);
      return it.size * Math.min(H, W * 1.2) * 0.24 * Math.min(1, p * 9);
    },
    dance(it, v, time) {
      const inn = smoothstep(v.inn, 0.1 + it.k * 0.25, 0.6 + it.k * 0.4), out = smoothstep(v.out, it.k * 0.12, 0.9);
      if (!inn || out >= 1) return 0;
      const R = room(), g = reach(v, it.k);
      dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0);
      const k = formations[v.product.show].place(dummy, it, time, spin);
      const away = 1 - inn + out * out, far = away * Math.hypot(W, H) * 1.5;
      dummy.position.multiplyScalar(R * (1 + away) * g);
      dummy.position.x += zone.x + Math.cos(it.a) * far;
      dummy.position.y += zone.y + Math.sin(it.a) * far;
      dummy.position.z += it.z * away * 4;
      dummy.rotation.x += it.spin[0] * away * 5; dummy.rotation.y += it.spin[1] * away * 5; dummy.rotation.z += it.spin[2] * away * 5;
      return (k * inn * Math.min(1, g * 1.6) * R * v.product.fit) / (kinds[it.kind].size ?? 1);
    },
    // Falls behind the pouches only, never behind the words beside them.
    rain(it, v, time) {
      const f = (it.k + time * (0.035 + it.r * 0.03)) % 1, z = -2.5 - it.r * 3, deep = (DIST - z) / DIST;
      dummy.position.set((zone.x + (it.a / Math.PI - 1) * zone.w * 0.9) * deep, (zone.y + zone.h * (1 - 2 * f)) * deep, z);
      tumble(it, time * 0.35);
      return v.inn * it.size * Math.min(zone.h, zone.w) * 0.3 * Math.min(1, f * 7, (1 - f) * 7);
    },
  };

  function placePouch(name, i, v, time, now) {
    const m = pouches[name], d = m.userData;
    m.visible = !!d.on && d.size > 0 && v.out < 0.7;
    if (!m.visible) return;
    const inn = 1 - (1 - clamp(v.inn / 0.72, 0, 1)) ** 3, out = clamp(v.out / (v.id === 'brand' ? 0.42 : 0.9), 0, 1) ** 2.2, down = inn < 0.5 && v.leaving ? -1 : 1;
    let x = zone.x, y = zone.y, z = 0, size = d.size, rx = 0.03, ry = -0.2, rz = 0.04;
    if (v.id === 'lineup') {
      const S = Math.min(zone.h * 1.7, zone.w * 1.24), side = i === 2 ? 0 : i ? 1 : -1, arrive = spring(clamp((v.inn - (side ? 0.2 : 0)) / 0.8, 0, 1));
      size *= side ? S * 0.86 : S;
      x += side * (S * 0.42 + (1 - arrive) * W * 2); y += side ? -S * 0.03 : -(1 - arrive) * H * 2.4;
      z = side ? -0.6 : 0.6; ry = side * -0.3; rz = side * -0.06;
    } else {
      const product = v.product, low = product?.show === 'pop' ? 0.2 : 0; // leave room to pop upwards
      size *= product ? room() * (low ? 1.3 : 1.42) : tall() * 2;
      if (product) y -= low * room(); else { rx = 0.02; ry = -0.32; rz = 0.05; }
      y += -(1 - inn) * H * 2.4 + down * out * H * 2.6;
      x += v.turn * out * W * 0.4;
      rx -= (1 - inn) * 0.6; ry += v.turn * ((1 - inn) * 4 + out * 3); rz += v.turn * out * 0.5;
    }
    const shake = v.b < 0 ? 0 : smoothstep(v.b, 0.08, POP - 0.05) * (v.b < POP ? 1 : 0), sq = squash(v.b);
    m.position.set(x + shake * Math.sin(now * 61) * 0.045, y + Math.sin(time * 1.1 + i * 2) * 0.05, z);
    m.rotation.set(rx + tilt.y * 0.14, ry + spin + tilt.x * 0.3 + Math.sin(time * 0.7 + i) * 0.06, rz + shake * Math.sin(now * 53) * 0.04);
    m.scale.set(size / Math.sqrt(sq), size * sq, size / sq);
  }

  /* ---------- pointer: tilt on hover, drag sideways to spin, tap to pop ---------- */
  const mouse = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  let spin = 0, speed = 0, held = null, moved = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; } }, { passive: true });
  handle?.addEventListener('pointerdown', (e) => {
    if (e.button || e.target.closest('button')) return;
    held = e.clientX; moved = 0;
    handle.setPointerCapture?.(e.pointerId);
  });
  handle?.addEventListener('pointermove', (e) => {
    if (held === null) return;
    speed = (e.clientX - held) * 0.011; spin += speed; moved += Math.abs(e.clientX - held); held = e.clientX;
  });
  handle?.addEventListener('pointerup', () => { if (held !== null && moved < 8) pop(); held = null; });
  handle?.addEventListener('pointercancel', () => { held = null; });

  /* ---------- drawing ---------- */
  let drawn = '', area = null;
  // rect: the free space, in CSS pixels from the canvas's top left corner.
  function fit(rect) {
    area = rect;
    drawn = '';
  }
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, size = [w, h, devicePixelRatio].join();
    if (!w || !h || size === drawn) return;
    drawn = size;
    const ratio = Math.min(devicePixelRatio, lite ? 1.75 : 2);
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio);
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    H = Math.tan((camera.fov * Math.PI) / 360) * DIST;
    W = H * camera.aspect;
    const r = area ?? { x: 0, y: 0, w, h };
    zone.x = (((r.x + r.w / 2) / w) * 2 - 1) * W; zone.y = (1 - ((r.y + r.h / 2) / h) * 2) * H;
    zone.w = (r.w / w) * W; zone.h = (r.h / h) * H;
  }

  let last = 0;
  function render(now) {
    if (lost || !(told ||= stack[0]?.names.every((name) => pouches[name].userData.on))) return;
    resize();
    const dt = Math.min(0.5, now - last), time = calm ? 0 : now;
    last = now;
    if (held === null) { // coast, then settle facing forward
      spin += speed * Math.min(4, dt * 60); speed *= Math.exp(-dt * 4);
      if (Math.abs(speed) < 0.02) spin = lerp(spin, Math.round(spin / TAU) * TAU, 1 - Math.exp(-dt * 3));
    }
    const ease = 1 - Math.exp(-dt * 3.7);
    tilt.x += (mouse.x - tilt.x) * ease; tilt.y += (mouse.y - tilt.y) * ease;

    const far = (DIST + 8) / DIST, big = Math.max(zone.h, Math.min(zone.w, zone.h * 1.2));
    for (const v of stack) {
      const { wipe, halo } = v;
      wipe.visible = v.k > 0 && v.k < 1;
      wipe.position.set(zone.x * far, zone.y * far, -8);
      wipe.scale.setScalar(Math.max(0.001, v.k ** 1.5 * Math.hypot(W + Math.abs(zone.x), H + Math.abs(zone.y)) * far * 1.62));
      wipe.rotation.z = v.k * 0.9;
      const s = spring(clamp((v.inn - 0.22) / 0.42, 0, 1)) * (1 - smoothstep(v.out, 0, 0.35)) * (1 + 0.14 * smoothstep(v.b, POP - 0.04, POP + 0.08) * (1 - smoothstep(v.b, POP + 0.08, POP + 0.7)));
      halo.visible = s > 0.002;
      halo.position.set(zone.x * far, zone.y * far, -8);
      halo.scale.setScalar(Math.max(0.001, s * big * far * 1.3));
      halo.rotation.z = v.turn * (1 - clamp(v.inn, 0, 1)) + time * 0.03;
    }
    for (const m of Object.values(pouches)) m.visible = false;
    for (const v of stack) v.names.forEach((name, i) => placePouch(name, i, v, time, now));

    for (const m of Object.values(meshes)) m.count = 0;
    for (const v of stack) for (const it of cast[v.id] ?? []) {
      const m = meshes[it.kind];
      if (!m?.userData.size) continue; // still on its way
      const k = moves[it.move](it, v, time) * m.userData.size;
      if (k < 0.002) continue; // only what is on screen is sent to the graphics card
      dummy.scale.setScalar(k);
      dummy.updateMatrix();
      m.instanceColor.array.set(it.color, m.count * 3);
      m.setMatrixAt(m.count++, dummy.matrix);
    }
    for (const m of Object.values(meshes)) { m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
    renderer.render(scene, camera);
    onReady?.();
    onReady = null;
  }

  setTimeout(queue.open, 6000); // in case that first picture is slow to come
  const here = Promise.all(views[view].pouches.map((name) => bring(name, view))).then(makeAll);
  if (view !== 'lineup') show(view, true); // the line-up waits to be called, so nobody misses its entrance
  return { show, pop, fit, render, here, hold: queue.hold };
}
