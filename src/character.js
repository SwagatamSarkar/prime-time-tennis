// What makes each venue itself (visual pass 4): what grows or stands along the side walls, the banners in the corners, how the rim of the
// bowl is roofed and how it is lit. Most of it is in the match frame (the side walls) and the rest shows in the title sweep and replays.
// Everything is code; static parts are merged by colour. Metres, y up, the net at the origin, the court along z.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { BX, BZ, bag } from './courtside.js';

const TAU = Math.PI * 2;
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

/**
 * edge: what stands on the side walls. rim: the roofing round the top of the bowl. lamps: 'banks' (a ring of them), 'masts' (four towers) or
 * 'strip' (a lit band). flowers: the blooms' colours where something flowers.
 */
export const CHARACTER = {
  melbourne:   { edge: 'ribbon', rim: 'canopy', lamps: 'banks' },
  paris:       { edge: 'planters', rim: 'awning', lamps: 'masts', flowers: [0xf4f0e8, 0xd8362c] },
  london:      { edge: 'ivy', rim: 'canopy', lamps: 'strip', flowers: [0x8e5ec8, 0xf4f0f8] },
  newyork:     { edge: 'ribbon', rim: 'open', lamps: 'banks' },
  palmsprings: { edge: 'palms', rim: 'sails', lamps: 'masts' },
  montecarlo:  { edge: 'balustrade', rim: 'awning', lamps: 'masts', flowers: [0xe8486a, 0xf8d0d8] },
  tokyo:       { edge: 'ribbon', rim: 'open', lamps: 'strip' },
  leipzig:     { edge: 'ivy', rim: 'awning', lamps: 'masts', flowers: [0xf2d23a, 0xf4f0e8] },
  miami:       { edge: 'palms', rim: 'sails', lamps: 'masts' },
  madrid:      { edge: 'planters', rim: 'canopy', lamps: 'strip', flowers: [0xe83a2a, 0xf2b23a] },
  rome:        { edge: 'pines', rim: 'arches', lamps: 'masts' },
  dubai:       { edge: 'palms', rim: 'sails', lamps: 'strip' },
  shanghai:    { edge: 'ribbon', rim: 'canopy', lamps: 'strip' },
  moscow:      { edge: 'balustrade', rim: 'open', lamps: 'strip', flowers: [] },
  barcelona:   { edge: 'pines', rim: 'arches', lamps: 'masts' },
  buenosaires: { edge: 'planters', rim: 'awning', lamps: 'masts', flowers: [0x8ac8f0, 0xf4fbff] },
  montreal:    { edge: 'planters', rim: 'awning', lamps: 'banks', flowers: [0xd8362c, 0xf4f0e8] },
  beijing:     { edge: 'lanterns', rim: 'eaves', lamps: 'strip' },
  belgrade:    { edge: 'ivy', rim: 'arches', lamps: 'masts', flowers: [0xd8362c, 0xf4f0e8] },
  rio:         { edge: 'palms', rim: 'sails', lamps: 'masts' },
};
export const characterOf = (venue) => CHARACTER[venue.id] || CHARACTER.melbourne;

const EDGE_X = BX + 0.4, TOP = 2.3;                          // the side walls: their centre line and their top
/** Evenly spaced places along both side walls. */
function along(step, fn) { for (const s of [-1, 1]) for (let z = -BZ + 1.2, i = 0; z <= BZ - 1.2 + 1e-6; z += step, i++) fn(s * EDGE_X, z, s, i); }

/** A low-poly tuft. */
function tuft(b, key, x, y, z, r, sy = 1) { const g = new THREE.IcosahedronGeometry(r, 0); g.scale(1, sy, 1); g.translate(x, y, z); b.add(key, g); }

const EDGES = {
  ivy(b, venue, c, rnd) {
    const greens = [0x2f6a2c, 0x3f8436, 0x255522];
    along(0.42, (x, z, s) => { tuft(b, greens[(rnd() * 3) | 0], x - s * 0.05, TOP + 0.05 + rnd() * 0.1, z + (rnd() - 0.5) * 0.2, 0.24 + rnd() * 0.1, 0.75); if (rnd() < 0.7) tuft(b, greens[(rnd() * 3) | 0], x - s * 0.19, TOP - 0.25 - rnd() * 0.5, z, 0.14 + rnd() * 0.08); });
    along(1.3, (x, z, s) => { for (let k = 0; k < 4; k++) tuft(b, c.flowers[k % c.flowers.length], x - s * (0.16 + rnd() * 0.1), TOP + 0.14 + rnd() * 0.16, z + (rnd() - 0.5) * 0.7, 0.085); });
  },
  planters(b, venue, c, rnd) {
    along(2.3, (x, z, s) => {
      b.box(0xc8b8a0, 0.5, 0.3, 1.5, x, TOP + 0.15, z); b.box(0x8a7a64, 0.54, 0.05, 1.54, x, TOP + 0.3, z);
      for (let k = 0; k < 6; k++) { const dz = -0.6 + k * 0.24; tuft(b, 0x35702e, x, TOP + 0.38, z + dz, 0.18); tuft(b, c.flowers[k % c.flowers.length], x - s * 0.06, TOP + 0.5 + rnd() * 0.08, z + dz, 0.11); }
    });
  },
  balustrade(b) {
    const stone = 0xe8e2d2;
    along(0.55, (x, z) => b.cyl(stone, 0.055, 0.09, 0.56, x, TOP + 0.3, z, 6));
    for (const s of [-1, 1]) { b.box(stone, 0.28, 0.11, 2 * BZ - 1.4, s * EDGE_X, TOP + 0.63, 0); b.box(stone, 0.28, 0.07, 2 * BZ - 1.4, s * EDGE_X, TOP + 0.03, 0); }
    along(4.4, (x, z) => { b.box(stone, 0.34, 0.8, 0.34, x, TOP + 0.4, z); tuft(b, stone, x, TOP + 0.92, z, 0.15); });
  },
  palms(b, venue, c, rnd) {
    along(5.2, (x, z) => {
      const h = 1.5 + rnd() * 0.5, y = TOP + 0.4 + h;
      b.cyl(0xb8643a, 0.3, 0.22, 0.42, x, TOP + 0.21, z, 8); b.rod(0x8a6a44, [x, TOP + 0.4, z], [x + 0.12, y, z], 0.07);
      for (let k = 0; k < 7; k++) {
        const a = k / 7 * TAU + rnd() * 0.3, mx = x + 0.12 + Math.sin(a) * 0.52, mz = z + Math.cos(a) * 0.52;
        for (const [px, py, pz, len, tilt] of [[(x + 0.12 + mx) / 2, y + 0.16, (z + mz) / 2, 0.6, -0.45], [mx + Math.sin(a) * 0.28, y + 0.12, mz + Math.cos(a) * 0.28, 0.58, 0.55]]) {
          const g = new THREE.ConeGeometry(0.13, len, 4); g.rotateX(Math.PI / 2); g.scale(1, 0.22, 1); g.rotateX(tilt); g.rotateY(a); g.translate(px, py, pz); b.add(k % 2 ? 0x2f7a34 : 0x3f9240, g);
        }
      }
      tuft(b, 0x6a4a2a, x + 0.12, y, z, 0.13);
    });
  },
  pines(b, venue, c, rnd) {
    along(3.1, (x, z) => {
      const h = 1.7 + rnd() * 0.7;
      b.cyl(0xb06a44, 0.26, 0.19, 0.36, x, TOP + 0.18, z, 8); b.cyl(0x1f4a2a, 0.02, 0.27, h, x, TOP + 0.36 + h / 2, z, 7); b.cyl(0x295a32, 0.02, 0.33, h * 0.6, x, TOP + 0.36 + h * 0.3, z, 7);
    });
  },
  lanterns(b) {
    const red = 0xd8261c, gold = 0xe8b840;
    for (const s of [-1, 1]) b.box(0x3a100c, 0.07, 0.07, 2 * BZ - 1.4, s * EDGE_X, TOP + 1.25, 0);
    along(5.2, (x, z) => b.cyl(0x3a100c, 0.06, 0.07, 1.25, x, TOP + 0.62, z, 6));
    along(1.73, (x, z, s, i) => { tuft(b, red, x, TOP + 0.94, z, 0.25, 0.85); b.cyl(gold, 0.12, 0.12, 0.05, x, TOP + 1.16, z, 8); b.cyl(gold, 0.1, 0.1, 0.05, x, TOP + 0.73, z, 8); if (i % 2) b.box(gold, 0.04, 0.22, 0.04, x, TOP + 0.6, z); });
  },
  ribbon() { /* built below: it moves */ },
};

/** A lit strip along the top of the side walls that slides past: blocks, the venue's short name, chevrons. */
function ribbon(venue) {
  const cv = canvas(512, 32), g = cv.getContext('2d'), L = venue.look;
  g.fillStyle = '#070a10'; g.fillRect(0, 0, 512, 32); g.fillStyle = hexs(L.trim);
  for (let k = 0; k < 4; k++) { const x = 40 + k * 26; g.beginPath(); g.moveTo(x, 4); g.lineTo(x + 14, 16); g.lineTo(x, 28); g.lineTo(x + 8, 16); g.closePath(); g.fill(); }
  g.fillRect(176, 13, 70, 6); g.fillRect(420, 13, 60, 6);
  g.fillStyle = '#ffffff'; g.font = '800 24px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(venue.tournament.toUpperCase().slice(0, 24), 332, 17);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(4, 1); tex.anisotropy = 4;
  const grp = new THREE.Group(), mat = new THREE.MeshBasicMaterial({ map: tex });
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * BZ, 0.36), mat); m.position.set(s * (EDGE_X - 0.165), TOP - 0.2, 0); m.rotation.y = -s * Math.PI / 2; grp.add(m); }
  return { group: grp, step(now) { tex.offset.x = (now * 0.00004) % 1; } };
}

/** Tall banners in the venue's colours in the four corners, with its short name down them. */
function banners(venue, b) {
  const cv = canvas(128, 384), g = cv.getContext('2d'), L = venue.look;
  g.fillStyle = hexs(L.wall); g.fillRect(0, 0, 128, 384); g.fillStyle = hexs(L.trim); g.fillRect(0, 0, 128, 26); g.fillRect(0, 358, 128, 26); g.fillRect(12, 34, 6, 316); g.fillRect(110, 34, 6, 316);
  g.fillStyle = hexs(L.boardText); g.font = '800 76px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; [...venue.short].slice(0, 3).forEach((ch, i) => g.fillText(ch, 64, 96 + i * 96));
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const mat = new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide }), grp = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (BX + 1.15), z = sz * (BZ - 0.6);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 3.4), mat); m.position.set(x, 3.6, z); m.rotation.y = Math.atan2(-x, -z); grp.add(m);
    b.cyl(0xd8dce2, 0.05, 0.06, 5.5, x, 2.75, z + sz * 0.06, 6); tuft(b, 0xf2c23a, x, 5.55, z + sz * 0.06, 0.1);
  }
  return grp;
}

/** The roofing round the top of the bowl. `top` = { A, B, y }: the half-axes and height of the back wall's lip; `ring(A, B, n)` and `atLen` come from the arena. */
function rimWork(venue, c, b, top, around) {
  const { y } = top, L = venue.look;
  const place = (n, out, fn) => around(top.A + out, top.B + out, n).forEach(([x, z], i) => fn(x, z, Math.atan2(-x, -z), i));
  const slab = (key, w, h, d, x, py, z, a, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(tilt); g.rotateY(a); g.translate(x, py, z); b.add(key, g); };
  if (c.rim === 'canopy') place(48, -1.6, (x, z, a, i) => { slab(i % 2 ? 0xe4e8ee : 0xcfd5de, 6.4, 0.25, 4.6, x, y + 2.2, z, a, -0.12); if (i % 4 === 0) slab(0x59606a, 0.3, 2.6, 0.3, x * 1.03, y + 0.9, z * 1.03, a); });
  if (c.rim === 'eaves') place(48, -1.2, (x, z, a, i) => { slab(0xb02a1c, 6, 0.5, 4.2, x, y + 2.0, z, a, -0.22); slab(0xe8b840, 6, 0.22, 0.3, x * 0.965, y + 1.45, z * 0.965, a); if (i % 3 === 0) slab(0x6a1a12, 0.5, 2.4, 0.5, x, y + 0.7, z, a); });
  if (c.rim === 'awning') place(64, -0.8, (x, z, a, i) => { slab(i % 2 ? 0xf2efe6 : L.trim, 4.4, 0.14, 2.6, x, y + 1.5, z, a, -0.34); });
  if (c.rim === 'sails') place(20, 0, (x, z, a, i) => {
    const up = i % 2 ? 6.2 : 4.2, inx = x * 0.86, inz = z * 0.86, w = 7.2, tx = Math.cos(a) * w, tz = -Math.sin(a) * w;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x - tx, y + 1.4, z - tz, x + tx, y + 1.4, z + tz, inx, y + up, inz], 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(6), 2)); b.add('sail', g);
    b.rod(0x9aa0a8, [x * 1.02, y - 0.5, z * 1.02], [inx, y + up, inz], 0.14);
  });
  if (c.rim === 'arches') place(56, -0.4, (x, z, a) => { slab(0xd8c4a0, 0.7, 3.2, 0.7, x, y + 1.5, z, a); const g = new THREE.TorusGeometry(2.1, 0.3, 4, 10, Math.PI); g.translate(2.6, 0, 0); g.rotateY(a); g.translate(x, y + 2.9, z); b.add(0xd8c4a0, g); });
  if (c.rim === 'open') place(80, -0.2, (x, z, a, i) => { if (i % 5 === 0) slab(0x59606a, 0.2, 3.2, 0.2, x, y + 1.5, z, a); slab(L.trim, 4.2, 0.12, 0.12, x, y + 1.2, z, a); });
}

/**
 * Everything above, for a venue. `top` = the back lip of the highest tier; `around(A, B, n)` gives n points evenly round that rounded rectangle.
 * Returns { group, step(now) }.
 */
export function buildCharacter(venue, top, around) {
  const c = characterOf(venue), grp = new THREE.Group(), rnd = forkRng(17, 'character:' + venue.id);
  const sail = new THREE.MeshLambertMaterial({ color: 0xf6f2e8, side: THREE.DoubleSide, emissive: 0x2a2824 });
  const raw = bag(), b = { ...raw, add: (key, g) => raw.add(key === 'sail' ? sail : key, g) };
  EDGES[c.edge](b, venue, c, rnd);
  const moving = c.edge === 'ribbon' ? ribbon(venue) : null; if (moving) grp.add(moving.group);
  grp.add(banners(venue, b));
  rimWork(venue, c, b, top, around);
  raw.build(grp);
  return { group: grp, step(now) { moving?.step(now); } };
}
