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

// The first three pouches were traced from their own photos. The newer snacks share one body.
const bodies = {};
export function createPouch(name) {
  const shape = name in shapes ? name : 'chuda';
  return pouch(bodies[shape] ??= pouchGeometry(shapes[shape]), `/assets/${name === 'chuda' ? 'chivda-pouch' : shape === name ? name : `packs/${name}`}`);
}

function pouch(geometry, path) {
  const maps = [0, 1].map(() => { const map = new THREE.Texture(); map.colorSpace = THREE.SRGBColorSpace; return map; });
  const mesh = new THREE.Mesh(geometry, maps.map((map) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.48, clearcoat: 0.25, clearcoatRoughness: 0.45, envMapIntensity: 0.5 })));
  mesh.visible = false; // until its pictures are in
  Object.assign(mesh.userData, { maps, urls: [`${path}-front.webp`, `${path}-back.webp`] });
  return mesh;
}
