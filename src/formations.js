// How each snack arranges itself around its pouch in 3D. The pouch stands in the middle,
// about 0.44 wide and 0.68 tall each way from the centre (in units of the formation's radius).
// place() sets position and rotation for piece it.n of it.N, and returns its scale.
const TAU = Math.PI * 2;
const step = (x, a, b) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };
// Shrinks pieces that would pass in front of the label.
const clearLabel = ({ x, y, z }) => 1 - step(z, 0.1, 0.35) * (1 - step(Math.abs(x), 0.4, 0.62)) * (1 - step(Math.abs(y), 0.7, 0.9));

export const formations = {
  // A loose swirl circling the pouch.
  swirl: { count: 52, lite: 36, place(o, { a, r, h, k, rot, spin: s }, time, spin) {
    const at = a + time * (0.2 + r * 0.16) + spin, R = 0.66 + r * 0.46;
    o.position.set(Math.cos(at) * R, h * 0.94 + Math.sin(at + k * 3) * 0.08, Math.sin(at) * R);
    o.rotation.set(rot[0] + s[0] * time * 0.6, rot[1] + s[1] * time * 0.6, rot[2] + s[2] * time * 0.4);
    return (0.75 + k * 0.45) * clearLabel(o.position);
  } },

  // Two flower-like rings turning against each other behind the pouch.
  mandala: { count: 24, lite: 24, place(o, { n }, time, spin) {
    const inner = n < 10, a = inner ? (n / 10) * TAU - time * 0.2 - spin : ((n - 10) / 14) * TAU + time * 0.14 + spin;
    const r = inner ? 0.74 : 1.08;
    o.position.set(Math.cos(a) * r, Math.sin(a) * r, (inner ? -0.45 : -0.3) + 0.05 * Math.sin(time * 1.6 + n * 2));
    o.rotation.z = a - Math.PI / 2;
    o.rotation.x = 0.25 * Math.sin(time * 1.2 + n);
    return inner ? 0.85 : 1;
  } },

  // Columns of discs either side, flipping over in a travelling wave.
  flip: { count: 14, lite: 14, place(o, { n }, time, spin) {
    const near = n < 8, side = n % 2 ? 1 : -1, row = near ? n >> 1 : (n - 8) >> 1;
    const x = side * (near ? 0.78 : 0.42), y = near ? 0.84 - row * 0.56 : [0.98, -0.98, 0.3][row];
    o.position.set(x, y + 0.03 * Math.sin(time + n), near ? 0.1 : -0.5);
    const wave = (((time * 0.16 - x * 0.12 + y * 0.1) % 1) + 1) % 1; // each disc turns once, then rests
    const f = Math.min(1, wave * 2.6);
    o.rotation.y = 0.3 * Math.sin(time * 0.7 + x) + f * f * (3 - 2 * f) * TAU + spin;
    o.rotation.x = -0.12;
    return 1;
  } },

  // Balls piled at the feet of the pouch, with one juggled on top.
  pile: { count: 10, lite: 10, place(o, { n, rot }, time, spin) {
    const [x, y, z] = [[-0.62, -0.76, 0.3], [0.62, -0.76, 0.3], [-1, -0.74, 0], [1, -0.74, 0], [-0.8, -0.42, 0.12], [0.8, -0.42, 0.12], [-0.3, -0.86, 0.55], [0.3, -0.86, 0.55], [0, -0.88, 0.62], [0, 0.88, 0]][n];
    const hop = n === 9 ? Math.abs(Math.sin(time * 2)) * 0.26 : Math.max(0, Math.sin(time * 1.4 - n)) ** 8 * 0.05;
    o.position.set(x, y + hop, z);
    o.rotation.set(rot[0] + (n === 9 ? time : 0), rot[1] + spin + time * 0.15, rot[2]);
    return n > 5 && n < 9 ? 0.62 : 1;
  } },

  // A spiral staircase winding round the pouch.
  helix: { count: 32, lite: 26, place(o, { n, N }, time, spin) {
    const strand = n % 2, k = (n - strand) / (N - 2), a = k * TAU * 1.25 + strand * Math.PI + time * 0.45 + spin;
    o.position.set(Math.cos(a) * 0.76, (k * 2 - 1) * 1.02, Math.sin(a) * 0.76);
    o.rotation.y = Math.PI / 2 - a;
    o.rotation.z = 0.5;
    return clearLabel(o.position);
  } },

  // A wobbling pile on each side, tilted so you can see the tops.
  tower: { count: 14, lite: 14, place(o, { n, spin: s }, time, spin) {
    const side = n % 2 ? 1 : -1, i = n >> 1, h = i / 6, sway = Math.sin(time * 0.9 - h * 1.5 + side) * 0.08 * h;
    o.position.set(side * 0.8 + sway + s[0] * 0.03, -0.88 + i * 0.2, 0.1 - i * 0.02);
    o.rotation.set(-1.02 + s[1] * 0.05, -sway * 1.2 + s[2] * 0.08, s[0] * 0.5 + 0.25 * Math.sin(time * 0.5 + i) + spin);
    return 1;
  } },

  // Pieces keep popping out of the top of the pouch and raining down its sides.
  pop: { count: 84, lite: 56, place(o, { a, r, k, n, N, rot, spin: s }, time, spin) {
    const f = (n / N + time * (0.12 + r * 0.05)) % 1, side = Math.cos(a * 3.7 + spin) < 0 ? -1 : 1;
    const x = side * (0.16 * k + f ** 0.8 * (0.62 + r * 0.55));
    o.position.set(x, 0.5 + f * (2.1 + k * 0.9) - f * f * (3.7 + k * 0.9), (Math.sin(a * 5) * 0.5) * f - 0.12 * (1 - f));
    o.rotation.set(rot[0] + s[0] * time * 1.4, rot[1] + s[1] * time * 1.4, rot[2] + s[2] * time);
    return Math.min(1, f * 7, (1 - f) * 8) * clearLabel(o.position);
  } },

  // A slowly turning planet of namkeen with the pouch inside.
  globe: { count: 110, lite: 76, place(o, { n, N, r, rot, spin: s }, time, spin) {
    const y = 1 - (2 * n + 1) / N, ring = Math.sqrt(1 - y * y), a = n * 2.39996 + time * 0.22 + spin;
    const R = (0.94 + r * 0.16) * (1 + 0.03 * Math.sin(time * 1.3));
    const x = Math.cos(a) * ring * R, z = Math.sin(a) * ring * R;
    o.position.set(x * 0.95 - y * R * 0.3, y * R * 0.95 + x * 0.3, z);
    o.rotation.set(rot[0] + s[0] * time * 0.5, rot[1] + s[1] * time * 0.5, rot[2]);
    return (0.85 + r * 0.3) * clearLabel(o.position);
  } },
};
