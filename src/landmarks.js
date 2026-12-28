// The landmarks of the twenty venues: simplified, invented versions drawn in code, with no names or logos. Each is a list of coloured parts that
// merge into two meshes (walls, lights), so a whole skyline of them costs two draw calls. Base at y = 0, centre at x = 0, the front faces +z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const TAU = Math.PI * 2;
const tmpC = new THREE.Color();

/** Collects parts. `wall(geo, colour)` is lit by the sun; `lamp(geo, colour)` is a window or lamp: dark glass by day, bright at night. */
export class Parts {
  constructor() { this.walls = []; this.lamps = []; this.m = new THREE.Matrix4(); this.haze = 0; this.lo = this.hi = 0; }
  _tag(geo, hex, haze, foot, top) {
    const g = geo.index ? geo.toNonIndexed() : geo; for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    const p = g.attributes.position, c = new Float32Array(p.count * 3); tmpC.setHex(hex);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i); if (x < this.lo) this.lo = x; if (x > this.hi) this.hi = x; }
    for (let i = 0; i < p.count; i++) { const k = foot + (1 - foot) * Math.min(1, Math.max(0, p.getY(i)) / top); c[i * 3] = tmpC.r * k; c[i * 3 + 1] = tmpC.g * k; c[i * 3 + 2] = tmpC.b * k; }   // a little darker at the foot
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setAttribute('aFar', new THREE.BufferAttribute(new Float32Array(p.count).fill(haze), 1)); g.applyMatrix4(this.m); return g;
  }
  wall(geo, hex) { this.walls.push(this._tag(geo, hex, this.haze, 0.84, 14)); return this; }
  /** Windows (six corners each): about a third are dark at night and the rest differ a little, so a tower does not light up as a grid. */
  panes(list, hex = 0xffd999) {
    const g = this._tag(mergeGeometries(list), hex, this.haze, 1, 1), c = g.attributes.color, s = this.lamps.length * 7.3;
    for (let i = 0; i < c.count; i += 6) { const v = Math.abs(Math.sin((i / 6 + 1) * 12.9898 + s) * 43758.5453) % 1, k = v < 0.36 ? 0.07 + v * 0.1 : 0.62 + 0.38 * v; for (let j = i; j < i + 6; j++) c.setXYZ(j, c.getX(j) * k, c.getY(j) * k, c.getZ(j) * k); }
    this.lamps.push(g); return this;
  }
  lamp(geo, hex = 0xffd999) { this.lamps.push(this._tag(geo, hex, this.haze, 1, 1)); return this; }
  box(w, h, d, x, y, z, c) { return this.wall(new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z), c); }
  cyl(rt, rb, h, x, y, z, c, n = 14) { return this.wall(new THREE.CylinderGeometry(rt, rb, h, n).translate(x, y + h / 2, z), c); }
  cone(r, h, x, y, z, c, n = 14) { return this.wall(new THREE.ConeGeometry(r, h, n).translate(x, y + h / 2, z), c); }
  pyramid(r, h, x, y, z, c) { return this.wall(new THREE.ConeGeometry(r, h, 4).rotateY(Math.PI / 4).translate(x, y + h / 2, z), c); }
  dome(r, x, y, z, c, sy = 1) { return this.wall(new THREE.SphereGeometry(r, 20, 10, 0, TAU, 0, Math.PI / 2).scale(1, sy, 1).translate(x, y, z), c); }
  rod(a, b, t, c, n = 5) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), d = vb.clone().sub(va), len = d.length();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return this.wall(new THREE.CylinderGeometry(t, t, len, n).applyQuaternion(q).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2), c);
  }
  /** Rows of windows on a front face at depth `z` (and on the back, for a shot from the far side). */
  windows(w, h, x, y, z, cols, rows, fw = 0.5, fh = 0.6, c) {
    const g = [];
    for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) g.push(new THREE.PlaneGeometry(w / cols * fw, h / rows * fh).translate(x - w / 2 + (i + 0.5) * w / cols, y + (r + 0.5) * h / rows, z));
    return this.panes(g, c);
  }
  /** Windows on all four sides of a square block of half-width `s`. */
  windows4(s, h, x, y, z, cols, rows, fw, fh, c) {
    const g = [];
    for (let k = 0; k < 4; k++) for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) g.push(new THREE.PlaneGeometry(2 * s / cols * fw, h / rows * fh).translate(-s + (i + 0.5) * 2 * s / cols, y + (r + 0.5) * h / rows, s + 0.12).rotateY(k * Math.PI / 2).translate(x, 0, z));
    return this.panes(g, c);
  }
  clock(r, x, y, z) { this.lamp(new THREE.CircleGeometry(r, 24).translate(x, y, z), 0xfff4d8); this.wall(new THREE.TorusGeometry(r, r * 0.09, 5, 28).translate(x, y, z), 0x3a3a34); return this.box(r * 0.12, r * 0.72, 0.1, x, y, z + 0.1, 0x24262a).box(r * 0.5, r * 0.12, 0.1, x + r * 0.25, y, z + 0.1, 0x24262a); }
}

/** A lattice tower: four curved legs, an arch between them, two decks and a mast, in one or two colours by height. */
function lattice(p, cols, H = 118) {
  const d = cols[1] || cols[0], half = (y) => 1.6 + 23 * Math.pow(1 - y / (H + 4), 2.1), S = 15; let c = cols[0];
    for (let i = 0; i < S; i++) {
      const y0 = i / S * H, y1 = (i + 1) / S * H, a = half(y0), b = half(y1), la = Math.max(0.6, a * 0.3), lb = Math.max(0.6, b * 0.3), t = 0.75 - i * 0.03; c = cols[(i >> 1) % cols.length];
      for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) {
        if (y0 < 74) for (const [ox, oz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.rod([sx * (a - ox * la), y0, sz * (a - oz * la)], [sx * (b - ox * lb), y1, sz * (b - oz * lb)], t, c, 4);
        else p.rod([sx * a, y0, sz * a], [sx * b, y1, sz * b], t + 0.1, c, 4);
      }
      for (let k = 0; k < 4; k++) {                            // cross bracing on each face: within a leg low down, right across higher up
        const R = (x, y, z) => (k % 2 ? [z, y, x] : [x, y, z]), s = k < 2 ? 1 : -1;
        if (y0 < 74) for (const q of [1, -1]) { p.rod(R(q * a, y0, s * a), R(q * (b - lb), y1, s * b), 0.3, d, 3); p.rod(R(q * (a - la), y0, s * a), R(q * b, y1, s * b), 0.3, d, 3); p.rod(R(q * b, y1, s * b), R(q * (b - lb), y1, s * b), 0.3, d, 3); }
        else { p.rod(R(a, y0, s * a), R(-b, y1, s * b), 0.28, d, 3); p.rod(R(-a, y0, s * a), R(b, y1, s * b), 0.28, d, 3); }
      }
    }
    for (const k of [0, 1]) for (const s of [1, -1]) { const g = new THREE.TorusGeometry(14, 0.8, 5, 20, Math.PI).scale(1, 0.95, 1).translate(0, 7, s * 18.5); if (k) g.rotateY(Math.PI / 2); p.wall(g, c); }
    for (const [y, w] of [[25, half(25) + 2.4], [52, half(52) + 1.8], [H - 6, 4.2]]) p.box(w * 2, 1.7, w * 2, 0, y, 0, d).box(w * 2 + 1, 0.5, w * 2 + 1, 0, y + 1.7, 0, c).windows4(w, 1.4, 0, y + 0.15, 0, Math.round(w), 1, 0.6, 0.7, 0xffc46a);
    p.box(3.4, 5, 3.4, 0, H - 4, 0, d).cone(1.6, 6, 0, H + 1, 0, cols[0], 8).rod([0, H + 6, 0], [0, H + 18, 0], 0.35, cols[0]);
    for (let i = 0; i < 26; i++) { const y = 4 + i * 4.3, a = half(y) + 0.5; for (const [sx, sz] of [[1, 1], [-1, 1]]) p.lamp(new THREE.OctahedronGeometry(0.42).translate(sx * a, y, sz * a), 0xffcf7a); }
  }
/** A granite dome with forest round its foot. */
function loaf(p, x, z, w, h, d, rock, green) {
  const g = new THREE.SphereGeometry(1, 26, 14, 0, TAU, 0, Math.PI / 2).toNonIndexed(), q = g.attributes.position;
  for (let i = 0; i < q.count; i++) { const a = q.getX(i), y = q.getY(i), b = q.getZ(i), k = 1 + 0.07 * Math.sin(a * 9 + y * 5) + 0.05 * Math.sin(b * 11 - y * 7); q.setXYZ(i, a * k * (0.72 + 0.28 * (1 - y)), y, b * k * (0.72 + 0.28 * (1 - y))); }
  p.wall(g.scale(w, h, d).translate(x, -1, z), rock); g.computeVertexNormals();
  for (let i = 0; i < 46; i++) { const a = i * 2.39996, y = 0.04 + 0.44 * ((i * 7) % 46) / 46 * (i % 5 ? 0.7 : 1.1), r = Math.sqrt(1 - y * y) * (0.72 + 0.28 * (1 - y)); if (Math.sin(a) < -0.3) continue; p.wall(new THREE.IcosahedronGeometry(h * 0.075 + i % 3, 0).scale(1.5, 0.9, 1.2).translate(x + Math.cos(a) * r * w, y * h, z + Math.sin(a) * r * d), i % 2 ? green : 0x4a7a40); }
}

const BUILD = {
  // ---- Paris
  'lattice-tower'(p) { lattice(p, [0x7a5c44], 118); p.box(60, 1, 60, 0, -0.6, 0, 0xc9bc98); },
  'white-basilica'(p) {                                        // on its green hill, houses up the slope
    const w = 0xf2ede0, g = new THREE.SphereGeometry(1, 26, 10, 0, TAU, 0, Math.PI / 2).scale(78, 44, 46); p.wall(g, 0x56743e);
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 0.42 + (i % 9) * 0.062, x = Math.cos(a) * r * 78, z = Math.abs(Math.sin(a)) * r * 46, y = 44 * Math.sqrt(Math.max(0, 1 - r * r)) - 2; p.box(6 + i % 4, 8 + i % 3 * 2, 6, x, y, z, [0xe8dcc0, 0xdccba8, 0xf0e6d0][i % 3]).pyramid(5.4, 3, x, y + 8 + i % 3 * 2, z, 0x66727e).windows(5, 6, x, y + 1, z + 3.1, 2, 2); }
    p.box(30, 13, 20, 0, 41, 0, w).box(12, 9, 5, 0, 41, 11, w); for (const x of [-4, 0, 4]) p.lamp(new THREE.CircleGeometry(1.5, 12, 0, Math.PI).translate(x, 46, 13.6)).lamp(new THREE.PlaneGeometry(3, 5).translate(x, 43.5, 13.6));
    p.cyl(7, 7, 9, 0, 54, 0, w, 18).dome(7.6, 0, 63, 0, w, 1.75).cyl(1.6, 1.8, 4, 0, 76, 0, w, 8).dome(1.8, 0, 80, 0, w, 1.6);
    for (const x of [-11, 11]) p.cyl(3.4, 3.4, 6, x, 54, 5, w, 12).dome(3.7, x, 60, 5, w, 1.7).cyl(0.6, 0.7, 2, x, 66, 5, w, 6);
    p.box(5, 34, 5, 0, 41, -16, w).pyramid(4, 7, 0, 75, -16, w);
  },
  'triumphal-arch'(p) {
    const s = 0xe0d2b0, d = 0xb8a884;
    for (const x of [-14, 14]) p.box(15, 27, 18, x, 0, 0, s).box(9, 12, 1, x, 7, 9.2, d);
    p.box(43, 5, 18, 0, 27, 0, s).box(46, 2, 20, 0, 32, 0, d).box(42, 8, 17, 0, 34, 0, s).box(45, 1.6, 19, 0, 42, 0, d);
    p.wall(new THREE.TorusGeometry(6.6, 1.3, 6, 20, Math.PI).translate(0, 20.6, 9), d); for (let i = -7; i <= 7; i++) p.box(1.5, 3.4, 0.4, i * 2.7, 36, 8.7, d);
    p.lamp(new THREE.PlaneGeometry(12, 20).translate(0, 10, -6), 0xffc978);
  },
  // ---- London
  'clock-palace'(p) {
    const s = 0xc4a876, d = 0x9c8458, r = 0x5a6a5c;
    p.box(12, 66, 12, 0, 0, 0, s); for (const [x, z] of [[-6, 6], [6, 6], [-6, -6], [6, -6]]) p.box(1.8, 86, 1.8, x, 0, z, d).pyramid(1.5, 5, x, 86, z, r);
    for (let y = 8; y < 64; y += 9) p.box(12.8, 0.9, 12.8, 0, y, 0, d); p.windows4(5, 52, 0, 9, 0, 4, 12, 0.4, 0.6, 0xffd070);
    p.box(13.6, 15, 13.6, 0, 66, 0, s).box(14.8, 1.4, 14.8, 0, 81, 0, d); for (let k = 0; k < 4; k++) { const q = new Parts(); q.clock(5, 0, 73.5, 7.1); for (const g of [...q.walls]) { g.rotateY(k * Math.PI / 2); p.walls.push(p._far(g)); } for (const g of [...q.lamps]) { g.rotateY(k * Math.PI / 2); p.lamps.push(p._far(g)); } }
    p.pyramid(9.6, 9, 0, 82.4, 0, r).box(6.6, 5, 6.6, 0, 89, 0, s).windows4(3.3, 4, 0, 89.5, 0, 3, 1, 0.6, 0.8, 0xffe08a).pyramid(5.4, 14, 0, 94, 0, r).rod([0, 107, 0], [0, 114, 0], 0.35, 0xd8b04a);
    p.box(86, 19, 17, 52, 0, -2, s); for (let i = 0; i < 11; i++) p.box(1.8, 25, 1.8, 13 + i * 7.8, 0, 7, d).pyramid(1.5, 4.4, 13 + i * 7.8, 25, 7, d); p.windows(76, 15, 52, 2, 6.7, 22, 3, 0.45, 0.7, 0xffd070);
    p.wall(new THREE.CylinderGeometry(1, 1, 86, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 4.4, 8).translate(52, 21, -2), 0x56626a);
    p.box(17, 54, 17, 100, 0, -4, s).windows4(8, 40, 100, 8, -4, 4, 6, 0.4, 0.6, 0xffd070); for (const [x, z] of [[92, 4], [108, 4], [92, -12], [108, -12]]) p.box(2.6, 60, 2.6, x, 0, z, d).pyramid(2.2, 7, x, 60, z, r); p.rod([100, 54, -4], [100, 74, -4], 0.3, 0x3a3a3a);
  },
  'big-wheel'(p) {
    const c = 0xeef2f6, R = 42, cy = 50;
    for (const r of [R, R - 3.4]) for (const z of [-1.6, 1.6]) p.wall(new THREE.TorusGeometry(r, 0.55, 5, 64).translate(0, cy, z), c);
    for (let i = 0; i < 32; i++) {
      const a = i / 32 * TAU, x = Math.cos(a), y = Math.sin(a); p.rod([0, cy, 0], [x * (R - 3), cy + y * (R - 3), 0], 0.16, 0xc4ccd4, 3); p.rod([x * (R - 3.4), cy + y * (R - 3.4), -1.6], [x * R, cy + y * R, 1.6], 0.2, c, 3);
      if (i % 2 === 0) p.lamp(new THREE.SphereGeometry(1.7, 8, 6).scale(1, 1.25, 1.6).translate(x * (R + 2.6), cy + y * (R + 2.6), 0), 0x9fd0ff);
    }
    p.cyl(2, 2, 8, 0, cy - 4, 0, c, 12); for (const s of [-1, 1]) p.rod([s * 17, 0, 16], [0, cy, 2], 1.3, c, 8); p.box(48, 5, 14, 0, 0, 8, 0xd0d4d8).windows(46, 3.4, 0, 0.8, 15.2, 18, 1, 0.7, 0.8);
  },
  'bascule-bridge'(p) {                                        // two stone towers, a high walkway, blue chains
    const s = 0xcfc2a2, d = 0xa39676, b = 0x5a9ac4, r = 0x5c6872;
    for (const x of [-24, 24]) {
      p.box(17, 6, 24, x, 0, 0, d).box(12, 40, 14, x, 6, 0, s).windows(10, 30, x, 14, 7.2, 3, 4, 0.4, 0.6, 0xffd58a).pyramid(9.4, 13, x, 46, 0, r).rod([x, 58, 0], [x, 64, 0], 0.3, 0xd8b04a);
      for (const [ox, oz] of [[-6, 7], [6, 7], [-6, -7], [6, -7]]) p.box(2.6, 46, 2.6, x + ox, 4, oz, s).pyramid(2.4, 8, x + ox, 50, oz, r);
      p.lamp(new THREE.PlaneGeometry(6, 9).translate(x, 11, 7.2), 0xffc46a);
    }
    for (const z of [-4, 4]) { p.box(36, 3, 1.4, 0, 38, z, b); for (let i = -4; i < 4; i++) p.rod([i * 4.5, 38, z], [(i + 1) * 4.5, 41, z], 0.3, 0xeef2f4, 3); }
    p.box(128, 1.8, 11, 0, 11, 0, 0x7a8288); for (let i = -21; i <= 21; i++) p.box(0.5, 2, 0.5, i * 3, 12.8, 5.4, b);
    for (const q of [-1, 1]) for (const z of [-5, 5]) { let last = null; for (let i = 0; i <= 10; i++) { const u = i / 10, x = q * (30 + u * 34), y = 14 + 28 * (1 - u) ** 2.2; if (last) p.rod(last, [x, y, z], 0.55, b, 4); if (i % 2) p.rod([x, 12, z], [x, y, z], 0.18, b, 3); last = [x, y, z]; } p.box(8, 20, 12, q * 66, 0, 0, s); }
    for (let i = -20; i <= 20; i++) p.lamp(new THREE.OctahedronGeometry(0.4).translate(i * 3.1, 15, 5.5), 0xffe2a0);
  },
  'domed-cathedral'(p) {
    const s = 0xdcd6c6, l = 0x8496a0;
    p.box(70, 20, 26, 0, 0, 0, s).box(26, 20, 48, 0, 0, 0, s).windows(66, 13, 0, 4, 13.2, 14, 2, 0.4, 0.7).box(20, 3, 20, 0, 20, 0, s);
    p.cyl(13, 14, 9, 0, 23, 0, s, 24).cyl(11, 11, 13, 0, 32, 0, s, 24); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; p.cyl(0.7, 0.7, 11, Math.cos(a) * 13, 32, Math.sin(a) * 13, 0xeee8da, 6); } p.cyl(14, 14, 1.4, 0, 43, 0, s, 24);
    p.dome(12.6, 0, 45, 0, l, 1.18).cyl(2.4, 2.8, 6, 0, 59, 0, s, 10).dome(2.6, 0, 65, 0, l, 1.3).rod([0, 68, 0], [0, 75, 0], 0.35, 0xe0b84a);
    for (const x of [-28, 28]) p.box(8, 32, 8, x, 0, 13, s).cyl(3, 3.6, 7, x, 32, 13, s, 10).dome(3.2, x, 39, 13, l, 1.4).clock(2.4, x, 27, 17.2); p.wall(new THREE.CylinderGeometry(1, 1, 5, 3, 1).rotateX(-Math.PI / 2).scale(14, 5, 1).translate(0, 22, 24), s);
  },
  shard(p) {                                                    // a glass spire of leaning panes, open at the top
    const c = [0xa9c4d4, 0x8fb0c4, 0xbdd2de, 0x7f9fb4], H = 128;
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + 0.2, h = H - (k % 3) * 7, w = 11; const g = new THREE.BufferGeometry(), at = (q, r, y) => [Math.cos(q) * r, y, Math.sin(q) * r], b = a + TAU / 8, v = [at(a, w * 1.6, 0), at(b, w * 1.6, 0), at(a + 0.2, 1, h), at(b, w * 1.6, 0), at(b - 0.2, 1, h - 3), at(a + 0.2, 1, h)]; g.setAttribute('position', new THREE.Float32BufferAttribute(v.flat(), 3)); g.computeVertexNormals(); const n = g.attributes.normal; if (n.getX(0) * Math.cos(a) + n.getZ(0) * Math.sin(a) < 0) { g.scale(1, 1, 1); const q = g.attributes.position.array; for (let i = 0; i < 18; i += 9) for (let j = 0; j < 3; j++) [q[i + j], q[i + 3 + j]] = [q[i + 3 + j], q[i + j]]; g.computeVertexNormals(); } p.wall(g, c[k % 4]); }
    for (let i = 1; i < 26; i++) { const y = i * 4.4, r = 17.6 * (1 - y / 134) * 0.945; p.lamp(new THREE.CylinderGeometry(r, r + 0.3, i % 3 ? 0.5 : 1.1, 8, 1, true).rotateY(Math.PI / 8 - 0.2 + Math.PI / 8).translate(0, y, 0), 0xcfe6ff); }
  },
  // ---- New York
  'deco-spire'(p) {
    const s = 0xc8c4ba, t = 0xa8a69e, tiers = [[21, 0, 34], [17, 34, 30], [14, 64, 40], [11, 104, 9], [8, 113, 7], [5.4, 120, 6]];
    for (const [w, y, h] of tiers) { p.box(w * 2, h, w * 2, 0, y, 0, s); for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) { const g = new THREE.BoxGeometry(1.1, h, 0.7).translate((i - 1.5) * w * 0.52, y + h / 2, w + 0.3).rotateY(k * Math.PI / 2); p.wall(g, t); } if (h > 8) p.windows4(w, h - 2, 0, y + 1, 0, Math.round(w * 0.8), Math.round(h / 3), 0.42, 0.55); p.box(w * 2 + 1, 0.9, w * 2 + 1, 0, y + h, 0, t); }
    p.cyl(2.6, 3.8, 11, 0, 126, 0, 0xd8dce0, 10).cone(2.6, 6, 0, 137, 0, 0xd8dce0, 10).rod([0, 142, 0], [0, 162, 0], 0.4, 0xe4e8ec);
    p.lamp(new THREE.CylinderGeometry(3.6, 4, 7, 10, 1, true).translate(0, 128, 0), 0xfff0c0).lamp(new THREE.BoxGeometry(17, 1.2, 17).translate(0, 113, 0), 0xffe6a0);
  },
  'crown-tower'(p) {                                            // stacked sunburst arches under a needle
    const s = 0xb9bcc2, m = 0xdfe5ea;
    p.box(32, 40, 32, 0, 0, 0, s).box(24, 62, 24, 0, 40, 0, s).windows4(16, 38, 0, 1, 0, 9, 11, 0.4, 0.5).windows4(12, 60, 0, 41, 0, 7, 17, 0.4, 0.5);
    for (let i = 0; i < 6; i++) { const w = 11.4 - i * 1.75, y = 102 + i * 5; p.box(w * 2, 5.2, w * 2, 0, y, 0, m); for (let k = 0; k < 4; k++) { p.wall(new THREE.CircleGeometry(w * 0.94, 16, 0, Math.PI).scale(1, 0.95, 1).translate(0, y, w + 0.35).rotateY(k * Math.PI / 2), i % 2 ? m : 0xc4ccd4); for (let q = -2; q <= 2; q++) { const a = Math.PI / 2 + q * 0.5, r = w * 0.66; p.lamp(new THREE.CircleGeometry(w * 0.13, 3).rotateZ(a).translate(Math.cos(a) * r, y + Math.sin(a) * r * 0.95, w + 0.5).rotateY(k * Math.PI / 2), 0xfff2cc); } } }
    p.cone(2, 32, 0, 131, 0, m, 8);
  },
  'prism-tower'(p) {                                            // a square base turning to a square top at 45 degrees
    const H = 142, a = 17, v = [], B = [0, 1, 2, 3].map((k) => { const t = k * Math.PI / 2 + Math.PI / 4; return [Math.cos(t) * a * 1.41, 0, Math.sin(t) * a * 1.41]; }), T = [0, 1, 2, 3].map((k) => { const t = k * Math.PI / 2 + Math.PI / 2; return [Math.cos(t) * a, H, Math.sin(t) * a]; });
    const F = []; for (let k = 0; k < 4; k++) { F.push([B[k], T[k], B[(k + 1) % 4]], [T[k], T[(k + 1) % 4], B[(k + 1) % 4]]); }
    F.forEach((f, i) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(f.flat(), 3)); g.computeVertexNormals(); p.wall(g, i % 2 ? 0x8fb0c8 : 0xa8c4d6); }); void v;
    const ringAt = (y) => { const u = y / H, pts = []; for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; pts.push(B[k].map((c, j) => c + (T[k][j] - c) * u), B[n].map((c, j) => c + (T[k][j] - c) * u)); } return pts; };
    for (let i = 1; i < 34; i++) { const y = i * 4.1, r = ringAt(y), q = []; for (let k = 0; k < 8; k++) { const s = r[k], e = r[(k + 1) % 8], o = 1.004; if (Math.hypot(s[0] - e[0], s[2] - e[2]) < 0.4 || (i * 7 + k * 3) % 5 === 0) continue; q.push(s[0] * o, y, s[2] * o, s[0] * o, y + 0.9, s[2] * o, e[0] * o, y, e[2] * o, e[0] * o, y, e[2] * o, s[0] * o, y + 0.9, s[2] * o, e[0] * o, y + 0.9, e[2] * o); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); g.computeVertexNormals(); p.lamp(g, 0xd6ecff); }
    p.cyl(8, 8, 3, 0, H, 0, 0xd8dde2, 16).rod([0, H, 0], [0, H + 34, 0], 0.7, 0xe8ecf0, 6);
  },
  'cable-bridge'(p) {                                           // a stone suspension bridge with twin pointed arches in each tower
    const s = 0xb89a78, c = 0x9aa4ae, D = 20, H = 52, X = 34;
    for (const q of [-1, 1]) {
      for (const x of [-6.5, 0, 6.5]) p.box(3.4, H - 6, 9, q * X + x, 0, 0, s); p.box(17, 8, 9, q * X, H - 9, 0, s).box(19, 2, 11, q * X, H - 1, 0, 0xcdb294).box(17, D - 3, 9, q * X, 0, 0, s);
      for (const x of [-3.2, 3.2]) p.wall(new THREE.TorusGeometry(2.4, 0.7, 5, 12, Math.PI).scale(1, 1.6, 1).translate(q * X + x, H - 14, 4.6), 0xcdb294);
    }
    p.box(178, 2, 12, 0, D, 0, 0x7c848c); for (let i = -44; i <= 44; i++) p.box(0.4, 2, 0.4, i * 2, D + 2, 5.8, c);
    const y = (x) => { const a = Math.abs(x); return a < X ? D + 5 + (H - D - 6) * (a / X) ** 2 : H - 1 - (H - D - 4) * Math.min(1, (a - X) / 52) ** 0.85; };
    for (const z of [-5, 5]) for (let i = -21; i < 21; i++) { const a = i * 4, b = a + 4; p.rod([a, y(a), z], [b, y(b), z], 0.5, c, 4).rod([a, D + 2, z], [a, y(a), z], 0.13, c, 3); if (z > 0) p.lamp(new THREE.OctahedronGeometry(0.55).translate(a, y(a) + 0.8, z), 0xfff0c4); }
  },
  // ---- Melbourne
  'station-hall'(p) {
    const y = 0xdca544, t = 0xf0dcae, r = 0xa8503c, d = 0x5f8a72;
    p.box(92, 18, 20, 18, 0, 0, y).box(94, 1.8, 21.4, 18, 18, 0, t).windows(88, 14, 18, 2, 10.2, 20, 2, 0.45, 0.72, 0xffd888); for (let i = 0; i < 10; i++) p.box(1.4, 18, 1, -23 + i * 9.4, 0, 10.4, t);
    for (let k = 0; k < 3; k++) p.wall(new THREE.CylinderGeometry(9, 9, 88, 14, 1, false, 0, Math.PI).rotateZ(Math.PI / 2).translate(18, 16, -10 - k * 15), 0x8a98a4);
    p.box(30, 26, 26, -36, 0, 2, y).box(32, 2, 28, -36, 26, 2, t); for (const x of [-49, -23]) p.box(6, 34, 6, x, 0, 13, y).dome(3.6, x, 34, 13, d, 1.3).rod([x, 38, 13], [x, 42, 13], 0.3, t);
    p.wall(new THREE.TorusGeometry(8.4, 1.6, 6, 22, Math.PI).translate(-36, 9, 15.4), t).lamp(new THREE.CircleGeometry(7.6, 20, 0, Math.PI).translate(-36, 9, 15.5), 0xffcf7c).lamp(new THREE.PlaneGeometry(15, 9).translate(-36, 4.5, 15.5), 0xffcf7c); for (let i = 0; i < 6; i++) p.clock(0.9, -42 + i * 2.4, 7.6, 15.8);
    p.cyl(11, 11, 8, -36, 28, 2, y, 20).windows(18, 6, -36, 29, 13.2, 7, 1, 0.4, 0.8, 0xffd888).dome(12, -36, 36, 2, d, 1.2).cyl(2, 2.3, 5, -36, 50, 2, t, 10).dome(2.2, -36, 55, 2, d, 1.4).rod([-36, 58, 2], [-36, 64, 2], 0.3, 0xe0b84a);
    p.box(11, 44, 11, 66, 0, 2, y).box(12.6, 1.6, 12.6, 66, 44, 2, t).pyramid(8.4, 9, 66, 45.6, 2, r).clock(3.4, 66, 37, 7.8);
  },
  'arts-mast'(p) {                                              // a ring hall under a tall lattice skirt and needle
    const c = 0xe8ecf0; p.cyl(27, 28, 12, 0, 0, 0, 0xcfc6b4, 30).cyl(28.5, 28.5, 1.4, 0, 12, 0, 0xe8e0d0, 30).lamp(new THREE.CylinderGeometry(27.9, 28.3, 5, 30, 1, true).translate(0, 5, 0), 0xffe0a8);
    const r = (y) => 1.2 + 16 * (1 - y / 78) ** 3, n = 12;
    for (let i = 0; i < 12; i++) { const y0 = 13 + i * 5.4, y1 = y0 + 5.4, a = r(y0 - 13), b = r(y1 - 13); for (let k = 0; k < n; k++) { const q = k / n * TAU, w = TAU / n / 2; p.rod([Math.cos(q) * a, y0, Math.sin(q) * a], [Math.cos(q + w) * b, y1, Math.sin(q + w) * b], 0.3, c, 3).rod([Math.cos(q + 2 * w) * a, y0, Math.sin(q + 2 * w) * a], [Math.cos(q + w) * b, y1, Math.sin(q + w) * b], 0.3, c, 3); } p.lamp(new THREE.TorusGeometry(b, 0.22, 4, 24).rotateX(Math.PI / 2).translate(0, y1, 0), [0xff9ad0, 0xb8a0ff, 0x9ad0ff][i % 3]); }
    p.cone(1.3, 52, 0, 76, 0, c, 8);
  },
  'gold-tower'(p) {                                             // a slim glass tower, its top floors gold, and its shorter neighbours
    p.box(24, 124, 24, 0, 0, 0, 0x4c6a8c).box(24.6, 22, 24.6, 0, 124, 0, 0xe0b040).box(18, 5, 18, 0, 146, 0, 0xc89830).windows4(12, 122, 0, 1, 0, 6, 30, 0.7, 0.5, 0xffe6b4).windows4(12.3, 20, 0, 125, 0, 6, 5, 0.7, 0.4, 0xffcf60); for (const s of [-1, 1]) p.box(0.8, 146, 0.8, s * 12, 0, 12, 0xf4f6f8);
    p.box(26, 92, 20, -36, 0, -8, 0x7f95a8).windows(24, 88, -36, 2, 2.2, 7, 22, 0.6, 0.5).box(18, 4, 14, -36, 92, -8, 0x5a6c7c).cyl(13, 13, 104, 34, 0, -10, 0x9db4c4, 20).cyl(14, 14, 2, 34, 104, -10, 0xe8eef2, 20); for (let i = 1; i < 25; i++) p.lamp(new THREE.CylinderGeometry(13.1, 13.1, i % 4 ? 0.8 : 1.6, 20, 1, true).translate(34, i * 4.1, -10), 0xfff0cc);
  },
  'oval-ground'(p) {                                            // the big sports ground next door, with its light towers
    const el = (r, h, y, c, open = false) => p.wall(new THREE.CylinderGeometry(r, r * 0.94, h, 40, 1, open).scale(1.2, 1, 0.9).translate(0, y + h / 2, 0), c);
    el(38, 22, 0, 0xb8bec6); p.lamp(new THREE.CylinderGeometry(38.3, 37, 7, 40, 1, true).scale(1.2, 1, 0.9).translate(0, 8, 0), 0xffe2a4); p.wall(new THREE.RingGeometry(26, 41, 40).rotateX(-Math.PI / 2).scale(1.2, 1, 0.9).translate(0, 23, 0), 0xeef1f4).wall(new THREE.CircleGeometry(26, 32).rotateX(-Math.PI / 2).scale(1.2, 1, 0.9).translate(0, 22.4, 0), 0x4f9a48);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + 0.5, x = Math.cos(a) * 50, z = Math.sin(a) * 38; p.cyl(0.9, 1.4, 48, x, 0, z, 0xd8dce0, 6).box(9, 6, 1.6, x, 47, z, 0x9aa2aa); const g = new THREE.PlaneGeometry(8.6, 5.6); g.translate(x, 50, z + 0.9); p.lamp(g, 0xffffff); }
  },
  // ---- shared by several cities
  'twin-slabs'(p) {                                             // white balconied towers
    for (const [x, h, w, z, c] of [[-17, 78, 20, 0, 0xf2f4f4], [14, 96, 22, -8, 0xe4ecf0], [44, 60, 18, 2, 0xf8f0e4]]) { p.box(w, h, 14, x, 0, z, 0x7fa4bc); for (let y = 3; y < h; y += 3.6) p.box(w + 2, 0.7, 16, x, y, z, c); p.box(3, h + 3, 16.4, x - w / 2, 0, z, c).box(w * 0.5, 4, 8, x, h, z, c).windows(w - 3, h - 3, x, 2, z + 7.1, 5, Math.round(h / 3.6), 0.7, 0.5, 0xffe6b8); }
  },
  pagoda(p) {
    const red = 0xb23a2a, roof = 0x3e4a48, tier = (w, y, h) => { p.box(w, h, w, 0, y, 0, red).windows4(w / 2, h * 0.7, 0, y + h * 0.15, 0, 5, 1, 0.5, 0.8, 0xffcf7c); p.wall(new THREE.CylinderGeometry(w * 0.42, w * 0.98, 2.6, 4).rotateY(Math.PI / 4).translate(0, y + h + 1, 0), roof).wall(new THREE.CylinderGeometry(w * 0.98, w * 1.03, 0.5, 4).rotateY(Math.PI / 4).translate(0, y + h - 0.4, 0), 0xe0b050); };
    p.box(30, 4, 30, 0, 0, 0, 0xcfc6b4); for (let i = 0; i < 5; i++) tier(19 - i * 2.4, 4 + i * 10, 7.4); p.cyl(0.6, 1, 13, 0, 54, 0, 0xd8b04a, 6); for (let i = 0; i < 5; i++) p.cyl(1.8 - i * 0.2, 1.8 - i * 0.2, 0.5, 0, 56 + i * 1.8, 0, 0xd8b04a, 10);
  },
  'needle-bridge'(p) {                                          // one leaning mast and a fan of cables
    const w = 0xf4f6f8; p.box(128, 1.6, 9, 0, 9, 0, 0xc8ced4).rod([-8, 0, 0], [22, 66, 0], 1.6, w, 8); for (let i = 0; i < 15; i++) { const u = 0.35 + i / 15 * 0.63; p.rod([-8 + 30 * u, 66 * u, 0], [-14 - i * 3.3, 10.6, 3], 0.16, w, 3); } for (const x of [-50, -8, 50]) p.box(5, 9, 8, x, 0, 0, 0xb8bec4); for (let i = -20; i <= 20; i++) p.lamp(new THREE.OctahedronGeometry(0.4).translate(i * 3.1, 11.5, 4.5), 0xffe6b0);
  },
  // ---- Palm Springs, Monte Carlo
  resort(p) {
    const c = 0xecd8b4, r = 0xb5623a; for (const [x, w, h, z] of [[-34, 34, 12, 0], [0, 40, 18, -6], [36, 34, 12, 0]]) { p.box(w, h, 16, x, 0, z, c).windows(w - 2, h - 2, x, 1, z + 8.1, Math.round(w / 4), Math.round(h / 5), 0.5, 0.62, 0xffdca0); p.wall(new THREE.CylinderGeometry(0.5, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).scale(w + 4, 4, 20).translate(x, h + 2, z), r); }
    p.box(9, 30, 9, 0, 18, -6, c).pyramid(7.6, 6, 0, 48, -6, r); p.wall(new THREE.TorusGeometry(3, 0.7, 5, 14, Math.PI).translate(0, 40, -1.4), 0xf6ead0); p.wall(new THREE.CircleGeometry(12, 24).rotateX(-Math.PI / 2).scale(1.5, 1, 0.7).translate(0, 0.2, 22), 0x3ab0c8);
  },
  'wind-farm'(p) {
    for (let i = 0; i < 11; i++) { const x = -62 + (i % 6) * 25 + (i > 5 ? 12 : 0), z = i > 5 ? -34 : 0, h = 44, a = i * 1.7; p.cyl(0.5, 1, h, x, 0, z, 0xf0f3f5, 7).box(3, 1.5, 1.6, x, h - 0.6, z, 0xe2e7ea); for (let k = 0; k < 3; k++) { const q = a + k * TAU / 3; p.rod([x, h, z + 1.6], [x + Math.cos(q) * 17, h + Math.sin(q) * 17, z + 1.6], 0.34, 0xf6f8f9, 4); } }
  },
  casino(p) {
    const c = 0xf4e8cc, d = 0xe0cfa6, g = 0x5f9a86; p.box(76, 20, 26, 0, 0, 0, c).box(79, 1.6, 28, 0, 20, 0, d).box(30, 9, 24, 0, 20, 0, c).dome(11, 0, 29, 0, g, 0.9).cyl(1.2, 1.4, 4, 0, 38.6, 0, d, 8).windows(72, 15, 0, 2, 13.2, 15, 2, 0.45, 0.72, 0xffd888);
    for (const x of [-25, 25]) { p.box(11, 42, 11, x, 0, 9, c).box(12.4, 1.2, 12.4, x, 30, 9, d).windows4(5.5, 9, x, 32, 9, 3, 1, 0.5, 0.8, 0xffd888).pyramid(8, 5, x, 42, 9, g).cyl(1.8, 2, 5, x, 46, 9, c, 8).dome(2.1, x, 51, 9, g, 1.6); p.clock(2.4, x, 26, 14.8); } p.wall(new THREE.TorusGeometry(6, 1, 5, 18, Math.PI).translate(0, 7, 13.4), d).lamp(new THREE.CircleGeometry(5.4, 16, 0, Math.PI).translate(0, 7, 13.5), 0xffcf7c); for (let i = -6; i <= 6; i++) p.box(1.1, 14, 1.4, i * 5.4, 3, 13.6, d);
  },
  'rock-palace'(p) {                                            // a palace on a cliff above the harbour
    const rk = 0xb0a084; p.wall(new THREE.CylinderGeometry(44, 58, 30, 11, 3).scale(1.35, 1, 0.8).translate(0, 14, 0), rk).wall(new THREE.SphereGeometry(46, 16, 6, 0, TAU, 0, Math.PI / 2).scale(1.3, 0.16, 0.8).translate(0, 28.4, 0), 0x6a7e48);
    const c = 0xf6dcb4; p.box(54, 15, 16, 0, 33, 6, c).windows(50, 12, 0, 34, 14.2, 13, 2, 0.45, 0.7); for (const [x, h] of [[-26, 25], [26, 25], [9, 32]]) { p.box(9, h, 9, x, 33, 5, 0xeacb9c); for (let k = -1; k <= 1; k++) p.box(2, 2, 9, x + k * 3.4, 33 + h, 5, 0xeacb9c); } p.rod([9, 65, 5], [9, 77, 5], 0.25, 0xe8e8e8).box(6, 3.6, 0.2, 12, 73, 5, 0xd8322c);
    for (let i = 0; i < 20; i++) { const x = -56 + i * 5.8; if (Math.abs(x) < 29) continue; p.box(6, 7 + i % 4 * 2, 7, x, 29, (i % 3 - 1) * 8, [0xf4e2c0, 0xf0c8a0, 0xf8efe0][i % 3]).pyramid(5, 2.4, x, 36 + i % 4 * 2, (i % 3 - 1) * 8, 0xc4704a); }
  },
  lighthouse(p) { p.box(26, 4, 16, 0, -1, 0, 0x9a948a).cyl(3, 4.6, 34, 0, 3, 0, 0xf6f4ee, 16).cyl(3.7, 3.9, 6, 0, 13, 0, 0xc8392e, 16).cyl(4.4, 4.4, 1, 0, 37, 0, 0x3a4046, 16).lamp(new THREE.CylinderGeometry(2.4, 2.4, 4, 12).translate(0, 40, 0), 0xfff2b0).cone(3, 3.4, 0, 42, 0, 0xc8392e, 16).box(10, 6, 8, 9, 3, 0, 0xf6f4ee).pyramid(7, 3, 9, 9, 0, 0xb5563a); },
  // ---- Tokyo, Shanghai, Dubai
  'red-lattice'(p) { lattice(p, [0xe4552c, 0xf4f0ea], 128); },
  'sky-mast'(p) {
    const c = 0xdfe8f0; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; for (let i = 0; i < 16; i++) { const y0 = i * 7.4, y1 = y0 + 7.4, r = (y) => 3.2 + 8 * (1 - y / 122) ** 1.6; p.rod([Math.cos(a) * r(y0), y0, Math.sin(a) * r(y0)], [Math.cos(a + 0.35) * r(y1), y1, Math.sin(a + 0.35) * r(y1)], 0.42, c, 3).rod([Math.cos(a + 0.35) * r(y0), y0, Math.sin(a + 0.35) * r(y0)], [Math.cos(a) * r(y1), y1, Math.sin(a) * r(y1)], 0.42, c, 3); } }
    p.cyl(2.6, 4.4, 122, 0, 0, 0, 0xb8c8d8, 12); for (const [y, r] of [[88, 8.6], [110, 6.4]]) p.cyl(r, r - 2.4, 6, 0, y, 0, 0xeef3f7, 20).lamp(new THREE.CylinderGeometry(r + 0.1, r - 0.7, 2.2, 20, 1, true).translate(0, y + 3.6, 0), 0xbfe0ff); p.cyl(0.5, 1.6, 34, 0, 118, 0, 0xeef3f7, 8); for (let i = 1; i < 12; i++) p.lamp(new THREE.TorusGeometry(3.4 + 8 * (1 - i * 7.4 / 122) ** 1.6, 0.25, 4, 20).rotateX(Math.PI / 2).translate(0, i * 7.4, 0), 0x9a8cff);
  },
  'rainbow-bridge'(p) { const w = 0xeef2f5; p.box(170, 1.8, 10, 0, 17, 0, 0xc4ccd4).box(170, 1.2, 9, 0, 11, 0, 0xa8b2bc); const y = (x) => { const a = Math.abs(x); return a < 40 ? 23 + 31 * (a / 40) ** 2 : 54 - 34 * Math.min(1, (a - 40) / 42) ** 0.9; }; for (const s of [-1, 1]) { for (const z of [-4.6, 4.6]) p.box(4, 56, 2.6, s * 40, 0, z, w); for (const h of [28, 44, 54]) p.box(4, 2.6, 11, s * 40, h, 0, w); } for (const z of [-4.8, 4.8]) for (let i = -20; i < 20; i++) { p.rod([i * 4.1, y(i * 4.1), z], [(i + 1) * 4.1, y((i + 1) * 4.1), z], 0.45, w, 4).rod([i * 4.1, 18, z], [i * 4.1, y(i * 4.1), z], 0.12, w, 3); if (z > 0) p.lamp(new THREE.OctahedronGeometry(0.6).translate(i * 4.1, y(i * 4.1) + 0.8, z), [0xff8a9a, 0xffd87a, 0x9affb0, 0x9ad0ff][(i + 20) % 4]); } },
  'pearl-tower'(p) {
    const c = 0xd8c4cc, m = 0xb0406a; for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.5; p.cyl(1.9, 1.9, 74, Math.cos(a) * 5, 0, Math.sin(a) * 5, c, 10).rod([Math.cos(a) * 24, 0, Math.sin(a) * 24], [Math.cos(a) * 5, 24, Math.sin(a) * 5], 1.6, c, 8); }
    for (const [y, r] of [[25, 12], [80, 9.4], [104, 3.6]]) { p.wall(new THREE.SphereGeometry(r, 24, 14).translate(0, y, 0), m); for (const q of [-0.35, 0, 0.35]) p.lamp(new THREE.TorusGeometry(r * Math.cos(q) + 0.1, 0.35, 4, 28).rotateX(Math.PI / 2).translate(0, y + r * Math.sin(q), 0), [0xff7ab8, 0xffd0f0, 0xa8b8ff][Math.round(q * 3) + 1]); }
    for (const y of [40, 50, 60]) p.wall(new THREE.SphereGeometry(2.8, 12, 8).translate(0, y, 0), m); p.cyl(2, 2.6, 20, 0, 86, 0, c, 10).cyl(0.4, 1.4, 34, 0, 106, 0, 0xe8dce0, 8);
  },
  'twist-tower'(p) {
    const n = 44, H = 156, R = (u) => 15.5 * (1 - 0.46 * u); for (let i = 0; i < n; i++) { const u = i / n, g = new THREE.CylinderGeometry(R(u + 1 / n), R(u), H / n, 3, 1).toNonIndexed(), sh = new THREE.CylinderGeometry(R(u + 1 / n), R(u), H / n + 0.02, 18, 1); void g; sh.scale(1, 1, 0.86).rotateY(u * 2.1).translate(0, (i + 0.5) * H / n, 0); p.wall(sh, i % 11 === 10 ? 0xe4ecf2 : 0x9ab8cc); if (i % 11 !== 10) p.lamp(new THREE.CylinderGeometry(R(u) * 1.005, R(u) * 1.005, 0.7, 18, 1, true).scale(1, 1, 0.86).rotateY(u * 2.1).translate(0, (i + 0.4) * H / n, 0), 0xcfe4ff); }
    p.wall(new THREE.TorusGeometry(R(1), 0.7, 5, 20).rotateX(Math.PI / 2).translate(0, H, 0), 0xe4ecf2);
  },
  'opener-tower'(p) {                                           // a tapered slab with a gate through its top
    const H = 132, c = 0x8fb4d0, sh = (x0, x1, y0, y1, z) => { const g = new THREE.BoxGeometry(1, 1, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) > 0 ? 1 : 0; q.setXYZ(i, q.getX(i) > 0 ? (t ? x1[1] : x1[0]) : (t ? x0[1] : x0[0]), t ? y1 : y0, q.getZ(i) * (t ? z[1] : z[0]) * 2); } g.computeVertexNormals(); p.wall(g, c); };
    sh([-15, -14], [15, 14], 0, 104, [13, 6]); sh([-14, -13], [-9, -8], 104, 122, [6, 4]); sh([9, 8], [14, 13], 104, 122, [6, 4]); sh([-13, -12.4], [13, 12.4], 122, H, [4, 3]); for (let i = 1; i < 25; i++) { const y = i * 4.2, z = 13 - 7 * y / 104; for (const s of [-1, 1]) p.lamp(new THREE.PlaneGeometry(27, 0.8).translate(0, y, s * (z + 0.15)), 0xd6eaff); } for (const s of [-1, 1]) p.lamp(new THREE.PlaneGeometry(24, 1).translate(0, 124, s * 4.2), 0xbfd8ff);
  },
  'river-bank'(p) { for (let i = 0; i < 8; i++) { const x = -56 + i * 16, h = 17 + (i * 7) % 11, c = [0xd8c8a4, 0xc8b48c, 0xe0d4b8][i % 3]; p.box(14, h, 15, x, 0, 0, c).box(15, 1.2, 16, x, h, 0, 0xe8dcc0).windows(13, h - 2, x, 1, 7.6, 4, Math.round(h / 4.4), 0.45, 0.65, 0xffcf7c); if (i === 2) p.box(8, 15, 8, x, h, 0, c).clock(2.6, x, h + 9, 4.2).pyramid(5.4, 6, x, h + 15, 0, 0x5a6a5c); if (i === 5) p.dome(5.6, x, h + 1, 0, 0x4f7a6a, 1.1).rod([x, h + 7, 0], [x, h + 13, 0], 0.25, 0xd8b04a); } },
  needle(p) {                                                   // three wings stepping up in a spiral to a very fine point
    const c = 0xb8cad8; let y = 0; for (let i = 0; i < 13; i++) { const r = 15 - i * 1.06, h = 12.4; for (let k = 0; k < 3; k++) { if (i > 2 && (i + k) % 3 === 0) continue; const a = k * TAU / 3 + 0.4, d = r * 0.62; p.cyl(r * 0.5, r * 0.5, h, Math.cos(a) * d, y, Math.sin(a) * d, i % 4 === 3 ? 0xe2eaf0 : c, 12); for (let q = 1; q < 4; q++) p.lamp(new THREE.CylinderGeometry(r * 0.505, r * 0.505, 0.8, 12, 1, true).translate(Math.cos(a) * d, y + q * 3.1, Math.sin(a) * d), 0xffe8bc); } p.cyl(r * 0.5, r * 0.55, h, 0, y, 0, c, 10); y += h; } p.cyl(0.8, 2, 18, 0, y, 0, 0xdfe8ee, 8).cyl(0.15, 0.7, 22, 0, y + 18, 0, 0xf2f6f8, 6);
  },
  'sail-tower'(p) {
    const H = 92, w = 0xf4f7f9, g = new THREE.BufferGeometry(), v = [], N = 18, at = (u, s) => { const y = u * H, b = 26 * Math.sqrt(Math.max(0, 1 - u * u)); return [s * b * 0.55 + (s ? 0 : 0), y, s ? -2 : 14 * Math.sqrt(Math.max(0, 1 - u * u)) + 2]; };
    for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = at(i / N, 0), b = at(i / N, s), c = at((i + 1) / N, 0), d = at((i + 1) / N, s); v.push(...(s > 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]).flat()); } g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); p.wall(g, w); for (let i = 1; i < 20; i++) { const u = i / 21; for (const s of [-1, 1]) { const a = at(u, 0), b = at(u, s); p.rod([a[0], a[1], a[2] + 0.3], [b[0], b[1], b[2] + 0.3], 0.22, 0xb8ccd8, 3); } } p.lamp(new THREE.PlaneGeometry(1.2, 70).translate(0, 36, 17), 0x9ae0ff);
    for (const s of [-1, 1]) for (let i = 0; i < 10; i++) { const a = i / 10, b = (i + 1) / 10, q = (u) => [s * 15.5 * Math.sqrt(1 - u * u), u * H, -2]; p.rod(q(a), q(b), 0.9, 0xe2e8ec, 5); } p.rod([0, H - 2, -2], [0, H + 16, -2], 0.6, w, 6).cyl(6.4, 5, 1.2, 0, 76, -9, 0xdfe6ea, 18).box(60, 2.4, 30, 0, -0.4, 0, 0xd8c49a);
  },
  frame(p) { const c = 0xe0b45c; for (const x of [-19, 19]) p.box(8, 70, 8, x, 0, 0, c).windows4(4, 66, x, 2, 0, 2, 18, 0.5, 0.5, 0xffe2a0); p.box(46, 8, 8, 0, 70, 0, c).box(46, 5, 8, 0, 0, 0, c).windows(44, 5, 0, 71.5, 4.2, 14, 1, 0.7, 0.8, 0xffe2a0); },
  // ---- Leipzig, Belgrade
  'stone-monument'(p) { const s = 0x8a8478, d = 0x6e695f; p.box(78, 8, 50, 0, 0, 0, d).box(54, 14, 40, 0, 8, 0, s).box(38, 26, 34, 0, 22, 0, s).wall(new THREE.TorusGeometry(11, 2, 6, 20, Math.PI).translate(0, 30, 17), d).lamp(new THREE.CircleGeometry(9.6, 18, 0, Math.PI).translate(0, 30, 17.1), 0xffc46a).cyl(15, 17, 14, 0, 48, 0, s, 24).cyl(11, 14.6, 9, 0, 62, 0, d, 24).cyl(8, 10.6, 3, 0, 71, 0, s, 24); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.box(2.4, 12, 2.4, Math.cos(a) * 17, 48, Math.sin(a) * 17, d); } for (const x of [-20, 20]) p.box(6, 34, 6, x, 8, 18, d); },
  'gothic-church'(p) { const s = 0xe6dcc4, r = 0xa8482c, g = 0x5a8a78; p.box(22, 24, 60, 14, 0, -20, s).wall(new THREE.CylinderGeometry(1, 1, 60, 3, 1).rotateX(-Math.PI / 2).scale(13, 13, 1).translate(14, 28, -20), r).box(14, 46, 14, -4, 0, 8, s).cyl(6, 7, 9, -4, 46, 8, s, 8).cone(6.6, 26, -4, 55, 8, g, 8).rod([-4, 80, 8], [-4, 86, 8], 0.25, 0xe0b84a).clock(3, -4, 40, 15.2); for (let i = 0; i < 6; i++) { p.lamp(new THREE.PlaneGeometry(3, 13).rotateY(Math.PI / 2).translate(25.2, 13, 2 - i * 9), 0xffd48a); p.box(1.6, 22, 1.8, 26, 0, -2.6 - i * 9, 0xd0c4a8); } p.lamp(new THREE.CircleGeometry(3.6, 20).translate(14, 21, 10.2), 0xffc0a0).lamp(new THREE.PlaneGeometry(5, 9).translate(14, 5, 10.2), 0xffc46a); },
  'round-tower-hall'(p) { const s = 0xc4c0b4, d = 0x8f8b80; p.box(64, 24, 28, 18, 0, 0, s).windows(60, 20, 18, 2, 14.2, 15, 4, 0.45, 0.66).wall(new THREE.CylinderGeometry(0.6, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).scale(66, 7, 30).translate(18, 27.4, 0), 0xa04a30).cyl(9, 10, 52, -22, 0, 4, s, 20).cyl(10.4, 10.4, 2, -22, 52, 4, d, 20).cyl(7.4, 7.8, 12, -22, 54, 4, s, 16).cone(8.6, 9, -22, 66, 4, 0x5a6a70, 16); for (let i = 0; i < 9; i++) p.lamp(new THREE.PlaneGeometry(1.6, 3).translate(-22, 6 + i * 5, 14.1)); },
  fortress(p) { const s = 0xcdbf9c, d = 0xb0a27e; p.wall(new THREE.SphereGeometry(1, 28, 8, 0, TAU, 0, Math.PI / 2).scale(92, 20, 40), 0x688a48); for (const [w, h, y, z] of [[128, 12, 7, 14], [92, 12, 15, 0]]) { p.box(w, h, 5, 0, y, z, s); for (let x = -w / 2 + 1; x < w / 2; x += 4) p.box(2, 2, 5, x, y + h, z, s); } for (const [x, z, y, h] of [[-62, 14, 5, 20], [62, 14, 5, 20], [-30, 14, 7, 22], [-46, 0, 14, 24], [46, 0, 14, 22]]) { p.cyl(6, 6.8, h, x, y, z, d, 14); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; p.box(1.8, 2, 1.8, x + Math.cos(a) * 5.2, y + h, z + Math.sin(a) * 5.2, d); } } p.box(13, 30, 13, 12, 16, -4, s).box(14.6, 1.4, 14.6, 12, 46, -4, d).box(9, 8, 9, 12, 47, -4, s).pyramid(7.4, 8, 12, 55, -4, 0x6a4a3a).clock(3.4, 12, 40, 2.8).lamp(new THREE.CircleGeometry(3.4, 14, 0, Math.PI).translate(-8, 13, 16.7), 0xffc46a); },
  'white-temple'(p) { const w = 0xf4f2ea, g = 0x6fae9c; p.box(54, 24, 54, 0, 0, 0, w).box(34, 34, 60, 0, 0, 0, w).box(60, 34, 34, 0, 0, 0, w); for (const [x, z, r] of [[0, 27, 0], [0, -27, 0], [27, 0, 1], [-27, 0, 1]]) p.wall(new THREE.SphereGeometry(15, 18, 8, 0, TAU, 0, Math.PI / 2).translate(x * 0.62, 34, z * 0.62), g); p.cyl(16, 16, 12, 0, 40, 0, w, 28).dome(17, 0, 52, 0, g, 0.94).cyl(0.4, 0.4, 7, 0, 68, 0, 0xe0b84a, 6).box(4, 0.7, 0.7, 0, 72, 0, 0xe0b84a); for (let i = 0; i < 20; i++) { const a = i / 20 * TAU; p.lamp(new THREE.PlaneGeometry(1.7, 7).rotateY(a).translate(Math.sin(a) * 16.1, 46, Math.cos(a) * 16.1), 0xffd888); } for (const [x, z] of [[-25, 25], [25, 25], [-25, -25], [25, -25]]) p.cyl(3.4, 3.8, 48, x, 0, z, w, 10).dome(4, x, 48, z, g, 1.2); p.lamp(new THREE.CircleGeometry(8, 20, 0, Math.PI).translate(0, 20, 30.2), 0xffd48a); },
  // ---- Miami, Rio, Barcelona
  'deco-row'(p) { const C = [0xf8c8c0, 0xbfe6dc, 0xf8e8b0, 0xc8d8f4, 0xf4d0e4, 0xe0f0d0, 0xfadcb8], T = [0x4ab0b8, 0xf08a7a, 0xf0a050]; for (let i = 0; i < 9; i++) { const x = -68 + i * 17, h = 13 + (i * 5) % 9, c = C[i % 7], t = T[i % 3]; p.box(15.6, h, 14, x, 0, 0, c).box(5, h + 6, 2, x, 0, 7.4, 0xfdfdf8).box(1.4, h + 11, 2.4, x, 0, 7.8, t).windows(14, h - 2, x, 1, 7.2, 5, Math.round(h / 4.2), 0.56, 0.5, 0xffe2b0); for (let y = 4; y < h; y += 4.2) p.box(16.4, 0.5, 15.4, x, y, 0, 0xfdfdf8); p.box(16, 0.9, 14.8, x, h, 0, t).lamp(new THREE.PlaneGeometry(0.7, h + 9).translate(x - 2, (h + 9) / 2, 8.6), [0xff6ad0, 0x6af0ff, 0xffe06a][i % 3]); } },
  'cruise-ship'(p) { const w = 0xfbfcfd; p.wall(new THREE.BoxGeometry(86, 8, 13).translate(0, 4, 0), 0x1f3a66); for (let i = 0; i < 6; i++) p.box(76 - i * 5, 2.6, 12 - i * 0.6, -1 - i, 8 + i * 3, 0, w).windows(72 - i * 5, 1.6, -1 - i, 8.4 + i * 3, 6.1 - i * 0.3, 30, 1, 0.6, 0.8, 0xffe6b0); p.wall(new THREE.ConeGeometry(4.6, 14, 4).rotateZ(-Math.PI / 2).rotateX(Math.PI / 4).translate(48, 5, 0), 0x1f3a66).box(7, 9, 5, -16, 25, 0, 0xd8432f).box(7.2, 2, 5.2, -16, 31, 0, 0x1f3a66).rod([20, 25, 0], [20, 34, 0], 0.2, 0xdddddd); },
  sugarloaf(p) {
    const rock = 0x7a7268, green = 0x3f6a3a; loaf(p, 0, 0, 40, 104, 36, rock, green); loaf(p, -72, 10, 44, 52, 34, 0x7e766a, green); const a = [-60, 52, 10], b = [-16, 96, 4]; p.rod(a, b, 0.25, 0x30343a, 3).rod([-100, 6, 26], a, 0.25, 0x30343a, 3); for (const q of [[-38, 71.5, 7]]) p.box(5, 3.4, 3, q[0], q[1], q[2], 0xf2f2ee).rod([q[0], q[1] + 3.4, q[2]], [q[0], q[1] + 5.6, q[2]], 0.15, 0x30343a, 3); p.box(9, 3, 5, 0, 102, 4, 0xe8e6de).lamp(new THREE.PlaneGeometry(8, 1.2).translate(0, 103.6, 6.6), 0xffe2a8);
  },
  'statue-peak'(p) { loaf(p, 0, 0, 74, 104, 46, 0x6e6a5e, 0x35602f); loaf(p, 58, -10, 50, 60, 40, 0x6e6a5e, 0x3c6a34); const w = 0xf2f0ea; p.box(5, 5, 5, 0, 102, 2, 0x8a857a).cyl(1.3, 2.3, 13, 0, 107, 2, w, 10).box(20, 2.2, 1.8, 0, 115.4, 2, w).cyl(1.1, 1.3, 2.4, 0, 119.6, 2, w, 10); for (const s of [-1, 1]) p.box(5, 3.2, 1.3, s * 4.2, 112.8, 2, w); },
  'green-peak'(p) { loaf(p, 0, 0, 86, 74, 40, 0x74705f, 0x3f7038); loaf(p, 60, -8, 60, 48, 34, 0x74705f, 0x3a6834); },
  aqueduct(p) { const w = 0xf4f1e8; for (const [y, h, r] of [[0, 14, 4.4], [15, 13, 4.4]]) { for (let i = 0; i <= 11; i++) p.box(3, h, 6, -66 + i * 12, y, 0, w); for (let i = 0; i < 11; i++) p.wall(new THREE.TorusGeometry(4.6, 1.5, 5, 12, Math.PI).scale(1, 1, 2).translate(-60 + i * 12, y + h - 5, 0), w); p.box(136, 2, 7, 0, y + h, 0, w); void r; } p.box(9, 4, 4, 14, 30, 0, 0xe8b83a).windows(8, 2, 14, 31, 2.1, 5, 1, 0.7, 0.9); },
  'many-spires'(p) {                                            // a basilica of tapering, pierced towers
    const s = 0xd0b48a, d = 0xb4966c; p.box(34, 26, 52, 0, 0, -8, s).box(56, 20, 20, 0, 0, -6, s); const tw = (x, z, h, r) => { p.wall(new THREE.LatheGeometry([[1, 0], [0.98, 0.3], [0.86, 0.58], [0.56, 0.82], [0.22, 0.96], [0.1, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * h)), 12).translate(x, 0, z), s).wall(new THREE.SphereGeometry(r * 0.32, 8, 6).translate(x, h + r * 0.25, z), 0xe8c860); for (let k = 0; k < 9; k++) for (let q = 0; q < 6; q++) { const y = h * (0.28 + k * 0.06), rr = r * (0.98 - Math.max(0, y / h - 0.3) * 0.9) + 0.12, a = q / 6 * TAU + k * 0.2; p.lamp(new THREE.PlaneGeometry(0.7, 2.6).rotateY(a).translate(x + Math.sin(a) * rr, y, z + Math.cos(a) * rr), 0xffce84); } };
    for (const x of [-15, -5, 5, 15]) tw(x, 16, Math.abs(x) > 10 ? 66 : 76, 4.4); for (const x of [-15, -5, 5, 15]) tw(x, -34, Math.abs(x) > 10 ? 62 : 72, 4.2); tw(0, -8, 104, 7.4); for (const [x, z] of [[-9, 1], [9, 1], [-9, -17], [9, -17]]) tw(x, z, 82, 4); p.lamp(new THREE.CircleGeometry(4.6, 20).translate(0, 22, 18.4), 0xff9ac0); for (const x of [-8, 0, 8]) p.wall(new THREE.ConeGeometry(4, 14, 4).translate(x, 15, 19), d).lamp(new THREE.PlaneGeometry(3, 6).translate(x, 4, 21.2), 0xffc46a);
  },
  'bullet-tower'(p) { const H = 76, r = (u) => 13.6 * Math.pow(Math.max(0, 1 - Math.max(0, (u - 0.42) / 0.58) ** 2.3), 0.5); for (let i = 0; i < 24; i++) { const u = i / 24, v = (i + 1) / 24; p.wall(new THREE.CylinderGeometry(Math.max(0.05, r(v)), r(u), H / 24, 26, 1, true).translate(0, (i + 0.5) * H / 24, 0), [0xc05a4a, 0x7a7aa0, 0x5a8ab4, 0xb4686a, 0x6a9ac0][(i * 3) % 5]); p.lamp(new THREE.CylinderGeometry(r(u) + 0.12, r(u) + 0.12, 0.9, 26, 1, true).translate(0, i * H / 24 + 1.4, 0), [0xff6a7a, 0x7aa0ff, 0xffb06a][i % 3]); } },
  'hill-church'(p) { p.wall(new THREE.SphereGeometry(1, 28, 8, 0, TAU, 0, Math.PI / 2).scale(104, 58, 52), 0x4a6e3c); const s = 0xe8e0cc; p.box(24, 18, 18, 0, 55, 0, s).box(12, 14, 12, 0, 73, 0, s).cyl(3.6, 4.4, 9, 0, 87, 0, s, 10).cone(3.6, 9, 0, 96, 0, 0x8a94a0, 10); for (const [x, z] of [[-10, 7], [10, 7], [-10, -7], [10, -7]]) p.box(4, 25, 4, x, 55, z, s).pyramid(3.2, 6, x, 80, z, 0x8a94a0); p.lamp(new THREE.CircleGeometry(3, 16).translate(0, 66, 9.2), 0xffd48a).cyl(1.2, 1.4, 44, 40, 38, 0, 0xe8ecef, 8).box(6, 7, 6, 40, 64, 0, 0xc8d0d6).cyl(0.4, 0.8, 22, 40, 80, 0, 0xe8ecef, 6); },
  // ---- Madrid, Rome
  'royal-palace'(p) { const s = 0xece2cc, d = 0xd0c4a8; p.box(116, 27, 26, 0, 0, 0, s).box(118, 1.8, 28, 0, 27, 0, d); for (const x of [-52, 0, 52]) p.box(18, 31, 30, x, 0, 1, s).box(20, 1.6, 32, x, 31, 1, d); p.windows(110, 23, 0, 2, 13.3, 26, 4, 0.4, 0.62, 0xffd48a); for (let i = -13; i <= 13; i++) if (i % 6) p.box(1.3, 18, 1.2, i * 4.2, 8, 13.6, d); for (let i = -14; i <= 14; i++) p.box(1, 2.4, 1, i * 4.1, 28.8, 13, s); p.dome(9, 0, 32, 0, 0x7a8a96, 1.1).cyl(1.6, 1.8, 5, 0, 42, 0, s, 8).clock(3, 0, 28.4, 16.2); },
  'leaning-towers'(p) { for (const s of [-1, 1]) { const g = new THREE.BoxGeometry(18, 84, 18), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setX(i, q.getX(i) + (q.getY(i) + 42) * -0.25 * s); g.computeVertexNormals(); p.wall(g.translate(s * 34, 42, 0), 0x6a7680); for (let y = 4; y < 82; y += 4) p.lamp(new THREE.PlaneGeometry(16, 1.4).translate(s * 34 - y * 0.25 * s, y, 9.2), 0xffe2b0); p.rod([s * 34 + 9 * s, 0, 9.4], [s * 13 + 9 * s, 84, 9.4], 0.5, 0xc8463a, 4).rod([s * 34 - 9 * s, 0, 9.4], [s * 13 + 9 * s, 84, 9.4], 0.35, 0xc8463a, 4); } },
  'four-slabs'(p) { for (const [x, h, c, k] of [[-48, 108, 0x8aa4b4, 0], [-17, 116, 0xaab8c0, 1], [16, 104, 0x7a98ac, 2], [48, 112, 0x9aaab4, 3]]) { p.box(18, h, 18, x, 0, 0, c).windows4(9, h - 4, x, 1, 0, 5, 26, 0.76, 0.5, 0xffe6b8); if (k === 0) p.box(7, 9, 18, x - 6, h, 0, c).box(7, 9, 18, x + 6, h, 0, c); if (k === 1) for (const y of [0.3, 0.63, 0.96]) p.box(19.4, 3, 19.4, x, h * y, 0, 0x4a5660); if (k === 2) p.pyramid(12.6, 12, x, h, 0, c); } },
  amphitheatre(p) {
    const s = 0xd8bc8c, d = 0xb89868, n = 40, ring = (r0, y, h, from, to) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; if (a < from || a > to) continue; const x = Math.cos(a) * r0 * 1.22, z = Math.sin(a) * r0 * 0.94, g = new THREE.BoxGeometry(2, h, 3.4).rotateY(-a + Math.PI / 2).translate(x, y + h / 2, z); p.wall(g, s); const b = a + TAU / n / 2, x2 = Math.cos(b) * r0 * 1.22, z2 = Math.sin(b) * r0 * 0.94; p.wall(new THREE.BoxGeometry(r0 * 0.17, h * 0.3, 3.2).rotateY(-b + Math.PI / 2).translate(x2, y + h * 0.86, z2), s).lamp(new THREE.PlaneGeometry(r0 * 0.1, h * 0.62).rotateY(-b + Math.PI / 2).translate(x2 * 0.965, y + h * 0.34, z2 * 0.965), 0xffb45c); } };
    for (let k = 0; k < 3; k++) { ring(44, k * 11, 10, 0, 7); p.wall(new THREE.TorusGeometry(44, 0.8, 4, 48).rotateX(Math.PI / 2).scale(1.22, 1.2, 0.94).translate(0, k * 11 + 10.4, 0), d); } p.wall(new THREE.CylinderGeometry(44, 44, 10, 48, 1, true, 1.7, 3.6).scale(1.22, 1, 0.94).translate(0, 38.6, 0), s).wall(new THREE.CylinderGeometry(39, 22, 26, 40, 1, true).scale(1.22, 1, 0.94).translate(0, 13, 0), d).wall(new THREE.CircleGeometry(22, 30).rotateX(-Math.PI / 2).scale(1.22, 1, 0.94).translate(0, 0.6, 0), 0xc4a878);
  },
  'great-dome'(p) { const s = 0xeae0c8, d = 0xd0c2a0, l = 0x8a9aa2; p.box(86, 26, 34, 0, 0, 0, s).box(88, 2, 36, 0, 26, 0, d).box(86, 6, 34, 0, 28, 0, s); for (let i = 0; i < 9; i++) p.cyl(1.7, 1.9, 21, -34 + i * 8.5, 3, 18, d, 10); p.wall(new THREE.CylinderGeometry(1, 1, 3, 3, 1).rotateX(-Math.PI / 2).scale(16, 5, 1).translate(0, 29, 19), d).windows(80, 18, 0, 4, 17.2, 10, 2, 0.4, 0.6, 0xffd48a); p.cyl(17, 18, 13, 0, 33, -10, s, 28); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; p.box(1.6, 11, 1.6, Math.cos(a) * 18, 34, -10 + Math.sin(a) * 18, d).lamp(new THREE.PlaneGeometry(2.4, 6).rotateY(a + 0.2).translate(Math.sin(a + 0.2) * 17.7, 40, -10 + Math.cos(a + 0.2) * 17.7), 0xffd48a); } p.dome(17, 0, 46, -10, l, 1.28); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; for (let k = 0; k < 6; k++) { const q = (u) => [Math.cos(a) * 17.2 * Math.cos(u), 46 + 22 * Math.sin(u), -10 + Math.sin(a) * 17.2 * Math.cos(u)]; p.rod(q(k * 0.24), q((k + 1) * 0.24), 0.35, 0xb4c0c6, 3); } } p.cyl(3, 3.6, 7, 0, 67, -10, s, 12).cone(3, 5, 0, 74, -10, l, 12).cyl(0.3, 0.3, 5, 0, 79, -10, 0xe0b84a, 5); for (const x of [-26, 26]) p.cyl(5, 5.4, 7, x, 32, -2, s, 14).dome(5.4, x, 39, -2, l, 1.2); for (const q of [-1, 1]) for (let i = 0; i < 16; i++) { const a = -0.5 + i * 0.13; p.cyl(1, 1.1, 9, q * (46 + Math.sin(a * 1.6 + 0.6) * 18), 0, 22 + i * 2.7, d, 7); } },
  'column-monument'(p) { const w = 0xf4f1ea, d = 0xdcd6c8; p.box(100, 10, 34, 0, 0, 4, d).box(84, 9, 28, 0, 10, 0, w); for (let i = 0; i < 6; i++) p.box(34 - i * 1, 1.8, 3, 0, 9 - i * 1.6, 22 + i * 2.6, w); for (let i = 0; i < 16; i++) p.cyl(1.5, 1.7, 17, -36 + i * 4.8, 19, 10, w, 9); p.box(82, 17, 8, 0, 19, -2, d).windows(78, 13, 0, 21, 2.2, 14, 1, 0.3, 0.8, 0xffd48a).box(86, 5, 18, 0, 36, 4, w); for (const x of [-38, 38]) p.box(14, 25, 20, x, 19, 3, w).box(8, 5, 9, x, 44, 3, d).box(7, 5, 3, x, 49, 3, 0x5a7a6a); p.box(9, 7, 9, 0, 19, 19, w).box(6, 5, 2.4, 0, 26, 19, 0x5a7a6a).box(1.6, 5, 1.8, 0, 31, 19, 0x5a7a6a); },
  campanile(p) { const s = 0xc88a5c, d = 0xe8dcc4, r = 0xb4603e; p.box(12, 52, 12, 0, 0, 0, s); for (let i = 1; i < 6; i++) p.box(12.8, 0.9, 12.8, 0, i * 9, 0, d).windows4(6, 6, 0, i * 9 + 1.4, 0, 2, 1, 0.34, 0.85, 0xffc878); p.box(13.6, 1.6, 13.6, 0, 52, 0, d).pyramid(9, 9, 0, 53.6, 0, r).box(44, 18, 20, 30, 0, -4, 0xe0b88c).wall(new THREE.CylinderGeometry(1, 1, 44, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 5, 11).translate(30, 20, -4), r).windows(40, 13, 30, 2, 6.2, 8, 2, 0.4, 0.6); },
  // ---- Moscow, Beijing
  'onion-cathedral'(p) {
    const b = 0xb4483a, w = 0xf4ece0, on = (x, z, h, r, c, c2) => { p.cyl(r * 0.9, r, h, x, 0, z, b, 8).cyl(r * 1.05, r * 1.05, 1.2, x, h * 0.6, z, w, 8).cyl(r * 0.62, r * 0.9, r * 1.2, x, h, z, w, 8).cyl(r * 0.6, r * 0.6, r * 0.9, x, h + r * 1.2, z, b, 10); const y = h + r * 2.1; for (let k = 0; k < 12; k++) p.wall(new THREE.LatheGeometry([[0.62, 0], [1, 0.42], [0.94, 0.82], [0.56, 1.2], [0.2, 1.52], [0.03, 1.9]].map(([a, q]) => new THREE.Vector2(a * r, q * r)), 3, k / 12 * TAU, TAU / 12).translate(x, y, z), k % 2 ? c : c2); p.cyl(0.12, 0.12, 3.4, x, y + r * 1.85, z, 0xe8c04a, 5).box(1.4, 0.25, 0.25, x, y + r * 1.85 + 2.2, z, 0xe8c04a); for (let k = 0; k < 4; k++) p.lamp(new THREE.PlaneGeometry(r * 0.3, h * 0.2).rotateY(k * Math.PI / 2).translate(x + Math.sin(k * Math.PI / 2) * r * 0.97, h * 0.36, z + Math.cos(k * Math.PI / 2) * r * 0.97), 0xffcf7c); };
    p.box(58, 9, 44, 0, 0, 0, b).box(60, 1.4, 46, 0, 9, 0, w); for (let i = -6; i <= 6; i++) p.wall(new THREE.TorusGeometry(1.7, 0.5, 4, 10, Math.PI).translate(i * 4.4, 5, 22.3), w).lamp(new THREE.CircleGeometry(1.4, 10, 0, Math.PI).translate(i * 4.4, 5, 22.35), 0xffc46a);
    on(-19, 13, 26, 6, 0x2f8a5a, 0xf0c83a); on(19, 13, 27, 6, 0x2f6ab8, 0xf4f4f0); on(-20, -13, 28, 6, 0xc8392e, 0x3a8a5a); on(20, -13, 26, 6, 0xf0c83a, 0x2f8a5a); on(-1, 17, 32, 6.6, 0xc8392e, 0xf4f4f0); on(0, -18, 30, 6, 0x2f6ab8, 0x3aa87a); p.cyl(7, 9, 40, 0, 0, 0, b, 8).cone(8, 26, 0, 40, 0, 0xc4634a, 8).cyl(1.8, 1.8, 3, 0, 63, 0, w, 8).wall(new THREE.LatheGeometry([[0.6, 0], [1, 0.42], [0.9, 0.85], [0.5, 1.25], [0.05, 1.9]].map(([a, q]) => new THREE.Vector2(a * 2.8, q * 2.8)), 12).translate(0, 66, 0), 0xe8c04a).cyl(0.15, 0.15, 5, 0, 71, 0, 0xe8c04a, 5);
  },
  'star-tower'(p) { const r = 0xa83a30, g = 0x3f7a5c, w = 0xf0e8dc; p.box(120, 15, 6, 0, 0, 0, r); for (let i = -19; i <= 19; i++) if (Math.abs(i) > 2) p.box(1.8, 4, 6, i * 3.1, 15, 0, r); p.box(17, 38, 17, 0, 0, 0, r).box(18.6, 1.6, 18.6, 0, 38, 0, w).box(12, 15, 12, 0, 39.6, 0, r); for (let k = 0; k < 2; k++) p.clock(4.2, 0, 47, 6.3); p.pyramid(8.6, 5, 0, 54.6, 0, g).cyl(3.4, 4, 7, 0, 58, 0, w, 8).cone(4.6, 19, 0, 65, 0, g, 8); const st = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? 1.1 : 2.8; if (i) st.lineTo(Math.cos(a) * q, Math.sin(a) * q); else st.moveTo(Math.cos(a) * q, Math.sin(a) * q); } p.lamp(new THREE.ShapeGeometry(st).translate(0, 86.6, 0.2), 0xff4a3a); for (const x of [-56, 56]) p.box(11, 26, 11, x, 0, 0, r).pyramid(8.4, 17, x, 26, 0, g); },
  'tiered-tower'(p) { const s = 0xdcd0b8, d = 0xc0b294; for (const [w, h, y] of [[74, 26, 0], [46, 44, 0], [26, 76, 0], [17, 92, 0]]) p.box(w, h, w * 0.5, 0, y, 0, s).box(w + 1.2, 1.4, w * 0.5 + 1.2, 0, h, 0, d).windows(w - 2, h - 2, 0, 1, w * 0.25 + 0.1, Math.round(w / 3.2), Math.round(h / 4), 0.42, 0.56, 0xffd89a); for (const [x, y] of [[-34, 26], [34, 26], [-20, 44], [20, 44], [-11, 76], [11, 76]]) p.box(4, 6, 4, x, y, 0, s).pyramid(3.2, 6, x, y + 6, 0, d); p.cyl(5, 6.6, 9, 0, 92, 0, s, 8).cone(4.8, 22, 0, 101, 0, 0xc8b070, 8).cyl(0.2, 0.3, 7, 0, 122, 0, 0xe8c04a, 5); },
  'round-temple'(p) { const w = 0xf0ece0, r = 0xb0342a, b = 0x2c4a86, g = 0xe0b040; for (let i = 0; i < 3; i++) p.cyl(36 - i * 6, 37 - i * 6, 3.4, 0, i * 3.4, 0, w, 40).wall(new THREE.TorusGeometry(35.6 - i * 6, 0.4, 4, 40).rotateX(Math.PI / 2).translate(0, i * 3.4 + 4.6, 0), 0xfafaf4); for (let i = 0; i < 3; i++) { const rr = 15 - i * 3.2, y = 10.2 + i * 12; p.cyl(rr, rr, 8, 0, y, 0, r, 28).lamp(new THREE.CylinderGeometry(rr + 0.1, rr + 0.1, 3.4, 28, 1, true).translate(0, y + 3.4, 0), 0xffc46a).cyl(rr + 0.8, rr + 0.8, 1.2, 0, y + 7.2, 0, 0x2f7a6a, 28); p.wall(new THREE.CylinderGeometry(i === 2 ? 0.8 : rr * 0.74, rr + 5, i === 2 ? 11 : 4.6, 32).translate(0, y + (i === 2 ? 13.6 : 10.4), 0), b); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; p.cyl(0.55, 0.55, 8, Math.cos(a) * (rr + 1.4), y, Math.sin(a) * (rr + 1.4), 0x8a2a22, 6); } } p.wall(new THREE.SphereGeometry(1.9, 12, 10).translate(0, 54.6, 0), g); },
  'gate-hall'(p) { const r = 0xb0382c, y = 0xe0a030, w = 0xe8e2d4, roof = (W, D, H, yy) => p.wall(new THREE.CylinderGeometry(0.5, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).scale(W, H, D).translate(0, yy + H / 2, 0), y).box(W * 0.72, 1.2, 1.6, 0, yy + H, 0, 0xc88a24).box(W, 0.8, D, 0, yy - 0.6, 0, 0x2f7a6a); p.box(112, 20, 26, 0, 0, 0, r).box(114, 1.4, 28, 0, 20, 0, w); for (const x of [-34, -17, 0, 17, 34]) p.lamp(new THREE.PlaneGeometry(x ? 6 : 8, x ? 8 : 10).translate(x, x ? 4 : 5, 13.1), 0xffb050).lamp(new THREE.CircleGeometry(x ? 3 : 4, 14, 0, Math.PI).translate(x, x ? 8 : 10, 13.1), 0xffb050); p.box(78, 9, 18, 0, 21.4, 0, r).windows(74, 7, 0, 22, 9.2, 13, 1, 0.6, 0.8, 0xffc060); roof(94, 30, 6, 30.6); p.box(62, 6, 14, 0, 36, 0, r); roof(78, 24, 8, 42); for (let i = -6; i <= 6; i++) p.cyl(0.8, 0.8, 9, i * 6, 21.4, 11, 0x8a2a22, 8); },
  'loop-tower'(p) { const c = 0x8a98a4, B = (w, h, d, x, y, z) => p.box(w, h, d, x, y, z, c); B(24, 78, 22, -22, 0, 0); B(22, 88, 24, 26, 0, -16); B(70, 18, 22, 2, 0, 0); B(24, 18, 40, 26, 0, -10); B(72, 20, 22, 2, 72, 0); B(24, 20, 42, 26, 72, -10); for (const [x, w, y, h, z] of [[-22, 22, 20, 50, 11.2], [2, 66, 74, 16, 11.2], [2, 66, 2, 14, 11.2]]) p.windows(w, h, x, y, z, Math.round(w / 3), Math.round(h / 4), 0.8, 0.5, 0xffe2b0); for (let i = 0; i < 6; i++) p.rod([-33 + i * 12, 72, 11.4], [-27 + i * 12, 92, 11.4], 0.3, 0xd0d8de, 3).rod([-33 + i * 12, 92, 11.4], [-27 + i * 12, 72, 11.4], 0.3, 0xd0d8de, 3); },
  // ---- Buenos Aires, Montreal
  obelisk(p) { const w = 0xf4f1ea; p.box(16, 5, 16, 0, 0, 0, w); const g = new THREE.CylinderGeometry(0.62, 1, 1, 4, 1).rotateY(Math.PI / 4).scale(7.4, 78, 7.4).translate(0, 44, 0); p.wall(g, w).pyramid(4.7, 8, 0, 83, 0, w); for (const y of [80]) p.windows4(3, 2, 0, y, 0, 1, 1, 0.3, 0.8, 0xffe2a0); p.lamp(new THREE.PlaneGeometry(2.2, 5).translate(0, 7.5, 7.2), 0xffd48a); for (const [x, h, c] of [[-46, 34, 0xe0d2b4], [-29, 40, 0xd4c4a4], [30, 42, 0xe4d8bc], [48, 36, 0xccbc9c]]) p.box(16, h, 16, x, 0, -14, c).windows(14, h - 3, x, 2, -5.9, 5, Math.round(h / 3.8), 0.44, 0.6).dome(5, x, h, -14, 0x5a6a72, 1.3); },
  'congress-dome'(p) { const s = 0xe4dcc8, g = 0x6fa48e; p.box(96, 22, 32, 0, 0, 0, s).box(98, 1.8, 34, 0, 22, 0, 0xcfc4a8).windows(92, 17, 0, 2, 16.2, 20, 3, 0.4, 0.62, 0xffd48a).box(28, 28, 36, 0, 0, 2, s); for (let i = 0; i < 6; i++) p.cyl(1.4, 1.6, 18, -11 + i * 4.4, 5, 21, 0xf0eadc, 9); p.wall(new THREE.CylinderGeometry(1, 1, 3, 3, 1).rotateX(-Math.PI / 2).scale(15, 5, 1).translate(0, 26, 21), s); p.cyl(13, 14, 14, 0, 28, 0, s, 24).lamp(new THREE.CylinderGeometry(13.6, 13.7, 7, 24, 1, true).translate(0, 36, 0), 0xffd48a); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; p.cyl(0.9, 0.9, 12, Math.cos(a) * 14.4, 29, Math.sin(a) * 14.4, 0xf0eadc, 7); } p.cyl(15, 15, 1.4, 0, 42, 0, 0xcfc4a8, 24).dome(13, 0, 43.4, 0, g, 1.6).cyl(2.4, 2.8, 7, 0, 63, 0, s, 10).cone(2.6, 9, 0, 70, 0, g, 10); for (const x of [-42, 42]) p.cyl(5, 5.4, 9, x, 23, 6, s, 12).dome(5.4, x, 32, 6, g, 1.4); },
  'leaning-mast'(p) { const w = 0xf2f2ec; p.wall(new THREE.SphereGeometry(1, 36, 10, 0, TAU, 0, Math.PI / 2).scale(56, 18, 40).translate(12, 0, 0), w).wall(new THREE.TorusGeometry(26, 2.2, 6, 36).rotateX(Math.PI / 2).scale(1.1, 1, 0.8).translate(12, 15.4, 0), 0xcfd4d6); for (let i = 0; i < 26; i++) { const a = i / 26 * TAU; p.rod([12 + Math.cos(a) * 57, 0, Math.sin(a) * 41], [12 + Math.cos(a) * 30, 15.4, Math.sin(a) * 21], 0.9, 0xe2e4e0, 4); if (i % 2) p.lamp(new THREE.PlaneGeometry(6, 3).rotateY(Math.PI / 2 - a).translate(12 + Math.cos(a) * 56.6, 3, Math.sin(a) * 40.6), 0xffe2b0); } let last = [-48, 0, 0]; for (let i = 1; i <= 12; i++) { const u = i / 12, n = [-48 + 52 * u ** 1.5, 84 * u ** 0.86, 0], t = 7.5 - 4 * u; p.rod(last, n, t, w, 10); last = n; } p.box(15, 5, 9, 4, 82, 0, 0xdfe4e6).lamp(new THREE.PlaneGeometry(13, 2).translate(4, 84.6, 4.7), 0xffe2b0); for (let i = 0; i < 7; i++) p.rod([4, 82, 0], [6 + i * 4, 17, (i - 3) * 5], 0.18, 0x9aa4aa, 3); },
  'cross-hill'(p) { p.wall(new THREE.SphereGeometry(1, 34, 9, 0, TAU, 0, Math.PI / 2).scale(150, 60, 60), 0x43703a).wall(new THREE.SphereGeometry(1, 26, 8, 0, TAU, 0, Math.PI / 2).scale(90, 44, 50).translate(-96, 0, 6), 0x4a7a3e); for (let i = 0; i < 90; i++) { const a = i * 2.39996, q = Math.sqrt((i + 1) / 91) * 0.92, x = Math.cos(a) * q * 150, z = Math.abs(Math.sin(a)) * q * 60; p.wall(new THREE.IcosahedronGeometry(5 + i % 4, 0).translate(x, 60 * Math.sqrt(1 - q * q) + 1, z), [0x3a6834, 0x4e7e3e, 0x5a8a40, 0x9a6a34][i % 4 === 3 && i % 3 ? 1 : i % 4]); } p.lamp(new THREE.BoxGeometry(1.8, 24, 1).translate(24, 70, 12), 0xffffff).lamp(new THREE.BoxGeometry(13, 1.8, 1).translate(24, 74, 12), 0xffffff).box(1.2, 23, 0.8, 24, 58, 11, 0xd8dcde); },
  geodesic(p) { const g = new THREE.IcosahedronGeometry(24, 3), q = g.attributes.position, seen = new Set(); for (let i = 0; i < q.count; i += 3) for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) { const A = [0, 1, 2].map((k) => +q.getComponent(i + a, k).toFixed(2)), B = [0, 1, 2].map((k) => +q.getComponent(i + b, k).toFixed(2)); if (A[1] < -14 || B[1] < -14) continue; const k = [A.join(), B.join()].sort().join('|'); if (seen.has(k)) continue; seen.add(k); p.rod([A[0], A[1] + 14, A[2]], [B[0], B[1] + 14, B[2]], 0.28, 0xc8d4dc, 3); } p.box(20, 12, 14, 0, 0, 0, 0xe4e8ea).windows(18, 9, 0, 1, 7.2, 6, 3, 0.7, 0.6, 0xbfe6ff).box(12, 8, 10, 4, 12, 0, 0xd4dade); },
  'green-basilica'(p) { const s = 0xcfc8b8, g = 0x6fb09a; p.box(40, 24, 50, 0, 0, 0, s).cyl(15, 16, 13, 0, 24, -4, s, 24).dome(16, 0, 37, -4, g, 1.3).cyl(2.4, 2.8, 6, 0, 57, -4, s, 10).dome(2.8, 0, 63, -4, g, 1.6); for (let i = 0; i < 8; i++) p.cyl(1.2, 1.3, 16, -14 + i * 4, 4, 26, 0xe4decf, 8); p.box(36, 3, 6, 0, 20, 26, s); for (const x of [-16, 16]) p.box(8, 38, 8, x, 0, 20, s).dome(4.6, x, 38, 20, g, 1.5); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; p.lamp(new THREE.PlaneGeometry(2, 6).rotateY(a).translate(Math.sin(a) * 15.8, 31, -4 + Math.cos(a) * 15.8), 0xffd48a); } },
};
Parts.prototype._far = function far(g) { g.attributes.aFar.array.fill(this.haze); return g.applyMatrix4(this.m); };   // a part made in another list, moved into this one

/** Add landmark `id` at tennis angle `a`, `r` metres out, facing the court. Returns the ground it takes up: { a0, a1, r }, angles with a margin. */
export function addHero(parts, id, a, r, scale = 1) {
  const f = BUILD[id]; if (!f) throw new Error('no landmark ' + id);
  parts.m.makeRotationY(-a).scale(new THREE.Vector3(scale, scale, scale)).setPosition(Math.sin(a) * r, 0, -Math.cos(a) * r);
  parts.haze = Math.min(0.42, Math.max(0, (r - 120) / 420)); parts.lo = parts.hi = 0; f(parts); parts.m.identity(); parts.haze = 0;
  return { a0: a + (parts.lo * scale - 7) / r, a1: a + (parts.hi * scale + 7) / r, r };
}
export const heroIds = () => Object.keys(BUILD);
