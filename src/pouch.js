// A stand-up pouch: the outline is traced from the pack photo, then inflated.
import * as THREE from 'three';
import shapes from './pouch-shapes.json';

const smooth = THREE.MathUtils.smoothstep;
const COLS = 30;

function pouchGeometry({ aspect, edges }) {
  const rows = edges.length - 1, pos = [], uv = [], idx = [];
  const depth = (u, v) => {
    const across = Math.sin(Math.PI * u) ** 0.62;
    const down = 0.03 + 0.97 * smooth(v, 0.13, 0.62) - 0.12 * smooth(v, 0.75, 1);
    const crease = 0.004 * Math.sin(v * 23 + u * 5) * Math.sin(u * 11 + 1) * smooth(v, 0.16, 0.3);
    return across * (0.088 * down + crease);
  };
  for (const side of [1, -1])
    for (let i = 0; i <= rows; i++) {
      const v = i / rows, [l, r] = edges[i];
      for (let j = 0; j <= COLS; j++) {
        const u = j / COLS, x = l + (r - l) * u;
        pos.push((x - 0.5) * aspect, 0.5 - v, side * depth(u, v));
        const tx = l + 0.008 + (r - l - 0.016) * u;
        uv.push(side > 0 ? tx : 1 - tx, 1 - Math.min(0.99, Math.max(0.006, v)));
      }
    }
  const w = COLS + 1, back = (rows + 1) * w;
  const strip = (o, flip) => {
    for (let i = 0; i < rows; i++) for (let j = 0; j < COLS; j++) {
      const a = o + i * w + j, b = a + w;
      flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  };
  strip(0, false);
  for (let j = 0; j < COLS; j++) { const a = rows * w + j, b = back + a; idx.push(a, b, a + 1, b, b + 1, a + 1); } // base
  const frontCount = idx.length;
  strip(back, true);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.addGroup(0, frontCount, 0);
  g.addGroup(frontCount, idx.length - frontCount, 1);
  g.computeVertexNormals();
  return g;
}

// Pouches for the newer snacks share one body. Their pictures load only when they are about to appear.
let body;
export function createPack(id, loader, anisotropy, renderer) {
  body ??= pouchGeometry(shapes.chuda);
  const mats = [0, 1].map(() => new THREE.MeshPhysicalMaterial({ roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.5 }));
  const mesh = new THREE.Mesh(body, mats);
  mesh.visible = false;
  let asked = false, loaded = 0;
  mesh.userData.load = () => {
    if (asked) return;
    asked = true;
    ['front', 'back'].forEach((s, i) => loader.load(`/assets/packs/${id}-${s}.webp`, (map) => {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = anisotropy;
      renderer.initTexture(map);
      mats[i].map = map; mats[i].needsUpdate = true;
      mesh.userData.ready = ++loaded === 2;
    }));
  };
  return mesh;
}

export function createPouch(name, loader, anisotropy) {
  const mats = ['front', 'back'].map((s) => {
    const map = loader.load(`/assets/${name}-${s}.webp`);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = anisotropy;
    return new THREE.MeshPhysicalMaterial({ map, roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.5 });
  });
  return new THREE.Mesh(pouchGeometry(shapes[name]), mats);
}
