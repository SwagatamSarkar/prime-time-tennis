// The people on court, on the engine's shared figure rig (`@prime-time/engine/figure/rig.js`): limbs by two-bone IK, a face, kit, secondary motion.
// This replaced the box-and-cylinder figures (slice 2.1). The call shape is the same (`buildFigure`, `dress`, `uniform`, `pose`), so the stage
// changes little; what changed is how a pose is written. As in cricket's animation.js, a pose is a set of numbers (hips height, torso turn,
// where the racket grip is, which way the racket points, where the feet are), poses are key frames sampled by the swing phase `p`, and a short
// cross-fade hides the jump when the mode changes.
// Frame: the figure's root. +z is the way it faces, +x its left, +y up; a right-hander's racket hand is at -x. A left-hander is the same figure
// mirrored (`setMirror`), so every pose below is written for a right-hander.
import * as THREE from 'three';
import { createFigure } from '@prime-time/engine/figure/rig.js';
import { SKIN } from './roster.js';
import { makeGait, stepGait } from './gait.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

// ---- the racket: grip at the origin, head along +y, the string face looks along +z
const racketGeo = (() => {
  const ring = new THREE.TorusGeometry(0.14, 0.014, 6, 20); ring.scale(0.82, 1.18, 1); ring.translate(0, 0.47, 0);
  const strings = new THREE.CircleGeometry(0.135, 14); strings.scale(0.8, 1.16, 1); strings.translate(0, 0.47, 0);
  return {
    grip: new THREE.CylinderGeometry(0.02, 0.02, 0.2, 8).translate(0, 0.05, 0),
    throat: new THREE.BoxGeometry(0.034, 0.12, 0.014).translate(0, 0.24, 0),
    frame: ring, strings,
  };
})();
const racketM = new THREE.MeshBasicMaterial({ color: 0x1b1b20 });
const stringM = new THREE.MeshBasicMaterial({ color: 0xe8ecf0, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false });
const gripM = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });
function buildRacket() { return new THREE.Group(); }
/** The racket's four meshes are added on first use, so an official or a ball kid carries an empty group, not five nodes. */
function fillRacket(g) {
  if (g.children.length) return;
  g.add(new THREE.Mesh(racketGeo.grip, gripM), new THREE.Mesh(racketGeo.throat, racketM), new THREE.Mesh(racketGeo.frame, racketM), new THREE.Mesh(racketGeo.strings, stringM));
}
const skirtGeo = new THREE.CylinderGeometry(0.17, 0.26, 0.26, 14, 1, true).translate(0, -0.1, 0);
/** The skirt is on the hips only while it is worn (one node less on everyone else). */
function setSkirt(f, on) { f.skirt.visible = on; if (on && !f.skirt.parent) f.rig.hips.add(f.skirt); else if (!on && f.skirt.parent) f.skirt.parent.remove(f.skirt); }

/**
 * Build one figure into `scene` (the stage group). The look comes later from `dress` or `uniform`.
 * `lod` is the rig's level of detail (0 full, 1 lite, 2 minimal: see the engine's `setLod`); `Stage` picks it by role and quality tier.
 * Returns the rig's own return value plus: `racket`, `skirt`, `phase`, `kind`, `x`, `z`, `show(on)`.
 */
export function buildFigure({ skin = 0, scale = 1, woman = false, racket = true, lod = 0 } = {}, scene = new THREE.Scene()) {
  const rig = createFigure(scene, { skin: SKIN[skin % SKIN.length], shirt: 0xffffff, pants: 0xffffff, shoes: 0xf2f2f2, hair: 0x222222, trim: 0xffffff });
  rig.setKit({ height: scale, hands: 'fist' }); rig.setLod(lod); // fingers and a thumb (engine v0.15); a lite figure draws a mitt again, as the lod swaps it
  const rk = buildRacket(); rig.root.add(rk); rk.visible = racket; if (racket) fillRacket(rk);
  const skirt = new THREE.Mesh(skirtGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }));
  skirt.visible = false; // added to the hips by setSkirt
  return {
    rig, root: rig.root, head: rig.head, torso: rig.torso, racket: rk, skirt, show: (on) => rig.setVisible(on),
    woman, hasRacket: racket, phase: Math.random() * 6, x: 0, z: 0, kind: 'idle', lefty: false, baseScale: scale, px: null, pz: null, vs: 0,
    bl: { from: null, last: null, t: 1 }, gait: null, pv: null, ax: 0, az: 0, face: 'neutral', skinIdx: skin,
  };
}

/**
 * Slice 2.2: which parts of a figure cast a sun shadow. `on` is the quality switch, `cast` is whether this figure casts at all (the four players and their
 * rackets do; officials and ball kids do not). A part under 4 cm across (fingers, face art, catchlights) or see-through (racket strings) does not cast.
 * The engine's own flag is remembered in `userData.cast0` so the rule can be turned off and on again.
 */
export function setCasting(f, on, cast) {
  for (const top of [f.rig.root, f.rig.body]) top.traverse((o) => {
    if (!o.isMesh) return;
    if (o.userData.cast0 === undefined) o.userData.cast0 = o.castShadow;
    const g = o.geometry; if (g && !g.boundingSphere) g.computeBoundingSphere();
    o.castShadow = !!(on && cast && o.userData.cast0 && !o.material.transparent && (!g || g.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z) >= 0.04));
  });
}

// A small chest mark on the kit (the names are the ones on the advertising boards), in white on a dark shirt and dark on a light one.
const MARKS = ['NOVAFLEX', 'AEROLINE', 'ORBITAL', 'FJORD TEA'];
const lum = (c) => (0.2126 * ((c >> 16) & 255) + 0.7152 * ((c >> 8) & 255) + 0.0722 * (c & 255)) / 255;
const HAIR = { short: 'crop', swept: 'parted', long: 'long', ponytail: 'ponytail', bun: 'bun', braids: 'braids', bald: 'shaved', cap: 'crop', visor: 'crop', band: 'crop' };

/** The players are drawn a little larger than life, to read better from the TV camera (view only: reach is the sim's). */
const PLAYER_SCALE = 1.16;
/** Dress a figure: the player's colours, hair and skin, or whites when the venue has a dress code. */
export function dress(f, look, { whites = false, woman = false, left = false, build = 'athletic' } = {}) {
  const shirtC = whites ? 0xf6f6f2 : look.kit, shortsC = whites ? 0xf6f6f2 : look.kit2;
  const skirtOn = woman || !!look.dress;
  const capOn = look.hairStyle === 'cap' || look.hairStyle === 'visor';
  f.rig.setKit({
    height: (look.scale ?? 1) * 1.1 * PLAYER_SCALE, girth: woman ? 1.04 : 1.14, shirt: shirtC, pants: shortsC, skin: SKIN[look.skin % SKIN.length], hair: look.hair, trim: look.kit2 === 0xffffff && !whites ? look.kit : look.kit2,
    hairStyle: HAIR[look.hairStyle] || 'crop', headwear: capOn ? 'cap' : 'none', legwear: skirtOn ? 'bare' : 'shorts', sleeves: 'short', shirtTrim: 'plain', build, wristbands: true, sponsor: MARKS[(shirtC >> 3) % MARKS.length], numColor: lum(shirtC) > 0.6 ? 0x1c2433 : 0xffffff,
  });
  f.rig.setMirror(left); f.lefty = left;
  setSkirt(f, skirtOn); f.skirt.material.color.set(look.dress && !whites ? shirtC : shortsC);
  f.skirt.scale.set(build === 'smooth' ? 1.1 : 1, 1, build === 'smooth' ? 0.86 : 1);   // the smooth body is wider and flatter at the hips
  f.woman = woman; f.baseScale = (look.scale ?? 1) * 1.1 * PLAYER_SCALE; f.hasRacket = true; fillRacket(f.racket); f.racket.visible = true;
}

/** Dress an official, ball kid or line judge in one colour pair. */
export function uniform(f, { top, bottom = top, skin = 1, hair = 0x2a2018, cap = null, racket = false, skirt = false, sleeves = 'short', legwear = 'long' }) {
  // the rig's cap is drawn in the shirt colour, so an official's cap matches the top
  f.skirt.scale.set(1, 1, 1);
  f.rig.setKit({ build: 'classic', shirt: top, pants: bottom, skin: SKIN[skin % SKIN.length], hair, trim: bottom, hairStyle: 'crop', headwear: cap ? 'cap' : 'none', legwear: skirt ? 'bare' : legwear, sleeves, shirtTrim: 'plain' });
  f.hasRacket = racket; if (racket) fillRacket(f.racket); f.racket.visible = racket; setSkirt(f, skirt); if (skirt) f.skirt.material.color.set(bottom);
}

// ------------------------------------------------------------------ the pose channels
// hipsY pitch yaw roll | G (grip point) | D (racket head direction) | N (string face direction) | LH (left hand when free) two (0..1 left hand on the throat)
// | FR FL (feet: x, lift, z)
const CH = ['hipsY', 'hipsX', 'hipsZ', 'pitch', 'yaw', 'roll', 'gx', 'gy', 'gz', 'dx', 'dy', 'dz', 'nx', 'ny', 'nz', 'lx', 'ly', 'lz', 'two', 'frx', 'fry', 'frz', 'flx', 'fly', 'flz'];
const IX = Object.fromEntries(CH.map((k, i) => [k, i]));
const READY = { hipsY: 0.78, hipsX: 0, hipsZ: 0, pitch: 0.28, yaw: 0, roll: 0, gx: -0.14, gy: 0.95, gz: 0.5, dx: 0, dy: 0.3, dz: 0.95, nx: 1, ny: 0, nz: 0, lx: 0.2, ly: 0.95, lz: 0.5, two: 1, frx: -0.3, fry: 0, frz: 0.03, flx: 0.3, fly: 0, flz: 0.03 };
const vec = (o, base = READY) => { const a = new Array(CH.length); for (const k of CH) a[IX[k]] = o[k] ?? base[k]; return a; };
/** Key frames [[p, overrides], ...] for one move: every key starts from `base` (default READY) so a key lists only what differs. */
const track = (keys, base = READY) => keys.map(([t, o]) => ({ t, v: vec(o, base) }));
/** A cubic Hermite sample through the keys (finite-difference tangents), so a swing flows through its key poses instead of stopping at each. */
function sample(keys, p, out) {
  const n = keys.length;
  if (p <= keys[0].t) { for (let c = 0; c < CH.length; c++) out[c] = keys[0].v[c]; return out; }
  if (p >= keys[n - 1].t) { for (let c = 0; c < CH.length; c++) out[c] = keys[n - 1].v[c]; return out; }
  let i = 0; while (keys[i + 1].t < p) i++;
  const k0 = keys[i], k1 = keys[i + 1], h = k1.t - k0.t, s = (p - k0.t) / h, s2 = s * s, s3 = s2 * s;
  const km = keys[Math.max(0, i - 1)], kp = keys[Math.min(n - 1, i + 2)];
  const h00 = 2 * s3 - 3 * s2 + 1, h10 = s3 - 2 * s2 + s, h01 = -2 * s3 + 3 * s2, h11 = s3 - s2;
  for (let c = 0; c < CH.length; c++) {
    const m0 = i === 0 ? 0 : (k1.v[c] - km.v[c]) / (k1.t - km.t), m1 = i + 1 === n - 1 ? 0 : (kp.v[c] - k0.v[c]) / (kp.t - k0.t);
    out[c] = h00 * k0.v[c] + h10 * h * m0 + h01 * k1.v[c] + h11 * h * m1;
  }
  return out;
}
/** The same move for a backhand: left and right swapped (x, yaw and roll negated, feet swapped), both hands on the grip. */
function mirrorKeys(keys) {
  return keys.map(({ t, v }) => {
    const m = v.slice(), neg = ['gx', 'dx', 'nx', 'lx', 'yaw', 'roll', 'hipsX'];
    for (const k of neg) m[IX[k]] = -v[IX[k]];
    m[IX.frx] = -v.at(IX.flx); m[IX.fry] = v[IX.fly]; m[IX.frz] = v[IX.flz]; m[IX.flx] = -v[IX.frx]; m[IX.fly] = v[IX.fry]; m[IX.flz] = v[IX.frz];
    m[IX.two] = 1; return { t, v: m };
  });
}

// ---- moves written for a right-hander. p anchors: forehand 0 ready, 0.3 backswing, 0.42 contact, 0.72 finish, 1 ready.
const FOREHAND = track([
  [0, {}],
  [0.16, { yaw: -0.5, gx: -0.3, gy: 0.95, gz: 0.38, hipsY: 0.76, hipsX: -0.05, hipsZ: -0.04 }],
  [0.3, { yaw: -1.0, hipsY: 0.7, hipsX: -0.11, hipsZ: -0.08, pitch: 0.25, gx: -0.52, gy: 1.02, gz: -0.05, dx: -0.2, dy: 0.35, dz: -0.9, nx: 0.9, ny: 0.2, nz: 0.3, lx: 0.3, ly: 1.15, lz: 0.45, two: 0, frx: -0.38, frz: -0.12, flx: 0.28, flz: 0.18 }],
  [0.42, { yaw: -0.15, hipsY: 0.78, hipsX: -0.02, hipsZ: 0.05, pitch: 0.22, gx: -0.42, gy: 0.92, gz: 0.62, dx: -0.55, dy: 0.6, dz: 0.5, nx: 0.5, ny: 0, nz: 0.87, lx: 0.3, ly: 1.2, lz: 0.2, two: 0, frx: -0.34, frz: 0.0, flx: 0.3, flz: 0.28 }],
  [0.56, { yaw: 0.6, hipsY: 0.82, hipsX: 0.06, hipsZ: 0.11, pitch: 0.2, gx: -0.04, gy: 1.14, gz: 0.68, dx: 0.6, dy: 0.4, dz: 0.7, nx: 0.2, ny: -0.4, nz: 0.9, lx: 0.35, ly: 1.15, lz: 0.1, two: 0, frx: -0.28, frz: 0.12, flx: 0.3, flz: 0.28 }],
  [0.72, { yaw: 1.3, hipsY: 0.85, hipsX: 0.1, hipsZ: 0.09, pitch: 0.12, gx: 0.4, gy: 1.32, gz: 0.24, dx: 0.8, dy: 0.25, dz: -0.55, nx: 0.9, ny: 0.1, nz: 0.2, lx: 0.34, ly: 1.1, lz: 0.28, two: 0, frx: -0.22, fry: 0.05, frz: 0.3, flx: 0.3, flz: 0.18 }],
  [1, {}],
]);
const BACKHAND = (() => { const m = mirrorKeys(FOREHAND); return m; })();
// the serve: 0 stance side-on, 0.2 rock, 0.38 toss, 0.46 trophy, 0.53 racket drop, 0.62 contact, 0.76 follow-through, 0.92 settle
const SERVE_BASE = { ...READY, hipsY: 0.84, pitch: 0.05, yaw: -1.1, gx: -0.22, gy: 0.92, gz: 0.05, dx: 0, dy: 0, dz: 1, nx: 1, ny: 0, nz: 0, lx: -0.05, ly: 0.95, lz: 0.18, two: 0, frx: -0.3, frz: -0.18, flx: 0.3, flz: 0.12 };
const SERVE = track([
  [0, {}],
  [0.2, { hipsY: 0.8, gx: -0.2, gy: 0.8, gz: -0.12, dy: -0.3, dz: 0.9, lx: 0.05, ly: 0.7, lz: 0.15 }],
  [0.38, { hipsY: 0.72, yaw: -1.15, gx: -0.3, gy: 1.25, gz: -0.25, dx: -0.1, dy: 0.85, dz: -0.45, lx: 0.15, ly: 1.95, lz: 0.35 }],
  [0.46, { hipsY: 0.64, pitch: -0.18, yaw: -1.2, roll: 0.12, gx: -0.3, gy: 1.5, gz: -0.2, dx: -0.2, dy: 0.9, dz: -0.4, lx: 0.15, ly: 2.0, lz: 0.4, frx: -0.34, frz: -0.2 }],
  [0.53, { hipsY: 0.64, pitch: 0.0, yaw: -1.15, roll: 0.05, gx: -0.3, gy: 1.4, gz: -0.42, dx: -0.1, dy: -0.9, dz: -0.4, lx: 0.2, ly: 1.7, lz: 0.4 }],
  [0.62, { hipsY: 0.93, pitch: 0.2, yaw: -0.25, gx: -0.12, gy: 2.15, gz: 0.3, dx: 0.05, dy: 1, dz: 0.1, nx: 0, ny: 0.1, nz: 1, lx: 0.2, ly: 1.2, lz: 0.35, fry: 0.08, frz: -0.12 }],
  [0.76, { hipsY: 0.8, pitch: 0.6, yaw: 0.7, gx: 0.15, gy: 1.0, gz: 0.55, dx: 0.5, dy: -0.7, dz: 0.4, nx: 0, ny: 0.3, nz: 1, lx: 0.3, ly: 0.9, lz: 0.4, frx: -0.2, fry: 0, frz: 0.55, flz: 0.12 }],
  [0.92, { hipsY: 0.78, pitch: 0.3, yaw: 0.1, gx: -0.1, gy: 0.9, gz: 0.4, dx: 0.3, dy: -0.2, dz: 0.9, lx: 0.2, ly: 0.95, lz: 0.4, frx: -0.25, frz: 0.45, flx: 0.3, flz: 0.1 }],
  [1, { ...READY, frz: 0.3 }],
], SERVE_BASE);
const SMASH = track([
  [0, {}],
  [0.25, { yaw: -0.8, hipsY: 0.7, pitch: -0.1, gx: -0.3, gy: 1.5, gz: -0.15, dx: -0.2, dy: 0.9, dz: -0.4, lx: 0.2, ly: 2.0, lz: 0.4, two: 0, frx: -0.34, frz: -0.2 }],
  [0.45, { yaw: -0.2, hipsY: 0.9, pitch: 0.2, gx: -0.12, gy: 2.15, gz: 0.3, dx: 0.05, dy: 1, dz: 0.1, nx: 0, ny: 0.1, nz: 1, lx: 0.2, ly: 1.3, lz: 0.35, two: 0, fry: 0.06 }],
  [0.7, { yaw: 0.6, hipsY: 0.8, pitch: 0.5, gx: 0.15, gy: 1.0, gz: 0.55, dx: 0.5, dy: -0.7, dz: 0.4, nx: 0, ny: 0.3, nz: 1, lx: 0.3, ly: 0.9, lz: 0.4, two: 0, frx: -0.2, frz: 0.45 }],
  [1, {}],
]);
const VOLLEY_FH = track([
  [0, {}],
  [0.15, { hipsY: 0.72, pitch: 0.32, gx: -0.3, gy: 1.2, gz: 0.4, dx: -0.15, dy: 0.5, dz: 0.85, nx: 0.9, ny: 0, nz: 0.2, two: 1 }],
  [0.4, { hipsY: 0.72, pitch: 0.32, yaw: -0.2, gx: -0.38, gy: 1.2, gz: 0.7, dx: -0.2, dy: 0.5, dz: 0.85, nx: 0.3, ny: 0, nz: 0.95, two: 1, frz: 0.0, flz: 0.28 }],
  [0.65, { hipsY: 0.74, pitch: 0.3, gx: -0.25, gy: 1.1, gz: 0.55, dx: 0, dy: 0.5, dz: 0.85, two: 1 }],
  [1, {}],
]);
const VOLLEY_BH = mirrorKeys(VOLLEY_FH);

// ------------------------------------------------------------------ the body over the court (players only: `pose` is given `vel`)
const FOOTWORK = new Set(['run', 'walk', 'shuffle', 'stroke', 'volley', 'smash', 'ready', 'idle']);   // the serve and the held poses place their own feet
const SWINGS = new Set(['stroke', 'volley', 'smash']);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Vector3();
/**
 * Adds what depends on how the player is moving to the pose channels `out`: the split step and weight shift, the lean into a start, stop or
 * turn, and feet that stay where they were put (gait.js). Returns how far the hips turn.
 */
function body(f, mode, out, { dt, t, vel, split }) {
  const speed = Math.hypot(vel[0], vel[1]);
  f.root.updateMatrixWorld(true);
  const local = (x, z, into) => f.root.worldToLocal(into.set(f.root.position.x + x, 0, f.root.position.z + z));
  if (dt > 0) {
    const pv = f.pv || vel, k = Math.min(1, dt * 9);
    f.ax += (clamp((vel[0] - pv[0]) / dt, -12, 12) - f.ax) * k; f.az += (clamp((vel[1] - pv[1]) / dt, -12, 12) - f.az) * k;
    f.pv = [vel[0], vel[1]];
  }
  local(0, 0, _o); local(f.ax, f.az, _a).sub(_o); local(vel[0], vel[1], _b).sub(_o);   // acceleration and velocity in the figure's frame
  out[IX.pitch] += clamp(_a.z * 0.018, -0.14, 0.18);
  out[IX.roll] -= clamp(_a.x * 0.016, -0.15, 0.15);

  if (mode === 'ready') {
    const w = Math.max(0, 1 - speed / 1.4), a = t * 2.7 + f.phase;
    out[IX.hipsX] += Math.sin(a) * 0.05 * w; out[IX.hipsY] += (Math.abs(Math.cos(a)) - 0.5) * 0.035 * w;
    out[IX.gx] += Math.sin(a) * 0.035 * w; out[IX.gy] += Math.cos(a * 2) * 0.012 * w;
  }
  // split step: a small hop as the opponent strikes, landing low and wide
  let hop = 0;
  if (split > 0 && speed < 3 && (mode === 'ready' || mode === 'run' || mode === 'shuffle')) {
    hop = split < 0.4 ? Math.sin((split / 0.4) * Math.PI) : 0;
    const land = split >= 0.4 ? Math.sin(((split - 0.4) / 0.6) * Math.PI) : 0;
    out[IX.hipsY] += 0.04 * hop - 0.11 * land; out[IX.pitch] += 0.08 * land;
    out[IX.frx] -= 0.07 * land; out[IX.flx] += 0.07 * land;
  }

  if (!FOOTWORK.has(mode)) { f.gait = null; return 0; }
  const g = f.gait || (f.gait = makeGait());
  const want = [['frx', 'frz'], ['flx', 'flz']].map(([x, z]) => {
    _a.set(out[IX[x]], 0, mode === 'run' || mode === 'walk' || mode === 'shuffle' ? 0 : out[IX[z]]);   // while moving the gait does the striding
    if (mode === 'shuffle') _a.x = Math.sign(_a.x) * 0.27;
    f.root.localToWorld(_a); return { x: _a.x, z: _a.z };
  });
  const side = speed > 0.01 ? Math.abs(_b.x) / (Math.hypot(_b.x, _b.z) || 1) : 0;
  const feet = stepGait(g, { dt, body: [f.root.position.x, f.root.position.z], vel, want, side });
  const h = Math.abs(f.root.scale.y) || 1;
  [['frx', 'fry', 'frz'], ['flx', 'fly', 'flz']].forEach(([x, y, z], i) => {
    const s = feet[i], jump = SWINGS.has(mode) || mode === 'ready' ? out[IX[y]] : 0;
    f.root.worldToLocal(_a.set(s.x, f.root.position.y, s.z));
    out[IX[x]] = _a.x; out[IX[z]] = _a.z; out[IX[y]] = jump + s.lift / h + 0.05 * hop;
  });
  // moving under a swing: the hips bob with the steps
  if (SWINGS.has(mode) && g.moving) out[IX.hipsY] += 0.02 * Math.abs(Math.sin(g.phase * Math.PI * 2));
  return SWINGS.has(mode) ? out[IX.yaw] * 0.42 : 0;
}

// ------------------------------------------------------------------ pose()
const tmpCh = new Array(CH.length).fill(0), tmpB = new Array(CH.length).fill(0);
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const _hR = V(0, 0, 0), _hL = V(0, 0, 0), _fR = V(0, 0, 0), _fL = V(0, 0, 0), _d = V(0, 0, 0), _n = V(0, 0, 0), _x = V(0, 0, 0), _w = V(0, 0, 0);
const _m = new THREE.Matrix4();
const lerpv = (a, b, t) => a + (b - a) * t;

function stroke(f, p, side, kind, out) {
  const keys = side === 'bh' ? BACKHAND : FOREHAND;
  sample(keys, clamp(p, 0, 1), out);
  // topspin swings low to high; a slice or drop shot swings high to low; a lob scoops
  const hi = kind === 'slice' || kind === 'drop' ? 1 : 0, lob = kind === 'lob' ? 1 : 0;
  const w = smooth((p - 0.2) / 0.2) * (1 - smooth((p - 0.5) / 0.3)); // strength of the kind's tweak, mostly around the backswing and contact
  if (hi) { out[IX.gy] += 0.18 * w; out[IX.dy] -= 0.2 * w; out[IX.hipsY] += 0.02 * w; }
  if (lob) { out[IX.gy] -= 0.12 * w; out[IX.hipsY] -= 0.06 * w; }
  if (side === 'bh') out[IX.two] = 1;
}

/** A walking or running cycle for feet and arms. `ph` stride phase, `s` 0..1 how fast, `racketCarry` where the racket rides. */
function cycle(out, ph, s, run) {
  const sn = Math.sin(ph), cs = Math.cos(ph), L = run ? 0.18 + 0.14 * s : 0.12, lift = run ? 0.18 + 0.2 * s : 0.06;
  out[IX.hipsY] = 0.87 + 0.025 * Math.sin(ph * 2); out[IX.pitch] = run ? 0.1 + 0.22 * s : 0.05; out[IX.yaw] = run ? 0.18 * sn : 0.08 * sn;
  out[IX.frx] = -0.13; out[IX.fry] = Math.max(0, cs) * lift; out[IX.frz] = sn * L;
  out[IX.flx] = 0.13; out[IX.fly] = Math.max(0, -cs) * lift; out[IX.flz] = -sn * L;
  // racket carried in front of the body, the free arm swings
  out[IX.gx] = -0.26; out[IX.gy] = run ? 0.98 : 0.8; out[IX.gz] = run ? 0.32 + 0.06 * cs : 0.2; out[IX.dx] = 0.1; out[IX.dy] = run ? 0.6 : -0.7; out[IX.dz] = run ? 0.8 : 0.5; out[IX.nx] = 1; out[IX.ny] = 0; out[IX.nz] = 0;
  out[IX.two] = 0; out[IX.lx] = 0.27; out[IX.ly] = (run ? 1.0 : 0.8) + 0.05 * cs; out[IX.lz] = 0.1 - (run ? 0.34 : 0.16) * sn;
}

function shuffle(out, ph, s, dir) {
  const sn = Math.sin(ph), sw = 0.14 + 0.1 * s;
  out[IX.hipsY] = 0.7 + 0.02 * Math.abs(sn); out[IX.pitch] = 0.3;
  out[IX.frx] = -0.3 + sn * sw * dir; out[IX.flx] = 0.3 + sn * sw * dir; out[IX.fry] = Math.max(0, -Math.sin(ph + 1.5)) * 0.05; out[IX.fly] = Math.max(0, Math.sin(ph + 1.5)) * 0.05;
}

// still and held poses: overrides of READY, with a little life from `t`
const HELD = {
  idle: (o, t, f) => { Object.assign(o, { hipsY: 0.88, pitch: 0.02 + Math.sin(t * 1.7 + f.phase) * 0.015, gx: -0.28, gy: 0.78, gz: 0.12, dx: 0, dy: -0.9, dz: 0.3, nx: 1, ny: 0, nz: 0, two: 0, lx: 0.26, ly: 0.8, lz: 0.08, frx: -0.14, flx: 0.14, frz: 0, flz: 0 }); },
  stand: (o) => { HELD.idle(o, 0, { phase: 0 }); },
  ready: (o, t, f) => { Object.assign(o, { hipsY: 0.76 + Math.sin(t * 3 + f.phase) * 0.012 }); },
  celebrate: (o, t, f) => { const w = Math.sin(t * 7 + f.phase) * 0.12, h = Math.abs(Math.sin(t * 5 + f.phase)); Object.assign(o, { hipsY: 0.88 + 0.05 * h, pitch: -0.18, gx: -0.3 + w, gy: 2.1, gz: 0.1, dx: 0, dy: 1, dz: 0.1, nx: 1, ny: 0, nz: 0, two: 0, lx: 0.3 - w, ly: 2.05, lz: 0.1, frx: -0.2, flx: 0.2, fry: 0.03 * h, fly: 0.03 * (1 - h) }); },
  trophy: (o) => { Object.assign(o, { hipsY: 0.88, pitch: -0.08, gx: -0.2, gy: 1.46, gz: 0.42, dx: 0, dy: 1, dz: 0, two: 0, lx: 0.2, ly: 1.46, lz: 0.42, frx: -0.18, flx: 0.18 }); },
  dejected: (o) => { Object.assign(o, { hipsY: 0.86, pitch: 0.4, gx: -0.26, gy: 0.62, gz: 0.08, dx: 0, dy: -1, dz: 0.1, nx: 1, ny: 0, nz: 0, two: 0, lx: 0.26, ly: 0.65, lz: 0.05, frx: -0.14, flx: 0.14, frz: 0, flz: 0 }); },
  bow: (o) => { Object.assign(o, { hipsY: 0.88, pitch: 0.6, gx: -0.26, gy: 0.7, gz: 0.05, two: 0, lx: 0.26, ly: 0.7, lz: 0.05, frx: -0.14, flx: 0.14, frz: 0, flz: 0 }); },
  wave: (o, t) => { const w = Math.sin(t * 6); Object.assign(o, { hipsY: 0.88, pitch: 0.0, gx: -0.38 + 0.1 * w, gy: 2.0, gz: 0.1, dx: -0.2, dy: 1, dz: 0, two: 0, lx: 0.26, ly: 0.75, lz: 0.05, frx: -0.14, flx: 0.14, frz: 0, flz: 0 }); },
  sit: (o) => { Object.assign(o, { hipsY: 0.5, pitch: 0.05, gx: -0.2, gy: 0.75, gz: 0.25, dx: 0, dy: 0.2, dz: 1, two: 0, lx: 0.2, ly: 0.75, lz: 0.28, frx: -0.14, frz: 0.46, flx: 0.14, flz: 0.46 }); },
  sitTowel: (o) => { Object.assign(o, { hipsY: 0.5, pitch: 0.45, gx: -0.1, gy: 0.95, gz: 0.3, two: 0, lx: 0.1, ly: 0.95, lz: 0.3, frx: -0.14, frz: 0.46, flx: 0.14, flz: 0.46 }); },
  point: (o) => { Object.assign(o, { hipsY: 0.5, pitch: 0.02, gx: -0.75, gy: 1.1, gz: 0.1, dx: -1, dy: 0, dz: 0, two: 0, lx: 0.2, ly: 0.75, lz: 0.28, frx: -0.14, frz: 0.46, flx: 0.14, flz: 0.46 }); },
  crouch: (o) => { Object.assign(o, { hipsY: 0.55, pitch: 0.55, gx: -0.22, gy: 0.6, gz: 0.3, two: 0, lx: 0.22, ly: 0.6, lz: 0.3, frx: -0.3, flx: 0.3, frz: 0.2, flz: 0.2 }); },
  throw: (o, t, f, p) => { const k = smooth(p); Object.assign(o, { hipsY: 0.72, pitch: 0.3, gx: -0.25, gy: lerpv(0.5, 1.0, k), gz: lerpv(-0.1, 0.6, k), two: 0, lx: 0.26, ly: 0.7, lz: 0.1, frx: -0.3, flx: 0.3 }); },
};
const NO_RACKET = new Set(['trophy', 'bow', 'wave', 'sitTowel', 'crouch', 'stand', 'throw']);
const FACE = { stroke: 'focus', serve: 'focus', smash: 'roar', volley: 'focus', celebrate: 'joy', trophy: 'joy', wave: 'joy', dejected: 'sad', run: 'focus', shuffle: 'focus', ready: 'focus' };

/**
 * Pose a figure for `mode`:
 *  idle  ready (split-step crouch)  run (v in m/s)  shuffle (v, dir)  stroke (p, side, kind)  serve (p, kind)  smash (p)  volley (p, side)
 *  celebrate  dejected  walk (v)  sit  sitTowel  point  crouch  stand  throw (p)  bow  wave  trophy
 * Call it after the root has been placed and turned for the frame: the rig reads the root's world matrix to solve the limbs.
 */
export function pose(f, mode, { p = 0, v = 0, dt = 1 / 60, t = 0, side = 'fh', kind = 'topspin', dir = 1, look = null, vel = null, split = 0 } = {}) {
  const out = tmpCh; for (let c = 0; c < CH.length; c++) out[c] = READY[CH[c]];
  const base = {}; // overrides from a held pose
  if (mode === 'run') { f.phase += dt * (6.5 + v * 1.1); cycle(out, f.phase, clamp(v / 8, 0, 1), true); }
  else if (mode === 'walk') { f.phase += dt * (4.6 + v); cycle(out, f.phase, 0, false); }
  else if (mode === 'shuffle') { f.phase += dt * (8 + v); shuffle(out, f.phase, clamp(v / 6, 0, 1), dir); }
  else if (mode === 'stroke') stroke(f, p, side, kind, out);
  else if (mode === 'serve') sample(SERVE, clamp(p, 0, 1), out);
  else if (mode === 'smash') sample(SMASH, clamp(p, 0, 1), out);
  else if (mode === 'volley') sample(side === 'bh' ? VOLLEY_BH : VOLLEY_FH, clamp(p, 0, 1), out);
  else if (HELD[mode]) { HELD[mode](base, t, f, p); for (const k in base) out[IX[k]] = base[k]; }
  // a change of mode fades from the last pose over 0.18 s (cricket's blender)
  const bl = f.bl;
  if (mode !== f.kind) { if (bl.last) { bl.from = bl.last.slice(); bl.t = 0; } f.kind = mode; const fc = FACE[mode] || 'neutral'; if (fc !== f.face) { f.face = fc; f.rig.setFace(fc); } }
  if (bl.t < 1 && bl.from) { bl.t = Math.min(1, bl.t + dt / 0.18); const w = smooth(bl.t); for (let c = 0; c < CH.length; c++) out[c] = bl.from[c] + (out[c] - bl.from[c]) * w; }
  bl.last = out.slice();
  let hipYaw = 0;
  if (vel) hipYaw = body(f, mode, out, { dt, t, vel, split });
  f.rig.hips.rotation.y = hipYaw; out[IX.yaw] -= hipYaw;   // the hips turn part of the way; the shoulders end up where the pose says

  // grip, hands and feet in the root's frame
  _d.set(out[IX.dx], out[IX.dy], out[IX.dz]).normalize();
  _n.set(out[IX.nx], out[IX.ny], out[IX.nz]); _n.addScaledVector(_d, -_n.dot(_d)); if (_n.lengthSq() < 1e-6) _n.set(1, 0, 0).addScaledVector(_d, -_d.x); _n.normalize();
  _hR.set(out[IX.gx], out[IX.gy], out[IX.gz]);
  const two = clamp(out[IX.two], 0, 1);
  // a two-handed backhand is led by the left hand (it holds the grip point, the right hand sits below it on the handle); everything else is led by the right
  const leftLead = mode === 'stroke' && side === 'bh' || mode === 'volley' && side === 'bh';
  if (leftLead) { _hL.copy(_hR); _hR.addScaledVector(_d, -0.13); }
  else { _hL.set(out[IX.lx], out[IX.ly], out[IX.lz]); _w.copy(_hR).addScaledVector(_d, 0.14); _hL.lerp(_w, two); }
  _fR.set(out[IX.frx], out[IX.fry], out[IX.frz]); _fL.set(out[IX.flx], out[IX.fly], out[IX.flz]);
  f.rig.update({ dt, hipsY: out[IX.hipsY], hipsX: out[IX.hipsX], hipsZ: out[IX.hipsZ], pitch: out[IX.pitch], yaw: out[IX.yaw], roll: out[IX.roll], handR: _hR, handL: _hL, footR: _fR, footL: _fL, lookAt: look });
  // the racket sits in the hand the rig actually reached (a target out of arm's length is clamped)
  const rk = f.racket;
  rk.visible = f.hasRacket && !NO_RACKET.has(mode);
  if (rk.visible) {
    _w.copy(leftLead ? f.rig.joints.armL.c : f.rig.joints.armR.c); f.root.worldToLocal(_w);
    f.reach = _w.distanceTo(leftLead ? _hL : _hR); // how far short of its target the racket hand fell (0 when the target is within arm's length)
    _x.crossVectors(_d, _n).normalize();
    _m.makeBasis(_x, _d, _n); rk.quaternion.setFromRotationMatrix(_m); rk.position.copy(_w);
    // a mirrored root already flips x, so the same numbers serve a left-hander
  }
}
