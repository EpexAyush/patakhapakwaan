// A photo studio for the snack pages: real pouch artwork and snacks cut from real photos, dropped with physics
// and lit by a softbox and a white room. Not part of the website. Run with: npm run photos
// Lengths are in centimetres.
import * as THREE from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { products } from '../src/config.js';
import { kinds as cast, friedTexture } from '../src/snacks.js';
import { createPouch } from '../src/pouch.js';

const kinds = { ...cast, thekua: { ...cast.thekua, color: '#b08a76' }, masalaPeanut: { ...cast.redPeanut, color: '#d98a2e' } };
const TALL = 24; // pouch height
const cm = { gujiya: 7.4, spiral: 4.8, banana: 7, bananaLong: 8, moon: 3.4, papdi: 5.6, thekua: 6.4, laddoo: 4.8, stick: 4.6, makhana: 2.3, makhanaPlain: 2.1, cashew: 2.5, cornflake: 3.4,
  sabudana: 1, strip: 3.6, sev: 3.6, peanut: 1.9, dal: 1, poha: 1.5, whitePoha: 1.6, almond: 2.2, redPeanut: 1.4, masalaPeanut: 1.5, leaf: 3, chilli: 5 };
const slim = { gujiya: 0.62, stick: 0.85, thekua: 0.8, spiral: 0.85 }; // a little flatter than on the 3D page, as they lie on their sides here
// How many of each piece go in, matched by eye to the real photos in public/assets/products.
const mix = (o) => Object.entries(o).flatMap(([k, n]) => Array(n).fill(k));
const mixes = {
  saloni: mix({ masalaPeanut: 5, sev: 7, dal: 6 }), chuda: mix({ poha: 24, almond: 2, cashew: 1 }),
  makhana: mix({ makhana: 9, makhanaPlain: 9, cashew: 2, redPeanut: 3, leaf: 1 }), sabudana: mix({ sabudana: 26, redPeanut: 3, strip: 3, leaf: 1 }),
  cornflakes: mix({ cornflake: 14, redPeanut: 3, leaf: 1 }), poha: mix({ whitePoha: 22, redPeanut: 3, cashew: 1, cornflake: 1 }),
  sevmix: mix({ sev: 14, stick: 2, cornflake: 3, redPeanut: 3 }), chivda: mix({ cornflake: 5, poha: 15, sabudana: 6, redPeanut: 2, leaf: 1, chilli: 1 }),
};

let seed = 1;
const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const halton = (i, b) => { let f = 1, r = 0; while (i) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
const picture = async (url) => { const t = await new THREE.TextureLoader().loadAsync(url); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t; };

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
document.body.append(renderer.domElement);
const ready = Promise.all([RAPIER.init(), new HDRLoader().loadAsync('/hdri/studio_small_09.hdr').then((hdr) => new THREE.PMREMGenerator(renderer).fromEquirectangular(hdr).texture)]);
const fried = friedTexture(), bump = friedTexture();
fried.colorSpace = THREE.SRGBColorSpace;

const models = {};
async function model(name) {
  if (models[name]) return models[name];
  const def = kinds[name], geo = def.geo();
  geo.computeBoundingBox(); geo.center();
  const s = geo.boundingBox.getSize(new THREE.Vector3());
  geo.scale(...Array(3).fill(cm[name] / Math.max(s.x, s.y, s.z)));
  if (slim[name]) { geo.scale(1, 1, slim[name]); geo.computeVertexNormals(); }
  const mat = new THREE.MeshPhysicalMaterial({ roughness: def.rough, envMapIntensity: 0.4, side: def.thin ? THREE.DoubleSide : THREE.FrontSide, sheen: 0 });
  if (def.photo) { mat.map = mat.bumpMap = await picture(`/assets/snacks/${def.photo}.webp`); mat.bumpScale = 2; }
  else { mat.map = def.plain ? null : fried; mat.bumpMap = bump; mat.bumpScale = 1.6; }
  // Outline for the physics: the furthest points in 70 directions.
  const a = geo.attributes.position.array, points = [];
  for (let i = 0; i < 70; i++) {
    const y = 1 - (2 * i + 1) / 70, q = Math.sqrt(1 - y * y), t = i * 2.39996, d = [Math.cos(t) * q, y, Math.sin(t) * q];
    let best = 0, far = -Infinity;
    for (let j = 0; j < a.length; j += 3) { const k = a[j] * d[0] + a[j + 1] * d[1] + a[j + 2] * d[2]; if (k > far) { far = k; best = j; } }
    points.push(a[best], a[best + 1], a[best + 2]);
  }
  geo.computeBoundingBox();
  const b = geo.boundingBox.getSize(new THREE.Vector3());
  return (models[name] = { geo, mat, def, points, bulk: b.x * b.y * b.z * 0.62 });
}

// Seamless paper: a floor that curves up into the wall.
function paper(color) {
  const R = 30, back = -34, pts = [[90, 0]];
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI / 2; pts.push([back - Math.sin(a) * R, R - Math.cos(a) * R]); }
  pts.push([back - R, 160]);
  const pos = [], idx = [];
  pts.forEach(([z, y]) => pos.push(-200, y, z, 200, y, z));
  for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.95, envMapIntensity: 0.12, side: THREE.DoubleSide }));
  m.receiveShadow = true;
  return m;
}
const BOWL = 8.6;
function bowl() {
  const out = [[0, 0], [3.6, 0], [3.9, 0.5], [6.4, 2.2], [8.1, 4.6], [BOWL, 6.6]], inn = [[8.35, 6.7], [7.8, 4.8], [6.1, 2.7], [3.6, 1.2], [0, 0.9]];
  const curve = (p) => new THREE.SplineCurve(p.map(([x, y]) => new THREE.Vector2(x, y))).getPoints(40);
  return new THREE.LatheGeometry([...curve(out), ...curve(inn)].map((v) => new THREE.Vector2(Math.max(0, v.x), v.y)), 96);
}

async function pouch(p, back) {
  const m = createPouch(p.id);
  await Promise.all(m.userData.maps.map(async (map, i) => { const t = await picture(m.userData.urls[i]); map.image = t.image; map.anisotropy = 16; map.needsUpdate = true; }));
  m.material.forEach((x) => { x.envMapIntensity = 0.75; x.roughness = 0.42; x.clearcoat = 0.18; });
  m.visible = m.castShadow = m.receiveShadow = true;
  m.scale.setScalar(TALL);
  if (back) m.rotation.y = Math.PI;
  const g = new THREE.Group(); g.add(m);
  return g;
}

// at, turn: where each pouch stands. drops: where snacks fall. room: how much of the picture (cm) is seen across.
const views = {
  hero: { cam: [6, 38, 88], look: [0.6, 9.6, 0], room: 36.5, pouches: [{ at: [-3.4, 12, -2], turn: 0.16 }], drops: [{ at: [7.2, 8.5], spread: 3, share: 1 }, { at: [-6, 10], spread: 4.2, share: 0.14 }] },
  bowl: { cam: [-10, 46, 84], look: [0.4, 8.2, 2], room: 38, pouches: [{ at: [-5.4, 12, -6], turn: 0.24 }], bowl: [5.4, 8], drops: [{ at: [5.4, 8], spread: 5.6, share: 1, bowl: true }, { at: [-7, 11.5], spread: 3.6, share: 0.12 }] },
  flat: { cam: [0, 100, 0.01], look: [0, 0, 0], room: 40, pouches: [{ at: [-5, 2.3, 1], lie: 0.2 }], drops: [{ at: [9.6, -2], spread: 5.4, share: 0.95 }, { at: [6, 12], spread: 4.4, share: 0.35 }] },
  // A close-up from above, for the pouch window and the last photo of snacks we have no real photo of.
  close: { cam: [0, 70, 16], look: [0, 3, 0], room: 13, pouches: [], drops: [{ at: [0, 0], spread: 11, share: 1.6 }] },
  pair: { cam: [0, 22, 92], look: [0, 10.2, 0], room: 38, pouches: [{ at: [-8, 12, 1], turn: 0.2 }, { at: [8.4, 12, -4], turn: -0.22, back: true }], drops: [{ at: [2.4, 10], spread: 4.6, share: 0.4 }] },
};
const HEAP = 560; // cubic centimetres of snack in a full heap

window.shoot = async (id, view, { size = 1200, samples = 320 } = {}) => {
  const [, env] = await ready, p = products.find((q) => q.id === id), v = views[view];
  seed = 11 + products.indexOf(p) * 97 + view.length * 13;
  const scene = new THREE.Scene();
  scene.environment = env;
  // Paper that comes out as the page's own colour under these lights. Light colours need more of a push.
  const tone = new THREE.Color(p.bg), push = 0.62 + 0.24 * (0.21 * tone.r + 0.72 * tone.g + 0.07 * tone.b);
  scene.add(paper(view === 'close' ? '#5a3210' : tone.clone().multiplyScalar(push)));

  /* physics */
  const world = new RAPIER.World({ x: 0, y: -240, z: 0 });
  world.timestep = 1 / 120;
  const fixed = (desc, at = [0, 0, 0], q) => { const b = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(...at).setRotation(q ?? { x: 0, y: 0, z: 0, w: 1 })); world.createCollider(desc.setFriction(0.95), b); };
  fixed(RAPIER.ColliderDesc.cuboid(120, 5, 120), [0, -5, 0]);
  for (const s of v.pouches) {
    const g = await pouch(p, s.back);
    g.position.set(...s.at);
    s.lie != null ? g.rotation.set(-Math.PI / 2, 0, s.lie) : (g.rotation.y = s.turn);
    scene.add(g); g.updateMatrixWorld(true);
    const m = g.children[0], a = m.geometry.attributes.position, pts = new Float32Array(a.count * 3), t = new THREE.Vector3();
    for (let i = 0; i < a.count; i++) t.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).toArray(pts, i * 3);
    fixed(RAPIER.ColliderDesc.convexHull(pts));
  }
  if (v.bowl) {
    const g = bowl(), m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: '#dccdb0', roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.5, side: THREE.DoubleSide }));
    m.position.set(v.bowl[0], 0, v.bowl[1]); m.castShadow = m.receiveShadow = true; scene.add(m);
    fixed(RAPIER.ColliderDesc.trimesh(new Float32Array(g.attributes.position.array), new Uint32Array(g.index.array)), [v.bowl[0], 0, v.bowl[1]]);
  }
  const list = mixes[id] ?? p.pieces, bodies = [];
  await Promise.all([...new Set(list)].map(model));
  const mean = list.reduce((x, k) => x + models[k].bulk, 0) / list.length, n = Math.min(900, HEAP / mean), small = mean < 6;
  if (v.bowl && small) { // crumbs only need to cover the top: the middle of the bowl is padded
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.3, 5.6, 2.6, 48), new THREE.MeshStandardMaterial({ color: '#7a4a1c', roughness: 1 }));
    pad.position.set(v.bowl[0], 3.4, v.bowl[1]); pad.receiveShadow = true; scene.add(pad);
    fixed(RAPIER.ColliderDesc.cylinder(1.3, 7.3), [v.bowl[0], 3.4, v.bowl[1]]);
  }
  for (const d of v.drops) {
    const count = Math.max(2, Math.round(n * d.share * (d.bowl ? (small ? 1.5 : 1.7) : 1)));
    for (let i = 0; i < count; i++) {
      const kind = list[Math.floor(rnd() * list.length)], a = rnd(0, 6.283), r = d.spread * Math.sqrt(rnd()) * (d.bowl ? 0.8 : 1), k = rnd(0.88, 1.1);
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + rnd(-0.7, 0.7), rnd(-0.6, 0.6), rnd(0, 6.283)));
      const desc = RAPIER.RigidBodyDesc.dynamic().setTranslation(d.at[0] + Math.cos(a) * r, 0, d.at[1] + Math.sin(a) * r).setRotation(q).setLinearDamping(0.6).setAngularDamping(1.6);
      bodies.push({ kind, k, desc, y: (d.bowl ? 9 : 3) + (i / count) * Math.min(90, count * 0.9) });
    }
  }
  for (const b of bodies) {
    b.desc.setTranslation(b.desc.translation.x, b.y, b.desc.translation.z);
    b.body = world.createRigidBody(b.desc);
    world.createCollider(RAPIER.ColliderDesc.convexHull(new Float32Array(models[b.kind].points.map((x) => x * b.k))).setFriction(0.9).setRestitution(0.02).setDensity(1), b.body);
  }
  for (let i = 0; i < 760; i++) world.step();
  const counts = {}, meshes = {}, M = new THREE.Matrix4(), col = new THREE.Color();
  for (const b of bodies) counts[b.kind] = (counts[b.kind] ?? 0) + 1;
  for (const [kind, c] of Object.entries(counts)) {
    const m = (meshes[kind] = new THREE.InstancedMesh(models[kind].geo, models[kind].mat, c));
    m.count = 0; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; scene.add(m);
  }
  for (const b of bodies) {
    const t = b.body.translation(), q = b.body.rotation(), m = meshes[b.kind];
    M.compose(new THREE.Vector3(t.x, t.y, t.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(b.k, b.k, b.k));
    m.setColorAt(m.count, col.set(models[b.kind].def.color).multiplyScalar(rnd(0.86, 1.06)));
    m.setMatrixAt(m.count++, M);
  }
  world.free();

  /* camera and light: many slightly different exposures, averaged into one, give soft shadows, contact shadow and lens blur */
  const cam = new THREE.PerspectiveCamera(24, 1, 5, 500), at = new THREE.Vector3(...v.look), from = new THREE.Vector3(...v.cam);
  const above = v.cam[1] > 60;
  if (above) cam.up.set(0, 0, -1);
  cam.fov = (2 * Math.atan(v.room / 2 / from.distanceTo(at)) * 180) / Math.PI;
  const light = new THREE.DirectionalLight('#fff', 1);
  light.castShadow = true;
  light.shadow.mapSize.set(2048, 2048); light.shadow.bias = -0.0006; light.shadow.normalBias = 0.05;
  Object.assign(light.shadow.camera, { left: -34, right: 34, top: 34, bottom: -34, near: 1, far: 260 });
  scene.add(light, light.target, new THREE.HemisphereLight('#fff6e6', tone.clone().lerp(new THREE.Color('#fff'), 0.3), 0.22));
  light.target.position.set(0, 6, 2);
  renderer.setPixelRatio(1); renderer.setSize(size, size);
  const opts = { type: THREE.FloatType, depthBuffer: true }, one = new THREE.WebGLRenderTarget(size, size, opts), sum = new THREE.WebGLRenderTarget(size, size, { ...opts, depthBuffer: false });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), stage = new THREE.Scene(); stage.add(quad);
  const add = new THREE.ShaderMaterial({ uniforms: { t: { value: one.texture }, k: { value: 1 / samples } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}', blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, depthTest: false });
  renderer.autoClear = false;
  renderer.setRenderTarget(sum); renderer.setClearColor(0, 1); renderer.clear();
  const right = new THREE.Vector3(), up = new THREE.Vector3(), dir = new THREE.Vector3(), key = above ? new THREE.Vector3(-0.75, 0.8, -0.55).normalize() : new THREE.Vector3(-0.62, 0.72, 0.55).normalize();
  const side = new THREE.Vector3().crossVectors(key, new THREE.Vector3(0, 1, 0)).normalize(), rise = new THREE.Vector3().crossVectors(side, key);
  cam.position.copy(from); cam.lookAt(at); cam.updateMatrixWorld();
  right.setFromMatrixColumn(cam.matrixWorld, 0); up.setFromMatrixColumn(cam.matrixWorld, 1);
  for (let i = 0; i < samples; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3);
    if (i % 2) { // the softbox
      dir.copy(key).addScaledVector(side, (a - 0.5) * 0.62).addScaledVector(rise, (b - 0.5) * 0.62).normalize();
      light.color.set('#fff3e0'); light.intensity = 5.6;
    } else { // light bouncing round a white room
      const r = Math.sqrt(a), f = b * 6.2832;
      dir.set(Math.cos(f) * r, Math.sqrt(1 - a) + 0.12, Math.sin(f) * r).normalize();
      light.color.set('#f4f6ff'); light.intensity = 2.5;
    }
    light.position.copy(light.target.position).addScaledVector(dir, 120);
    const l = Math.sqrt(halton(i + 1, 5)) * 0.42, w = halton(i + 1, 7) * 6.2832;
    cam.position.copy(from).addScaledVector(right, Math.cos(w) * l).addScaledVector(up, Math.sin(w) * l);
    cam.lookAt(at);
    cam.setViewOffset(size, size, halton(i + 1, 11) - 0.5, halton(i + 1, 13) - 0.5, size, size);
    renderer.setRenderTarget(one); renderer.clear(); renderer.render(scene, cam);
    quad.material = add; renderer.setRenderTarget(sum); renderer.render(stage, flatCam);
    if (i % 24 === 23) await new Promise((r) => setTimeout(r));
  }
  quad.material = new THREE.ShaderMaterial({ uniforms: { t: { value: sum.texture } }, vertexShader: add.vertexShader, depthTest: false,
    fragmentShader: `uniform sampler2D t;varying vec2 u;void main(){vec3 c=texture2D(t,u).rgb*0.84;
      vec2 q=u-.5;c*=1.-.32*dot(q,q)*1.4;
      gl_FragColor=vec4(NeutralToneMapping(c),1.);
      #include <colorspace_fragment>
    }` });
  quad.material.fragmentShader = quad.material.fragmentShader.replace('void main', 'float toneMappingExposure=1.;vec3 NeutralToneMapping(vec3 color){float S=.8-.04,D=.15;float x=min(color.r,min(color.g,color.b));float o=x<.08?x-6.25*x*x:.04;color-=o;float p=max(color.r,max(color.g,color.b));if(p<S)return color;float d=1.-S;float n=1.-d*d/(p+d-S);color*=n/p;float g=1.-1./(D*(p-n)+1.);return mix(color,vec3(n),g);}void main').replace('float toneMappingExposure=1.;', '');
  renderer.setRenderTarget(null); renderer.clear(); renderer.render(stage, flatCam);
  if (renderer.getContext().isContextLost()) throw new Error('the graphics card dropped out');
  const url = renderer.domElement.toDataURL('image/png');
  one.dispose(); sum.dispose(); light.shadow.map?.dispose(); light.dispose();
  scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); });
  return url;
};
window.studioReady = true;
