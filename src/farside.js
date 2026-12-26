// What stands behind the open end of the court: a few rows of scenery for each venue, close enough and low enough to show above the far wall from
// the match camera (about 6 m of height in the first 30 m). Everything is drawn from simple shapes in one mesh, so it costs one draw call.
// Built in "far end" coordinates: x across, y up, d metres beyond the end of the ground-floor stand. view.js places one copy at each end and
// hides the one the camera is behind. Indoor venues get a hall wall instead of open country. All names and shapes are generic.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * One row per venue. `ground` is the colour beyond the wall (`water` paints it as water and floats boats on it), `trees` the near planting,
 * `back` what closes the view, `mark` the one landmark (`at` is its x), `fans` the colours most of the neutral crowd wears.
 */
export const FAR = {
  melbourne:   { ground: 0x2f7fb0, water: true, trees: 'round', back: 'towers', mark: 'arch', at: -9, fans: [0x2a7fb8, 0xf2f4f8, 0xffd23a] },
  paris:       { ground: 0xb4a888, trees: 'clipped', back: 'mansard', mark: 'irontower', at: 8, fans: [0xd9d2c0, 0x3c4452, 0xa86a5a] },
  london:      { ground: 0x5c8a4c, trees: 'round', back: 'terrace', mark: 'clock', at: -8, fans: [0xf4f2ea, 0x3d6a52, 0x6a4a8a] },
  newyork:     { ground: 0x35607f, water: true, trees: 'round', back: 'towers', mark: 'bridge', at: 0, fans: [0x2f4a78, 0xf2f2f2, 0x8a93a0] },
  palmsprings: { ground: 0xd8b77a, trees: 'palm', back: 'peaks', mark: 'turbines', at: 10, fans: [0xf4e8d0, 0xe8873a, 0x5fb0b8] },
  montecarlo:  { ground: 0x2f7fb0, water: true, trees: 'cypress', back: 'villas', mark: 'yachts', at: 0, fans: [0xf6f2e6, 0x2f5d86, 0xc9302a] },
  tokyo:       { indoor: true, mark: 'lanterns', at: 0, fans: [0xf6f2f6, 0xb23a5a, 0x22262e] },
  leipzig:     { ground: 0x6a8a52, trees: 'pine', back: 'gables', mark: 'monument', at: 9, fans: [0xf4f2e6, 0x2d5a3e, 0x8a93a0] },
  miami:       { ground: 0xe0cd9c, trees: 'palm', back: 'deco', mark: 'huts', at: -8, fans: [0xfafcfc, 0xf0906a, 0x3fc0c0] },
  madrid:      { ground: 0xb8a078, trees: 'clipped', back: 'mansard', mark: 'gate', at: 0, fans: [0xc0392b, 0xf2c94a, 0xf6ecd8] },
  rome:        { ground: 0xbfa878, trees: 'stonepine', back: 'ochre', mark: 'dome', at: -9, fans: [0xf2efe4, 0x2f5a44, 0xd9895a] },
  dubai:       { ground: 0xd8bc80, trees: 'palm', back: 'towers', mark: 'sail', at: 9, fans: [0xf8f2e4, 0xc9a45a, 0x2a2440] },
  shanghai:    { ground: 0x3a6078, water: true, trees: 'round', back: 'towers', mark: 'pearl', at: -8, fans: [0xf6f2fa, 0x9a4a9a, 0xc0392b] },
  moscow:      { indoor: true, mark: 'onions', at: 0, fans: [0xf4f6fa, 0x8a2a34, 0x3c4452] },
  barcelona:   { ground: 0xc4a878, trees: 'palm', back: 'ochre', mark: 'spires', at: 8, fans: [0xf8f2e0, 0x1f5a90, 0xc9302a] },
  buenosaires: { ground: 0x6a8a52, trees: 'jacaranda', back: 'mansard', mark: 'obelisk', at: -7, fans: [0x6aa8d8, 0xf6fbff, 0x8a93a0] },
  montreal:    { ground: 0x35709a, water: true, trees: 'maple', back: 'towers', mark: 'hillcross', at: 10, fans: [0xfaf2ee, 0x8a2a36, 0x2f4a78] },
  beijing:     { ground: 0x8a7a6c, trees: 'round', back: 'redwall', mark: 'pagoda', at: 8, fans: [0x9a2a22, 0xf2c94a, 0xfaf0da] },
  belgrade:    { ground: 0x3f7090, water: true, trees: 'pine', back: 'fortress', mark: 'keep', at: -9, fans: [0xf4f6fa, 0xb83a3a, 0x2a4a78] },
  rio:         { ground: 0x2f8aa8, water: true, trees: 'palm', back: 'deco', mark: 'peak', at: 9, fans: [0xf0cc3a, 0x1f8a4a, 0xfcf8e8] },
};

/** The camera sees about this much height where the landmarks stand: a taller one is squashed to fit rather than cut off. */
export const MARK_TOP = 6.2;
const squash = (parts) => {
  let top = 0; for (const g of parts) { g.computeBoundingBox(); top = Math.max(top, g.boundingBox.max.y); }
  if (top > MARK_TOP) for (const g of parts) g.scale(1, MARK_TOP / top, 1);
};

/** The landmarks' names, for the test that every venue has one that is drawn. */
export const MARKS = {};

const paint = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo, n = g.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3);
  if (g !== geo) geo.dispose();
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
};

/** A small drawing kit: every call adds one painted shape at (x, y, d). */
function kit(rnd) {
  const parts = [];
  const put = (geo, color, x, y, d) => { parts.push(paint(geo, color).translate(x, y, -d)); };
  const R = (a, b) => a + rnd() * (b - a), pick = (list) => list[(rnd() * list.length) | 0];
  const box = (w, h, depth, c, x, y, d) => put(new THREE.BoxGeometry(w, h, depth), c, x, y, d);
  const cyl = (rt, rb, h, c, x, y, d, seg = 8) => put(new THREE.CylinderGeometry(rt, rb, h, seg), c, x, y, d);
  const cone = (r, h, c, x, y, d, seg = 8, turn = 0) => put(new THREE.ConeGeometry(r, h, seg).rotateY(turn), c, x, y, d);
  const ball = (r, c, x, y, d, sy = 1, sx = 1) => put(new THREE.SphereGeometry(r, 9, 7).scale(sx, sy, sx), c, x, y, d);
  /** A straight beam from a to b, each [x, y, d]. */
  const beam = (a, b, r, c) => {
    const va = new THREE.Vector3(a[0], a[1], -a[2]), vb = new THREE.Vector3(b[0], b[1], -b[2]), along = vb.clone().sub(va), len = along.length();
    const g = new THREE.CylinderGeometry(r, r, len, 5).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), along.normalize()));
    put(g, c, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  };
  return { parts, rnd, R, pick, put, box, cyl, cone, ball, beam };
}

const TREES = {
  palm: (k, x, d) => { const h = k.R(2.6, 4.2); k.cyl(0.1, 0.18, h, 0x8a6a48, x, h / 2, d, 6); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.beam([x, h, d], [x + Math.cos(a) * 1.5, h - 0.45, d + Math.sin(a) * 1.5], 0.13, i % 2 ? 0x3f8a3a : 0x4f9a42); } k.ball(0.28, 0x35752f, x, h, d); },
  round: (k, x, d) => { const r = k.R(0.9, 1.5), c = k.pick([0x3e6a38, 0x4a7a40, 0x35602f]); k.cyl(0.12, 0.16, 1.2, 0x6a5038, x, 0.6, d, 5); k.ball(r, c, x, 1.1 + r * 0.8, d); k.ball(r * 0.65, c, x + r * 0.7, 1 + r * 0.55, d); },
  clipped: (k, x, d) => { k.cyl(0.1, 0.1, 1.4, 0x6a5038, x, 0.7, d, 5); k.box(1.9, 1.6, 1.6, k.pick([0x3f6a34, 0x4a7a3a]), x, 2.1, d); },
  cypress: (k, x, d) => { const h = k.R(2.6, 4.4); k.ball(0.45, k.pick([0x1f4a30, 0x2a5a36]), x, h / 2, d, h / 0.9); },
  pine: (k, x, d) => { const h = k.R(2.6, 4.4), c = k.pick([0x2a5a30, 0x366a38, 0x23502c]); k.cone(1.2, h * 0.7, c, x, h * 0.5, d, 7); k.cone(0.85, h * 0.55, c, x, h * 0.78, d, 7); },
  stonepine: (k, x, d) => { const h = k.R(2.8, 4.2); k.cyl(0.14, 0.2, h, 0x7a5a40, x, h / 2, d, 6); k.ball(1.7, k.pick([0x2f5a32, 0x3a6a38]), x, h + 0.2, d, 0.42); },
  maple: (k, x, d) => { const r = k.R(0.9, 1.4); k.cyl(0.12, 0.16, 1.2, 0x6a5038, x, 0.6, d, 5); k.ball(r, k.pick([0xc0502a, 0xd8842a, 0x4a7a40, 0x9a3a2a]), x, 1.1 + r * 0.8, d); },
  jacaranda: (k, x, d) => { const r = k.R(0.9, 1.4); k.cyl(0.12, 0.16, 1.3, 0x6a5038, x, 0.65, d, 5); k.ball(r, k.pick([0x8a6ac0, 0x9a7ad0, 0x4a7a40]), x, 1.2 + r * 0.75, d, 0.8); },
};

const windows = (k, x, d, w, h, c) => { for (let y = 0.8; y < h - 0.4; y += 0.9) k.box(w * 0.8, 0.32, 0.1, c, x, y, d - 0.05); };
const gable = (k, w, c, x, y, d, h = 1.2) => k.put(new THREE.CylinderGeometry(1, 1, w, 3).rotateZ(Math.PI / 2).scale(1, h / 1.5, 1), c, x, y + h / 3, d);
/** A row of buildings or land closing the view, from about 24 m out. */
const BACKS = {
  towers: (k) => { for (let x = -34; x <= 34; x += k.R(3.2, 4.6)) { const w = k.R(2.2, 3.4), h = k.R(3, 7.5), d = k.R(30, 40), c = k.pick([0x8a9aac, 0xc8d0d8, 0x607890, 0x9a8a7c]); k.box(w, h, 2.5, c, x, h / 2, d); windows(k, x, d - 1.25, w, h, 0x2c3a4c); } },
  mansard: (k) => { for (let x = -34; x <= 34; x += 5.2) { const h = k.R(2.8, 3.8), d = k.R(28, 33), c = k.pick([0xe0d4bc, 0xd4c4a4, 0xe8dcc8]); k.box(5, h, 3, c, x, h / 2, d); windows(k, x, d - 1.5, 5, h, 0x5a6472); k.box(5, 0.9, 2.4, 0x59636f, x, h + 0.45, d); } },
  terrace: (k) => { for (let x = -34; x <= 34; x += 4.1) { const h = k.R(2.4, 3.2), d = k.R(27, 31), c = k.pick([0xa85a44, 0xb86a50, 0xd8d0c0]); k.box(4, h, 3, c, x, h / 2, d); windows(k, x, d - 1.5, 4, h, 0xf0ece0); gable(k, 4, 0x4a4e58, x, h, d); k.box(0.5, 0.9, 0.5, 0x8a4a3a, x + 1.3, h + 1, d); } },
  gables: (k) => { for (let x = -34; x <= 34; x += 5) { const h = k.R(2, 3), d = k.R(26, 34), c = k.pick([0xe8e0cc, 0xd8b890, 0xc8ccc0]); k.box(3.6, h, 3, c, x, h / 2, d); windows(k, x, d - 1.5, 3.6, h, 0x5a6472); gable(k, 3.8, 0xa0503c, x, h, d, 1.6); } },
  deco: (k) => { for (let x = -34; x <= 34; x += 4.8) { const h = k.R(2.6, 4.8), d = k.R(32, 40), c = k.pick([0xf4d8c8, 0xc8e8e4, 0xf6ecc0, 0xf0f0f4]); k.box(4, h, 3, c, x, h / 2, d); windows(k, x, d - 1.5, 4, h, 0x4a7a90); k.box(0.7, 0.8, 0.7, c, x, h + 0.4, d); } },
  ochre: (k) => { for (let x = -34; x <= 34; x += 4.4) { const h = k.R(2.4, 4), d = k.R(28, 36), c = k.pick([0xd8a060, 0xc87850, 0xe0b878, 0xb86848]); k.box(4.2, h, 3, c, x, h / 2, d); windows(k, x, d - 1.5, 4.2, h, 0x5a3c30); gable(k, 4.3, 0xa85a38, x, h, d, 0.8); } },
  villas: (k) => { for (let i = 0; i < 9; i++) k.ball(k.R(7, 11), k.pick([0x4a6a3a, 0x58783f]), -36 + i * 9, -1, k.R(46, 52), 0.6); for (let i = 0; i < 26; i++) { const x = k.R(-32, 32), y = k.R(0.6, 3.8), d = k.R(36, 39); k.box(1.8, 1.3, 1.2, k.pick([0xf4e8d8, 0xe8c0a0, 0xf6f4ee]), x, y, d); gable(k, 1.9, 0xb8603c, x, y + 0.65, d, 0.6); } },
  peaks: (k) => { for (let i = 0; i < 9; i++) { const h = k.R(4, 7.5); k.cone(k.R(6, 9), h, k.pick([0x8a6a58, 0x9a7860, 0x6a5a58]), -36 + i * 9 + k.R(-2, 2), h / 2 - 0.3, k.R(42, 50), 7); } },
  redwall: (k) => { k.box(72, 2.4, 1, 0x9a3428, 0, 1.2, 26); k.box(72.4, 0.35, 1.5, 0xd8a838, 0, 2.55, 26); for (let x = -32; x <= 32; x += 8) { k.box(3.4, 1.4, 1.6, 0x8a2a20, x, 3.4, 30); k.cone(3, 1.2, 0x3a5a4a, x, 4.7, 30, 4, Math.PI / 4); } },
  fortress: (k) => { k.box(72, 2.8, 2, 0xb0a48c, 0, 1.4, 30); for (let x = -35; x <= 35; x += 2.4) k.box(1.2, 0.7, 2, 0xb0a48c, x, 3.15, 30); for (const x of [-24, 4, 22]) { k.cyl(2.4, 2.8, 4.6, 0xa09478, x, 2.3, 30, 9); k.cone(2.9, 1.8, 0x7a4438, x, 5.5, 30, 9); } },
};

const MARK = {
  arch: (k, x) => { let p = null; for (let i = 0; i <= 12; i++) { const t = i / 12, q = [x - 7 + 14 * t, 0.6 + Math.sin(t * Math.PI) * 5, 20]; if (p) k.beam(p, q, 0.22, 0xf4f6f8); if (i % 2 === 0) k.beam([q[0], 0.9, 20], q, 0.05, 0xd8dee4); p = q; } k.box(17, 0.3, 1.6, 0xc8ced4, x, 0.9, 20); },
  irontower: (k, x) => { const c = 0x6a5440; for (const s of [-1, 1]) for (const e of [-1, 1]) { k.beam([x + s * 2.8, 0, 22 + e], [x + s * 1.1, 3, 22 + e * 0.5], 0.22, c); k.beam([x + s * 1.1, 3, 22 + e * 0.5], [x, 7.6, 22], 0.14, c); } k.box(3.6, 0.3, 2.4, c, x, 2.2, 22); k.box(1.9, 0.25, 1.4, c, x, 4.2, 22); k.beam([x, 7.4, 22], [x, 8.8, 22], 0.07, c); },
  clock: (k, x) => { k.box(1.9, 5.4, 1.9, 0xc8a86a, x, 2.7, 21); k.box(2.3, 1.7, 2.3, 0xb89458, x, 6, 21); k.put(new THREE.CircleGeometry(0.66, 16), 0xf8f6ee, x, 6, 19.8); k.box(0.09, 0.5, 0.05, 0x20242a, x, 6.2, 19.75); k.box(0.4, 0.09, 0.05, 0x20242a, x + 0.17, 6, 19.75); k.cone(1.7, 2, 0x4a5a58, x, 7.85, 21, 4, Math.PI / 4); },
  bridge: (k) => { const c = 0x8a5a48; k.box(46, 0.35, 1.4, 0x4c5058, 0, 1.5, 22); for (const x of [-10, 10]) { for (const s of [-0.7, 0.7]) k.box(0.7, 6.4, 0.6, c, x + s, 3.2, 22); for (const y of [4.2, 6.2]) k.box(2, 0.45, 0.6, c, x, y, 22); }
    for (const [a, b, sag] of [[-23, -10, 0.6], [-10, 10, 3.6], [10, 23, 0.6]]) { let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8, x = a + (b - a) * t, ya = a === -23 ? 1.7 : 6.3, yb = b === 23 ? 1.7 : 6.3, y = ya + (yb - ya) * t - Math.sin(t * Math.PI) * sag, q = [x, y, 22]; if (p) k.beam(p, q, 0.08, 0xd8d0c8); k.beam([x, 1.6, 22], q, 0.025, 0xd8d0c8); p = q; } } },
  turbines: (k, x) => { for (const [dx, d, h] of [[-4, 30, 5.6], [0, 26, 6.4], [4.5, 33, 5]]) { k.cyl(0.1, 0.22, h, 0xf4f6f8, x + dx, h / 2, d, 6); k.ball(0.25, 0xe8ecf0, x + dx, h, d - 0.2); for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2 + dx; k.beam([x + dx, h, d - 0.25], [x + dx + Math.cos(a) * 2.2, h + Math.sin(a) * 2.2, d - 0.25], 0.09, 0xffffff); } } },
  yachts: (k) => { for (let i = 0; i < 9; i++) { const x = -26 + i * 6.4 + k.R(-1.5, 1.5), d = k.R(12, 24), s = k.R(0.8, 1.25); k.box(3.6 * s, 0.6 * s, 1.2, 0xf6f8fa, x, 0.35 * s, d); k.box(1.6 * s, 0.45 * s, 0.9, 0xf0f2f4, x - 0.3, 0.85 * s, d); k.cyl(0.04, 0.05, 3.4 * s, 0xd8dce0, x + 0.4, 2.2 * s, d, 5); if (i % 2) k.cone(0.9 * s, 2.6 * s, 0xffffff, x + 1.05 * s, 2.3 * s, d, 3); } },
  monument: (k, x) => { k.box(5, 1.6, 3, 0x9a8a78, x, 0.8, 22); k.box(3.4, 2.6, 2.4, 0x8a7a6a, x, 2.9, 22); k.box(2.4, 1.6, 1.8, 0x9a8a78, x, 5, 22); k.ball(1.1, 0x7a6a5c, x, 5.9, 22, 0.7); for (const s of [-0.9, 0, 0.9]) k.box(0.4, 1.8, 0.2, 0x4a4038, x + s, 2.9, 20.75); },
  huts: (k, x) => { for (const [dx, c, roof] of [[-7, 0x3fc0c0, 0xf0906a], [0, 0xf6e27a, 0x3f8ad0], [8, 0xf090b0, 0xffffff]]) { for (const s of [-0.8, 0.8]) k.beam([x + dx + s, 0, 14], [x + dx + s * 0.7, 1.5, 14], 0.08, 0xf4f0e4); k.box(2.3, 1.5, 1.8, c, x + dx, 2.25, 14); k.cone(1.9, 0.9, roof, x + dx, 3.45, 14, 4, Math.PI / 4); k.box(0.6, 0.9, 0.05, 0x6a4a38, x + dx, 2, 13.08); } },
  gate: (k, x) => { const c = 0xe0d8c4; for (const s of [-4.2, -1.6, 1.6, 4.2]) k.box(1, 3.6, 1.4, c, x + s, 1.8, 19); k.box(10, 1.1, 1.6, c, x, 4.15, 19); k.box(4.4, 0.9, 1.4, c, x, 5.15, 19); k.box(10.4, 0.2, 1.9, 0xc8bea8, x, 4.75, 19); for (const s of [-1.4, 0, 1.4]) k.ball(0.35, 0xc8bea8, x + s, 5.95, 19, 1.3); },
  dome: (k, x) => { k.box(8, 2.6, 4, 0xd8c8a8, x, 1.3, 24); k.cyl(2.7, 2.8, 1.6, 0xe0d4b8, x, 3.4, 24, 16); k.put(new THREE.SphereGeometry(2.7, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x8aa0a8, x, 4.2, 24); k.cyl(0.45, 0.5, 0.9, 0xe0d4b8, x, 7.3, 24); k.cone(0.55, 0.9, 0x8aa0a8, x, 8.2, 24); for (let i = -3; i <= 3; i++) k.cyl(0.18, 0.2, 2.4, 0xf0e8d4, x + i * 1.1, 1.2, 21.8); },
  sail: (k, x) => { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 8.6); s.quadraticCurveTo(4.6, 5.4, 3.4, 0); k.put(new THREE.ExtrudeGeometry(s, { depth: 0.8, bevelEnabled: false, curveSegments: 10 }), 0xf4f6fa, x - 1.6, 0, 27); k.beam([x - 1.7, 0, 26], [x - 1.7, 9.6, 26], 0.18, 0xc8d0da); for (let y = 1.2; y < 6.5; y += 1.1) k.box(2.8, 0.14, 0.1, 0x6a90b8, x - 0.05, y, 26.1); },
  pearl: (k, x) => { for (const s of [-1.4, 1.4]) k.beam([x + s * 1.5, 0, 24], [x + s * 0.3, 2.4, 24], 0.25, 0xc8c4d0); k.ball(1.5, 0xc0508a, x, 3, 24); k.cyl(0.3, 0.35, 3, 0xd8d4e0, x, 5.4, 24); k.ball(0.85, 0xc0508a, x, 7, 24); k.beam([x, 7.6, 24], [x, 9.2, 24], 0.08, 0xd8d4e0); },
  spires: (k, x) => { k.box(6.4, 2.6, 3, 0xc8a878, x, 1.3, 23); for (const [dx, h] of [[-2.4, 6], [-0.8, 7.8], [0.8, 7.4], [2.4, 5.6]]) { k.cone(0.75, h, 0xc09868, x + dx, h / 2 + 1, 23, 8); k.ball(0.22, 0xf0c848, x + dx, h + 1.1, 23); } k.put(new THREE.CircleGeometry(0.6, 14), 0x6a4a78, x, 2, 21.45); },
  obelisk: (k, x) => { k.box(2.4, 0.5, 2.4, 0xb8b4ac, x, 0.25, 18); k.cyl(0.42, 0.75, 7, 0xf0eee8, x, 4, 18, 4); k.cone(0.6, 1, 0xf0eee8, x, 8, 18, 4); },
  hillcross: (k, x) => { k.ball(10, 0x4a6a3a, x, -3, 40, 0.75); for (let i = 0; i < 30; i++) { const dx = k.R(-7, 7); k.ball(k.R(0.5, 0.9), k.pick([0xc0502a, 0x3a5a30, 0xd8842a]), x + dx, Math.max(0.4, 4.2 - dx * dx * 0.07), 31); } k.box(0.35, 3, 0.35, 0xf6f4ec, x, 5.6, 31); k.box(1.7, 0.35, 0.35, 0xf6f4ec, x, 6.3, 31); },
  pagoda: (k, x) => { k.box(6, 1, 4, 0xd8d0c0, x, 0.5, 19); for (let i = 0; i < 3; i++) { const w = 3.8 - i * 0.9, y = 1 + i * 2; k.box(w * 0.75, 1.2, w * 0.75, 0xa83024, x, y + 0.6, 19); k.cone(w * 0.92, 0.95, 0x2f6a5a, x, y + 1.65, 19, 4, Math.PI / 4); k.box(w * 1.3, 0.14, w * 1.3, 0xd8a838, x, y + 1.2, 19); } k.ball(0.3, 0xf0c848, x, 7.3, 19); },
  keep: (k, x) => { k.cyl(2, 2.4, 6, 0xb8ac94, x, 3, 22, 10); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; k.box(0.55, 0.7, 0.55, 0xb8ac94, x + Math.cos(a) * 1.75, 6.35, 22 + Math.sin(a) * 1.75); } k.box(0.6, 1, 0.2, 0x3a2c28, x, 3.6, 19.8); k.beam([x, 6, 22], [x, 8.6, 22], 0.07, 0x4a4440); k.box(1.2, 0.7, 0.06, 0xb83a3a, x + 0.65, 8.2, 22); },
  peak: (k, x) => { k.ball(3.2, 0x5a6458, x + 2, -0.3, 24, 1.6); k.ball(2.8, 0x4a6a3a, x - 2.5, -0.8, 23, 0.9); k.ball(5, 0x2f5230, x - 14, -1.5, 22, 0.85); k.box(0.8, 2.8, 0.7, 0xfff6c8, x - 14, 4.2, 20); k.box(3.2, 0.6, 0.7, 0xfff6c8, x - 14, 4.9, 20); k.ball(0.5, 0xfff6c8, x - 14, 6, 20); },
  // indoor hall pieces
  lanterns: (k) => { for (let x = -20; x <= 20; x += 2.5) { k.ball(0.55, (x / 2.5) % 2 ? 0xe8e0d0 : 0xd8402a, x, 4.4 + Math.sin(x) * 0.15, 6.4, 1.2); k.box(0.5, 0.12, 0.5, 0x20242a, x, 5.1, 6.4); } k.box(44, 0.08, 0.08, 0x20242a, 0, 5.3, 6.4); },
  onions: (k) => { for (let i = -3; i <= 3; i++) { const x = i * 5.6, c = [0xd8a838, 0x2f6a8a, 0xa83030, 0x3a8a5a][(i + 7) % 4], big = i === 0 ? 1.25 : 1; k.box(2.6, 4.6, 0.15, 0x3a1c28, x, 2.6, 6.6); k.cyl(0.55 * big, 0.55 * big, 1.3, 0xe8dcc4, x, 2.4, 6.4); k.ball(0.85 * big, c, x, 3.6, 6.4, 1.1); k.cone(0.5 * big, 0.9, c, x, 4.65, 6.4); } },
};
Object.assign(MARKS, MARK);

/** The hall wall of an indoor venue: panels, a row of lit suites and banners in the venue's colours. */
function hall(k, look) {
  k.box(56, 6.8, 0.6, 0x1a2030, 0, 3.4, 8);
  for (let x = -26; x <= 26; x += 3.25) { k.box(2.6, 1.1, 0.2, 0xffe2a8, x, 1.7, 7.6); k.box(0.3, 6.8, 0.3, 0x2a3450, x + 1.62, 3.4, 7.55); }
  k.box(56, 0.25, 0.5, look.trim, 0, 2.6, 7.4); k.box(56, 0.2, 0.5, look.trim, 0, 6.8, 7.4);
  for (let x = -24.4; x <= 24.4; x += 9.75) k.box(1.6, 3, 0.15, look.board, x, 4.6, 7.3);
}

/** Lambert with the painted colours, plus some of its own light after dark: the floodlights point at the court, not out here. */
function material(lights) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (!(lights > 0)) return mat;
  const glow = (0.75 * lights).toFixed(3);
  mat.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * ${glow};`); };
  mat.customProgramCacheKey = () => 'farside:' + glow;
  return mat;
}

/**
 * The scenery for one end. `look` is the venue's painted colours. Returns a mesh whose local +z looks back at the court: put it at z = -(end of
 * the stand) for the far end, or turned half round for the other.
 */
export function buildFarSide(venue, look, rnd) {
  const spec = FAR[venue.id] || FAR.melbourne, k = kit(rnd);
  if (spec.indoor) { hall(k, look); MARK[spec.mark](k, spec.at); }
  else {
    k.box(84, 0.06, 40, spec.ground, 0, 0.02, 22);
    if (spec.water) { k.box(84, 0.5, 3, 0xc8bea4, 0, 0.25, 3); for (let i = 0; i < 40; i++) k.box(k.R(0.8, 2.6), 0.02, 0.12, 0xbcd8e8, k.R(-36, 36), 0.07, k.R(5, 26)); }
    else k.box(84, 0.5, 0.8, 0x4a6a38, 0, 0.3, 2.6);                                          // a clipped hedge along the back of the court
    // two loose rows of planting, with a gap left in front of the landmark
    for (const [d0, step] of [[4, 3.1], [10, 4.7]]) for (let x = -31; x <= 31; x += step) {
      const px = x + k.R(-0.9, 0.9);
      if (spec.water && d0 > 5) continue;                                                     // open water beyond the quay
      if (Math.abs(px - spec.at) < 4) continue;
      TREES[spec.trees](k, px, d0 + k.R(-1, 1.5));
    }
    BACKS[spec.back](k);
    const from = k.parts.length; MARK[spec.mark](k, spec.at); squash(k.parts.slice(from));
  }
  // flags along the back wall in the venue's colours
  for (let x = -22; x <= 22; x += 5.5) { k.cyl(0.045, 0.06, 4.2, 0xd8dce0, x, 2.1, 1.2, 5); k.box(1.15, 0.7, 0.04, (x / 5.5) % 2 ? look.trim : look.board, x + 0.6, 3.75, 1.2); }
  const geo = mergeGeometries(k.parts); k.parts.forEach((g) => g.dispose());
  const mesh = new THREE.Mesh(geo, material(look.lights));
  mesh.name = 'farside';
  return mesh;
}
