// The scenery round every venue: cricket's city, hills and moving life from the engine (`scenery/`), our own landmarks (landmarks.js), a river or the sea, the
// tournament grounds (outer courts, tents, people, trees) and an outer wall for the stadium. All procedural. What goes where is in venueplan.js.
// Metres, y up, the net at the origin; angle 0 is the far end. Nothing here is read by the sim.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { createBackdrop } from '@prime-time/engine/scenery/backdrop.js';
import { createSkyLife } from '@prime-time/engine/scenery/skylife.js';
import { venuePlan, enginePlan, outerCourts } from './venueplan.js';
import { Parts, addHero } from './landmarks.js';

const TAU = Math.PI * 2;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r];
/** How dark it is, 0 to 1, from the look (lamps come on at dusk). */
export const nightOf = (look) => (look.stars >= 0.9 || look.lights >= 0.95 && look.glass > 0.9 ? 1 : look.glass > 0.3 ? 0.45 : 0);

/** The sun and air the engine's scenery wants, from tennis's look. */
export function engineTime(look, weather = 'clear') {
  const night = nightOf(look);
  return { fog: look.horizon, skyTop: look.top, night, sunPos: look.sunDir, sunColor: look.sunColor, sunScale: weather === 'clear' ? 1 : 0.35 };
}

/** Lambert walls that fade toward the horizon colour with distance (`aFar`) and are washed with warm light at night. */
function wallMaterial(look, night) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const uni = { uAir: { value: new THREE.Color(look.horizon) }, uWash: { value: new THREE.Color(0xffcf9c).multiplyScalar(night * 0.3) }, uLift: { value: 0.16 * (1 - night) }, uDim: { value: 1 - 0.6 * night }, uClear: { value: 1 - 0.5 * night } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFar; varying float vFar; varying float vH;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFar = aFar; vH = position.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uAir; uniform vec3 uWash; uniform float uLift; uniform float uDim; uniform float uClear; varying float vFar; varying float vH;')
      .replace('#include <opaque_fragment>', 'outgoingLight = outgoingLight * uDim + diffuseColor.rgb * (uLift + uWash * (0.3 + 0.7 * exp(-vH * 0.03)));\noutgoingLight = mix(outgoingLight, uAir, vFar * uClear);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'scenerywall'; return m;
}
/** Windows and lamps: a dark glass tone by day, their own colour at night. */
function lampMaterial(look, night) {
  const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false });
  const uni = { uOn: { value: night }, uAir: { value: new THREE.Color(look.horizon) }, uGlass: { value: new THREE.Color(look.mid).lerp(new THREE.Color(0x26323e), 0.72) } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uni);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFar; varying float vFar;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFar = aFar;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uOn; uniform vec3 uAir; uniform vec3 uGlass; varying float vFar;')
      .replace('#include <opaque_fragment>', 'outgoingLight = mix(mix(uGlass, outgoingLight, 0.12), outgoingLight * 1.12, smoothstep(0.0, 0.4, uOn));\noutgoingLight = mix(outgoingLight, uAir, vFar * (1.0 - 0.6 * uOn));\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'scenerylamp'; return m;
}

/** Paris: pale stone blocks in rows, a zinc roof with dormers, chimneys, balconies. The engine has no such city. */
function haussmann(parts, keepOpen, low) {
  const rnd = forkRng(19, 'haussmann'), stone = [0xe8dcc0, 0xdccfb0, 0xf0e6d0, 0xd8c8a6, 0xe4d4b4], roof = [0x5c6a78, 0x66747f, 0x525f6c];
  for (const [r, step, lo, hi] of [[166, 0.115, 19, 25], [196, 0.105, 23, 30], [232, 0.1, 27, 35]]) for (let a = -Math.PI + 0.03; a < Math.PI; a += step) {
    if (Math.abs(a) > 1.75 && Math.abs(a) < 2.0) continue;
    if (low && r === 232) continue;
    if (keepOpen.some((t) => a + step / 2 > t.a0 && a - step / 2 < t.a1 && r < t.r + 26 && r > t.r - 50)) continue;
    const w = step * r * (0.86 + rnd() * 0.08), h = lo + rnd() * (hi - lo), d = 13 + rnd() * 4, c = stone[(rnd() * 5) | 0], rc = roof[(rnd() * 3) | 0], rr = r + (rnd() - 0.5) * 8, [x, z] = at(a, rr);
    parts.m.makeRotationY(-a).setPosition(x, 0, z); parts.haze = 0.05 + (rr - 150) / 460;
    parts.box(w, h, d, 0, 0, 0, c).box(w + 0.8, 0.7, d + 0.8, 0, h, 0, 0xf2ead8).box(w + 0.6, 0.5, d + 0.9, 0, h * 0.3, 0, 0xc4b698).box(w + 0.5, 0.4, d + 0.9, 0, h * 0.82, 0, 0x5a5e60);
    parts.wall(new THREE.CylinderGeometry(0.62, 0.7071, 1, 4, 1).rotateY(Math.PI / 4).scale(w, 5.4, d).translate(0, h + 3.4, 0), rc);
    const cols = Math.max(3, Math.round(w / 3.4)), rows = Math.max(4, Math.round(h / 4)); parts.windows(w - 1, h - 1.5, 0, 0.8, d / 2 + 0.1, cols, rows, 0.36, 0.62, 0xffd494).windows(w * 0.84, 3, 0, h + 1.6, d / 2 - 0.3, Math.max(2, cols - 1), 1, 0.34, 0.8, 0xffd494);
    for (const k of [-0.36, 0.05, 0.4]) parts.box(1.2, 4 + rnd() * 2, 3, k * w, h + 5, -1, 0xb0764e);
  }
  parts.m.identity(); parts.haze = 0;
}

/**
 * The town at the far end: low streets among the landmarks, taller blocks behind them. `low` and `tall` are height ranges, `walls` and `back` their colours,
 * `glass` how many of the tall ones are glass, `gable` how many low roofs are pitched, `few` how much of the back is left as open land.
 */
const TOWNS = {
  british: { low: [9, 17], tall: [22, 44], walls: [0xa8644a, 0x9c4a38, 0xc8b490, 0xd8ccb0, 0xb89a78], back: [0xb8b4a8, 0xa8917c, 0x8fa4b4, 0xc8bca4, 0x9c6a54], glass: 0.25, gable: 1, roof: 0x4c545e },
  glass: { low: [12, 26], tall: [62, 138], walls: [0x9a5a44, 0xb08a68, 0x84584a, 0xc4b498, 0x8a94a0], back: [0x7c90a4, 0xa8a49a, 0x6888a4, 0xb8a890, 0x8a98a8], glass: 0.7, gable: 0.35, roof: 0x5a626c },
  waterfront: { low: [8, 18], tall: [34, 104], walls: [0xe8e0d0, 0xc8b49a, 0xa87058, 0xd4dce0, 0xb8c4c8], back: [0x8fb0c4, 0xc4d0d8, 0x7494ac, 0xd8d0c0, 0x9ab8c0], glass: 0.6, gable: 0.35, roof: 0x6a747e },
  desert: { low: [5, 9], tall: [6, 11], walls: [0xf0dcb8, 0xe4c49a, 0xf6e8d0, 0xd8a880, 0xece0c8], back: [0xe8d0a8, 0xf0dcbc, 0xd8b48c, 0xe8c8a0, 0xf4e6cc], glass: 0, gable: 0.3, few: 0.62, roof: 0xb5623a },
  riviera: { low: [13, 26], tall: [18, 42], walls: [0xf4e2c0, 0xf0c8a0, 0xf8efe0, 0xe8b48c, 0xf6d8b8], back: [0xf0e0c8, 0xf4d0b0, 0xf8f0e4, 0xe0c8b0, 0xecd8c0], glass: 0.1, gable: 0.7, few: 0.15, roof: 0xc4704a },
  oldtown: { low: [10, 17], tall: [11, 20], walls: [0xf4ead4, 0xe8d0a8, 0xf0dcc0, 0xe0c8b0, 0xd8dcc8], back: [0xeadfc8, 0xdcc8a8, 0xe8d8c0, 0xd4c4b0, 0xe4e0d0], glass: 0, gable: 1, few: 0.25, roof: 0xa8482c },
  miami: { low: [9, 22], tall: [30, 84], walls: [0xfaf4e8, 0xf8d8d0, 0xd0ece4, 0xf8ecc8, 0xe4ecf4], back: [0xf4f6f6, 0xe4eef2, 0xfaf0e4, 0xd8e8f0, 0xf0f0ea], glass: 0.45, gable: 0, few: 0.2, roof: 0xd8dcdc },
  terracotta: { low: [12, 22], tall: [16, 30], walls: [0xe8bc84, 0xe0a470, 0xf0d4a8, 0xd89868, 0xecc8a0], back: [0xe4c49c, 0xdcb088, 0xecd4b0, 0xd4a880, 0xe8d0b0], glass: 0, gable: 0.85, few: 0.06, roof: 0xb8603a },
  gulf: { low: [7, 14], tall: [40, 122], walls: [0xecdcbc, 0xe0c8a0, 0xf4ead4, 0xd8bc94, 0xe8d8bc], back: [0x9ab4c4, 0xc8d4d8, 0x7c98b0, 0xe0d4bc, 0xa8c0cc], glass: 0.75, gable: 0, few: 0.35, roof: 0xb8a888 },
  soviet: { low: [14, 22], tall: [24, 48], walls: [0xe4d4b0, 0xd8c8a8, 0xc8b89c, 0xe0dcd0, 0xccc0b0], back: [0xd0ccc0, 0xc0bcb4, 0xd8d0c0, 0xb4b4b4, 0xc8c4bc], glass: 0.1, gable: 0.5, few: 0.08, roof: 0xe8eef4 },
  hutong: { low: [6, 11], tall: [26, 76], walls: [0xa09a90, 0xb0a89c, 0x948e86, 0xb4584a, 0xa8a298], back: [0xa8b0b8, 0x90a0b0, 0xb8b4ac, 0x8898a8, 0xc0bcb4], glass: 0.5, gable: 1, few: 0.2, roof: 0x4a5054 },
};
function town(parts, plan, low, taken) {
  const kind = plan.city.town || plan.city.style, S = TOWNS[kind], rnd = forkRng(31, 'town:' + kind), wide = plan.city.style && plan.city.style !== 'haussmann' ? 1.42 : 2.7; if (!S) return;   // the engine's cities cover the near end; without one the streets run on round
  for (const [r, step, tall] of [[164, 0.088, 0], [184, 0.084, 0], [206, 0.08, 0], [236, 0.094, 0.62], [264, 0.086, 0.85], [300, 0.078, 1]]) {
    if (low && (r === 184 || r === 264)) continue;
    for (let a = -wide; a < wide; a += step) {
      const rr = r + (rnd() - 0.5) * 12, w = step * r * (0.62 + rnd() * 0.26), hw = w / 2 / rr; const k1 = rnd(), k2 = rnd(), k3 = rnd(), k4 = rnd(), k5 = rnd();
      if (plan.sea && a + hw > plan.sea.a0 - 0.02 && a - hw < plan.sea.a1 + 0.02 && rr > plan.sea.r - 14) continue;
      if (k5 < (S.few || 0) * (tall ? 1 : 0.6)) continue;
      if (taken.some((t) => a + hw > t.a0 && a - hw < t.a1 && Math.abs(rr - t.r) < 30)) continue;
      const [lo, hi] = tall ? S.tall : S.low, h = tall ? (lo + (hi - lo) * k1 * k1) * (0.6 + 0.5 * tall) * (1.12 - Math.abs(a) * 0.3) : lo + (hi - lo) * k1, d = tall ? w : w * 0.7, c = (tall ? S.back : S.walls)[(k2 * 5) | 0], [x, z] = at(a, rr), s = w / 2;
      parts.m.makeRotationY(-a + (tall ? (k3 - 0.5) * 0.5 : 0)).setPosition(x, 0, z); parts.haze = Math.min(0.5, 0.06 + (rr - 150) / 400);
      const rows = Math.max(2, Math.round(h / (tall ? 4.6 : 4))), cols = Math.max(2, Math.round(w / 3.6)), pane = tall && k3 < S.glass;
      if (tall && h > 60 && k4 < 0.6) { parts.box(w, h * 0.66, d, 0, 0, 0, c).box(w * 0.7, h * 0.34, d * 0.7, 0, h * 0.66, 0, c).windows4(s, h * 0.64, 0, 1, 0, cols, Math.round(rows * 0.66), pane ? 0.8 : 0.44, 0.5, 0xffe2ac).windows4(s * 0.7, h * 0.32, 0, h * 0.67, 0, Math.max(2, cols - 2), Math.round(rows * 0.34), pane ? 0.8 : 0.44, 0.5, 0xffe2ac); if (k4 < 0.3) parts.cone(0.7, h * 0.16, 0, h, 0, 0xd8dde2, 5); else parts.box(w * 0.3, 4, d * 0.3, 0, h, 0, S.roof); }
      else if (tall) parts.box(w, h, d, 0, 0, 0, c).box(w * 0.5, 2.6, d * 0.5, w * 0.1, h, 0, S.roof).windows4(s, h - 2, 0, 1, 0, cols, rows, pane ? 0.8 : 0.44, 0.5, 0xffdca0);
      else {
        parts.box(w, h, d, 0, 0, 0, c).windows(w - 1, h - 1, 0, 0.5, d / 2 + 0.1, cols, rows, 0.4, 0.58, 0xffd494);
        if (k3 < S.gable) parts.wall(new THREE.CylinderGeometry(1, 1, w, 3, 1).rotateZ(Math.PI / 2).rotateX(-Math.PI / 2).scale(1, 2.6, d / 1.7).translate(0, h + 1.2, 0), S.roof).box(1.6, 5, 1.6, w * 0.3, h, 0, S.walls[(k2 * 5) | 0]);
        else parts.box(w + 0.6, 0.8, d + 0.6, 0, h, 0, 0xe4dccc).cyl(1.3, 1.3, 2.4, w * 0.2, h + 0.8, 0, S.roof, 8);
      }
    }
  }
  parts.m.identity(); parts.haze = 0;
}

/** Clouds with a lit top and a shaded foot, low over the city; the older ones are single soft discs. */
function clouds(look, rnd, low) {
  const night = nightOf(look), cv = canvas(256, 128), g = cv.getContext('2d');
  for (let i = 0; i < 26; i++) { const u = i / 25, x = 40 + u * 176, y = 84 - Math.sin(u * Math.PI) * 36 * (0.5 + rnd() * 0.6), r = 18 + Math.sin(u * Math.PI) * 20 * rnd() + 6, k = g.createRadialGradient(x, y - r * 0.25, 1, x, y, r); k.addColorStop(0, 'rgba(255,255,255,0.75)'); k.addColorStop(0.55, 'rgba(250,251,253,0.36)'); k.addColorStop(1, 'rgba(236,241,247,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, opacity: night >= 1 ? 0.1 : night > 0 ? 0.55 : 0.85, color: new THREE.Color(night >= 1 ? 0x5a688c : night > 0 ? 0xf4b48c : 0xffffff).lerp(new THREE.Color(look.horizon), look.cloud > 0.8 ? 0.5 : 0.08) });
  const grp = new THREE.Group(), n = low ? 9 : 16;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU + rnd() * 0.3, w = 190 + rnd() * 190, m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.42), mat), [x, z] = at(a, 640 + rnd() * 90); m.position.set(x, 150 + rnd() * 190, z); m.lookAt(0, 40, 0); grp.add(m); }
  return grp;
}

/** The outer wall of the bowl, floor to rim, in each venue's own manner. `lit` draws the lamps behind it instead. */
function facadeTexture(kind, L, lit) {
  const cv = canvas(256, 128), g = cv.getContext('2d'), F = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, K = '#000', W = '#ffdca0';
  if (lit) F(K, 0, 0, 256, 128);
  if (kind === 'arches') {
    const seat = '#dcc49c'; if (!lit) { F(seat, 0, 0, 256, 128); F('#c4a87c', 0, 8, 256, 4); F('#c4a87c', 0, 62, 256, 4); F('#c4a87c', 0, 116, 256, 12); }
    for (let r = 0; r < 2; r++) for (let x = 0; x < 256; x += 32) { const y = 14 + r * 54; if (!lit) { g.fillStyle = '#ecd8b4'; g.fillRect(x, y, 4, 48); } g.fillStyle = lit ? (r ? W : '#c88a48') : '#6a5a48'; g.beginPath(); g.moveTo(x + 8, y + 48); g.lineTo(x + 8, y + 18); g.arc(x + 18, y + 18, 10, Math.PI, 0); g.lineTo(x + 28, y + 48); g.fill(); }
  } else if (kind === 'lattice') {
    if (!lit) { F('#a8362a', 0, 0, 256, 128); F('#2f7a6a', 0, 0, 256, 10); F('#e0b050', 0, 10, 256, 4); F('#e8e0d0', 0, 112, 256, 16); }
    for (let x = 6; x < 256; x += 32) { F(lit ? '#ffb858' : '#5a2a22', x, 24, 24, 78); g.fillStyle = lit ? '#8a3018' : '#d8a858'; for (let k = 1; k < 4; k++) g.fillRect(x + k * 6 - 1, 24, 2, 78); for (let k = 1; k < 7; k++) g.fillRect(x, 24 + k * 11, 24, 2); }
  } else if (kind === 'ivy') {
    if (!lit) { F('#2c5a30', 0, 0, 256, 128); const r = forkRng(3, 'ivy'); for (let i = 0; i < 900; i++) { g.fillStyle = ['#3a7038', '#244c28', '#4a8442', '#2f6432'][(r() * 4) | 0]; g.fillRect(r() * 256, r() * 128, 5, 4); } F(hexs(L.trim), 0, 6, 256, 5); F('#e8e4da', 0, 0, 256, 6); }
    for (let x = 14; x < 256; x += 64) for (const y of [24, 60]) { if (!lit) F('#f0ede4', x - 3, y - 3, 42, 30); F(lit ? W : '#4c6474', x, y, 36, 24); if (!lit) { F('#f0ede4', x + 16, y, 3, 24); F('#f0ede4', x, y + 11, 36, 2); } }
    F(lit ? W : '#54443a', 100, 98, 56, 30);
  } else if (kind === 'slats') {
    if (!lit) { F('#cfc6b0', 0, 0, 256, 128); F(hexs(L.wall), 0, 0, 256, 12); F(hexs(L.trim), 0, 12, 256, 3); for (let x = 0; x < 256; x += 16) { F('#e6dfcc', x, 15, 7, 74); F('#8c8674', x + 7, 15, 9, 74); } F('#b4aa92', 0, 88, 256, 6); }
    for (let x = 6; x < 256; x += 64) { if (!lit) F('#7a5a42', x, 97, 52, 31); F(lit ? W : '#5a6a70', x + 4, 100, 44, 24); } if (lit) for (let x = 7; x < 256; x += 16) F('#8a5a28', x, 24, 9, 60);
  } else if (kind === 'steel') {
    if (!lit) { F('#49556a', 0, 0, 256, 128); F(hexs(L.stand), 0, 0, 256, 14); F(hexs(L.trim), 0, 14, 256, 4); for (let x = 0; x < 256; x += 32) F('#6c7a90', x, 18, 5, 110); F('#8a96a8', 0, 70, 256, 4); }
    for (let x = 0; x < 256; x += 32) { F(lit ? '#ffe0a4' : '#25364e', x + 8, 26, 21, 38); F(lit ? '#ffd084' : '#30425c', x + 8, 80, 21, 40); if (!lit) F('#6c7a90', x + 17, 26, 2, 38); } if (lit) F('#5a8cff', 0, 14, 256, 5);
  } else {
    if (!lit) { F('#5c8cb0', 0, 0, 256, 128); F(hexs(L.wall), 0, 0, 256, 12); for (let y = 12; y < 100; y += 18) for (let x = 0; x < 256; x += 32) F((x / 32 + y / 18) % 2 < 1 ? '#6fa2c6' : '#4c7ca2', x + 1, y + 1, 30, 16); g.strokeStyle = '#eef4f8'; g.lineWidth = 6; for (let x = -64; x < 256; x += 64) { g.beginPath(); g.moveTo(x, 100); g.lineTo(x + 32, 12); g.lineTo(x + 64, 100); g.stroke(); } F('#d8dee4', 0, 98, 256, 5); }
    else { for (let y = 12; y < 100; y += 18) for (let x = 0; x < 256; x += 32) F(['#2f74b8', '#4a9ade', '#1f5490'][(x / 32 * 3 + y) % 3 | 0], x + 1, y + 1, 30, 16); }
    for (let x = 6; x < 256; x += 64) F(lit ? W : '#33485a', x, 106, 52, 22);
  }
  const t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function facade(plan, L, night, top, A, B, geo) {
  const r = geo.ring(A, B, 240), rep = Math.round(r.len / 26);
  const m = new THREE.MeshLambertMaterial({ map: facadeTexture(plan.facade, L, false), emissive: 0xffffff, emissiveMap: facadeTexture(plan.facade, L, true), emissiveIntensity: night > 0 ? 0.35 + 0.55 * night : 0, side: THREE.DoubleSide });
  return new THREE.Mesh(geo.strip(geo.lift(r, -0.05), geo.lift(r, top), rep), m);
}

/** The grounds: outer courts with their stands, paths, lawns, tents, people, trees and lamps. */
function grounds(plan, look, tier, night, A, B, rnd) {
  const grp = new THREE.Group(), low = tier === 'low', p = new Parts(), V = plan.look;
  const flat = (geo, hex, y) => { const m = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: hex, fog: false })); m.position.y = y; if (night) m.material.color.multiplyScalar(1 - 0.45 * night); grp.add(m); return m; };
  // the lawn out to the trees, the paved ring round the stadium and the avenues
  flat(new THREE.CircleGeometry(152, 56), plan.ground, -0.07);
  const ring = new THREE.Shape(); ring.absellipse(0, 0, A + 15, B + 15, 0, TAU); flat(new THREE.ShapeGeometry(ring, 48), plan.path, -0.05);
  for (const [w, h, x, z] of [[9, 300, 0, 0], [300, 9, 0, 0], [7, 210, A + 40, 0], [7, 210, -A - 40, 0], [2 * A + 90, 7, 0, -B - 47], [2 * A + 90, 7, 0, B + 47]]) { const m = flat(new THREE.PlaneGeometry(w, h), plan.path, -0.045); m.position.x = x; m.position.z = z; }
  if (plan.lawns) for (let i = 0; i < 9; i++) { const a = i * 2.4, m = flat(new THREE.CircleGeometry(9 + i % 3 * 4, 20), plan.lawns, -0.06), [x, z] = at(a, A + 40 + (i * 13) % 40); m.position.x = x; m.position.z = z; m.scale.x = 1.4; }
  const courts = outerCourts(A, B, low), C = { blue: [V.court, V.surround], clay: [0xc65c32, 0xb44e28], grass: [0x64a048, 0x4c8a3a] }[plan.courts];
  courts.forEach(([x, z], i) => {
    p.box(18, 0.12, 36, x, -0.06, z, C[1]).box(10.97, 0.04, 23.77, x, 0.06, z, C[0]);
    const li = (w, d, dx, dz) => p.box(w, 0.02, d, x + dx, 0.1, z + dz, 0xffffff);
    for (const s of [-1, 1]) { li(0.22, 23.77, s * 5.48, 0); li(0.2, 23.77, s * 4.1, 0); li(10.97, 0.24, 0, s * 11.88); li(8.2, 0.2, 0, s * 6.4); } li(0.2, 12.8, 0, 0);
    p.box(12.8, 1, 0.12, x, 0.05, z, 0x2a3038).box(12.8, 0.14, 0.16, x, 1.0, z, 0xffffff);
    for (const s of [-1, 1]) { p.box(18, 2.2, 0.3, x, 0, z + s * 18.2, V.wall).box(0.3, 1.1, 36, x + s * 9.1, 0, z, V.wall); }
    if (i < 4) for (let k = 0; k < 4; k++) p.box(1.3, 0.9 + k * 0.8, 26, x + Math.sign(x || 1) * (10.2 + k * 1.3), 0, z, k % 2 ? V.seat : V.seat2);   // a small stand
    for (const [ox, oz] of [[-9, -12], [9, -12], [-9, 12], [9, 12]]) { p.cyl(0.14, 0.2, 9.5, x + ox, 0, z + oz, 0x5a626a, 5); p.lamp(new THREE.BoxGeometry(2, 0.7, 0.7).translate(x + ox, 9.6, z + oz), 0xfff4d8); }
  });
  // tents and umbrellas along the ring path, flags at the gates
  const tent = [0xffffff, V.trim, 0xf4f0e6];
  for (let i = 0, n = low ? 14 : 30; i < n; i++) {
    const a = (i + 0.5) / n * TAU, x = Math.sin(a) * (A + 11), z = -Math.cos(a) * (B + 11); if (Math.abs(x) < 7 || Math.abs(z) < 7) continue;
    if (i % 3 === 0) p.box(5, 2.6, 5, x, 0, z, 0xf4f1e8).pyramid(4.6, 2.4, x, 2.6, z, tent[i % 2]).lamp(new THREE.PlaneGeometry(4, 1.4).rotateY(Math.atan2(-x, -z)).translate(x - Math.sign(x) * 0.1, 1.6, z), 0xffd890);
    else p.cone(2, 0.9, x, 2.2, z, tent[i % 3], 8).cyl(0.07, 0.07, 2.3, x, 0, z, 0xdddddd, 4);
  }
  for (let i = 0; i < 16; i++) { const s = i < 8 ? 1 : -1, x = (i % 8 - 3.5) * 5.5, z = s * (B + 16.5); p.cyl(0.1, 0.14, 9, x, 0, z, 0xe8ecf0, 5).box(2.2, 1.4, 0.06, x + 1.2, 7.4, z, [V.trim, V.court, 0xffffff, V.wall][i % 4]); }
  for (let i = 0, n = low ? 16 : 34; i < n; i++) { const a = i / n * TAU, x = Math.sin(a) * (A + 16), z = -Math.cos(a) * (B + 16); p.cyl(0.09, 0.13, 5, x, 0, z, 0x3a4046, 5).lamp(new THREE.SphereGeometry(0.42, 7, 5).translate(x, 5.2, z), 0xffe2a4); }
  // people: one small figure, many copies, thickest on the ring path
  const body = mergeGeometries([new THREE.CylinderGeometry(0.2, 0.26, 1.35, 5).translate(0, 0.68, 0), new THREE.SphereGeometry(0.19, 5, 4).translate(0, 1.55, 0)]);
  const n = low ? 160 : 620, ppl = new THREE.InstancedMesh(body, new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }), n), M = new THREE.Matrix4(), col = new THREE.Color(), tones = [0xf4f2ec, 0xd8543e, 0x3d67ad, 0xe8c050, 0x2c3442, 0xe9e7e2, 0x6fa86a, 0xc9b28c];
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, k = rnd(); let x, z;
    if (k < 0.62) { const d = 3 + rnd() * 11; x = Math.sin(a) * (A + d); z = -Math.cos(a) * (B + d); } else if (k < 0.85) { x = (rnd() - 0.5) * 7; z = (rnd() < 0.5 ? -1 : 1) * (B + 14 + rnd() * 70); } else { const c = courts[(rnd() * 4) | 0]; x = c[0] + Math.sign(c[0] || 1) * (10 + rnd() * 4.5); z = c[1] + (rnd() - 0.5) * 25; }
    const y = k >= 0.85 ? 0.9 + (Math.abs(x - 0) % 4) * 0.4 : 0; ppl.setMatrixAt(i, M.makeTranslation(x, y, z)); ppl.setColorAt(i, col.setHex(tones[(rnd() * 8) | 0]).multiplyScalar(1 - 0.45 * night));
  }
  grp.add(ppl);
  // trees: round crowns of three clumps, along the courts and the lawn's edge
  const clump = (r, y, x = 0, z = 0) => { const g = new THREE.IcosahedronGeometry(r, 1), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const v = 0.86 + 0.24 * Math.abs(Math.sin(q.getX(i) * 5.1 + q.getY(i) * 7.7 + q.getZ(i) * 3.3)); q.setXYZ(i, q.getX(i) * v, q.getY(i) * v * 0.9, q.getZ(i) * v); } g.computeVertexNormals(); return g.translate(x, y, z); };
  const frond = (k) => { const g = new THREE.ConeGeometry(0.75, 4.6, 4).rotateX(Math.PI / 2).scale(1, 0.16, 1).translate(0, 0, 2.3).toNonIndexed(), q = g.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, q.getY(i) + 0.5 * q.getZ(i) - 0.19 * q.getZ(i) ** 2); g.computeVertexNormals(); return g.rotateY(k * TAU / 9).translate(0, 9.6, 0); };
  const fir = (r, h, y) => new THREE.ConeGeometry(r, h, 7).translate(0, y, 0);
  const TREES = {                                                // [crown, trunk height, greens, how many]
    round: [() => [clump(2.7, 6), clump(2, 5, 1.9, 0.5), clump(1.9, 5.2, -1.7, -0.7)], 4, [0x4a8a3c, 0x3c7636, 0x5c9a44, 0x356a34], 1],
    palm: [() => Array.from({ length: 9 }, (_, k) => frond(k)), 9.8, [0x4a9a48, 0x5aa850, 0x3c8a44, 0x6ab054], 0.62],
    umbrella: [() => [clump(3.6, 9.4).scale(1, 0.42, 1).translate(0, 5.6, 0), clump(2.6, 9, 1.8, 0.8).scale(1, 0.42, 1).translate(0, 5.4, 0)], 8.6, [0x3f6a34, 0x4a7438, 0x365e30, 0x54803e], 0.7],
    snowy: [() => [fir(2.6, 4.4, 3.4), fir(2, 3.8, 5.8), fir(1.3, 3, 8)], 2, [0xe4ecf4, 0xd4e0ea, 0x8aa498, 0xf2f6fa], 0.9],
    blossom: [() => [clump(2.7, 5.6), clump(2.1, 4.8, 1.9, 0.5), clump(1.9, 5, -1.7, -0.7)], 4, [0xf4bcd0, 0xf0a8c4, 0xf8d4e0, 0x6a9a50], 0.9],
    jacaranda: [() => [clump(2.8, 6), clump(2.1, 5, 1.9, 0.5), clump(1.9, 5.2, -1.7, -0.7)], 4, [0x9a7ad0, 0x8468c0, 0x5a8a44, 0x4a7a3c], 1],
    maple: [() => [clump(2.7, 6), clump(2, 5, 1.9, 0.5), clump(1.9, 5.2, -1.7, -0.7)], 4, [0x5a9a40, 0x4a8a3a, 0xc85a34, 0x6aa448], 1],
  };
  const [crownOf, trunkH, greens, share] = TREES[plan.tree || 'round'];
  const spots = [], free = (x, z) => !(plan.sea && Math.hypot(x, z) > plan.sea.r - 12) && Math.hypot(x / (A + 18), z / (B + 18)) > 1 && Math.abs(x) > 7 && Math.abs(z) > 7 && Math.abs(Math.abs(x) - A - 40) > 5 && Math.abs(Math.abs(z) - B - 47) > 5 && !courts.some(([cx, cz]) => Math.abs(x - cx) < (Math.sign(cx) === Math.sign(x) ? 18 : 12) && Math.abs(z - cz) < 21);
  const want = Math.round((low ? 110 : 300) * share); for (let tries = 0; spots.length < want && tries < 6000; tries++) { const a = rnd() * TAU, r = A + 20 + Math.sqrt(rnd()) * (128 - A - 20), x = Math.sin(a) * r, z = -Math.cos(a) * r; if (free(x, z)) spots.push([x, z, 0.8 + rnd() * 0.7]); }
  const crown = new THREE.InstancedMesh(mergeGeometries(crownOf()), new THREE.MeshLambertMaterial({ color: 0xffffff, fog: false }), spots.length), trunk = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.34, trunkH, 5).translate(0, trunkH / 2, 0), new THREE.MeshLambertMaterial({ color: 0x5a4634, fog: false }), spots.length);
  const sc = new THREE.Matrix4();
  spots.forEach(([x, z, s], i) => { M.makeRotationY(i * 2.4).setPosition(x, -0.1, z).multiply(sc.makeScale(s, s, s)); crown.setMatrixAt(i, M); trunk.setMatrixAt(i, M); crown.setColorAt(i, col.setHex(greens[i % 4]).multiplyScalar((0.86 + rnd() * 0.24) * (1 - 0.5 * night))); });
  grp.add(crown, trunk);
  return { group: grp, parts: p };
}

/**
 * Build a venue's scenery. `geo` is view.js's ring helpers, `rim` the bowl's outer half-axes and height ({ A, B, y }).
 * Returns { group, step(dt), dispose() } or null at a venue without a plan.
 */
export function buildVenueScenery(venue, look, { tier = 'standard', weather = 'clear', geo, rim, reduced = false } = {}) {
  const base = venuePlan(venue.id); if (!base) return null;
  const plan = { ...base, look: venue.look }, low = tier === 'low', night = nightOf(look), group = new THREE.Group(), rnd = forkRng(23, 'scenery:' + venue.id);
  group.name = 'venue-scenery';
  const ep = enginePlan(venue.id, low), T = engineTime(look, weather);
  const back = createBackdrop(ep.style ? ep : { ...ep, towers: [] }, { layered: true }); // the engine's plain towers would stand in Paris, which has its own blocks
  back.setTime(T); group.add(back.group);
  const life = createSkyLife(ep, venue.id); life.setTime(T); life.setRain(weather === 'rain'); life.setReduced(reduced); group.add(life.group);
  // the land beyond the city, fading into the horizon
  const disc = new THREE.RingGeometry(150, 900, 72, 6).rotateX(-Math.PI / 2), dp = disc.attributes.position, dc = new Float32Array(dp.count * 3), near = new THREE.Color(plan.ground).multiplyScalar(1 - 0.72 * night), far = new THREE.Color(look.horizon), c = new THREE.Color();
  for (let i = 0; i < dp.count; i++) { const k = Math.min(1, Math.max(0, (Math.hypot(dp.getX(i), dp.getZ(i)) - 170) / 330)); c.copy(near).lerp(far, k); dc.set([c.r, c.g, c.b], i * 3); }
  disc.setAttribute('color', new THREE.BufferAttribute(dc, 3)); const land = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); land.position.y = -0.4; group.add(land);
  // the river between the park and the city, or the open sea with its beach
  const R = plan.river, S = plan.sea, arc = 1.5, polar = (r0, r1, a0, a1, rings = 1) => new THREE.RingGeometry(r0, r1, 72, rings, Math.PI / 2 - a1, a1 - a0).rotateX(-Math.PI / 2);
  if (R) { const water = new THREE.Mesh(polar(R.r, R.r + R.w, -arc, arc), new THREE.MeshBasicMaterial({ color: new THREE.Color(R.color).lerp(new THREE.Color(R.night), night), fog: false })); water.position.y = 0.06; group.add(water); }
  if (S) {
    const sg = polar(S.r, 890, S.a0, S.a1, 10), sp = sg.attributes.position, sc = new Float32Array(sp.count * 3), shore = new THREE.Color(0x4fc0c4), deep = new THREE.Color(0x2676a6), sky = new THREE.Color(look.horizon);
    for (let i = 0; i < sp.count; i++) { const d = Math.hypot(sp.getX(i), sp.getZ(i)) - S.r; c.copy(shore).lerp(deep, Math.min(1, d / 90)).multiplyScalar(1 - 0.75 * night).lerp(sky, Math.min(1, Math.max(0, (d - 120) / 560)) ** 1.4); sc.set([c.r, c.g, c.b], i * 3); }
    sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); const water = new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); water.position.y = 0.05; group.add(water);
    const sand = new THREE.Mesh(polar(S.r - 9, S.r, S.a0, S.a1), new THREE.MeshLambertMaterial({ color: new THREE.Color(0xf2e2b8).multiplyScalar(1 - 0.5 * night), fog: false })), foam = new THREE.Mesh(polar(S.r - 0.6, S.r + 1, S.a0, S.a1), new THREE.MeshBasicMaterial({ color: night ? 0x8fa4b8 : 0xffffff, fog: false })); sand.position.y = 0.04; foam.position.y = 0.08; group.add(sand, foam);
  }
  const g = grounds(plan, look, tier, night, rim.A, rim.B, rnd), p = g.parts; group.add(g.group);
  if (R) {
    for (const r of [R.r - 0.6, R.r + R.w + 0.6]) p.wall(new THREE.CylinderGeometry(r, r, 1.6, 90, 1, true, Math.PI - arc, 2 * arc).translate(0, 0.7, 0), 0xc4bba6);
    if (night) for (let i = 0; i < (low ? 26 : 60); i++) { const a = (rnd() - 0.5) * 2 * arc, [x, z] = at(a, R.r + R.w * (0.45 + rnd() * 0.4)); p.lamp(new THREE.PlaneGeometry(0.7, 5 + rnd() * 5).rotateX(-Math.PI / 2).rotateY(-a).translate(x, 0.12, z), [0xc89048, 0xd8b070, 0x7a92b8][i % 3]); }
  }
  for (let i = 0, n = Math.round((plan.yachts || 0) * (low ? 0.5 : 1)); i < n; i++) {     // yachts: a hull, a cabin and a sail or a mast
    const a = S.a0 + 0.05 + rnd() * (S.a1 - S.a0 - 0.1), r = S.r + 10 + rnd() ** 1.5 * 150, k = 0.8 + rnd() * 0.9, [x, z] = at(a, r); p.m.makeRotationY(rnd() * TAU).scale(new THREE.Vector3(k, k, k)).setPosition(x, 0, z); p.haze = Math.min(0.4, (r - 120) / 460);
    p.wall(new THREE.CylinderGeometry(1.7, 1.1, 1.9, 8).scale(1, 1, 3.4).translate(0, 0.9, 0), 0xfafcfd).box(1.8, 1.3, 4.4, 0, 1.9, -0.6, 0xe4ecf0); if (i % 3) { const sail = new THREE.BufferGeometry(); sail.setAttribute('position', new THREE.Float32BufferAttribute([0, 2.6, -4, 0, 2.6, 0.4, 0, 12.6, 0.4, 0, 2.6, 0.9, 0, 2.6, 4.8, 0, 11, 0.9], 3)); sail.computeVertexNormals(); p.wall(sail, 0xffffff).cyl(0.08, 0.1, 11.6, 0, 1.8, 0.6, 0xc8ccd0, 4); }
  }
  p.m.identity(); p.haze = 0;
  const taken = base.heroes.map(([id, a, r, k]) => addHero(p, id, a, r, k));
  if (base.city.style === 'haussmann') haussmann(p, taken, low); else town(p, base, low, taken);
  const walls = new THREE.Mesh(mergeGeometries(p.walls), wallMaterial(look, night)), lamps = new THREE.Mesh(mergeGeometries(p.lamps), lampMaterial(look, night)); group.add(walls, lamps);
  group.add(facade(plan, venue.look, night, rim.y, rim.A, rim.B, geo), clouds(look, rnd, low));
  return {
    group,
    step(dt) { life.update(dt); },
    dispose() { back.dispose(); life.dispose(); group.traverse((o) => { if (o.material && o.material.emissiveMap) o.material.emissiveMap.dispose(); }); },
  };
}
