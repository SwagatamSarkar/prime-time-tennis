// What stands on and around the court (visual pass 3): the lines, the net, the boards and walls, the speed clocks, the umpire's chair,
// the players' benches and the small things at the corners. Everything is code; nothing is a file. Static parts are merged by material,
// so the furniture costs a handful of draw calls. Metres, y up, the net at the origin, the court along z.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { COURT, NET_HALF, netHeight } from './courts.js';

export const BX = 10.2, BZ = 19.4;                           // the sponsor boards: sidelines, back walls
export const CHAIR = { x: NET_HALF + 1.1, z: 0, seatY: 2.15 };                 // the umpire's chair (seatY: its platform)
export const BENCH = [[-(BX - 1.5), -3.6], [-(BX - 1.5), 3.6]];               // the players' chairs, facing +x
export const SPONSORS = [['NOVAFLEX', '#e8322b'], ['AEROLINE', '#2f6fd8'], ['KITE BANK', '#10a58a'], ['ORBITAL', '#f2b705'], ['SOLIS ENERGY', '#ff7a1a'], ['PRIMEWATCH', '#8a4fd8'], ['ALTO MOTORS', '#d8d8de'], ['FJORD TEA', '#2fb25a']];

const TAU = Math.PI * 2;
const FONT = '"Helvetica Neue",Arial,sans-serif';
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const mixHex = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const rgba = (n, a = 1) => `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function canvasTexture(cv, aniso = 4) { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t; }
/** Shrink the font until `text` fits `max` pixels. */
function fitText(g, text, size, max, weight = 800) {
  g.font = `${weight} ${size}px ${FONT}`; const w = (g.measureText(text) || {}).width || 1;
  if (w > max) g.font = `${weight} ${Math.floor(size * max / w)}px ${FONT}`;
}

/** Collects geometries per colour (or material) and adds one mesh for each. */
export function bag() {
  const lists = new Map();
  const put = (key, geo) => { if (!lists.has(key)) lists.set(key, []); lists.get(key).push(geo.index ? geo.toNonIndexed() : geo); };
  const up = new THREE.Vector3(0, 1, 0);
  return {
    box(key, w, h, d, x, y, z, ry = 0, rz = 0, rx = 0) { const g = new THREE.BoxGeometry(w, h, d); g.rotateX(rx); g.rotateZ(rz); g.rotateY(ry); g.translate(x, y, z); put(key, g); },
    cyl(key, rTop, rBottom, h, x, y, z, seg = 8) { const g = new THREE.CylinderGeometry(rTop, rBottom, h, seg); g.translate(x, y, z); put(key, g); },
    /** A rod from point a to point b. */
    rod(key, a, b, r, seg = 6) {
      const d = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), len = d.length(), g = new THREE.CylinderGeometry(r, r, len, seg);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(up, d.normalize())); g.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); put(key, g);
    },
    add: put,
    build(group, { cast = false } = {}) {
      for (const [key, geos] of lists) {
        const mat = typeof key === 'number' ? new THREE.MeshLambertMaterial({ color: key }) : key;
        const m = new THREE.Mesh(mergeGeometries(geos), mat); m.castShadow = cast; group.add(m);
      }
      return group;
    },
  };
}

// ------------------------------------------------------------ the lines
/** Line widths, metres: a little wider than real (5 and 10 cm), so they hold from the match camera. */
export const LINE_W = 0.07, BASE_W = 0.12;
/** The court's lines as their own thin quads: painted on the ground canvas they were under a pixel wide and came out soft. */
export function buildLines(venue, wet = false) {
  const pos = [], nor = [];
  const quad = (x0, z0, x1, z1) => { const y = 0.004; pos.push(x0, y, z0, x0, y, z1, x1, y, z0, x1, y, z0, x0, y, z1, x1, y, z1); for (let i = 0; i < 6; i++) nor.push(0, 1, 0); };
  const across = (z, x0, x1, w) => quad(x0, z - w / 2, x1, z + w / 2), along = (x, z0, z1, w) => quad(x - w / 2, z0, x + w / 2, z1);
  const { halfL: L, halfW: W, halfWD: D, serviceZ: S } = COURT;
  for (const s of [-1, 1]) {
    across(s * (L - BASE_W / 2), -D - LINE_W / 2, D + LINE_W / 2, BASE_W);        // baselines (their outer edge is the court's edge)
    across(s * S, -W, W, LINE_W);                                                  // service lines
    along(s * D, -L, L, LINE_W); along(s * W, -L, L, LINE_W);                      // doubles and singles sidelines
    along(0, s > 0 ? L - 0.2 : -L, s > 0 ? L : -L + 0.2, LINE_W);                  // centre marks
  }
  along(0, -S, S, LINE_W);                                                          // centre service line
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const colour = wet ? mixHex(venue.look.lines, 0x20304a, 0.18) : mixHex(venue.look.lines, 0x808078, 0.04);
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: colour, polygonOffset: true, polygonOffsetFactor: -1 })); m.receiveShadow = true; m.name = 'lines';
  return m;
}

// ------------------------------------------------------------ the net
/** One tile of mesh: eight cells of 4.5 cm. Without an alpha test the far net fades to an even veil instead of crawling or vanishing. */
function netTexture() {
  const cv = canvas(128, 128), g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128); g.fillStyle = 'rgba(14,16,20,0.92)';
  for (let i = 0; i < 128; i += 16) { g.fillRect(i, 0, 3, 128); g.fillRect(0, i, 128, 3); }
  g.fillStyle = 'rgba(14,16,20,0.16)'; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
/** A strip that follows the net's sag, from `lo(h)` to `hi(h)` where h is the net's height there, at depth z. */
function netStrip(lo, hi, z, uvScale = 0, N = 40) {
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= N; i++) {
    const x = -NET_HALF + i * (2 * NET_HALF / N), h = netHeight(x), a = lo(h), b = hi(h);
    pos.push(x, a, z, x, b, z); uv.push(x * uvScale, a * uvScale, x * uvScale, b * uvScale);
    if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export const TAPE = 0.075;
export function buildNet(venue, dim = false) {   // `dim`: High under lights greys the tape a little, or the bloom turns it into a neon tube
  const grp = new THREE.Group(), white = new THREE.MeshBasicMaterial({ color: dim ? 0xd0d0d0 : 0xf4f4f2, side: THREE.DoubleSide });
  // the mesh stops under the tape: drawn through it the two fought for the same pixels and the tape came out ragged
  const net = new THREE.Mesh(netStrip(() => 0.015, (h) => h - TAPE, 0, 1 / 0.36), new THREE.MeshBasicMaterial({ map: netTexture(), transparent: true, side: THREE.DoubleSide, depthWrite: false })); net.name = 'net'; grp.add(net);
  const w = bag();
  for (const z of [-0.014, 0.014]) w.add(white, netStrip((h) => h - TAPE, (h) => h, z));
  { // the tape's top edge, and the centre strap with its anchor
    const top = [], N = 40;
    for (let i = 0; i < N; i++) { const x0 = -NET_HALF + i * (2 * NET_HALF / N), x1 = x0 + 2 * NET_HALF / N, a = netHeight(x0), b = netHeight(x1); top.push(x0, a, -0.014, x0, a, 0.014, x1, b, -0.014, x1, b, -0.014, x0, a, 0.014, x1, b, 0.014); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(top, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(top.length / 3 * 2), 2)); w.add(white, g);
    w.box(white, 0.06, netHeight(0), 0.03, 0, netHeight(0) / 2, 0);
  }
  w.build(grp);
  const b = bag(), H = COURT.postH, post = mixHex(venue.look.wall, 0x000000, 0.25), metal = 0xb8bec6, dark = 0x14171c;
  b.add(dark, netStrip(() => 0, () => 0.035, 0));                                                    // the bottom band
  for (const s of [-1, 1]) {
    const x = s * (NET_HALF + 0.04);
    b.cyl(post, 0.07, 0.075, H + 0.03, x, (H + 0.03) / 2, 0, 12); b.cyl(metal, 0.085, 0.085, 0.035, x, H + 0.045, 0, 12); b.cyl(dark, 0.11, 0.12, 0.03, x, 0.015, 0, 12);
    b.box(white, 0.05, H - 0.02, 0.035, s * (NET_HALF - 0.04), (H - 0.02) / 2, 0);                   // the side band
    const sx = s * (COURT.halfW + 0.914), sh = netHeight(sx);
    b.cyl(post, 0.019, 0.019, sh, sx, sh / 2, 0.03, 8); b.cyl(metal, 0.026, 0.026, 0.03, sx, sh + 0.012, 0.03, 8);   // the singles sticks
  }
  b.cyl(metal, 0.05, 0.05, 0.05, NET_HALF + 0.13, 0.72, 0, 10); b.rod(metal, [NET_HALF + 0.14, 0.72, 0], [NET_HALF + 0.2, 0.6, 0.06], 0.012);   // the winder
  return b.build(grp);
}

// ------------------------------------------------------------ boards, walls and clocks
export const PANEL_M = 2.1;                                   // the width of one sponsor panel
/** Eight panels in a strip: by turns a block of the brand's colour and a dark board with its mark, so the run reads as different sponsors. */
function sponsorTexture(venue) {
  const pw = 256, cv = canvas(pw * SPONSORS.length, 128), g = cv.getContext('2d'), L = venue.look;
  SPONSORS.forEach(([name, col], i) => {
    const x = i * pw, n = parseInt(col.slice(1), 16), block = i % 2 === 0;
    g.fillStyle = hexs(block ? mixHex(n, L.board, 0.3) : L.board); g.fillRect(x, 0, pw, 128);
    g.textBaseline = 'middle'; g.textAlign = 'center';
    if (block) { g.fillStyle = '#ffffff'; fitText(g, name, 48, pw - 30); g.fillText(name, x + pw / 2, 68); }
    else {
      g.fillStyle = col;
      if (i % 4 === 1) { g.beginPath(); g.arc(x + 38, 66, 20, 0, TAU); g.fill(); g.fillStyle = hexs(L.board); g.beginPath(); g.arc(x + 46, 60, 11, 0, TAU); g.fill(); }
      else { g.beginPath(); g.moveTo(x + 18, 88); g.lineTo(x + 38, 42); g.lineTo(x + 58, 88); g.closePath(); g.fill(); }
      g.fillStyle = hexs(L.boardText); fitText(g, name, 40, pw - 82); g.fillText(name, x + 64 + (pw - 72) / 2, 68);
    }
    g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x, 0, pw, 8);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x, 118, pw, 10); g.fillRect(x, 0, 2, 128);
  });
  const t = canvasTexture(cv); t.wrapS = THREE.RepeatWrapping; return t;
}
/** The padded wall behind the boards: seams and a top cushion, with the venue's name once (end walls) or along it (side walls). */
function wallTexture(venue, name) {
  const cv = canvas(1024, 128), g = cv.getContext('2d'), L = venue.look, rnd = forkRng(31, 'wall:' + venue.id);
  g.fillStyle = hexs(L.wall); g.fillRect(0, 0, 1024, 128);
  if (venue.surface === 'grass') { for (let i = 0; i < 2600; i++) { g.fillStyle = rgba(mixHex(L.wall, rnd() < 0.5 ? 0x4c8a3a : 0x1c3a20, 0.5 + rnd() * 0.3), 0.5); g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 128, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, TAU); g.fill(); } }
  else for (let x = 0; x < 1024; x += 64) { g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x, 0, 3, 128); g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(x + 3, 0, 2, 128); }
  g.fillStyle = 'rgba(255,255,255,0.09)'; g.fillRect(0, 0, 1024, 12);
  g.fillStyle = hexs(L.trim); g.fillRect(0, 118, 1024, 10);
  if (name) {
    g.fillStyle = hexs(L.boardText); g.textAlign = 'center'; g.textBaseline = 'middle';
    const nm = (venue.surface === 'grass' ? venue.short : venue.tournament).toUpperCase(); fitText(g, nm, 46, 440); g.fillText(nm, 512, 62);
  }
  const t = canvasTexture(cv); t.wrapS = THREE.RepeatWrapping; return t;
}

export function buildBoards(venue) {
  const grp = new THREE.Group(), tex = sponsorTexture(venue), L = venue.look;
  const board = new THREE.MeshLambertMaterial({ color: L.board }), trim = new THREE.MeshLambertMaterial({ color: L.trim });
  const mk = (len, ang, x, z, h = 1.1) => {
    const t = tex.clone(); t.repeat.set(len / (PANEL_M * SPONSORS.length), 1); t.needsUpdate = true;
    const face = new THREE.MeshBasicMaterial({ map: t, color: 0xdcdcdc });   // a little under full, so the ball still stands out
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.16), [board, board, trim, board, face, face]);
    m.position.set(x, h / 2, z); m.rotation.y = ang; grp.add(m);
  };
  mk(2 * BX, 0, 0, -BZ); mk(2 * BX, Math.PI, 0, BZ);                                // back boards (faces both ways)
  mk(2 * BZ, Math.PI / 2, -BX, 0); mk(2 * BZ, Math.PI / 2, BX, 0);                   // side boards
  // the taller walls behind the boards. An end wall carries the name once, leaving its corners for the clocks; a camera behind it sees plain padding.
  const named = wallTexture(venue, true), plain = wallTexture(venue, false), wall = new THREE.MeshLambertMaterial({ color: L.wall });
  const mkWall = (len, ang, x, z, h, front, back, rep) => {
    const skin = (src) => { const t = src.clone(); t.repeat.set(rep, 1); t.needsUpdate = true; return new THREE.MeshLambertMaterial({ map: t }); };
    const f = skin(front), m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.3), [wall, wall, wall, wall, f, back === front ? f : skin(back)]);
    m.position.set(x, 1.1 + h / 2, z); m.rotation.y = ang; grp.add(m);
  };
  mkWall(2 * BX, 0, 0, -BZ - 0.4, 2.4, named, plain, 1); mkWall(2 * BX, Math.PI, 0, BZ + 0.4, 2.4, named, plain, 1);
  mkWall(2 * BZ, Math.PI / 2, -BX - 0.4, 0, 1.2, named, named, 2 * BZ / 14); mkWall(2 * BZ, -Math.PI / 2, BX + 0.4, 0, 1.2, named, named, 2 * BZ / 14);
  return grp;
}

/** Serve-speed clocks in the corners of the two end walls. `speed(kmh)` shows the last serve; 0 clears it. */
export function buildClocks(venue) {
  const cv = canvas(384, 160), g = cv.getContext('2d'), tex = canvasTexture(cv), L = venue.look;
  const speed = (kmh = 0) => {
    g.fillStyle = '#080b10'; g.fillRect(0, 0, 384, 160); g.fillStyle = hexs(L.trim); g.fillRect(0, 0, 384, 8);
    g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#9fb0c4'; g.font = `700 28px ${FONT}`; g.fillText('SERVE', 20, 36);
    g.textAlign = 'right'; g.fillText('KM/H', 364, 36);
    g.textAlign = 'center'; g.fillStyle = '#d6e83a'; g.font = `800 92px ${FONT}`; g.fillText(kmh ? String(Math.round(kmh)) : '- - -', 192, 108);
    tex.needsUpdate = true;
  };
  speed(0);
  const face = new THREE.MeshBasicMaterial({ map: tex }), frame = bag(), grp = new THREE.Group();
  for (const s of [-1, 1]) for (const x of [-7.6, 7.6]) {
    const z = s * (BZ + 0.4 - 0.19);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.96), face); m.position.set(x, 2.25, z); m.rotation.y = s > 0 ? Math.PI : 0; grp.add(m);
    frame.box(0x14171c, 2.46, 1.12, 0.06, x, 2.25, z + s * 0.035);
  }
  frame.build(grp);
  return { group: grp, speed };
}

// ------------------------------------------------------------ the furniture
/** A printed panel: the venue's short name on the board colour. */
function plateTexture(venue, text = venue.short) {
  const cv = canvas(256, 128), g = cv.getContext('2d'), L = venue.look;
  g.fillStyle = hexs(L.board); g.fillRect(0, 0, 256, 128); g.fillStyle = hexs(L.trim); g.fillRect(0, 0, 256, 14); g.fillRect(0, 114, 256, 14);
  g.fillStyle = hexs(L.boardText); g.textAlign = 'center'; g.textBaseline = 'middle'; fitText(g, text.toUpperCase(), 74, 226); g.fillText(text.toUpperCase(), 128, 66);
  return canvasTexture(cv);
}
function plate(tex, w, h, x, y, z, ry) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex })); m.position.set(x, y, z); m.rotation.y = ry; return m; }

/** The umpire's chair: splayed legs, a ladder, a platform with the venue's panel, an armchair, a desk and a microphone. Faces -x. */
function umpireChair(b, venue) {
  const { x, z, seatY: Y } = CHAIR, frame = 0xdfe3e8, pad = mixHex(venue.look.trim, 0x101418, 0.25), dark = 0x20242a, floor = 0.02;
  const foot = (sx, sz) => [x + sx * 0.82, floor, z + sz * 0.72], head = (sx, sz) => [x + sx * 0.5, Y, z + sz * 0.46];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.rod(frame, foot(sx, sz), head(sx, sz), 0.038); b.cyl(dark, 0.07, 0.08, 0.05, x + sx * 0.82, 0.025, z + sz * 0.72); }
  const at = (sx, sz, t) => foot(sx, sz).map((v, i) => v + (head(sx, sz)[i] - v) * t);
  for (const t of [0.38, 0.74]) { b.rod(frame, at(1, -1, t), at(1, 1, t), 0.022); b.rod(frame, at(-1, 1, t), at(1, 1, t), 0.022); b.rod(frame, at(-1, -1, t), at(1, -1, t), 0.022); }
  b.box(frame, 1.14, 0.07, 1.06, x, Y - 0.01, z);                                                       // the platform (the umpire's feet rest on it)
  for (const sz of [-1, 1]) {                                                                           // rails
    b.rod(frame, [x - 0.52, Y, z + sz * 0.5], [x - 0.52, Y + 0.34, z + sz * 0.5], 0.018); b.rod(frame, [x + 0.52, Y, z + sz * 0.5], [x + 0.52, Y + 0.72, z + sz * 0.5], 0.018);
    b.rod(frame, [x - 0.52, Y + 0.34, z + sz * 0.5], [x + 0.52, Y + 0.72, z + sz * 0.5], 0.02);
  }
  // the chair
  b.box(pad, 0.56, 0.09, 0.62, x + 0.16, Y + 0.36, z); b.box(pad, 0.09, 0.72, 0.62, x + 0.46, Y + 0.74, z, 0, -0.08);
  b.box(dark, 0.42, 0.34, 0.5, x + 0.2, Y + 0.17, z);
  for (const sz of [-1, 1]) { b.box(dark, 0.5, 0.05, 0.08, x + 0.2, Y + 0.56, z + sz * 0.34); b.box(dark, 0.05, 0.2, 0.05, x + 0.02, Y + 0.45, z + sz * 0.34); }
  b.box(dark, 0.3, 0.035, 0.66, x - 0.34, Y + 0.68, z, 0, 0.12);                                        // the desk and its tablet
  b.box(0x9fc4e8, 0.18, 0.012, 0.26, x - 0.34, Y + 0.705, z - 0.08, 0, 0.12);
  b.rod(dark, [x - 0.4, Y + 0.68, z + 0.26], [x - 0.24, Y + 0.98, z + 0.14], 0.011); b.box(dark, 0.07, 0.05, 0.05, x - 0.23, Y + 0.995, z + 0.135);
  // the ladder, on the far side from the camera's usual end
  const s0 = [x, floor, z - 1.28], s1 = [x, Y, z - 0.56];
  for (const dx of [-0.24, 0.24]) { b.rod(frame, [s0[0] + dx, s0[1], s0[2]], [s1[0] + dx, s1[1], s1[2]], 0.028); b.rod(frame, [x + dx, Y, z - 0.56], [x + dx, Y + 0.45, z - 0.5], 0.018); }
  for (let i = 1; i <= 6; i++) { const t = i / 7; b.box(dark, 0.5, 0.035, 0.17, x, floor + (Y - floor) * t, s0[2] + (s1[2] - s0[2]) * t); }
}

/** One bench, facing +x: slats, a cushion, arms, a towel, a racket bag, bottles, a drinks fridge and an umbrella. */
function bench(b, venue, bz, i) {
  const x = BENCH[0][0], L = venue.look, wood = 0xe6e9ee, pad = mixHex(L.trim, 0x101418, 0.2), dark = 0x22262d, towel = 0xf4f2ec, side = bz > 0 ? 1 : -1;
  for (const dz of [-0.8, 0.8]) {
    b.rod(dark, [x + 0.24, 0, bz + dz], [x + 0.2, 0.44, bz + dz], 0.028); b.rod(dark, [x - 0.3, 0, bz + dz], [x - 0.24, 0.98, bz + dz], 0.028);
    b.box(wood, 0.52, 0.045, 0.06, x, 0.66, bz + dz); b.rod(dark, [x + 0.2, 0.44, bz + dz], [x + 0.2, 0.65, bz + dz], 0.02);
  }
  b.box(pad, 0.5, 0.09, 1.6, x, 0.46, bz);
  for (const y of [0.68, 0.84]) b.box(pad, 0.05, 0.12, 1.6, x - 0.24 - (y - 0.68) * 0.08, y, bz);
  b.box(towel, 0.54, 0.022, 0.42, x + 0.02, 0.517, bz - side * 0.45); b.box(towel, 0.022, 0.24, 0.42, x + 0.29, 0.4, bz - side * 0.45);
  // the bag: a fat cylinder on its side, with a stripe and the handles of two rackets showing
  const bag_ = new THREE.CapsuleGeometry(0.17, 0.62, 3, 10); bag_.rotateX(Math.PI / 2); bag_.scale(1, 0.95, 1); bag_.translate(x + 0.55, 0.17, bz + side * 0.5); b.add(i ? 0x2458b8 : 0xc4432f, bag_);
  b.box(0xf2f2f2, 0.36, 0.05, 0.3, x + 0.55, 0.28, bz + side * 0.5);
  for (const dx of [-0.05, 0.07]) b.rod(dark, [x + 0.55 + dx, 0.26, bz + side * 0.95], [x + 0.55 + dx, 0.34, bz + side * 1.22], 0.022);
  for (let k = 0; k < 3; k++) { const bx = x + 0.5, z = bz - side * (0.15 + k * 0.14); b.cyl(k === 1 ? 0xf2a23a : 0x9fd8f0, 0.04, 0.04, 0.22, bx, 0.11, z); b.cyl(0xf2f2f2, 0.018, 0.018, 0.04, bx, 0.24, z); }
  // the fridge
  const fz = bz + side * 1.5;
  b.box(mixHex(L.board, 0xffffff, 0.08), 0.55, 0.78, 0.62, x - 0.05, 0.39, fz); b.box(wood, 0.57, 0.05, 0.64, x - 0.05, 0.8, fz); b.box(0x0c1016, 0.02, 0.56, 0.46, x + 0.235, 0.38, fz);
  for (let k = 0; k < 4; k++) b.cyl(0x9fd8f0, 0.035, 0.035, 0.18, x + 0.25, 0.22, fz - 0.15 + k * 0.1, 6);
  // the umbrella: a pole on a weighted foot, eight panels by turns, a hanging edge
  const px = x - 0.72, pz = bz - side * 1.15, py = 2.5, R = 1.05;
  b.cyl(dark, 0.22, 0.25, 0.09, px, 0.045, pz, 12); b.cyl(wood, 0.027, 0.027, py, px, py / 2, pz);
  for (let k = 0; k < 8; k++) {
    const col = k % 2 ? 0xf4f4f0 : L.trim, a = k / 8 * TAU, c = (k + 1) / 8 * TAU;
    const p = [px + R * Math.cos(a), py, pz + R * Math.sin(a)], q = [px + R * Math.cos(c), py, pz + R * Math.sin(c)], t = [px, py + 0.34, pz];
    const verts = [...t, ...q, ...p, ...p, ...q, q[0], py - 0.12, q[2], ...p, q[0], py - 0.12, q[2], p[0], py - 0.12, p[2]];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3)); g.computeVertexNormals(); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(verts.length / 3 * 2), 2));
    b.add(col === 0xf4f4f0 ? 'canvasLight' : 'canvasTrim', g);
  }
}

export function buildFurniture(venue) {
  const grp = new THREE.Group(), L = venue.look, dark = 0x20242a, cloth = 0xf4f2ec;
  const light = new THREE.MeshLambertMaterial({ color: 0xf4f4f0, side: THREE.DoubleSide }), trim = new THREE.MeshLambertMaterial({ color: L.trim, side: THREE.DoubleSide });
  const raw = bag(), b = { ...raw, add: (key, g) => raw.add(key === 'canvasLight' ? light : key === 'canvasTrim' ? trim : key, g) };
  umpireChair(b, venue);
  BENCH.forEach(([, bz], i) => bench(b, venue, bz, i));
  // a courtside table between the benches, with ball tins
  const tx = BENCH[0][0] - 0.1;
  b.box(mixHex(L.board, 0x000000, 0.2), 0.6, 0.7, 0.9, tx, 0.35, 0); b.box(0xe6e9ee, 0.66, 0.04, 0.96, tx, 0.72, 0);
  for (let k = 0; k < 4; k++) b.cyl(k % 2 ? 0xd8362c : 0xe6e9ee, 0.045, 0.045, 0.26, tx + 0.1, 0.87, -0.27 + k * 0.18);
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    // a towel box in each corner
    const x = s * 5.7, z = e * (COURT.halfL + 5.2);
    b.box(mixHex(L.board, 0xffffff, 0.12), 0.7, 0.55, 0.45, x, 0.275, z); b.box(cloth, 0.5, 0.09, 0.32, x, 0.6, z); b.box(mixHex(L.trim, 0xffffff, 0.3), 0.5, 0.06, 0.32, x, 0.675, z);
    // a television camera on its tripod, pointed at the middle of the court
    const cx = s * (BX - 0.85), cz = e * (BZ - 1.1), a = Math.atan2(-cx, -cz);
    for (let k = 0; k < 3; k++) { const t = a + k / 3 * TAU; b.rod(dark, [cx + 0.42 * Math.sin(t), 0, cz + 0.42 * Math.cos(t)], [cx, 1.15, cz], 0.025); }
    b.box(dark, 0.3, 0.3, 0.62, cx, 1.34, cz, a); b.box(0x3a4048, 0.2, 0.2, 0.3, cx + 0.42 * Math.sin(a), 1.35, cz + 0.42 * Math.cos(a), a);
    b.box(0x0a0d12, 0.14, 0.1, 0.16, cx - 0.24 * Math.sin(a), 1.55, cz - 0.24 * Math.cos(a), a); b.box(0xd8362c, 0.05, 0.05, 0.05, cx, 1.52, cz);
  }
  raw.build(grp, { cast: true });
  const tex = plateTexture(venue);
  grp.add(plate(tex, 1.0, 0.5, CHAIR.x - 0.68, 1.42, CHAIR.z, -Math.PI / 2));                          // on the umpire's chair
  for (const [bx, bz] of BENCH) grp.add(plate(tex, 0.5, 0.25, bx - 0.265 - 0.04, 0.76, bz, -Math.PI / 2));
  return grp;
}
