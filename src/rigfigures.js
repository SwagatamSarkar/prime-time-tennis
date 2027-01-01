// The people on court, on the engine's shared figure rig (`@prime-time/engine/figure/rig.js`): limbs by two-bone IK, a face, kit, secondary motion.
// This replaced the box-and-cylinder figures (slice 2.1). The call shape is the same (`buildFigure`, `dress`, `uniform`, `pose`), so the stage
// changes little; what changed is how a pose is written. As in cricket's animation.js, a pose is a set of numbers (hips height, torso turn,
// where the racket grip is, which way the racket points, where the feet are), poses are key frames sampled by the swing phase `p`, and a short
// cross-fade hides the jump when the mode changes.
// Frame: the figure's root. +z is the way it faces, +x its left, +y up; a right-hander's racket hand is at -x. A left-hander is the same figure
// mirrored (`setMirror`), so every pose below is written for a right-hander.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createFigure } from '@prime-time/engine/figure/rig.js';
import { smoothGeometry } from '@prime-time/engine/figure/body.js';
import { SKIN } from './roster.js';
import { makeGait, stepGait, follow, HAND_DV } from './gait.js';
import { buildSkirt, cutSkirt, drape } from './skirt.js';
import { outfitOf, WHITES } from './wardrobe.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };

// ---- the racket: grip at the origin, head along +y, the string face looks along +z
const racketGeo = (() => {
  const ring = new THREE.TorusGeometry(0.14, 0.013, 6, 28); ring.scale(0.84, 1.18, 1.25); ring.translate(0, 0.47, 0);
  // the frame is one piece: hoop, the open throat's two arms, the bridge between them and the shaft down into the grip
  const arm = (s) => { const g = new THREE.CylinderGeometry(0.0095, 0.011, 0.155, 6); g.rotateZ(-s * 0.42).translate(s * 0.036, 0.268, 0); return g; };
  const frame = mergeGeometries([ring, arm(-1), arm(1), new THREE.CylinderGeometry(0.0135, 0.0135, 0.08, 8).translate(0, 0.175, 0), new THREE.CylinderGeometry(0.008, 0.008, 0.1, 6).rotateZ(Math.PI / 2).translate(0, 0.326, 0)]);
  // strings: a see-through mesh of real lines, 16 by 18, drawn as thin quads
  const q = [], line = (x0, y0, x1, y1, w) => { const dx = y1 - y0, dy = x0 - x1, l = Math.hypot(dx, dy) || 1, ox = dx / l * w, oy = dy / l * w; q.push(x0 - ox, y0 - oy, 0, x1 - ox, y1 - oy, 0, x1 + ox, y1 + oy, 0, x0 - ox, y0 - oy, 0, x1 + ox, y1 + oy, 0, x0 + ox, y0 + oy, 0); };
  for (let i = -6; i <= 6; i++) { const u = i / 7, h = 0.162 * Math.sqrt(1 - u * u); line(u * 0.115, 0.47 - h, u * 0.115, 0.47 + h, 0.0011); }
  for (let i = -8; i <= 8; i++) { const u = i / 9, h = 0.115 * Math.sqrt(1 - u * u); line(-h, 0.47 + u * 0.162, h, 0.47 + u * 0.162, 0.0011); }
  const strings = new THREE.BufferGeometry(); strings.setAttribute('position', new THREE.Float32BufferAttribute(q, 3)); strings.setAttribute('normal', new THREE.Float32BufferAttribute(q.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3));
  const face = new THREE.CircleGeometry(0.135, 20); face.scale(0.84, 1.16, 1); face.translate(0, 0.47, 0);
  return { grip: mergeGeometries([new THREE.CylinderGeometry(0.017, 0.019, 0.2, 8).translate(0, 0.045, 0), new THREE.CylinderGeometry(0.0215, 0.0215, 0.012, 8).translate(0, -0.057, 0)]), frame, strings, face };
})();
const racketM = new THREE.MeshLambertMaterial({ color: 0x20222a });
const stringM = new THREE.MeshBasicMaterial({ color: 0xe8ecf0, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false });
const faceM = new THREE.MeshBasicMaterial({ color: 0xf2f4f6, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
const gripM = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });
function buildRacket() { return new THREE.Group(); }
/** The racket's four meshes are added on first use, so an official or a ball kid carries an empty group, not five nodes. */
function fillRacket(g) {
  if (g.children.length) return;
  g.add(new THREE.Mesh(racketGeo.grip, gripM), new THREE.Mesh(racketGeo.face, faceM), new THREE.Mesh(racketGeo.frame, racketM), new THREE.Mesh(racketGeo.strings, stringM));
}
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
  const skirt = buildSkirt();
  skirt.visible = false; // added to the hips by setSkirt
  return {
    rig, root: rig.root, head: rig.head, torso: rig.torso, racket: rk, skirt, show: (on) => rig.setVisible(on),
    woman, hasRacket: racket, phase: Math.random() * 6, x: 0, z: 0, kind: 'idle', lefty: false, baseScale: scale, px: null, pz: null, vs: 0,
    bl: { off: null, v: null, last: null, lastV: null, w: 14 }, shoes: [{ pitch: 0, yaw: 0 }, { pitch: 0, yaw: 0 }], weight: { x: 0, y: 0, z: 0 }, hipS: [0, 1, 2].map(() => ({ x: null, v: 0 })), swingP: 0, lastP: 0, lastSide: '', gait: null, pv: null, ax: 0, az: 0, face: 'neutral', skinIdx: skin,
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

// ---- what goes on the head: a sweatband with a knot, or a visor. On the head node, so they turn with it. The engine draws caps.
// The engine's hair is not a plain oval (a quiff stands off one side of the front), so the sweatband is laid on its surface: each point sits on the
// plain band or just outside the hair, whichever is further out. Built once, when the first head wears one; the seam is at the back.
let bandGeo = null;
export function sweatband() {
  if (bandGeo) return bandGeo;
  const g = new THREE.CylinderGeometry(1, 1, 0.036, 48, 4, true, Math.PI), p = g.attributes.position, v = new THREE.Vector3();
  const place = new THREE.Matrix4().makeRotationX(-0.16).setPosition(0, 0.062, -0.01), skin = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const hair = [false, true].map((lite) => new THREE.Mesh(smoothGeometry('hair', lite), skin)), ray = new THREE.Raycaster(), FAR = 0.4;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), R = 0.1245 - (y / 0.036) * 0.004, x = p.getX(i) * R, z = p.getZ(i) * R * 1.075, plain = Math.hypot(x, z), ux = x / plain, uz = z / plain;
    ray.ray.origin.set(ux * FAR, y, uz * FAR).applyMatrix4(place); ray.ray.direction.set(-ux, 0, -uz).transformDirection(place);
    const r = Math.max(plain, ...ray.intersectObjects(hair).map((h) => FAR - h.distance + 0.004));
    v.set(ux * r, y, uz * r).applyMatrix4(place); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return (bandGeo = g);
}
const knotGeo = new THREE.BoxGeometry(0.018, 0.1, 0.008).translate(0, -0.05, 0);
const brimGeo = (() => { const g = new THREE.CylinderGeometry(0.15, 0.15, 0.01, 24, 1, false, -1.05, 2.1).scale(0.9, 1, 1.25), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - 2.2 * p.getX(i) ** 2); g.computeVertexNormals(); return g.rotateX(0.14).translate(0, 0.058, 0.02); })();
function wear(f, kind, color, trim) {
  if (!f.hat) {
    const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), band = new THREE.Mesh(sweatband(), m), brim = new THREE.Mesh(brimGeo, m), knots = [-1, 1].map((s) => { const k = new THREE.Mesh(knotGeo, m); k.position.set(s * 0.014, 0.05, -0.148); k.rotation.set(0.35, 0, s * 0.2); return k; });
    f.hat = { m, band, brim, knots, g: new THREE.Group() }; f.hat.g.add(band, brim, ...knots); f.head.add(f.hat.g);
  }
  const h = f.hat; h.g.visible = kind === 'band' || kind === 'visor'; h.brim.visible = kind === 'visor'; for (const k of h.knots) k.visible = kind === 'band';
  h.m.color.set(kind === 'band' ? trim : color);
}

/** Dress a figure: the player's colours, build, clothes, hair and skin, or whites when the venue has a dress code. */
export function dress(f, look, { whites = false, woman = false, left = false, id = '' } = {}) {
  const o = outfitOf(id, woman), shirtC = whites ? WHITES.shirt : look.kit, bottomC = whites ? WHITES.bottom : o.cut === 'dress' ? look.kit : look.kit2;
  const trim = whites ? WHITES.trim : woman || look.kit2 !== 0xffffff ? look.kit2 : 0xffffff;
  const capOn = o.head === 'cap' || look.hairStyle === 'cap', tall = (look.scale ?? 1) * (woman ? 0.965 : 1);   // true to life against the 23.77 m court: about 1.69 to 1.97 m
  f.rig.setKit({
    build: 'smooth', face: 'sculpted', figure: woman ? 'woman' : 'any', design: o.design, neck: woman ? 'scoop' : o.neck, socks: o.socks,
    height: tall, girth: woman ? 0.88 : 0.82, shirt: shirtC, pants: woman ? bottomC : whites ? WHITES.bottom : look.kit2, skin: SKIN[look.skin % SKIN.length], hair: look.hair, trim,
    hairStyle: look.hairStyle === 'long' ? (woman ? 'ponytail' : 'parted') : HAIR[look.hairStyle] || 'crop', headwear: capOn ? 'cap' : 'none', legwear: woman ? 'bare' : 'shorts', sleeves: woman ? (o.top === 'cap' ? 'cap' : 'none') : 'short', shirtTrim: 'plain', wristbands: true,
    sponsor: woman && o.top === 'tank' ? '' : MARKS[(shirtC >> 3) % MARKS.length], numColor: lum(shirtC) > 0.6 ? 0x1c2433 : 0xffffff,
  });
  f.rig.setMirror(left); f.lefty = left;
  setSkirt(f, woman); if (woman) cutSkirt(f.skirt, { color: bottomC, trim: lum(bottomC) > 0.9 || trim !== bottomC ? trim : 0xffffff, pleats: o.pleats, band: o.cut !== 'dress' });
  wear(f, capOn ? null : o.head, whites ? 0xf4f4f0 : look.kit2 === 0xffffff ? 0xffffff : shirtC, whites ? 0xf4f4f0 : trim);
  f.woman = woman; f.baseScale = tall; f.hasRacket = true; fillRacket(f.racket); f.racket.visible = true;
}

/** Dress an official, ball kid or line judge in one colour pair. */
export function uniform(f, { top, bottom = top, skin = 1, hair = 0x2a2018, cap = null, racket = false, skirt = false, sleeves = 'short', legwear = 'long', woman = false }) {
  // the rig's cap is drawn in the shirt colour, so an official's cap matches the top
  f.rig.setKit({ build: 'smooth', figure: 'any', design: 0, neck: 'polo', shirt: top, pants: bottom, skin: SKIN[skin % SKIN.length], hair, trim: bottom, hairStyle: woman ? 'ponytail' : 'crop', headwear: cap ? 'cap' : 'none', legwear: skirt ? 'bare' : legwear, sleeves, shirtTrim: 'plain' });
  f.woman = woman; f.hasRacket = racket; if (racket) fillRacket(f.racket); f.racket.visible = racket; setSkirt(f, skirt); if (skirt) cutSkirt(f.skirt, { color: bottom, trim: bottom });
}
/** Redraw the cloth from the pose the figure is in now (a replay moves the bones without calling `pose`). */
export function redrape(f) {
  if (!f.skirt.visible || !f.rig.bones) return;
  const at = (i, into) => into.setFromMatrixPosition(f.rig.bones[i].matrixWorld), flip = f.rig.mirrored;
  f.rig.body.updateMatrixWorld(true); f.root.updateMatrixWorld(true);
  const L = f.drapeAt || (f.drapeAt = { legR: { a: new THREE.Vector3(), b: new THREE.Vector3() }, legL: { a: new THREE.Vector3(), b: new THREE.Vector3() } });
  at(6, L.legR.a); at(7, L.legR.b); at(8, L.legL.a); at(9, L.legL.b); void flip;
  drape(f.skirt, f.rig.hips, L);
}

// ------------------------------------------------------------------ the pose channels
// hipsY pitch yaw roll | G (grip point) | D (racket head direction) | N (string face direction) | LH (left hand when free) two (0..1 left hand on the throat)
// | FR FL (feet: x, lift, z)
const CH = ['hipsY', 'hipsX', 'hipsZ', 'pitch', 'yaw', 'roll', 'gx', 'gy', 'gz', 'dx', 'dy', 'dz', 'nx', 'ny', 'nz', 'lx', 'ly', 'lz', 'two', 'frx', 'fry', 'frz', 'flx', 'fly', 'flz'];
const IX = Object.fromEntries(CH.map((k, i) => [k, i]));
const READY = { hipsY: 0.84, hipsX: 0, hipsZ: 0, pitch: 0.22, yaw: 0, roll: 0, gx: -0.14, gy: 0.95, gz: 0.5, dx: 0, dy: 0.3, dz: 0.95, nx: 1, ny: 0, nz: 0, lx: 0.2, ly: 0.95, lz: 0.5, two: 1, frx: -0.3, fry: 0, frz: 0.03, flx: 0.3, fly: 0, flz: 0.03 };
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
const FOOTWORK = new Set(['run', 'walk', 'shuffle', 'stroke', 'volley', 'smash', 'ready', 'idle', 'serve', 'celebrate', 'dejected', 'bow', 'wave', 'trophy']);   // standing or moving on court; a seated figure places its own feet
const HOPS = new Set(['stroke', 'volley', 'smash', 'ready', 'serve', 'celebrate']);
const SWINGS = new Set(['stroke', 'volley', 'smash']);
// a stroke turns the whole body further than its keys say, and the hips go first: they take the turn the shoulders will have a moment later (p + HIP_LEAD)
const TURN = 1.2, HIP_LEAD = 0.08, HIP_SHARE = 0.55, _lead = [];
const trackOf = (mode, side) => (mode === 'stroke' ? (side === 'bh' ? BACKHAND : FOREHAND) : mode === 'volley' ? (side === 'bh' ? VOLLEY_BH : VOLLEY_FH) : mode === 'serve' ? SERVE : mode === 'smash' ? SMASH : null);
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _o = new THREE.Vector3();
/**
 * Adds what depends on how the player is moving to the pose channels `out`: the split step and weight shift, the lean into a start, stop or
 * turn, and feet that stay where they were put (gait.js).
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
    out[IX.hipsY] += 0.04 * hop - 0.16 * land; out[IX.pitch] += 0.08 * land;
    out[IX.frx] -= 0.07 * land; out[IX.flx] += 0.07 * land;
  }

  if (!FOOTWORK.has(mode)) { f.gait = null; for (const h of f.hipS) h.x = null; return; }
  const g = f.gait || (f.gait = makeGait());
  const want = [['frx', 'frz'], ['flx', 'flz']].map(([x, z]) => {
    _a.set(out[IX[x]], 0, mode === 'run' || mode === 'walk' || mode === 'shuffle' ? 0 : out[IX[z]]);   // while moving the gait does the striding
    if (mode === 'shuffle') _a.x = Math.sign(_a.x) * 0.27;
    f.root.localToWorld(_a); return { x: _a.x, z: _a.z };
  });
  const side = speed > 0.01 ? Math.abs(_b.x) / (Math.hypot(_b.x, _b.z) || 1) : 0;
  const yaw = f.root.rotation.y, feet = stepGait(g, { dt, body: [f.root.position.x, f.root.position.z], vel, want, side, yaw });
  const h = Math.abs(f.root.scale.y) || 1;
  [['frx', 'fry', 'frz'], ['flx', 'fly', 'flz']].forEach(([x, y, z], i) => {
    const s = feet[i], jump = HOPS.has(mode) ? Math.max(0, out[IX[y]]) : 0;
    f.root.worldToLocal(_a.set(s.x, f.root.position.y, s.z));
    out[IX[x]] = _a.x; out[IX[z]] = _a.z; out[IX[y]] = jump + s.lift / h + 0.05 * hop;
    const sh = f.shoes[i]; sh.pitch = s.pitch; sh.yaw = clamp(Math.atan2(Math.sin(s.yaw - yaw), Math.cos(s.yaw - yaw)), -0.8, 0.8) * (f.lefty ? -1 : 1);
  });
  // the weight: the hips ride over whichever foot is down, and on a stroke from the back foot (as the racket goes back) to the front one (through the hit)
  const down = feet.map((s) => (s.air ? 0 : 1)), both = down[0] + down[1];
  let wx = 0, wz = 0;
  if (both === 1) { const [fx, fz] = down[0] ? ['frx', 'frz'] : ['flx', 'flz']; wx = clamp(out[IX[fx]], -0.35, 0.35) * 0.22; wz = clamp(out[IX[fz]], -0.35, 0.35) * 0.08; }
  if (SWINGS.has(mode)) {
    const k = smooth((f.swingP - 0.26) / 0.24), load = smooth(f.swingP / 0.22) * (1 - smooth((f.swingP - 0.72) / 0.28)), back = out[IX.frz] < out[IX.flz] ? 'fr' : 'fl', front = back === 'fr' ? 'fl' : 'fr';
    for (const [ax, i] of [['x', 0], ['z', 1]]) { const t = out[IX[back + ax]] * (1 - k) + out[IX[front + ax]] * k; if (i) wz += t * 0.34 * load; else wx += t * 0.3 * load; }
    out[IX.hipsY] -= 0.03 * load * (1 - k);
  }
  const W = f.weight, wk = dt > 0 ? 1 - Math.exp(-dt * 11) : 0; W.x += (wx - W.x) * wk; W.z += (wz - W.z) * wk; out[IX.hipsX] += W.x; out[IX.hipsZ] += W.z; out[IX.roll] += clamp(W.x * 0.35, -0.05, 0.05);
  // the hips are the heaviest part: they follow every pose above on a spring, so nothing jolts them (hands and feet still go where they are told)
  if (dt > 0) { const n = Math.max(1, Math.ceil(dt / 0.008)), st = dt / n; ['hipsX', 'hipsY', 'hipsZ'].forEach((c, i) => { const H = f.hipS[i], to = out[IX[c]], w = i === 1 ? 20 : 16; if (H.x === null || Math.abs(H.x - to) > 0.6) { H.x = to; H.v = 0; } for (let q = 0; q < n; q++) { H.v += (w * w * (to - H.x) - 1.8 * w * H.v) * st; H.x += H.v * st; } out[IX[c]] = H.x; }); }
  // knees never lock: when the feet are far apart the hips come down until both legs reach
  let top = 9; for (const [x, y, z, s] of [['frx', 'fry', 'frz', -1], ['flx', 'fly', 'flz', 1]]) { const dx = out[IX[x]] - out[IX.hipsX] - s * 0.105, dz = out[IX[z]] - out[IX.hipsZ]; top = Math.min(top, out[IX[y]] + 0.07 + Math.sqrt(Math.max(0.09, 0.8 - dx * dx - dz * dz))); }
  const drop = Math.max(0, out[IX.hipsY] - top); W.y += (drop - W.y) * (dt > 0 ? 1 - Math.exp(-dt * (drop > W.y ? 16 : 9)) : 0); out[IX.hipsY] -= W.y;
  // moving under a swing: the hips bob with the steps
  if (SWINGS.has(mode) && g.moving) out[IX.hipsY] += 0.02 * Math.abs(Math.sin(g.phase * Math.PI * 2));
}

// ------------------------------------------------------------------ the stretched return
// A swing is authored for a ball at a comfortable distance. When the sim strikes one further out, lower or higher, the body goes to it: a lunge
// with the near leg, the hips and trunk over it, the arm at full length with the racket pointed at the ball. View only.
const STEP = 0.14;                                         // m: how high the lunging foot is picked up
const HEAD = 0.47, ARM = 0.6;                              // m: the string bed's centre from the grip; the grip from the shoulder with the arm out
const CONTACT = { fh: 0.82, bh: 0.72, low: 0.55, high: 1.45 };   // how far to the side, and between which heights, a swing reaches without help
const _s = new THREE.Vector3(), _u = new THREE.Vector3();

/** How much of a stretch a ball at `hit` (the figure's frame) needs: { side, out, low, high, w }, w from 0 (none) to 1. */
export function stretchFor(side, hit) {
  const sgn = side === 'bh' ? 1 : -1;                      // the stroke side in the figure's frame
  const out = Math.max(0, hit[0] * sgn - CONTACT[side === 'bh' ? 'bh' : 'fh']);
  const low = Math.max(0, CONTACT.low - hit[1]), high = Math.max(0, hit[1] - CONTACT.high);
  return { sgn, out, low, high, w: smooth((Math.max(out, low * 1.2, high) - 0.08) / 0.55) };
}

/** Moves the pose channels `o` towards a ball at `hit` by `k` (the swing's envelope, 0..1). */
function stretch(o, side, hit, k) {
  const n = stretchFor(side, hit), w = n.w * k;
  if (w <= 0.001) return;
  const { sgn, out, low, high } = n, mix = (c, to, by = w) => { o[IX[c]] += (to - o[IX[c]]) * by; };
  const lead = sgn < 0 ? 'fr' : 'fl', ahead = clamp(hit[2] - 0.7, -0.45, 0.45);
  // the near leg goes out to the ball and takes the weight; the other stays behind, long
  const reachOut = clamp(0.45 + out * 0.6, 0.45, 1.15);
  mix(lead + 'x', sgn * reachOut); mix(lead + 'z', ahead * 0.9 + 0.05); mix(lead + 'y', 0);
  o[IX[lead + 'y']] += STEP * Math.sin(Math.PI * k) * n.w;  // it is picked up on the way out and on the way back, never dragged; the other foot stays planted
  mix('hipsX', sgn * clamp(out * 0.4, 0, 0.4)); mix('hipsZ', ahead * 0.35);
  mix('hipsY', clamp(0.72 - out * 0.12 - low * 0.55 + high * 0.3, 0.42, 0.92));
  mix('pitch', clamp(0.24 + low * 0.8 + ahead * 0.3 - high * 0.35, 0.05, 0.8));
  o[IX.roll] -= sgn * clamp(out * 0.4, 0, 0.42) * w;       // the trunk leans out over the near leg
  o[IX.yaw] += (sgn * 0.3 - o[IX.yaw]) * w * clamp(out * 0.8, 0, 0.7);   // the shoulders stay open to a wide ball instead of turning through it
  // the arm at full length towards the ball, and the racket from the hand to it
  _s.set(o[IX.hipsX] + sgn * 0.22 - o[IX.roll] * 0.45, o[IX.hipsY] + 0.5, o[IX.hipsZ] + Math.sin(o[IX.pitch]) * 0.4);
  _u.set(hit[0] - _s.x, hit[1] - _s.y, hit[2] - _s.z);
  const far = _u.length() || 1; _u.multiplyScalar(1 / far);
  const arm = clamp(far - HEAD, 0.25, ARM);
  const gx = _s.x + _u.x * arm, gy = _s.y + _u.y * arm, gz = _s.z + _u.z * arm;
  mix('gx', gx); mix('gy', gy); mix('gz', gz);
  _u.set(hit[0] - gx, hit[1] - gy, hit[2] - gz).normalize();
  mix('dx', _u.x); mix('dy', _u.y); mix('dz', _u.z);
  // a wide backhand is let go by one hand (the leading left hand keeps the grip); the other arm goes out behind for balance
  if (side !== 'bh') { mix('lx', -sgn * 0.62); mix('ly', o[IX.hipsY] + 0.55); mix('lz', -0.15); mix('two', 0); }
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
  out[IX.hipsY] = 0.87 + 0.025 * Math.sin(ph * 2); out[IX.pitch] = run ? 0.1 + 0.22 * s : 0.05; out[IX.yaw] = run ? -0.18 * sn : -0.08 * sn;
  out[IX.frx] = -0.13; out[IX.fry] = Math.max(0, cs) * lift; out[IX.frz] = sn * L;
  out[IX.flx] = 0.13; out[IX.fly] = Math.max(0, -cs) * lift; out[IX.flz] = -sn * L;
  // racket carried in front of the body, the free arm swings
  out[IX.gx] = -0.26; out[IX.gy] = run ? 0.98 : 0.8; out[IX.gz] = run ? 0.32 + 0.06 * cs : 0.2; out[IX.dx] = 0.1; out[IX.dy] = run ? 0.6 : -0.7; out[IX.dz] = run ? 0.8 : 0.5; out[IX.nx] = 1; out[IX.ny] = 0; out[IX.nz] = 0;
  out[IX.two] = 0; out[IX.lx] = 0.27; out[IX.ly] = (run ? 1.0 : 0.8) + 0.05 * cs; out[IX.lz] = 0.1 + (run ? 0.34 : 0.16) * sn;   // left arm with right leg
}

function shuffle(out, ph, s, dir) {
  const sn = Math.sin(ph), sw = 0.14 + 0.1 * s;
  out[IX.hipsY] = 0.79 + 0.02 * Math.abs(sn); out[IX.pitch] = 0.25;
  out[IX.frx] = -0.3 + sn * sw * dir; out[IX.flx] = 0.3 + sn * sw * dir; out[IX.fry] = Math.max(0, -Math.sin(ph + 1.5)) * 0.05; out[IX.fly] = Math.max(0, Math.sin(ph + 1.5)) * 0.05;
}

// still and held poses: overrides of READY, with a little life from `t`
const HELD = {
  idle: (o, t, f) => { Object.assign(o, { hipsY: 0.88, pitch: 0.02 + Math.sin(t * 1.7 + f.phase) * 0.015, gx: -0.28, gy: 0.78, gz: 0.12, dx: 0, dy: -0.9, dz: 0.3, nx: 1, ny: 0, nz: 0, two: 0, lx: 0.26, ly: 0.8, lz: 0.08, frx: -0.14, flx: 0.14, frz: 0, flz: 0 }); },
  stand: (o) => { HELD.idle(o, 0, { phase: 0 }); },
  ready: (o, t, f) => { Object.assign(o, { hipsY: 0.835 + Math.sin(t * 3 + f.phase) * 0.012 }); },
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
export function pose(f, mode, { p = 0, v = 0, dt = 1 / 60, t = 0, side = 'fh', kind = 'topspin', dir = 1, look = null, vel = null, split = 0, hit = null } = {}) {
  const out = tmpCh; for (let c = 0; c < CH.length; c++) out[c] = READY[CH[c]];
  const base = {}; // overrides from a held pose
  const stride = f.gait && f.gait.moving ? f.gait.phase * Math.PI * 2 + Math.PI / 2 : null;   // the arms swing with the legs, not on a clock of their own
  if (mode === 'run') { f.phase = stride ?? f.phase + dt * (6.5 + v * 1.1); cycle(out, f.phase, clamp(v / 8, 0, 1), true); }
  else if (mode === 'walk') { f.phase = stride ?? f.phase + dt * (4.6 + v); cycle(out, f.phase, 0, false); }
  else if (mode === 'shuffle') { f.phase += dt * (8 + v); shuffle(out, f.phase, clamp(v / 6, 0, 1), dir); }
  else if (mode === 'stroke') stroke(f, p, side, kind, out);
  else if (mode === 'serve') sample(SERVE, clamp(p, 0, 1), out);
  else if (mode === 'smash') sample(SMASH, clamp(p, 0, 1), out);
  else if (mode === 'volley') sample(side === 'bh' ? VOLLEY_BH : VOLLEY_FH, clamp(p, 0, 1), out);
  else if (HELD[mode]) { HELD[mode](base, t, f, p); for (const k in base) out[IX[k]] = base[k]; }
  // A change of move carries the body's motion on (inertial blending): the difference between where each part was and where the new move wants it, and how
  // fast it was going, die away on their own. A plain cross-fade stopped every part and started it again, which read as a jerk.
  const bl = f.bl, swing = SWINGS.has(mode) || mode === 'serve', cut = mode !== f.kind || (swing && (side !== f.lastSide || Math.abs(p - f.lastP) > 0.1));   // the sim skips the swing forward to the hit
  if (mode !== f.kind) { f.kind = mode; const fc = FACE[mode] || 'neutral'; if (fc !== f.face) { f.face = fc; f.rig.setFace(fc); } }
  if (cut && bl.last) {
    bl.off = bl.last.map((x, c) => x - out[c]); bl.v = bl.lastV ? bl.lastV.map((x) => clamp(x, -9, 9)) : new Array(CH.length).fill(0);
    bl.w = swing ? (mode === f.lastMode ? 27 : 21) : 11;                                    // a swing has to be on its path before the ball arrives; everything else can take its time
  }
  f.lastP = p; f.lastSide = side; f.swingP = p; f.lastMode = mode;
  if (bl.off && dt > 0) {
    let left = 0; const e = Math.exp(-bl.w * dt);
    for (let c = 0; c < CH.length; c++) { const x = bl.off[c], j = (bl.v[c] + bl.w * x) * dt; bl.off[c] = (x + j) * e; bl.v[c] = (bl.v[c] - bl.w * j) * e; left = Math.max(left, Math.abs(bl.off[c])); }
    if (left < 1e-3) bl.off = null;
  }
  if (bl.off) for (let c = 0; c < CH.length; c++) out[c] += bl.off[c];
  if (dt > 0 && bl.last) bl.lastV = out.map((x, c) => (x - bl.last[c]) / dt);
  bl.last = out.slice();
  let hipYaw = 0;
  if (vel) body(f, mode, out, { dt, t, vel, split });
  const turn = vel ? trackOf(mode, side) : null;
  if (turn) {
    if (mode !== 'serve') out[IX.yaw] *= TURN;
    sample(turn, clamp(p + HIP_LEAD, 0, 1), _lead);
    hipYaw = _lead[IX.yaw] * (mode === 'serve' ? 0.4 : HIP_SHARE * TURN);
  }
  if (hit && (mode === 'stroke' || mode === 'volley')) {
    // in over the backswing-to-contact, held through the strike, and out again as the player pushes back
    const k = smooth((p - 0.25) / 0.15) * (1 - smooth((p - 0.6) / 0.36));
    stretch(out, side, hit, k); hipYaw *= 1 - stretchFor(side, hit).w * k;
  }
  f.hipTurn = dt > 0 ? (f.hipTurn || 0) + (hipYaw - (f.hipTurn || 0)) * (1 - Math.exp(-dt * 20)) : hipYaw; hipYaw = f.hipTurn;   // eased, so a change of move never snaps the pelvis round
  f.rig.hips.rotation.y = hipYaw; out[IX.yaw] -= hipYaw;   // the hips turn part of the way; the shoulders end up where the pose says

  // grip, hands and feet in the root's frame
  _d.set(out[IX.dx], out[IX.dy], out[IX.dz]).normalize();
  _n.set(out[IX.nx], out[IX.ny], out[IX.nz]); _n.addScaledVector(_d, -_n.dot(_d)); if (_n.lengthSq() < 1e-6) _n.set(1, 0, 0).addScaledVector(_d, -_d.x); _n.normalize();
  _hR.set(out[IX.gx], out[IX.gy], out[IX.gz]);
  const two = clamp(out[IX.two], 0, 1);
  // a two-handed backhand is led by the left hand (it holds the grip point, the right hand sits below it on the handle); everything else is led by the right
  const leftLead = mode === 'stroke' && side === 'bh' || mode === 'volley' && side === 'bh';
  if (leftLead) {
    const free = hit ? stretchFor(side, hit).w * smooth((p - 0.25) / 0.15) * (1 - smooth((p - 0.6) / 0.36)) : 0;   // the right hand leaves the handle on a wide backhand
    _hL.copy(_hR); _hR.addScaledVector(_d, -0.13);
    if (free > 0) _hR.lerp(_w.set(-0.6, out[IX.hipsY] + 0.55, -0.15), free);
  }
  else { _hL.set(out[IX.lx], out[IX.ly], out[IX.lz]); _w.copy(_hR).addScaledVector(_d, 0.14); _hL.lerp(_w, two); }
  // a player's hands change speed only so sharply (the sim skips a swing forward to the hit, which showed as a jerk)
  if (vel && dt > 0) { const S = f.soft || (f.soft = [{ on: false }, { on: false }]); for (const [s, h] of [[S[0], _hR], [S[1], _hL]]) { follow(s, h.x, h.y, h.z, dt, HAND_DV); h.set(s.x, s.y, s.z); } }
  else if (f.soft) for (const s of f.soft) s.on = false;
  _fR.set(out[IX.frx], out[IX.fry], out[IX.frz]); _fL.set(out[IX.flx], out[IX.fly], out[IX.flz]);
  f.rig.update({ dt, hipsY: out[IX.hipsY], hipsX: out[IX.hipsX], hipsZ: out[IX.hipsZ], pitch: out[IX.pitch], yaw: out[IX.yaw], roll: out[IX.roll], handR: _hR, handL: _hL, footR: _fR, footL: _fL, shoeR: vel ? f.shoes[0] : null, shoeL: vel ? f.shoes[1] : null, lookAt: look });
  if (f.skirt.visible) { const ty = f.root.rotation.y + hipYaw, turn = dt > 0 && f.lastTy !== undefined ? Math.atan2(Math.sin(ty - f.lastTy), Math.cos(ty - f.lastTy)) / dt : 0; f.lastTy = ty; drape(f.skirt, f.rig.hips, f.rig.joints, { vel, turn, dt }); }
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
