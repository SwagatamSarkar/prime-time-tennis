// The stadium, drawn with three.js: the court painted onto one canvas (clay grain, mown grass, hard-court speckle), the net, the sponsor
// boards and backdrop walls, the bowl of stands with an instanced crowd, light banks, a retractable roof, the umpire's chair, player chairs
// and the city beyond. Everything is code; nothing is a file. Metres, y up, the net at the origin, the court along z.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { splitFor, sideOf } from '@prime-time/engine/stadium/crowd.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { COURT, NET_HALF, netHeight } from './courts.js';
import { lookFor } from './look.js';
import { buildSky, buildRain, buildSkyline } from './skyline.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const TAU = Math.PI * 2;
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function mixHex(a, b, t) { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); }
function rgba(n, a = 1) { return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }

// ---- the layout (metres)
export const GX = 24, GZ = 36;                               // the ground plane is 2*GX by 2*GZ
export const BX = 10.2, BZ = 19.4;                           // the sponsor boards: sidelines, back walls
export const STAND = { A0: BX + 2.3, B0: BZ + 2.3, run: 8.6, rise: 5.3, walk: 1.3, rows: 9, y0: 1.3, bump: 2.9, exp: 4 };
export const CHAIR = { x: NET_HALF + 1.1, z: 0, seatY: 2.15 };                 // the umpire's chair
export const BENCH = [[-(BX - 1.5), -3.6], [-(BX - 1.5), 3.6]];               // the players' chairs, facing +x
export const ROOF_Y = 38;

const PLAZA = { melbourne: 0x59616c, paris: 0x9c917c, london: 0x8e8e88, newyork: 0x4c5058, palmsprings: 0xb8a37c, montecarlo: 0xa89c88, tokyo: 0x3c4048, leipzig: 0x6a8a52, miami: 0xc9bc9c, madrid: 0xb0987a, rome: 0xa8906c, dubai: 0xc0a880, shanghai: 0x44464e, moscow: 0xb8c0cc, barcelona: 0xbca888, buenosaires: 0x94908a, montreal: 0x5c8a4c, beijing: 0x6a5c58, belgrade: 0x6e8c54, rio: 0xd4c49c };
const SPONSORS = [['NOVAFLEX', '#e8322b'], ['AEROLINE', '#2f6fd8'], ['KITE BANK', '#10a58a'], ['ORBITAL', '#f2b705'], ['SOLIS ENERGY', '#ff7a1a'], ['PRIMEWATCH', '#8a4fd8'], ['ALTO MOTORS', '#d8d8de'], ['FJORD TEA', '#2fb25a']];

// ------------------------------------------------------------ the court canvas
/** Paint the ground: surround, playing surface and lines, as seen from above. x spans -GX..GX, z -GZ..GZ (canvas top is -z). */
export function paintCourt(venue, px = 12, wet = false) {
  const W = Math.round(2 * GX * px), H = Math.round(2 * GZ * px), cv = canvas(W, H), g = cv.getContext('2d'), L = venue.look, rnd = forkRng(venue.id.length * 131 + 7, 'court:' + venue.id);
  const X = (x) => (x + GX) * px, Z = (z) => (z + GZ) * px;
  const rect = (x0, z0, x1, z1) => g.fillRect(X(x0), Z(z0), (x1 - x0) * px, (z1 - z0) * px);
  const surf = venue.surface, IX = COURT.halfWD + 3.3, IZ = COURT.halfL + 6.0;
  g.fillStyle = hexs(L.surround); g.fillRect(0, 0, W, H);
  if (surf === 'grass') {
    // mown stripes along the court, lighter and darker
    const sw = 2.4;
    for (let i = -GX; i < GX; i += sw) { const k = (Math.round((i + GX) / sw)) % 2; g.fillStyle = hexs(mixHex(L.court, k ? 0xa8e07a : 0x1f4a1c, k ? 0.1 : 0.14)); rect(i, -GZ, i + sw, GZ); }
    // wear: bare patches behind the baselines, at the net, and down the centre of each half
    for (const s of [-1, 1]) {
      for (let i = 0; i < 90; i++) { const x = (rnd() - 0.5) * 3.4 * (1 + rnd()), z = s * (COURT.halfL - 0.4 + (rnd() - 0.5) * 3), r = (0.15 + rnd() * 0.5) * px; g.fillStyle = rgba(0x8a7440, 0.05 + 0.1 * rnd()); g.beginPath(); g.ellipse(X(x), Z(z), r * 1.4, r, 0, 0, TAU); g.fill(); }
      for (let i = 0; i < 40; i++) { const x = (rnd() - 0.5) * 2.2, z = s * (COURT.serviceZ + (rnd() - 0.5) * 1.6), r = (0.12 + rnd() * 0.3) * px; g.fillStyle = rgba(0x8a7440, 0.05 + 0.08 * rnd()); g.beginPath(); g.arc(X(x), Z(z), r, 0, TAU); g.fill(); }
    }
    for (let i = 0; i < 2600; i++) { g.fillStyle = rgba(rnd() < 0.5 ? 0xffffff : 0x1a3a18, 0.04 + 0.05 * rnd()); g.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1); }
  } else {
    g.fillStyle = hexs(L.court); rect(-IX, -IZ, IX, IZ);
    // grain
    const n = surf === 'clay' ? 14000 : 6000;
    for (let i = 0; i < n; i++) {
      const x = (rnd() * 2 - 1) * (IX + 4), z = (rnd() * 2 - 1) * (IZ + 4), inside = Math.abs(x) < IX && Math.abs(z) < IZ, base = inside ? L.court : L.surround;
      const k = rnd(); g.fillStyle = rgba(k < 0.5 ? mixHex(base, 0xffffff, 0.18) : mixHex(base, 0x000000, surf === 'clay' ? 0.2 : 0.14), surf === 'clay' ? 0.18 : 0.1); g.fillRect(X(x), Z(z), surf === 'clay' ? 1 + rnd() * 2.5 : 1, surf === 'clay' ? 1 + rnd() * 1.4 : 1);
    }
    if (surf === 'clay') {          // brushed arcs and uneven patches
      for (let i = 0; i < 70; i++) { const x = (rnd() * 2 - 1) * IX, z = (rnd() * 2 - 1) * IZ, r = (1 + rnd() * 3) * px; g.fillStyle = rgba(rnd() < 0.5 ? 0xe9a37a : 0x7a2e18, 0.045); g.beginPath(); g.ellipse(X(x), Z(z), r * 1.6, r, rnd() * 3, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(80,25,10,0.05)'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { const x = (rnd() * 2 - 1) * IX, z = (rnd() * 2 - 1) * IZ; g.beginPath(); g.arc(X(x), Z(z), (2 + rnd() * 6) * px, 0, rnd() * 4 + 1); g.stroke(); }
    } else {                        // hard court: a lighter panel inside the lines
      g.fillStyle = rgba(mixHex(L.court, 0xffffff, 0.06), 0.45); rect(-COURT.halfWD, -COURT.halfL, COURT.halfWD, COURT.halfL);
    }
    // the tournament's name on the surround behind each baseline (the near copy faces the camera at the far end of the court)
    const name = venue.tournament.toUpperCase(); g.font = `800 ${Math.round(1.55 * px)}px "Helvetica Neue",Arial,sans-serif`; const fitPx = Math.min(Math.round(1.55 * px), Math.floor(1.55 * px * 15 * px / Math.max(1, ((g.measureText(name) || {}).width || 1))));   // a long name shrinks to fit
    g.save(); g.font = `800 ${fitPx}px "Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgba(mixHex(L.court, 0xffffff, 0.42), 0.5);
    g.translate(X(0), Z(-(COURT.halfL + 3.1))); g.fillText(name, 0, 0); g.restore();
    g.save(); g.font = `800 ${fitPx}px "Helvetica Neue",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgba(mixHex(L.court, 0xffffff, 0.42), 0.5);
    g.translate(X(0), Z(COURT.halfL + 3.1)); g.rotate(Math.PI); g.fillText(name, 0, 0); g.restore();
  }
  // Slice 2.2, wear by surface: where players really stand and slide. Painted under the lines, a few hundred strokes on the canvas, no extra draw calls.
  { const hL = COURT.halfL, hW = COURT.halfW, wr = forkRng(venue.id.length * 977 + 3, 'wear:' + venue.id);
    const ell = (x, z, rx, rz, rot, col, a) => { g.fillStyle = rgba(col, a); g.beginPath(); g.ellipse(X(x), Z(z), rx * px, rz * px, rot, 0, TAU); g.fill(); };
    const streak = (x, z, len, ang, col, a, w) => { g.strokeStyle = rgba(col, a); g.lineWidth = w * px; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + Math.cos(ang) * len), Z(z + Math.sin(ang) * len)); g.stroke(); };
    for (const sd of [-1, 1]) {
      const bz = sd * hL;
      if (surf === 'grass') {            // a bare, trodden strip behind and on the baseline, the middle of it worst; scuffs where the serve lands
        for (let i = 0; i < 26; i++) { const x = (wr() - 0.5) * hW * 1.5 * (0.6 + wr() * 0.7); ell(x, bz - sd * (0.1 + wr() * 1.5), (0.35 + wr() * 0.6), (0.25 + wr() * 0.45), (wr() - 0.5) * 0.6, i % 3 ? 0x9a8248 : 0x6f5a30, 0.07 + 0.1 * wr()); }
        for (let i = 0; i < 12; i++) { const x = (wr() - 0.5) * 2.6, z = sd * (COURT.serviceZ + (wr() - 0.5) * 1.2); ell(x, z, 0.2 + wr() * 0.3, 0.15 + wr() * 0.2, wr() * 3, 0x9a8248, 0.07 + 0.07 * wr()); }
      } else if (surf === 'clay') {      // slide marks: a long dark scrape with a pale ridge of pushed clay beside it, thick behind the baseline; footprints in the service boxes
        for (let i = 0; i < 34; i++) { const x = (wr() * 2 - 1) * (hW + 0.9), z = bz - sd * (wr() * 2.4 - 0.3), ang = (wr() < 0.5 ? 0 : Math.PI) + (wr() - 0.5) * 0.9, len = 0.6 + wr() * 1.6;
          streak(x, z, len, ang, 0x6a2410, 0.16 + 0.12 * wr(), 0.05 + 0.05 * wr()); streak(x, z + 0.07, len * 0.9, ang, 0xe8b08a, 0.12 + 0.08 * wr(), 0.04); }
        for (let i = 0; i < 20; i++) { const x = (wr() - 0.5) * hW * 1.8, z = bz - sd * wr() * 1.6; ell(x, z, 0.3 + wr() * 0.5, 0.2 + wr() * 0.3, wr() * 3, 0xf0c09a, 0.07 + 0.06 * wr()); }
        for (let i = 0; i < 26; i++) { const x = (wr() * 2 - 1) * hW, z = sd * (0.6 + wr() * (COURT.serviceZ - 0.6)); ell(x, z, 0.07, 0.15, wr() * 3, 0x5a1c0c, 0.1 + 0.08 * wr()); }
      } else {                           // hard court: rubber scuffs and a polished band where the toes drag at the baseline, a few dark ball-and-shoe marks
        ell(0, bz - sd * 0.9, hW * 0.62, 0.8, 0, 0xffffff, 0.055); ell(0, bz - sd * 0.9, hW * 0.62, 0.8, 0, 0x000000, 0.04);
        for (let i = 0; i < 34; i++) { const x = (wr() * 2 - 1) * (hW * 0.9), z = bz - sd * (0.2 + wr() * 1.7), ang = wr() * Math.PI; streak(x, z, 0.25 + wr() * 0.9, ang, 0x14181e, 0.1 + 0.1 * wr(), 0.025 + 0.03 * wr()); }
        for (let i = 0; i < 18; i++) { const x = (wr() * 2 - 1) * hW, z = sd * (COURT.serviceZ + (wr() - 0.5) * 1.6); streak(x, z, 0.2 + wr() * 0.4, wr() * Math.PI, 0x14181e, 0.06 + 0.06 * wr(), 0.02); }
      }
    }
  }
  // the lines
  const line = (x0, z0, x1, z1, w) => { g.fillRect(X(Math.min(x0, x1)) - (x0 === x1 ? w * px / 2 : 0), Z(Math.min(z0, z1)) - (z0 === z1 ? w * px / 2 : 0), x0 === x1 ? w * px : Math.abs(x1 - x0) * px, z0 === z1 ? w * px : Math.abs(z1 - z0) * px); };
  g.fillStyle = hexs(L.lines);
  const hL = COURT.halfL, hW = COURT.halfW, hD = COURT.halfWD, sv = COURT.serviceZ;
  line(-hD, -hL, hD, -hL, 0.1); line(-hD, hL, hD, hL, 0.1);                     // baselines
  line(-hD, -hL, -hD, hL, 0.05); line(hD, -hL, hD, hL, 0.05);                    // doubles sidelines
  line(-hW, -hL, -hW, hL, 0.05); line(hW, -hL, hW, hL, 0.05);                    // singles sidelines
  line(-hW, -sv, hW, -sv, 0.05); line(-hW, sv, hW, sv, 0.05);                    // service lines
  line(0, -sv, 0, sv, 0.05);                                                      // centre service line
  line(0, -hL, 0, -hL + 0.1, 0.05); line(0, hL, 0, hL - 0.1, 0.05);              // centre marks
  { const edge = 2.6, fade = (x0, z0, x1, z1, rx, rz, rw, rh) => { const gr = g.createLinearGradient(X(x0), Z(z0), X(x1), Z(z1)); gr.addColorStop(0, 'rgba(4,8,16,0.42)'); gr.addColorStop(1, 'rgba(4,8,16,0)'); g.fillStyle = gr; g.fillRect(X(rx), Z(rz), rw * px, rh * px); };
    fade(-BX, 0, -BX + edge, 0, -BX, -BZ, edge, 2 * BZ); fade(BX, 0, BX - edge, 0, BX - edge, -BZ, edge, 2 * BZ);
    fade(0, -BZ, 0, -BZ + edge, -BX, -BZ, 2 * BX, edge); fade(0, BZ, 0, BZ - edge, -BX, BZ - edge, 2 * BX, edge); }
  if (wet) { g.fillStyle = 'rgba(14,24,44,0.22)'; g.fillRect(0, 0, W, H); }
  return cv;
}

/** A wide strip of sponsor panels. */
function sponsorTexture(venue) {
  const cv = canvas(2048, 128), g = cv.getContext('2d'), L = venue.look, pw = 256;
  SPONSORS.forEach(([name, col], i) => {
    g.fillStyle = hexs(L.board); g.fillRect(i * pw, 0, pw, 128);
    g.fillStyle = col; g.fillRect(i * pw + 6, 10, 6, 108);
    g.fillStyle = hexs(L.boardText); g.font = '800 40px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, i * pw + pw / 2 + 4, 66, pw - 36);
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(i * pw, 0, pw, 6);
  });
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
/** The backdrop wall behind each baseline: the venue's colour with its name, and ivy for the grass slam. */
function wallTexture(venue) {
  const cv = canvas(1024, 128), g = cv.getContext('2d'), L = venue.look, rnd = forkRng(31, 'wall:' + venue.id);
  g.fillStyle = hexs(L.wall); g.fillRect(0, 0, 1024, 128);
  if (venue.surface === 'grass') { for (let i = 0; i < 2600; i++) { g.fillStyle = rgba(mixHex(L.wall, rnd() < 0.5 ? 0x4c8a3a : 0x1c3a20, 0.5 + rnd() * 0.3), 0.5); g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 128, 2 + rnd() * 4, 1.5 + rnd() * 3, rnd() * 3, 0, TAU); g.fill(); } }
  else if (venue.surface === 'clay') { g.fillStyle = 'rgba(255,255,255,0.06)'; for (let x = 0; x < 1024; x += 64) g.fillRect(x, 0, 2, 128); }
  g.fillStyle = hexs(L.trim); g.fillRect(0, 118, 1024, 10);
  g.fillStyle = hexs(L.boardText); g.globalAlpha = 0.86; g.font = '800 34px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const nm = venue.tournament.toUpperCase(), wMax = 470, tw = (g.measureText(nm) || {}).width || 1; if (tw > wMax) g.font = `800 ${Math.floor(34 * wMax / tw)}px "Helvetica Neue",Arial,sans-serif`;   // a long name shrinks to fit its half of the wall
  if (venue.surface !== 'grass') { g.fillText(nm, 256, 58); g.fillText(nm, 768, 58); } else { g.fillText(venue.short, 512, 58); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function seatTexture(venue) {
  const cv = canvas(64, 128), g = cv.getContext('2d'), L = venue.look;
  for (let r = 0; r < 8; r++) { g.fillStyle = hexs(mixHex(r % 2 ? L.seat2 : L.seat, L.stand, 0.45)); g.fillRect(0, r * 16, 64, 16); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, r * 16 + 12, 64, 4); for (let x = 0; x < 64; x += 8) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, r * 16, 1, 12); } }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
}
function netTexture() {
  const cv = canvas(64, 64), g = cv.getContext('2d'); g.clearRect(0, 0, 64, 64); g.strokeStyle = 'rgba(12,14,18,0.95)'; g.lineWidth = 3;
  for (let i = 0; i <= 64; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 64); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// ------------------------------------------------------------ the bowl
/** Points round a rounded rectangle with half-axes A, B; returns arrays with arc length so seats can be spaced evenly. */
function ring(A, B, n = 360) {
  const e = 2 / STAND.exp, pts = [];
  for (let i = 0; i <= n; i++) { const a = i / n * TAU, c = Math.cos(a), s = Math.sin(a); pts.push([A * Math.sign(c) * Math.abs(c) ** e, B * Math.sign(s) * Math.abs(s) ** e, a]); }
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  return { pts, cum, len: cum[cum.length - 1] };
}
const atLen = (r, s) => { let lo = 0, hi = r.cum.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (r.cum[m] <= s) lo = m; else hi = m; } const k = (s - r.cum[lo]) / Math.max(1e-6, r.cum[hi] - r.cum[lo]); return [r.pts[lo][0] + (r.pts[hi][0] - r.pts[lo][0]) * k, r.pts[lo][1] + (r.pts[hi][1] - r.pts[lo][1]) * k, r.pts[lo][2] + (r.pts[hi][2] - r.pts[lo][2]) * k]; };
/** A triangle strip between two closed rings with uvs (u along the ring, v across). */
function strip(ringA, ringB, uRep = 1) {
  const n = ringA.length, pos = new Float32Array(n * 6), uv = new Float32Array(n * 4), idx = [];
  for (let i = 0; i < n; i++) {
    pos.set(ringA[i], i * 6); pos.set(ringB[i], i * 6 + 3); uv[i * 4] = i / (n - 1) * uRep; uv[i * 4 + 1] = 0; uv[i * 4 + 2] = i / (n - 1) * uRep; uv[i * 4 + 3] = 1;
    if (i < n - 1) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const lift = (r, y) => r.pts.map((p) => [p[0], y, p[1]]);

export function tiersFor(venue) { return venue.capacity > 0.95 ? 3 : 2; }
export function tierGeom(k) { const S = STAND, off = k * (S.run + S.walk), y = S.y0 + k * (S.rise + S.bump); return { off, y, A: S.A0 + off, B: S.B0 + off, A1: S.A0 + off + S.run, B1: S.B0 + off + S.run, y1: y + S.rise }; }

function buildStands(venue) {
  const grp = new THREE.Group(), S = STAND, n = tiersFor(venue), L = venue.look;
  const seatMat = new THREE.MeshLambertMaterial({ map: seatTexture(venue), side: THREE.DoubleSide }), conc = new THREE.MeshLambertMaterial({ color: L.stand, side: THREE.DoubleSide }), dark = new THREE.MeshLambertMaterial({ color: mixHex(L.stand, 0x000000, 0.35), side: THREE.DoubleSide });
  const trim = new THREE.MeshLambertMaterial({ color: L.trim, side: THREE.DoubleSide });
  for (let k = 0; k < n; k++) {
    const t = tierGeom(k), a = ring(t.A, t.B, 240), b = ring(t.A1, t.B1, 240), nx = k + 1 < n ? tierGeom(k + 1) : null, front = ring(t.A, t.B, 240);
    const seats = strip(lift(a, t.y), lift(b, t.y1), 22); grp.add(new THREE.Mesh(seats, seatMat));
    grp.add(new THREE.Mesh(strip(lift(front, k ? t.y - S.bump : 0), lift(front, t.y), 1), k ? dark : conc));        // the face below the tier
    const rim = ring(t.A, t.B, 240); grp.add(new THREE.Mesh(strip(lift(rim, t.y - 0.12), lift(rim, t.y + 0.35), 1), trim));         // a coloured fascia band
    if (nx) { const c = ring(nx.A, nx.B, 240); grp.add(new THREE.Mesh(strip(lift(b, t.y1), lift(c, t.y1), 1), conc)); }            // the walkway to the next tier
    else {                                                                                                                      // the back wall and canopy edge
      grp.add(new THREE.Mesh(strip(lift(b, t.y1), lift(b, t.y1 + 4.4), 1), conc));
      const lip = ring(t.A1 + 3.4, t.B1 + 3.4, 240); grp.add(new THREE.Mesh(strip(lift(b, t.y1 + 4.4), lift(lip, t.y1 + 5.6), 1), dark));
    }
  }
  // the lowest wall: the sponsor board ring's base and a walkway round the court
  const wall = ring(S.A0, S.B0, 240), floor = ring(S.A0 - 2.3, S.B0 - 2.3, 240); grp.add(new THREE.Mesh(strip(lift(floor, 0.02), lift(wall, 0.02), 1), new THREE.MeshLambertMaterial({ color: mixHex(L.surround, 0x000000, 0.25) })));
  return grp;
}

const AISLES = 20;
const inAisle = (a) => { const u = ((a / TAU) * AISLES % 1 + 1) % 1; return u < 0.075; };
/** Stair gangways up each tier, where `inAisle` leaves no seats. */
function buildAisles(venue) {
  const S = STAND, pos = [], mat = new THREE.MeshLambertMaterial({ color: mixHex(venue.look.stand, 0xffffff, 0.3), side: THREE.DoubleSide });
  for (let k = 0; k < tiersFor(venue); k++) {
    const t = tierGeom(k), steps = S.rows;
    for (let r = 0; r < steps; r++) {
      const f0 = r / steps, f1 = (r + 0.6) / steps, a = ring(t.A + f0 * S.run, t.B + f0 * S.run, 720), b = ring(t.A + f1 * S.run, t.B + f1 * S.run, 720);
      for (let i = 0; i < a.pts.length - 1; i++) {
        if (!inAisle(a.pts[i][2]) || !inAisle(a.pts[i + 1][2])) continue;
        const p = [a.pts[i][0], t.y + f0 * S.rise + 0.07, a.pts[i][1]], q = [a.pts[i + 1][0], p[1], a.pts[i + 1][1]], u = [b.pts[i][0], t.y + f1 * S.rise + 0.07, b.pts[i][1]], w = [b.pts[i + 1][0], u[1], b.pts[i + 1][1]];
        pos.push(...p, ...u, ...q, ...q, ...u, ...w);
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

const CROWD_COUNT = { low: 1600, standard: 5200, high: 9000 };
function crowdMaterial(uni) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uStand = uni.uStand; sh.uniforms.uClap = uni.uClap; sh.uniforms.uHush = uni.uHush; sh.uniforms.uSimple = uni.uSimple; sh.uniforms.uMood = uni.uMood; sh.uniforms.uTime = uni.uTime; sh.uniforms.uWave = uni.uWave; sh.uniforms.uHide = uni.uHide;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSide; attribute float aPhase; attribute float aAng; attribute float aHair; attribute float aPart; uniform vec3 uStand; uniform float uClap; uniform float uHush; uniform float uSimple; uniform vec3 uMood; uniform float uTime; uniform float uWave; uniform float uHide; varying vec3 vHair; varying float vPart;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        // slice 2.2: a head's top is hair (five colours, by seat); the lower third of a body is darker (trousers)
        vHair = aHair < 0.5 ? vec3(0.08, 0.06, 0.05) : aHair < 1.5 ? vec3(0.28, 0.17, 0.09) : aHair < 2.5 ? vec3(0.78, 0.6, 0.3) : aHair < 3.5 ? vec3(0.66, 0.66, 0.68) : vec3(0.55, 0.2, 0.1);
        vPart = aPart > 1.5 ? -1.0 : (position.y > 0.97 - 0.35 * min(position.z, 0.0) ? 1.0 : 0.0);
        float m = aSide < 0.5 ? uMood.z : (aSide < 1.5 ? uMood.x : uMood.y);
        float up = max(m, 0.0) * abs(sin(uTime * 7.0 + aPhase)) * 0.34;
        float down = min(m, 0.0) * 0.14;
        float dw = abs(mod(aAng - uWave + 3.14159, 6.28318) - 3.14159);
        float wave = max(0.0, 1.0 - dw * 5.0) * 0.55;
        // step G: stand on big points (arms up, legs under them), clap after a point, sit still and lean in before the serve
        float st = aSide < 0.5 ? uStand.z : (aSide < 1.5 ? uStand.x : uStand.y);
        st = clamp(st * 1.4 - fract(aPhase * 0.159) * 0.4, 0.0, 1.0);
        if (aPart > 0.5 && aPart < 1.5) {                                  // an arm, turned about its shoulder
          float sx = sign(position.x), dy = position.y - 0.7, th = st * 2.6;
          transformed.y = 0.7 + dy * cos(th); transformed.x -= sx * dy * sin(th) * 0.7;
          float cl = uClap * (1.0 - st) * (1.0 - uSimple);
          if (position.y < 0.55) { transformed.z += 0.24 * cl; transformed.y += 0.12 * cl; transformed.x -= sx * cl * (0.17 + 0.06 * sin(uTime * 15.0 + aPhase * 3.0)); }
        }
        if (aPart > 1.5) { transformed.z *= 1.0 - 0.65 * st; if (position.y > 0.27) transformed.y += st * 0.34; }
        else if (position.y > 0.3) { transformed.y += st * 0.34; transformed.z += 0.07 * uHush; }
        transformed.y += (position.y > 0.5 ? 1.0 : 0.35) * (up * (1.0 - 0.85 * uHush) * (1.0 - 0.5 * st) + down + wave);
        if (distance(instanceMatrix[3].xyz, cameraPosition) < uHide) transformed = vec3(0.0);   // a seat this close to the camera is not drawn`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vHair; varying float vPart;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n        diffuseColor.rgb = vPart > 0.5 ? vHair : (vPart < -0.5 ? diffuseColor.rgb * 0.42 : diffuseColor.rgb);');
  };
  return mat;
}
function buildCrowd(venue, tier, aId, bId, homeId, rnd) {
  const S = STAND, tiers = tiersFor(venue), per = (CROWD_COUNT[tier] || 5200) * venue.capacity, seats = [];
  for (let k = 0; k < tiers; k++) {
    const t = tierGeom(k);
    for (let r = 0; r < S.rows; r++) {
      const f = (r + 0.5) / S.rows, A = t.A + f * S.run, B = t.B + f * S.run, y = t.y + f * S.rise, rg = ring(A, B, 360), step = 0.56, m = Math.floor(rg.len / step);
      for (let i = 0; i < m; i++) { const at = atLen(rg, (i + 0.5) * step); if (!inAisle(at[2])) seats.push([at, y]); }
    }
  }
  const keep = Math.min(1, per / seats.length), n = Math.max(240, Math.min(seats.length, Math.round(seats.length * keep)));
  // a seated figure: a rounded torso and shoulders, lap, shins and two arms in one geometry (`aPart` 0, 2, 1), and a head
  const part = (g, p) => { const q = g.index ? g.toNonIndexed() : g; q.setAttribute('aPart', new THREE.Float32BufferAttribute(new Array(q.attributes.position.count).fill(p), 1)); return q; };
  const lite = tier === 'low', sides = lite ? 5 : 7;
  const torsoG = new THREE.LatheGeometry([[0, 0.3], [0.15, 0.32], [0.14, 0.46], [0.2, 0.66], [0.19, 0.73], [0.07, 0.79], [0, 0.8]].map(([x, y]) => new THREE.Vector2(x, y)), sides).scale(1.12, 1, 0.74);
  const limbG = (r, len) => new THREE.CylinderGeometry(r, r * 0.82, len + 1.4 * r, lite ? 4 : 5);   // closed cylinders: a capsule cost three times the triangles
  const body = mergeGeometries([part(torsoG, 0),
    ...[-1, 1].map((s) => part(limbG(0.085, 0.3).rotateX(Math.PI / 2).translate(s * 0.1, 0.27, 0.15), 2)), ...[-1, 1].map((s) => part(limbG(0.07, 0.2).translate(s * 0.1, 0.12, 0.36), 2)),
    ...[-1, 1].map((s) => part(limbG(0.052, 0.3).rotateZ(s * 0.14).translate(s * 0.245, 0.53, 0.03), 1))]);
  const head = part(new THREE.SphereGeometry(0.135, lite ? 6 : 7, lite ? 5 : 6).scale(0.94, 1.1, 1).translate(0, 0.93, 0), 0);
  const side = new Float32Array(n), phase = new Float32Array(n), ang = new Float32Array(n), hair = new Float32Array(n);
  const uni = { uStand: { value: new THREE.Vector3() }, uClap: { value: 0 }, uHush: { value: 0 }, uSimple: { value: tier === 'low' ? 1 : 0 }, uMood: { value: new THREE.Vector3() }, uTime: { value: 0 }, uWave: { value: -9 }, uHide: { value: 0 } };
  const mesh = new THREE.InstancedMesh(body, crowdMaterial(uni), n), heads = new THREE.InstancedMesh(head, crowdMaterial(uni), n);
  const split = splitFor({ homeId, aId, bId }), tmp = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const neutrals = [0xe9e7e2, 0xd8d5ce, 0xf4f2ec, 0x9aa4b0, 0x56657a, 0x2c3442, 0x1d2129, 0xc3ad8c, 0x8d5f58, 0x6f8577], skins = [0xf3cfb0, 0xe0b48a, 0xc08a5e, 0x8c5a3a, 0x5e3b28];
  const sideCols = [[0xc4553a, 0xd9b45a], [0x3d67ad, 0xe6e6e6]];
  const idx = []; for (let i = 0; i < seats.length; i++) idx.push(i); for (let i = idx.length - 1; i > 0; i--) { const j = (rnd() * (i + 1)) | 0; [idx[i], idx[j]] = [idx[j], idx[i]]; }
  for (let i = 0; i < n; i++) {
    const [[x, z, a], y] = seats[idx[i]];
    q.setFromAxisAngle(up, Math.atan2(-x, -z)); pos.set(x, y + 0.02, z); tmp.compose(pos, q, sc); mesh.setMatrixAt(i, tmp); heads.setMatrixAt(i, tmp);
    const sd = sideOf(rnd(), split); side[i] = sd; phase[i] = rnd() * TAU; ang[i] = a; hair[i] = Math.min(4, Math.floor(rnd() ** 1.6 * 5));
    if (sd === 1 && rnd() < 0.6) c.setHex(rnd() < 0.6 ? sideCols[0][0] : sideCols[0][1]); else if (sd === 2 && rnd() < 0.6) c.setHex(rnd() < 0.6 ? sideCols[1][0] : sideCols[1][1]); else c.setHex(neutrals[(rnd() * neutrals.length) | 0]);
    c.offsetHSL(0, 0, (rnd() - 0.5) * 0.1); mesh.setColorAt(i, c); heads.setColorAt(i, c.setHex(skins[(rnd() * skins.length) | 0]));
  }
  for (const [geo] of [[body], [head]]) { geo.setAttribute('aHair', new THREE.InstancedBufferAttribute(hair, 1)); geo.setAttribute('aSide', new THREE.InstancedBufferAttribute(side, 1)); geo.setAttribute('aPhase', new THREE.InstancedBufferAttribute(phase, 1)); geo.setAttribute('aAng', new THREE.InstancedBufferAttribute(ang, 1)); }
  mesh.frustumCulled = false; heads.frustumCulled = false;
  return { mesh, heads, uni, count: n };
}

/** Camera flashes in the stands at dusk and night (and under a shut roof's lights): one Points draw call, each flash a quick white blink at a random seat. */
function buildFlashes(venue, tier, look, rnd, uTime) {
  const k = tiersFor(venue) - 1, t = tierGeom(k), n = tier === 'low' ? 36 : 90, pos = new Float32Array(n * 3), ph = new Float32Array(n), S = STAND;
  for (let i = 0; i < n; i++) {
    const f = rnd(), rg = ring(t.A + f * S.run, t.B + f * S.run, 120), [x, z] = atLen(rg, rnd() * rg.len);
    pos.set([x, t.y + f * S.rise + 1.15, z], i * 3); ph[i] = rnd() * 40;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aPh', new THREE.BufferAttribute(ph, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uTime, uOn: { value: Math.max(look.lights, look.roofShut ? 0.6 : 0) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'attribute float aPh; uniform float uTime; varying float vA; void main(){ float c = mod(uTime * 0.37 + aPh, 11.0); vA = smoothstep(0.0, 0.03, c) * (1.0 - smoothstep(0.03, 0.2, c)); vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(260.0 / max(-mv.z, 1.0), 2.0, 11.0); }',
    fragmentShader: 'uniform float uOn; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = (1.0 - smoothstep(0.0, 1.0, d)) * vA * uOn; if (a < 0.01) discard; gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * a * 1.6, a); }',
  });
  const pts = new THREE.Points(g, mat); pts.frustumCulled = false; return pts;
}
// ------------------------------------------------------------ the court furniture
/** High only: the soft dark strip a net leaves on the court under it. */
function netShade() {
  const cv = canvas(4, 64), g = cv.getContext('2d'), r = g.createLinearGradient(0, 0, 0, 64);
  r.addColorStop(0, 'rgba(0,0,0,0)'); r.addColorStop(0.5, 'rgba(0,0,0,0.38)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 4, 64);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * NET_HALF, 0.7), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; return m;
}
function buildNet(venue, dim = false) {   // `dim`: High under lights greys the tape a little, or the bloom turns it into a neon tube
  const white = dim ? 0xd4d4d4 : 0xf6f6f6;
  const grp = new THREE.Group(), N = 40, pos = [], uv = [], idx = [], H = COURT.postH;
  for (let i = 0; i <= N; i++) { const x = -NET_HALF + i * (2 * NET_HALF / N), h = netHeight(x); pos.push(x, 0.0, 0, x, h, 0); uv.push(x * 4, 0, x * 4, h * 4); if (i < N) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const tex = netTexture(); const net = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.25, side: THREE.DoubleSide, depthWrite: false })); grp.add(net);
  // tape on the top, and the centre strap
  const tp = [], ti = []; for (let i = 0; i <= N; i++) { const x = -NET_HALF + i * (2 * NET_HALF / N), h = netHeight(x); tp.push(x, h - 0.07, 0, x, h + 0.01, 0); if (i < N) { const a = i * 2; ti.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); tg.setIndex(ti);
  grp.add(new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ color: white, side: THREE.DoubleSide })));
  const strap = new THREE.Mesh(new THREE.PlaneGeometry(0.06, netHeight(0)), new THREE.MeshBasicMaterial({ color: white, side: THREE.DoubleSide })); strap.position.set(0, netHeight(0) / 2, 0.002); grp.add(strap);
  const postM = new THREE.MeshLambertMaterial({ color: 0x20242a });
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, H + 0.04, 8), postM); p.position.set(s * (NET_HALF + 0.03), (H + 0.04) / 2, 0); grp.add(p); const pad = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.4, 0.13), new THREE.MeshLambertMaterial({ color: venue.look.trim })); pad.position.set(s * (NET_HALF + 0.03), 0.2, 0); void pad; }
  return grp;
}

function buildBoards(venue) {
  const grp = new THREE.Group(), tex = sponsorTexture(venue), wallT = wallTexture(venue), L = venue.look;
  const mk = (len, ang, x, z, h = 1.1, y = 0) => {
    const t = tex.clone(); t.repeat.set(len / 4, 1); t.needsUpdate = true;
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.16), [new THREE.MeshLambertMaterial({ color: L.board }), new THREE.MeshLambertMaterial({ color: L.board }), new THREE.MeshLambertMaterial({ color: L.trim }), new THREE.MeshLambertMaterial({ color: L.board }), new THREE.MeshBasicMaterial({ map: t }), new THREE.MeshBasicMaterial({ map: t })]);
    m.position.set(x, y + h / 2, z); m.rotation.y = ang; grp.add(m); return m;
  };
  mk(2 * BX, 0, 0, -BZ); mk(2 * BX, Math.PI, 0, BZ);                                // back boards (faces both ways)
  mk(2 * BZ, Math.PI / 2, -BX, 0); mk(2 * BZ, Math.PI / 2, BX, 0);                   // side boards
  // backdrop walls behind the baselines, taller, with the venue name; and the side screens
  const mkWall = (len, ang, x, z, h, plainBack = false) => { const t = wallT.clone(); t.repeat.set(len / 14, 1); t.needsUpdate = true; const m = new THREE.Mesh(new THREE.BoxGeometry(len, h, 0.3), [0, 1, 2, 3].map(() => new THREE.MeshLambertMaterial({ color: L.wall })).concat([new THREE.MeshLambertMaterial({ map: t }), plainBack ? new THREE.MeshLambertMaterial({ color: L.wall }) : new THREE.MeshLambertMaterial({ map: t })])); m.position.set(x, 1.1 + h / 2, z); m.rotation.y = ang; grp.add(m); };
  mkWall(2 * BX, 0, 0, -BZ - 0.4, 2.4, true); mkWall(2 * BX, Math.PI, 0, BZ + 0.4, 2.4, true);
  mkWall(2 * BZ, Math.PI / 2, -BX - 0.4, 0, 1.2); mkWall(2 * BZ, -Math.PI / 2, BX + 0.4, 0, 1.2);
  return grp;
}

function buildChairs(venue) {
  const grp = new THREE.Group(), L = venue.look, frame = new THREE.MeshLambertMaterial({ color: 0xe9ecef }), seat = new THREE.MeshLambertMaterial({ color: L.trim }), dark = new THREE.MeshLambertMaterial({ color: 0x24282e });
  // the umpire's chair
  const ch = new THREE.Group(); ch.position.set(CHAIR.x, 0, CHAIR.z);
  for (const [dx, dz] of [[-0.45, -0.4], [0.45, -0.4], [-0.45, 0.4], [0.45, 0.4]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.08, CHAIR.seatY, 0.08), frame); l.position.set(dx, CHAIR.seatY / 2, dz); ch.add(l); }
  const plat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.1, 1.1), frame); plat.position.y = CHAIR.seatY; ch.add(plat);
  const st = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.6), seat); st.position.set(0, CHAIR.seatY + 0.11, 0); ch.add(st);
  const back = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.75, 0.1), seat); back.position.set(0.3, CHAIR.seatY + 0.52, 0); back.rotation.z = 0.0; back.rotation.y = Math.PI / 2; back.position.set(0.32, CHAIR.seatY + 0.5, 0); ch.add(back);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.06, 1.0), dark); desk.position.set(-0.46, CHAIR.seatY + 0.72, 0); ch.add(desk);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.28, 5), dark); mic.position.set(-0.4, CHAIR.seatY + 0.9, 0.1); ch.add(mic);
  for (let i = 1; i <= 4; i++) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), frame); s.position.set(-0.62, i * CHAIR.seatY / 5, -0.7 - 0.05); ch.add(s); }
  const brella = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.5, 5), dark); brella.position.set(0.5, CHAIR.seatY + 0.9, -0.45); ch.add(brella);
  grp.add(ch);
  // the players' chairs with a parasol and cooler each
  for (const [bx, bz] of BENCH) {
    const c = new THREE.Group(); c.position.set(bx, 0, bz);
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.5), seat); s.position.y = 0.46; c.add(s);
    const bk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.5), seat); bk.position.set(-0.22, 0.75, 0); c.add(bk);
    for (const [dx, dz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.04), dark); l.position.set(dx, 0.23, dz); c.add(l); }
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.4, 6), dark); pole.position.set(-0.55, 1.2, 0); c.add(pole);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.4, 12), new THREE.MeshLambertMaterial({ color: L.trim, side: THREE.DoubleSide })); top.position.set(-0.55, 2.45, 0); c.add(top);
    const cool = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.45, 0.35), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })); cool.position.set(-0.4, 0.23, bz > 0 ? 0.75 : -0.75); c.add(cool);
    grp.add(c);
  }
  return grp;
}

/** High only: a faint cone of light under a bank, brightest at the lamps and gone before it reaches the court. */
const CONE = { len: 20, top: 1.4, bottom: 6.5 };
function lightCones(spots) {
  const geo = new THREE.CylinderGeometry(CONE.top, CONE.bottom, CONE.len, 16, 1, true).translate(0, -CONE.len / 2, 0).rotateX(-Math.PI / 2);   // its mouth at the origin, pointing +z
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: `varying float vA; varying vec3 vN; varying vec3 vV; void main(){ vA = position.z / ${CONE.len.toFixed(1)}; vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = -mv.xyz; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: 'varying float vA; varying vec3 vN; varying vec3 vV; void main(){ float soft = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float a = 0.16 * soft * pow(clamp(1.0 - vA, 0.0, 1.0), 2.0); gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * a, a); }',
  });
  return spots.map(([x, y, z]) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.lookAt(0, 0, 0); return m; });
}
function buildLights(venue, look, tier) {
  const grp = new THREE.Group(), on = look.lights, tiers = tiersFor(venue), t = tierGeom(tiers - 1), A = t.A1 + 3.4, B = t.B1 + 3.4, y = t.y1 + 6.4;
  const glow = new THREE.MeshBasicMaterial({ color: on > 0.3 ? 0xfff6d8 : 0x9aa0a8 }), steel = new THREE.MeshLambertMaterial({ color: 0x4a5058 });
  const rg = ring(A, B, 240), n = 22;
  for (let i = 0; i < n; i++) {
    const [x, z] = atLen(rg, (i + 0.5) / n * rg.len), bank = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.6, 0.5), glow); bank.position.set(x, y, z); bank.lookAt(0, 3, 0); grp.add(bank);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.5, 4.4, 0.5), steel); post.position.set(x, y - 3, z); grp.add(post);
  }
  const loud = venue.signature === 'floodlights';
  if ((loud || tier === 'high') && on > 0.3) {                      // New York's floodlit night: a glare round every bank (High: a smaller one at every venue with lights on)
    const mat = new THREE.SpriteMaterial({ map: puffTexture(), color: 0xfff0c8, transparent: true, opacity: loud ? 0.55 : 0.26, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    for (let i = 0; i < n; i++) { const [x, z] = atLen(rg, (i + 0.5) / n * rg.len), s = new THREE.Sprite(mat); s.position.set(x * 0.985, y, z * 0.985); s.scale.set(loud ? 17 : 12, loud ? 11 : 8, 1); grp.add(s); }
  }
  if (tier === 'high' && on > 0.3) grp.add(...lightCones(Array.from({ length: n }, (_, i) => { const [x, z] = atLen(rg, (i + 0.5) / n * rg.len); return [x * 0.985, y, z * 0.985]; })));
  return grp;
}

/** The drum wall of an indoor venue: the stands' rim up to the roof beam, dark panels with a lit band, so no sky or city shows from inside. */
function buildDrum(venue) {
  const t = tierGeom(tiersFor(venue) - 1), Ao = t.A1 + 3.4, Bo = t.B1 + 3.4, L = venue.look, cv = canvas(512, 256), g = cv.getContext('2d');
  g.fillStyle = '#161b28'; g.fillRect(0, 0, 512, 256); g.fillStyle = '#222a3c'; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 3, 256);
  g.fillStyle = hexs(L.trim); g.globalAlpha = 0.9; g.fillRect(0, 150, 512, 5); g.globalAlpha = 1; g.fillStyle = '#ffe9c0'; for (let x = 0; x < 512; x += 16) g.fillRect(x + 2, 100, 12, 30);
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  const r = ring(Ao, Bo, 160), m = new THREE.Mesh(strip(lift(r, t.y1 + 0.5), lift(r, ROOF_Y - 0.4), 14), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  return m;
}

/** The roof: two sliding panels and the fixed ring beam. `k` 0 open .. 1 closed. */
function buildRoof(venue) {
  const grp = new THREE.Group(), tiers = tiersFor(venue), t = tierGeom(tiers - 1), Ao = t.A1 + 3.4, Bo = t.B1 + 3.4, L = venue.look;
  const cv = canvas(256, 256), g = cv.getContext('2d'); g.fillStyle = '#c9ced4'; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#8a9099'; g.lineWidth = 3;
  for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
  g.strokeStyle = '#a4aab2'; g.lineWidth = 2; for (let i = -256; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 256, 256); g.stroke(); }
  const tex = new THREE.CanvasTexture(cv); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 6);
  const under = new THREE.MeshLambertMaterial({ map: tex, color: 0xb8bec6, side: THREE.DoubleSide }), W = Ao + 2, D = 2 * Bo + 6;
  const panels = [-1, 1].map((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(W, 1.4, D), under); m.userData.s = s; grp.add(m); return m; });
  // ring beam, masts and the glow of a closed roof's lights
  const steel = new THREE.MeshLambertMaterial({ color: 0x59606a }), rg = ring(Ao, Bo, 120);
  const rp = rg.pts.map((p) => new THREE.Vector3(p[0], ROOF_Y - 1.2, p[1])); const beam = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rp, true), 240, 0.9, 6, true), steel); grp.add(beam);
  for (let i = 0; i < 12; i++) { const [x, z] = atLen(rg, i / 12 * rg.len); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, ROOF_Y - 1.2 - t.y1 + 3, 6), steel); m.position.set(x, t.y1 - 3 + (ROOF_Y - 1.2 - t.y1 + 3) / 2, z); grp.add(m); }
  const lights = new THREE.Group(); const lm = new THREE.MeshBasicMaterial({ color: 0xfff2d0 });
  for (let ix = -2; ix <= 2; ix++) for (let iz = -4; iz <= 4; iz++) { const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 2.4), lm); l.position.set(ix * 8, ROOF_Y - 1.6, iz * 9); lights.add(l); }
  lights.visible = false; grp.add(lights);
  const state = { k: 0, to: 0 };
  const place = () => { const e = state.k * state.k * (3 - 2 * state.k); for (const p of panels) { const sx = p.userData.s; p.position.set(sx * (lerpN(W / 2 + Ao * 0.38, W / 2 - 0.2, e)), ROOF_Y, 0); } lights.visible = state.k > 0.98; };
  const lerpN = (a, b, t) => a + (b - a) * t; place();
  void L;
  return { group: grp, state, set(shut, instant = false) { state.to = shut ? 1 : 0; if (instant) { state.k = state.to; place(); } }, step(dt) { if (state.k !== state.to) { state.k = clamp(state.k + Math.sign(state.to - state.k) * dt / 7, 0, 1); if (Math.abs(state.k - state.to) < 1e-3) state.k = state.to; place(); } } };
}

// ------------------------------------------------------------ effects: chalk and dust puffs, ball marks
function puffTexture() { const cv = canvas(64, 64), g = cv.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 30); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(cv); }
function buildFx(venue, look) {
  const tex = puffTexture(), pool = [], grp = new THREE.Group();
  for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xffffff })); m.visible = false; m.userData = { t: 0, life: 1, size: 1, vx: 0, vy: 0, vz: 0, a: 0.5 }; pool.push(m); grp.add(m); }
  let next = 0;
  const px = 10, MW = 2 * (COURT.halfWD + 1.2), MH = 2 * (COURT.halfL + 1.2), cv = canvas(Math.round(MW * px), Math.round(MH * px)), g = cv.getContext('2d');
  const mtex = new THREE.CanvasTexture(cv); mtex.anisotropy = 4;
  const marks = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: mtex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); marks.rotation.x = -Math.PI / 2; marks.position.y = 0.006; marks.renderOrder = 1; grp.add(marks);
  let dirty = false;
  const X = (x) => (x + MW / 2) * px, Z = (z) => (z + MH / 2) * px;
  return {
    group: grp,
    /** A burst of dust or chalk at a point. */
    puff(x, y, z, { color = 0xffffff, size = 0.5, life = 0.7, up = 0.5, n = 1, a = 0.5 } = {}) {
      for (let i = 0; i < n; i++) { const m = pool[next++ % pool.length]; m.visible = true; m.position.set(x + (Math.random() - 0.5) * size * 0.4, y, z + (Math.random() - 0.5) * size * 0.4); m.material.color.setHex(color); const u = m.userData; u.t = 0; u.life = life * (0.8 + Math.random() * 0.4); u.size = size * (0.8 + Math.random() * 0.5); u.vx = (Math.random() - 0.5) * 0.8; u.vz = (Math.random() - 0.5) * 0.8; u.vy = up * (0.6 + Math.random() * 0.6); u.a = a; }
    },
    /** A ball mark (an ellipse along the travel direction); clay shows it, grass a faint scuff, hard courts nothing. */
    mark(x, z, dx, dz, surface, spd = 20) {
      if (surface === 'hard' || Math.abs(x) > MW / 2 - 0.1 || Math.abs(z) > MH / 2 - 0.1) return;
      const len = clamp(0.05 + spd * 0.004, 0.07, 0.17), ang = Math.atan2(dz, dx);
      g.save(); g.translate(X(x), Z(z)); g.rotate(ang); g.fillStyle = surface === 'clay' ? 'rgba(96,30,12,0.62)' : 'rgba(96,74,40,0.28)';
      g.beginPath(); g.ellipse(0, 0, len * px, len * 0.5 * px, 0, 0, TAU); g.fill(); if (surface === 'clay') { g.fillStyle = 'rgba(250,215,190,0.26)'; g.beginPath(); g.ellipse(0, 0, len * 0.75 * px, len * 0.3 * px, 0, 0, TAU); g.fill(); } g.restore(); dirty = true;
    },
    /** A slide mark from a player's feet on clay. */
    slide(x, z, dx, dz, surface) {
      if (surface !== 'clay' || Math.abs(x) > MW / 2 - 0.1 || Math.abs(z) > MH / 2 - 0.1) return;
      if (venue.signature === 'clay-dust' && !look.rain) this.puff(x, 0.06, z, { color: 0xd9895a, size: 0.75, life: 1, up: 0.5, n: 3, a: 0.45 });
      g.strokeStyle = 'rgba(110,40,18,0.2)'; g.lineWidth = 0.14 * px; g.lineCap = 'round'; g.beginPath(); g.moveTo(X(x), Z(z)); g.lineTo(X(x + dx), Z(z + dz)); g.stroke(); dirty = true;
    },
    clearMarks() { g.clearRect(0, 0, cv.width, cv.height); mtex.needsUpdate = true; },
    step(dt, cam) {
      for (const m of pool) { if (!m.visible) continue; const u = m.userData; u.t += dt; const k = u.t / u.life; if (k >= 1) { m.visible = false; continue; }
        m.position.x += u.vx * dt; m.position.z += u.vz * dt; m.position.y += u.vy * dt * (1 - k); const s = u.size * (0.6 + 1.4 * k); m.scale.set(s, s, 1); m.material.opacity = u.a * (1 - k) * (1 - k * 0.3); if (cam) m.quaternion.copy(cam.quaternion); }
      if (dirty) { mtex.needsUpdate = true; dirty = false; }
    },
  };
}

// ------------------------------------------------------------ the big boards (the score on a video screen at each end)
function buildVideoBoards(venue) {
  const cv = canvas(1024, 192), g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const L = venue.look, draw = (s) => {
    g.fillStyle = '#0a0e14'; g.fillRect(0, 0, 1024, 192); g.fillStyle = hexs(L.trim); g.fillRect(0, 0, 1024, 10); g.fillRect(0, 182, 1024, 10);
    if (!s) { g.fillStyle = hexs(L.boardText); g.font = '800 70px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(venue.tournament.toUpperCase(), 512, 96); tex.needsUpdate = true; return; }
    g.textBaseline = 'middle';
    s.rows.forEach((r, i) => {
      const y = 64 + i * 66; g.fillStyle = hexs(L.boardText); g.font = '800 44px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'left'; g.fillText(r.name, 40, y);
      g.fillStyle = r.serving ? '#d6e83a' : 'rgba(255,255,255,0)'; g.beginPath(); g.arc(30, y, 6, 0, TAU); g.fill();
      r.sets.forEach((v, k) => { g.fillStyle = r.hi && r.hi[k] ? '#ffffff' : '#9fb0c4'; g.textAlign = 'center'; g.font = '800 46px "Helvetica Neue",Arial,sans-serif'; g.fillText(String(v), 560 + k * 74, y); });
      g.fillStyle = '#d6e83a'; g.font = '800 34px "Helvetica Neue",Arial,sans-serif'; g.textAlign = 'center'; g.fillText(String(r.points), 940, y);
    });
    tex.needsUpdate = true;
  };
  draw(null);
  const mat = new THREE.MeshBasicMaterial({ map: tex }), grp = new THREE.Group(), t0 = tierGeom(0);
  const sides = [];
  for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(14, 14 * 192 / 1024), mat); m.position.set(0, 3.9, s * (t0.B - 0.25)); m.rotation.y = s > 0 ? Math.PI : 0; grp.add(m); const fr = new THREE.Mesh(new THREE.BoxGeometry(14.5, 2.95, 0.2), new THREE.MeshLambertMaterial({ color: 0x15181d })); fr.position.set(0, 3.9, s * (t0.B - 0.05)); grp.add(fr); sides.push({ s, z: s * (t0.B - 0.05), objs: [m, fr] }); }
  /** A camera behind a board would see only its dark back: hide that board while the camera is on its far side. */
  const faceCamera = (cam) => { for (const k of sides) { const hide = !!cam && cam.position.z * k.s > k.s * k.z; for (const o of k.objs) o.visible = !hide; } };
  return { group: grp, draw, faceCamera };
}

// ------------------------------------------------------------ everything together
// ------------------------------------------------------------ the CC0 detail layer (slice 2.2)
// A fine-grain colour map (ambientCG, see ASSET_MANIFEST.md) multiplies the painted court: it is divided by its own mean colour so it adds grain and
// mottling, not a colour change. Until it has loaded (or where there is no image, as in tests) the layer is neutral.
const DETAIL = { grass: ['tex/grass-court.jpg', 0.55, 0.9], clay: ['tex/clay-court.jpg', 0.7, 0.8] };   // file, strength, tiles per metre (x 0.1)
const detailCache = {};
function detailTexture(kind) {
  if (detailCache[kind]) return detailCache[kind];
  const d = { tex: new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1), mean: new THREE.Vector3(1, 1, 1), ready: [] };
  detailCache[kind] = d;
  if (typeof Image === 'undefined' || !DETAIL[kind]) return d;
  const img = new Image();
  img.onload = () => {
    const cv = canvas(8, 8), g = cv.getContext('2d'); g.drawImage(img, 0, 0, 8, 8); const px = g.getImageData(0, 0, 8, 8).data, m = [0, 0, 0];
    for (let i = 0; i < 64; i++) for (let c = 0; c < 3; c++) m[c] += px[i * 4 + c] / 64 / 255;
    d.mean.set(m[0], m[1], m[2]);
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true; d.tex = t; d.ready.forEach((f) => f(t));
  };
  img.src = (import.meta.env?.BASE_URL ?? './') + 'assets/' + DETAIL[kind][0];
  return d;
}
/** The ground's material: Lambert on the painted canvas, with the detail layer multiplied on in the shader (not on hard courts). */
function groundMaterial(tex, surface) {
  const mat = new THREE.MeshLambertMaterial({ map: tex });
  if (!DETAIL[surface]) return mat;
  const d = detailTexture(surface), [, k, rep] = DETAIL[surface], uni = { uDetail: { value: d.tex }, uMean: { value: d.mean } };
  d.ready.push((t) => { uni.uDetail.value = t; });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uDetail = uni.uDetail; sh.uniforms.uMean = uni.uMean;
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uDetail; uniform vec3 uMean;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        { vec2 w = vMapUv * vec2(${(2 * GX).toFixed(1)}, ${(2 * GZ).toFixed(1)}) * ${(rep * 0.1).toFixed(3)};
          vec3 r = clamp(texture2D(uDetail, w).rgb / uMean, 0.45, 1.7), r2 = clamp(texture2D(uDetail, w * 0.23 + 0.37).rgb / uMean, 0.6, 1.5);
          float near = 1.0 - smoothstep(30.0, 90.0, length(vViewPosition));
          diffuseColor.rgb *= mix(vec3(1.0), r * r2, ${k.toFixed(2)} * (0.35 + 0.65 * near)); }`);
  };
  return mat;
}

/**
 * Build the whole arena. `opts`: { tier, time, weather, aId, bId, homeId, seed }. Returns { group, look, crowd, fx, roof, rain, board, step(now, mood, wave), setWeather, dispose }.
 */
export function buildArena(venue, { tier = 'standard', time = 'day', weather = 'clear', aId = 'a', bId = 'b', homeId = null, seed = 1, roofShut } = {}) {
  const shut = roofShut ?? (!!venue.roof && (!!venue.indoor || weather === 'rain')), base = lookFor(time, weather, shut, !!venue.indoor);
  // Melbourne's evening session: on a clear night the last of the sunset still sits along the horizon
  const look = venue.signature === 'evening' && time === 'night' && weather === 'clear' ? { ...base, mid: 0x1b1f48, horizon: 0x8a4058, fog: 0x2c1e34 } : base, grp = new THREE.Group(), rnd = forkRng(seed, 'arena-view:' + venue.id);
  const tex = new THREE.CanvasTexture(paintCourt(venue, tier === 'low' ? 8 : tier === 'high' ? 16 : 12, weather === 'rain' && !shut)); tex.anisotropy = 8; tex.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2 * GX, 2 * GZ), groundMaterial(tex, venue.surface)); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; grp.add(ground);
  grp.add(buildNet(venue, tier === 'high' && time !== 'day'), buildBoards(venue), buildStands(venue), buildChairs(venue), buildLights(venue, look, tier));
  if (tier === 'high') grp.add(netShade());
  const crowd = buildCrowd(venue, tier, aId, bId, homeId, rnd); grp.add(crowd.mesh, crowd.heads, buildAisles(venue));
  if (look.lights > 0 || shut) grp.add(buildFlashes(venue, tier, look, forkRng(seed, 'flash:' + venue.id), crowd.uni.uTime));
  const fx = buildFx(venue, look); grp.add(fx.group);
  const vb = buildVideoBoards(venue); grp.add(vb.group);
  const roof = venue.roof ? buildRoof(venue) : null; if (roof) { grp.add(roof.group); roof.set(shut, true); }
  if (venue.indoor) grp.add(buildDrum(venue));
  const plaza = new THREE.Mesh(new THREE.CircleGeometry(150, 40), new THREE.MeshLambertMaterial({ color: PLAZA[venue.id] || 0x70747a })); plaza.rotation.x = -Math.PI / 2; plaza.position.y = -0.08; grp.add(plaza);
  const sky = buildSky(look); grp.add(sky.group);
  const city = buildSkyline(venue.skyline, look, forkRng(seed, 'city:' + venue.id), tier); grp.add(city);
  const rain = look.rain ? buildRain(tier) : null; if (rain) grp.add(rain.group);
  return {
    group: grp, look, crowd, fx, roof, rain, board: vb, sky,
    step(now, mood, wave, dt = 0.016, cam = null, acts = null) {
      if (acts) { crowd.uni.uStand.value.set(acts.a, acts.b, acts.neutral); crowd.uni.uClap.value = acts.clap; crowd.uni.uHush.value = acts.hush; }
      crowd.uni.uTime.value = now / 1000; crowd.uni.uMood.value.set(mood.a, mood.b, mood.neutral); crowd.uni.uWave.value = wave ?? -9;
      sky.update(now); if (city.userData.step) city.userData.step(now); fx.step(dt, cam); if (roof) roof.step(dt); vb.faceCamera(cam);
    },
    dispose() { grp.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); }); }); },
  };
}
export { clamp };
