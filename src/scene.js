import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import gsap from 'gsap';
import { createPouch, createPack } from './pouch.js';
import { kinds, friedTexture } from './snacks.js';
import { formations } from './formations.js';
import { range } from './config.js';
import { createQueue, persist, unpack } from './load.js';

const { lerp, clamp, smoothstep } = THREE.MathUtils;
const TAU = Math.PI * 2;
// Story time: 0 hero, 1 burst, 2 Saloni Mix, 3 Chivda, then one step per snack in `range`, then the finale.
const FIRST = 4, END = FIRST + range.length;
const TURMERIC = '#f8ae2b';
const colorAt = [TURMERIC, TURMERIC, '#4a1508', '#14699c', ...range.map((p) => p.bg), TURMERIC];
const lighter = (c) => { const k = new THREE.Color(c), h = k.getHSL({}); return k.setHSL(h.h, h.s * 0.95, Math.min(0.9, h.l + (h.l > 0.5 ? 0.09 : 0.1))); };
const haloAt = colorAt.map(lighter);
// The logo's zigzag spark wipes from one colour to the next just before each stop.
const WIPES = colorAt.slice(2).map((_, i) => ({ to: i + 2, at: i ? [i + 1.35, i + 1.72] : [1, 1.5] }));
const sideOf = (i) => (i % 2 ? 1 : -1); // which side the snack stands on; the words go opposite

let seed = 7;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };

function spark() {
  const s = new THREE.Shape(), n = 13;
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU, r = i % 2 ? 0.66 + 0.04 * Math.sin(i * 3.1) : 0.94 + 0.12 * Math.sin(i * 1.7);
    s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
  }
  return new THREE.ShapeGeometry(s);
}

// start: the story time the page opens at, so its pictures load first. onLost: the phone took the 3D away for good.
// solo: show only the snack at this story time, centred in a small canvas (the snack pages). onReady: its pouch has arrived.
export function createScene(canvas, { calm, solo, start = solo ?? 0, onLost, onReady }) {
  const colours = solo ? colorAt.map(() => colorAt[solo]) : colorAt, halos = solo ? haloAt.map(() => haloAt[solo]) : haloAt;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(TURMERIC);
  const DIST = 14, camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  camera.position.z = DIST;

  const key = new THREE.DirectionalLight('#fff1d6', 1.15);
  key.position.set(-5, 7, 9);
  scene.add(key, new THREE.AmbientLight('#ffe9cc', 0.3));

  /* ---------- pictures: each thing pops in as soon as its own pictures are here ---------- */
  const queue = createQueue(start), aniso = renderer.capabilities.getMaxAnisotropy();
  let hdr = null, lost = false, gone = false; // gone: no graphics memory right now. lost: nothing to draw with yet
  const light = () => {
    if (!hdr || gone) return;
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(hdr).texture;
    pm.dispose();
  };
  const studio = Promise.race([
    persist(() => new HDRLoader().loadAsync('/hdri/studio_small_09.hdr')).then((t) => { hdr = t; light(); }),
    new Promise((go) => setTimeout(go, 9000)), // never hold the snacks back for the lighting alone
  ]);
  const grow = (o, slowly) => (calm || !slowly ? (o.v = 1) : gsap.to(o, { v: 1, duration: 1.1, ease: 'back.out(1.6)' }));
  // Sends one picture per frame to the graphics card, unpacked beforehand, so scrolling stays smooth.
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
  async function fill(map, url, stops, anisotropy) {
    const blob = await queue.picture(url, stops);
    await studio;
    map.anisotropy = anisotropy;
    map.flipY = false; map.repeat.y = -1; map.offset.y = 1; // bitmaps arrive top row first
    await send(map, blob);
  }
  function dress(mesh, stops, onScreen = () => true) {
    const d = mesh.userData;
    d.v = 0; d.asked = d.onCard = true;
    Promise.all(d.maps.map((m, i) => fill(m, d.urls[i], stops, aniso))).then(() => { d.ready = true; grow(d, onScreen()); queue.open(); onReady?.(); });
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

  /* ---------- sparks behind everything ---------- */
  const flat = (c, z) => {
    const m = new THREE.Mesh(spark(), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.position.z = z; scene.add(m); return m;
  };
  const wipe = flat(colours[2], -8), halo = flat(halos[0], -7.5);

  /* ---------- pouches and their choreography ---------- */
  const pouches = {};
  for (const [n, stops] of [['classic', [0, 1, END]], ['saloni', [2, END]], ['chuda', [3, END]]]) {
    if (solo && stops[0] !== solo) continue;
    scene.add((pouches[n] = createPouch(n)));
    dress(pouches[n], stops);
  }
  const intro = pouches.classic?.userData ?? { v: 1 };
  setTimeout(queue.open, 6000); // in case that first picture is slow to come
  const packs = range.map((p) => { const m = createPack(p.id); scene.add(m); return m; });

  // Free space above the words on upright screens, per stop: middle and half height, as shares of half the screen.
  let zones = [];
  const fitIn = (stop, y, half) => {
    if (solo) return { y: 0, k: 1 };
    const z = portrait && zones[stop];
    if (!z) return { y, k: 1 };
    const h = Math.min(half, z.half);
    return { y: clamp(y, z.y - z.half + h, z.y + z.half - h), k: h / half };
  };

  // x, y: share of half the screen. s: pouch height as share of screen height.
  let tl, pose, spots = [], ringAt = [], story = start, big = 0.8, W = 1, H = 1, portrait = false;
  function choreograph() {
    tl?.kill();
    const P = portrait, low = !P && canvas.clientHeight <= 500; // low: a phone on its side
    big = solo ? 0.56 * Math.min(1, W / H) : P ? 0.43 : Math.min(low ? 0.72 : 0.8, (W / H) * 0.54); // shrink on squarish windows
    const hero = fitIn(0, P ? -0.1 : low ? -0.13 : -0.06, 0.5), one = fitIn(2, 0.37, 0.45), two = fitIn(3, 0.37, 0.45);
    ringAt = [one, two];
    pose = {
      classic: { x: 0, y: hero.y, s: P ? 0.5 * hero.k : big, rx: 0.02, ry: -0.32, rz: 0.05, sq: 1 },
      saloni: { x: P ? 0 : -0.46, y: 2.6, s: big * one.k, rx: -0.5, ry: -2.6, rz: 0.5, sq: 1 },
      chuda: { x: P ? 0 : 2.4, y: P ? 2.6 : 0.2, s: big * two.k, rx: 0.2, ry: 3.2, rz: -0.4, sq: 1 },
      halo: { x: 0, y: P ? hero.y : -0.04, s: P ? 0.42 : 0.6, r: 0 },
    };
    const { classic: c, saloni: s, chuda: d, halo: h } = pose;
    const T = (o, at, to, props, ease = 'power2.inOut') => tl.to(o, { ...props, duration: to - at, ease }, at);
    tl = gsap.timeline({ paused: true });

    // hero -> burst: spin up, swell, pop, drop
    T(c, 0, 0.8, { ry: TAU, rz: 0, y: P ? hero.y - 0.06 : -0.22 }, 'power1.inOut');
    T(c, 0.62, 0.92, { sq: 0.8 }, 'power2.in');
    T(c, 0.92, 1.0, { sq: 1.14 }, 'power3.out');
    T(c, 1.0, 1.12, { sq: 1 }, 'power2.out');
    T(c, 1.1, 1.55, { y: -2.8, rz: -0.6, rx: 0.5 }, 'power2.in');
    T(h, 0, 0.9, { s: P ? 0.3 : 0.42, r: 0.5 });
    T(h, 0.92, 1.2, { s: 0, r: 1 });

    // Saloni Mix
    const side1 = P ? one.y : -0.03, side2 = P ? two.y : -0.03;
    T(s, 1.3, 1.95, { y: side1, rx: 0.03, ry: 0.34, rz: -0.06 }, 'power3.out');
    T(h, 1.55, 1.56, { x: P ? 0 : -0.46, y: side1 });
    T(h, 1.6, 1.95, { s: P ? 0.36 : 0.56, r: 1.4 }, 'back.out(1.5)');
    T(s, 1.95, 2.25, { ry: 0.16 }, 'none');
    T(s, 2.2, 2.7, { x: P ? 0 : -2.6, y: P ? 2.8 : 0.3, ry: -2.4, rz: 0.5 }, 'power2.in');
    T(h, 2.2, 2.5, { s: 0 });

    // Chivda
    T(d, 2.45, 2.95, { x: P ? 0 : 0.46, y: side2, rx: 0.03, ry: -0.34, rz: 0.06 }, 'power3.out');
    T(h, 2.6, 2.61, { x: P ? 0 : 0.46, y: side2 });
    T(h, 2.65, 2.95, { s: P ? 0.36 : 0.56, r: 2.4 }, 'back.out(1.5)');
    T(d, 2.95, 3.2, { ry: -0.16 }, 'none');
    T(d, 3.2, 3.7, { x: P ? 0 : 2.6, y: P ? 2.8 : 0.3, ry: 2.4, rz: -0.5 }, 'power2.in');
    T(h, 3.2, 3.5, { s: 0 });

    // one spark per snack
    range.forEach((_, j) => {
      const i = FIRST + j;
      T(h, i - 0.4, i - 0.39, { x: P ? 0 : 0.48 * sideOf(i), y: spot(i).y });
      T(h, i - 0.36, i - 0.04, { s: P ? 0.36 : 0.56, r: 3.4 + j }, 'back.out(1.5)');
      T(h, i + 0.2, i + 0.5, { s: 0 });
    });

    // finale: all three pouches together
    const last = fitIn(END, 0.42, 0.33), lineY = P ? last.y : -0.05, S = P ? 0.27 * last.k : Math.min(0.46, (W / H) * 0.25);
    tl.set(d, { x: P ? 2 : 1.8, y: P ? 2.6 : 2.4, s: S, ry: 2.5, rz: -0.3 }, END - 0.7);
    T(d, END - 0.55, END - 0.05, { x: P ? 0.56 : -0.13, y: lineY, ry: -0.3, rz: -0.06 }, 'power3.out');
    tl.set(s, { x: P ? -2 : -1.8, y: lineY, s: S, ry: -2.5, rz: 0.3 }, END - 0.7);
    T(s, END - 0.55, END - 0.05, { x: P ? -0.56 : -0.75, ry: 0.3, rz: 0.06 }, 'power3.out');
    tl.set(c, { x: P ? 0 : -0.44, y: -2.6, s: S * 1.14, rx: 0.02, ry: -1.6, rz: 0 }, END - 0.7);
    T(c, END - 0.5, END, { y: lineY + 0.03, ry: 0 }, 'back.out(1.3)');
    T(h, END - 0.3, END - 0.29, { x: P ? 0 : -0.44, y: lineY });
    T(h, END - 0.27, END, { s: P ? 0.36 : 0.62, r: '+=1' }, 'back.out(1.4)');
  }

  /* ---------- snacks ---------- */
  const lite = Math.min(innerWidth, innerHeight) < 600;
  const items = [];
  const add = (group, list, count) => {
    for (let i = 0; i < count; i++) items.push({
      group, kind: list[i % list.length], a: (i / count) * TAU + rnd(-0.2, 0.2), r: rnd(), h: rnd(-1, 1), z: rnd(-1, 1), k: rnd(),
      size: rnd(0.75, 1.2), rot: [rnd(0, TAU), rnd(0, TAU), rnd(0, TAU)], spin: [rnd(-1, 1), rnd(-1, 1), rnd(-1, 1)],
    });
  };
  add('hero', ['gujiya', 'makhana', 'spiral', 'cashew', 'banana', 'redPeanut', 'moon', 'papdi', 'leaf', 'laddoo', 'cornflake', 'stick'], 12);
  const bigOnes = ['gujiya', 'spiral', 'banana', 'moon', 'laddoo', 'makhana', 'stick', 'papdi', 'thekua', 'bananaLong', 'cornflake', 'makhanaPlain', 'moon', 'cashew'];
  const crumbs = ['redPeanut', 'whitePoha', 'sev', 'leaf', 'whitePoha', 'redPeanut', 'sev', 'cashew', 'chilli', 'whitePoha', 'almond'];
  add('burst', bigOnes, lite ? 42 : 70);
  add('burst', crumbs, lite ? 55 : 110);
  add('saloni', ['peanut', 'sev', 'dal', 'sev'], lite ? 26 : 44);
  add('chuda', ['poha', 'poha', 'almond', 'poha'], lite ? 26 : 44);
  add('rain', bigOnes, lite ? 14 : 28);
  range.forEach((p, j) => {
    const { count, lite: few } = formations[p.show], N = lite ? few : count, from = items.length;
    add(p.id, p.pieces, N);
    items.slice(from).forEach((it, n) => Object.assign(it, { product: p, stop: FIRST + j, n, N }));
  });

  if (solo) items.splice(0, items.length, ...items.filter((i) => i.stop === solo || { saloni: 2, chuda: 3 }[i.group] === solo));

  const bump = friedTexture(), map = friedTexture();
  map.colorSpace = THREE.SRGBColorSpace;
  const meshes = {}, tint = new THREE.Color();
  for (const [name, def] of Object.entries(kinds)) {
    const mine = items.filter((i) => i.kind === name);
    if (!mine.length) continue;
    const look = { roughness: def.rough, envMapIntensity: 0.8 };
    if (def.photo) {
      look.map = new THREE.Texture();
      look.map.colorSpace = THREE.SRGBColorSpace;
      Object.assign(look, { bumpMap: look.map, bumpScale: 1.2, envMapIntensity: 0.45 });
    } else Object.assign(look, { map: def.plain ? null : map, bumpMap: bump, bumpScale: 2.5, side: def.thin ? THREE.DoubleSide : THREE.FrontSide });
    const m = new THREE.InstancedMesh(def.geo(), new THREE.MeshStandardMaterial(look), mine.length);
    m.frustumCulled = false;
    m.setColorAt(0, tint);
    for (const it of mine) it.color = tint.set(def.color).offsetHSL(rnd(-0.012, 0.012), 0, rnd(-0.05, 0.05)).toArray();
    scene.add((meshes[name] = m));
    if (!def.photo) { m.userData.v = 1; continue; }
    m.userData.v = 0;
    const stops = [...new Set(mine.flatMap((i) => i.stop ?? { hero: 0, burst: 1, saloni: 2, chuda: 3, rain: END }[i.group]))];
    fill(look.map, `/assets/snacks/${def.photo}.webp`, stops, 4).then(() => grow(m.userData, true));
  }

  const dummy = new THREE.Object3D();
  dummy.rotation.order = 'YXZ';
  const place = {
    hero(it, t, time) {
      const out = 1 + 6 * smoothstep(t, 0.15, 0.95);
      const half = pose0.s * H * 0.36, a = it.a + time * 0.06;
      dummy.position.set(Math.cos(a) * half * (1.15 + it.r * 0.55) * out, pose0.y * H + Math.sin(a) * H * (0.62 + it.r * 0.3) * out, it.z * 2.2);
      return t < 0.95 ? intro.v : 0;
    },
    burst(it, t) {
      // Each snack leaves the mouth of the pouch on its own beat and scatters in a wide fan.
      const p = clamp((t - 0.92 - it.k * 0.09) / 0.74, 0, 1);
      if (p <= 0 || p >= 1) return 0;
      const go = 1 - (1 - p) ** 2.8, fan = Math.PI * (0.5 + 0.62 * it.h), far = 0.35 + 0.95 * Math.sqrt(it.r);
      const wide = Math.max(W * 1.15, H * 0.75);
      dummy.position.set(
        Math.sin(it.a) * pose0.s * H * 0.16 * (1 - go) + Math.cos(fan) * wide * far * go,
        H * (0.26 + Math.sin(fan) * 1.25 * far * go - 2.6 * p ** 2.4),
        it.z * 1.5 + (it.z * 2.2 + 1.4) * go,
      );
      return Math.min(1, p * 9);
    },
    ring(it, t, time, at, x, y, s) {
      const inn = smoothstep(t, at - 0.5, at - 0.04), out = smoothstep(t, at + 0.18, at + 0.6);
      if (!inn || out >= 1) return 0;
      // Skip the arc right in front of the pouch, so labels stay readable.
      const a = 2.25 + (((it.a % TAU) + TAU) % TAU) * 0.77 + Math.sin(time * 0.3 + it.k * 9) * 0.1, R = s * H * (0.62 + it.r * 0.42) * (1 + 3 * (1 - inn) + 4 * out);
      dummy.position.set(x * W + Math.cos(a) * R, y * H + it.h * s * H * 0.86 + Math.sin(a) * R * 0.22, Math.sin(a) * R);
      return inn * 0.8;
    },
    rain(it, t, time) {
      const e = smoothstep(t, END - 0.4, END);
      if (!e) return 0;
      const f = (it.k + time * (0.025 + it.r * 0.03)) % 1;
      dummy.position.set((it.a / Math.PI - 1) * W * 1.25, H * 1.6 * (1 - 2 * f), -3 - it.r * 3);
      return e;
    },
  };
  const fullRadius = () => (solo ? Math.min(H, W) * 0.78 : portrait ? Math.min(H * 0.38, W * 0.8) : Math.min(H * 0.76, W * 0.42));
  // Where a snack's scene stands and how big it is.
  function spot(stop) {
    const R = fullRadius();
    if (!portrait) return { y: 0, R };
    if (solo) return { y: 0, R };
    const { y, k } = fitIn(stop, 0.36, (R * 1.1) / H);
    return { y, R: R * k };
  }
  function drawPacks(t, time) {
    packs.forEach((m, j) => {
      const stop = FIRST + j, d = t - stop;
      const u = m.userData, near = Math.abs(d);
      if (!u.asked && (!solo || stop === solo) && d > -5.2 && d < 2.2 && (intro.ready || near < 2.2)) dress(m, [stop], () => Math.abs(story - stop) < 0.7);
      // Only pouches close by stay in graphics memory; the rest wait, already downloaded.
      if (u.ready && u.onCard && near > 3) { u.onCard = u.ready = false; u.blobs = u.maps.map((x) => { const b = onCard.get(x); onCard.delete(x); x.dispose(); return b; }); }
      else if (u.asked && !u.onCard && near < 2.2) { u.onCard = true; Promise.all(u.maps.map((x, i) => send(x, u.blobs[i]))).then(() => (u.ready = true)); }
      m.visible = !!u.ready && d > -0.6 && d < 0.66;
      if (!m.visible) return;
      const dir = j % 2 ? 1 : -1, { y, R } = spots[j], low = range[j].show === 'pop' ? 0.2 : 0; // leave room to pop upwards
      const inn = 1 - (1 - clamp((d + 0.56) / 0.44, 0, 1)) ** 3, out = clamp((d - 0.2) / 0.44, 0, 1) ** 2.2;
      m.position.set(
        (portrait ? 0 : 0.48 * sideOf(stop)) * W + dir * out * W * 0.5,
        y * H - low * R + Math.sin(time * 1.1 + j) * 0.05 - (1 - inn) * H * 2.4 + out * H * 2.6,
        0,
      );
      m.rotation.set(0.03 + tilt.y * 0.14 - (1 - inn) * 0.6, -sideOf(stop) * 0.2 + dir * ((1 - inn) * 4 + out * 3) + spin + tilt.x * 0.3 + Math.sin(time * 0.7 + j) * 0.06, dir * (0.04 + out * 0.5));
      m.scale.setScalar(R * (low ? 1.24 : 1.36) * u.v);
    });
  }

  // A snack's own scene: pieces fly in, hold their formation, then burst apart.
  function perform(it, t, time) {
    const { stop, product } = it, P = portrait;
    if (t < stop - 0.6 || t > stop + 0.75) return 0;
    const inn = smoothstep(t, stop - 0.58 + it.k * 0.16, stop - 0.2 + it.k * 0.14), out = smoothstep(t, stop + 0.18 + it.k * 0.08, stop + 0.62);
    if (!inn || out >= 1) return 0;
    const { y, R } = spots[stop - FIRST];
    dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0);
    const k = formations[product.show].place(dummy, it, time, spin);
    const away = 1 - inn + out * out, far = away * Math.hypot(W, H) * 1.5;
    dummy.position.multiplyScalar(R * (1 + away));
    dummy.position.x += (P ? 0 : 0.48 * sideOf(stop)) * W + Math.cos(it.a) * far;
    dummy.position.y += y * H + Math.sin(it.a) * far;
    dummy.position.z += it.z * away * 4;
    dummy.rotation.x += it.spin[0] * away * 5; dummy.rotation.y += it.spin[1] * away * 5; dummy.rotation.z += it.spin[2] * away * 5;
    return (k * inn * R * product.fit) / (kinds[it.kind].size ?? 1);
  }
  let pose0 = { y: 0, s: 0.8 };

  function drawSnacks(t, time) {
    const P = portrait, sx = P ? 0 : 0.46, [one, two] = ringAt;
    const unit = solo ? 1 : P ? 0.62 : 0.9;
    for (const m of Object.values(meshes)) m.count = 0;
    for (const it of items) {
      const arrived = meshes[it.kind].userData.v;
      if (!arrived) continue;
      let k;
      if (it.product) k = perform(it, t, time);
      else {
        k = it.group === 'saloni' ? place.ring(it, t, time, 2, -sx, P ? one.y : -0.03, big * one.k)
          : it.group === 'chuda' ? place.ring(it, t, time, 3, sx, P ? two.y : -0.03, big * two.k)
          : place[it.group](it, t, time);
        k *= it.size * unit;
        const turn = time * 0.35 + t * 5;
        dummy.rotation.set(it.rot[0] + it.spin[0] * turn, it.rot[1] + it.spin[1] * turn, it.rot[2] + it.spin[2] * turn);
      }
      k *= arrived;
      if (k < 0.002) continue; // only what is on screen is sent to the graphics card
      dummy.scale.setScalar(k);
      dummy.updateMatrix();
      const m = meshes[it.kind];
      m.instanceColor.array.set(it.color, m.count * 3);
      m.setMatrixAt(m.count++, dummy.matrix);
    }
    for (const m of Object.values(meshes)) { m.visible = m.count > 0; if (m.visible) m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true; }
  }

  /* ---------- pointer: tilt on hover, drag sideways to spin ---------- */
  const mouse = { x: 0, y: 0 }, tilt = { x: 0, y: 0 };
  let spin = 0, speed = 0, held = null, face = 0; // face: half a turn shows the back
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') { mouse.x = (e.clientX / innerWidth) * 2 - 1; mouse.y = (e.clientY / innerHeight) * 2 - 1; }
    if (held === null) return;
    speed = (e.clientX - held) * 0.011; spin += speed; held = e.clientX;
  });
  addEventListener('pointerdown', (e) => {
    if (solo ? e.target !== canvas : e.target.closest?.('a, button, form, footer, dialog, .copy, .shop, h1, p')) return;
    held = e.clientX;
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => (held = null));

  const upright = matchMedia('(max-aspect-ratio: 1/1)'); // same rule as the CSS
  let drawn = '';
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight, size = [w, h, devicePixelRatio, upright.matches].join();
    if (!w || !h || size === drawn) return; // a phone's address bar sliding away changes nothing here
    drawn = size;
    portrait = !!solo || upright.matches;
    renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.75 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    H = Math.tan((camera.fov * Math.PI) / 360) * DIST;
    W = H * camera.aspect;
    arrange();
  }
  function arrange() {
    spots = range.map((_, j) => spot(FIRST + j));
    choreograph();
    pose0 = { y: pose.classic.y, s: pose.classic.s };
  }
  addEventListener('resize', resize);
  resize();

  // rows: for each stop, [top, bottom] in pixels of the free space above the words.
  let known = '';
  function fit(rows) {
    resize();
    const key = JSON.stringify(rows), h = canvas.clientHeight;
    if (key === known || !h) return;
    known = key;
    zones = rows.map((r) => r && { y: 1 - (r[0] + r[1]) / h, half: Math.max(0.12, (r[1] - r[0]) / h) });
    arrange();
  }

  let last = 0;
  function render(t, now) {
    if (lost) return;
    queue.at((story = t));
    const dt = Math.min(0.5, now - last), time = calm ? 0 : now;
    last = now;
    tl.time(t);

    if (held === null) { // coast, then settle facing forward
      spin += speed * Math.min(4, dt * 60); speed *= Math.exp(-dt * 4);
      if (Math.abs(speed) < 0.02) spin = lerp(spin, Math.round((spin - face) / TAU) * TAU + face, 1 - Math.exp(-dt * 3));
    }
    tilt.x += (mouse.x - tilt.x) * 0.06; tilt.y += (mouse.y - tilt.y) * 0.06;

    Object.entries(pouches).forEach(([name, m], i) => {
      const p = pose[name], size = p.s * 2 * H;
      const rumble = name === 'classic' && !calm ? smoothstep(t, 0.55, 0.9) * (t < 0.95 ? 1 : 0) : 0;
      const v = m.userData.v;
      m.visible = v > 0 && Math.abs(p.y) < 2.5 && Math.abs(p.x) < 2.3;
      m.position.set(p.x * W + rumble * Math.sin(now * 61) * 0.035, p.y * H + Math.sin(time * 1.1 + i * 2) * 0.06, 0);
      m.rotation.set(p.rx + tilt.y * 0.14, p.ry + spin + tilt.x * 0.3 + Math.sin(time * 0.7 + i) * 0.05, p.rz + rumble * Math.sin(now * 53) * 0.03);
      m.scale.set((size * v) / Math.sqrt(p.sq), size * v * p.sq, (size * v) / p.sq);
    });

    const w = WIPES.filter((k) => t >= k.at[0]).pop() ?? WIPES[0];
    const p = clamp((t - w.at[0]) / (w.at[1] - w.at[0]), 0, 1), far = (DIST + 8) / DIST;
    const full = p >= 1;
    scene.background.set(colours[full ? w.to : w.to - 1]);
    wipe.visible = p > 0 && !full;
    wipe.material.color.set(colours[w.to]);
    wipe.scale.setScalar(Math.max(0.001, p ** 1.6 * Math.hypot(W, H) * far * 1.75));
    wipe.rotation.z = p * 0.9;
    halo.material.color.copy(halos[full ? w.to : w.to - 1]);
    halo.visible = pose.halo.s > 0.01;
    halo.position.set(pose.halo.x * W * far, pose.halo.y * H * far, -7.5);
    halo.scale.setScalar(Math.max(0.001, pose.halo.s * (solo ? 2.5 : 2) * H * far * (t < 1.4 ? intro.v : 1)));
    halo.rotation.z = pose.halo.r + time * 0.03;

    drawPacks(t, time);
    drawSnacks(t, time);
    renderer.render(scene, camera);
  }
  return { render, fit, turn(back) { face = back ? Math.PI : 0; speed = 0; }, hold: queue.hold, whenIdle: queue.whenIdle };
}
