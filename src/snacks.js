// The snacks. Big ones are cut from real photos and inflated; crumbs are modelled in code.
import * as THREE from 'three';
import shapes from './snack-shapes.json';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);

function roughen(geo, amount, freq) {
  const p = geo.attributes.position, v = V(0, 0);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const n = Math.sin(v.x * freq + 1.3) * Math.sin(v.y * freq * 1.1 + 4.1) * Math.sin(v.z * freq * 0.9 + 2.2) + 0.5 * Math.sin((v.x + v.y - v.z) * freq * 2.3);
    v.multiplyScalar(1 + n * amount);
    p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

function sev() {
  const c = new THREE.CatmullRomCurve3([V(-0.6, 0.05), V(-0.25, -0.05, 0.05), V(0.15, 0.06, -0.03), V(0.6, -0.04, 0.04)]);
  const g = new THREE.TubeGeometry(c, 28, 0.062, 10);
  const p = g.attributes.position, ring = 11, last = p.count / ring - 1;
  for (const [r, at] of [[0, 0], [last, 1]]) { const m = c.getPoint(at); for (let j = 0; j < ring; j++) p.setXYZ(r * ring + j, m.x, m.y, m.z); }
  g.computeVertexNormals();
  return g;
}

function peanut() {
  const pts = [];
  for (let i = 0; i <= 26; i++) {
    const k = i / 26, x = k * 2 - 1;
    pts.push(new THREE.Vector2(Math.max(0.0001, Math.sqrt(Math.max(0, 1 - x ** 4)) * (0.23 - 0.05 * Math.exp(-(x * x) * 14))), x * 0.4));
  }
  return roughen(new THREE.LatheGeometry(pts, 22), 0.05, 9);
}

function dal() {
  const g = new THREE.SphereGeometry(0.26, 24, 16);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) > 0 ? p.getY(i) * 0.8 : p.getY(i) * 0.18);
  return roughen(g, 0.03, 12);
}

function poha() {
  const g = new THREE.SphereGeometry(0.36, 26, 14);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) * 0.58;
    p.setXYZ(i, x, p.getY(i) * 0.1 + x * x * 0.5 + 0.03 * Math.sin(x * 16 + z * 9), z);
  }
  g.computeVertexNormals();
  return g;
}

function almond() {
  const g = new THREE.SphereGeometry(0.34, 24, 18);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), t = 1 - 0.42 * Math.max(0, y / 0.34);
    p.setXYZ(i, p.getX(i) * 0.66 * t, y * 1.12, p.getZ(i) * 0.4 * t);
  }
  return roughen(g, 0.02, 20);
}

function redPeanut() {
  const g = new THREE.SphereGeometry(0.17, 18, 14);
  g.scale(0.78, 1.15, 0.78);
  return roughen(g, 0.025, 14);
}

function leaf() {
  const g = new THREE.PlaneGeometry(1, 1, 8, 16), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i) + 0.5, half = 0.2 * Math.sin(Math.PI * v ** 0.8) ** 0.9, x = p.getX(i) * 2 * half;
    p.setXYZ(i, x, (v - 0.5) * 0.8, Math.abs(x) * 0.45 + 0.06 * Math.sin(v * 3.6));
  }
  g.computeVertexNormals();
  return g;
}

function chilli() {
  const c = new THREE.CatmullRomCurve3([V(-0.5, 0.12), V(-0.2, -0.05, 0.04), V(0.15, -0.06), V(0.55, 0.16, 0.05)]);
  const N = 30, M = 10, g = new THREE.TubeGeometry(c, N, 0.09, M), p = g.attributes.position, v = V(0, 0);
  for (let i = 0; i <= N; i++) {
    const m = c.getPointAt(i / N), k = Math.min(1, (i / N) * 8) * (1 - (i / N) ** 2.2);
    for (let j = 0; j <= M; j++) { const q = i * (M + 1) + j; v.fromBufferAttribute(p, q).sub(m).multiplyScalar(k + 0.02).add(m); p.setXYZ(q, v.x, v.y, v.z); }
  }
  g.computeVertexNormals();
  return g;
}

// Inflates a traced photo outline. size: longest side, thick: half thickness,
// round: how far in from the edge it keeps rising, bend: curl along its length.
function relief(name, { size, thick, round, bend = 0 }) {
  const { aspect, pts } = shapes[name];
  const w = aspect > 1 ? size : size * aspect, h = aspect > 1 ? size / aspect : size;
  const P = pts.map(([x, y]) => [(x - 0.5) * w, (0.5 - y) * h]);
  const outline = (x, y) => { // signed distance to the outline, and the nearest point on it
    let hit = false, d = Infinity, nx = 0, ny = 0;
    for (let i = 0, j = P.length - 1; i < P.length; j = i++) {
      const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay;
      if (ay > y !== by > y && x < (ex * (y - ay)) / ey + ax) hit = !hit;
      const t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey)));
      const qx = ax + ex * t, qy = ay + ey * t, e = Math.hypot(x - qx, y - qy);
      if (e < d) { d = e; nx = qx; ny = qy; }
    }
    return [hit ? d : -d, nx, ny];
  };
  const N = 26, pos = [], uv = [], idx = [], dist = [];
  for (const side of [1, -1]) for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) {
    let x = (j / N - 0.5) * w, y = (0.5 - i / N) * h;
    const [d, nx, ny] = outline(x, y);
    if (d < 0) { x = nx; y = ny; } // pull stray points onto the rim, so front and back meet exactly
    const k = Math.min(1, Math.max(0, d / round));
    dist.push(d);
    pos.push(x, y, side * thick * Math.sqrt(1 - (1 - k) ** 2) + bend * (x * x) / size);
    uv.push(0.5 + (x / w) * 0.95, 0.5 + (y / h) * 0.95);
  }
  const n = N + 1;
  for (const o of [0, n * n]) for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const a = o + i * n + j, b = a + n;
    if (Math.max(dist[a], dist[b], dist[a + 1], dist[b + 1]) <= 0) continue; // outside the snack
    o ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
// Round snacks: a lumpy ball with the photo wrapped evenly around each half.
function ball(name, { size, deep }) {
  const g = new THREE.SphereGeometry(size / 2, 30, 22), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), a = Math.atan2(y, x), k = (Math.acos(Math.min(1, (Math.abs(p.getZ(i)) * 2) / size)) / Math.PI) * 0.88;
    uv.push(0.5 + Math.cos(a) * k, 0.5 + Math.sin(a) * k);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.scale(1, 1 / shapes[name].aspect, deep);
  return roughen(g, 0.022, 7 / size);
}
const real = (name, o) => ({ photo: name, size: o.size, geo: () => (o.deep ? ball : relief)(name, o), color: '#ffffff', rough: o.deep ? 0.85 : 0.68 });

export const kinds = {
  gujiya: real('gujiya', { size: 1.55, thick: 0.27, round: 0.36 }),
  spiral: real('spiral', { size: 1.05, thick: 0.17, round: 0.2 }),
  banana: real('banana', { size: 1.35, thick: 0.035, round: 0.05, bend: 0.35 }),
  bananaLong: real('bananaLong', { size: 1.4, thick: 0.035, round: 0.05, bend: -0.3 }),
  moon: real('moon', { size: 0.85, thick: 0.08, round: 0.11 }),
  papdi: real('papdi', { size: 1.05, thick: 0.03, round: 0.05, bend: 0.16 }),
  thekua: real('thekua', { size: 1.15, thick: 0.13, round: 0.16 }),
  laddoo: real('laddoo', { size: 1.1, deep: 0.92 }),
  stick: real('stick', { size: 1.15, thick: 0.14, round: 0.15 }),
  makhana: real('makhana', { size: 0.6, deep: 0.88 }),
  makhanaPlain: real('makhanaPlain', { size: 0.55, deep: 0.88 }),
  cashew: real('cashew', { size: 0.62, thick: 0.1, round: 0.11 }),
  cornflake: real('cornflake', { size: 0.8, thick: 0.03, round: 0.05, bend: 0.5 }),
  sabudana: { geo: () => roughen(new THREE.SphereGeometry(0.17, 18, 14), 0.07, 22), color: '#fbf0d6', rough: 0.5, plain: true, size: 0.45 },
  strip: { geo: sev, color: '#c0652a', rough: 0.5, size: 1.6 },
  sev: { size: 1.5, geo: sev, color: '#f0b53a', rough: 0.6 },
  peanut: { geo: peanut, color: '#d69538', rough: 0.55 },
  dal: { geo: dal, color: '#f2b02e', rough: 0.5 },
  poha: { size: 0.75, geo: poha, color: '#f3c65a', rough: 0.55 },
  whitePoha: { size: 0.75, geo: poha, color: '#fff1d2', rough: 0.75, plain: true },
  almond: { geo: almond, color: '#94501f', rough: 0.6 },
  redPeanut: { size: 0.6, geo: redPeanut, color: '#a8583a', rough: 0.5 },
  leaf: { size: 0.95, geo: leaf, color: '#3f7a2c', rough: 0.5, thin: true },
  chilli: { size: 1.1, geo: chilli, color: '#b01c18', rough: 0.3 },
};

// Fried surface: fine grain plus darker spice flecks. Used as both colour and bump.
export function friedTexture() {
  const S = 256, c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  g.fillStyle = '#eee'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 2600; i++) {
    const l = 175 + Math.random() * 80;
    g.fillStyle = `rgba(${l},${l},${l},.55)`;
    g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 1 + Math.random() * 4, 0, 7); g.fill();
  }
  for (let i = 0; i < 90; i++) {
    g.fillStyle = `rgba(${110 + Math.random() * 60},${50 + Math.random() * 30},25,.65)`;
    g.beginPath(); g.arc(Math.random() * S, Math.random() * S, 0.8 + Math.random() * 1.6, 0, 7); g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}
