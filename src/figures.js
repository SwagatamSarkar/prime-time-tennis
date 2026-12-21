// The people on court, drawn from boxes and cylinders (no files). A figure is a small tree of nodes (hips, two-piece legs, torso, two-piece
// arms, head, hair, racket) so a pose is a handful of rotations, and the engine's replay can record and replay it node by node.
// A figure faces +z in its own space; `root.rotation.y` turns it. Arms and legs hang down at rest; a negative rotation.x on an arm raises it
// forward, a negative rotation.x on a thigh swings it forward, a positive rotation.x on a knee bends it. The racket hand is armR (at -x).
import * as THREE from 'three';
import { SKIN } from './roster.js';

const SHOE = 0xf2f2f2;
const G = {};
function geometries() {
  if (G.thigh) return G;
  const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg);
  G.thigh = cyl(0.085, 0.07, 0.44).translate(0, -0.22, 0);
  G.shin = cyl(0.066, 0.052, 0.43).translate(0, -0.215, 0);
  G.shoe = new THREE.BoxGeometry(0.12, 0.08, 0.27).translate(0, -0.45, 0.07);
  G.sock = cyl(0.058, 0.058, 0.1).translate(0, -0.38, 0);
  G.shorts = cyl(0.1, 0.105, 0.26).translate(0, -0.11, 0);
  G.hips = new THREE.BoxGeometry(0.36, 0.16, 0.22).translate(0, 0.02, 0);
  G.skirt = new THREE.CylinderGeometry(0.17, 0.25, 0.26, 12, 1, true).translate(0, -0.1, 0);
  G.torso = new THREE.BoxGeometry(0.42, 0.56, 0.24).translate(0, 0.28, 0);
  G.chest = new THREE.BoxGeometry(0.44, 0.22, 0.26).translate(0, 0.46, 0);
  G.upper = cyl(0.058, 0.05, 0.3).translate(0, -0.15, 0);
  G.fore = cyl(0.05, 0.04, 0.27).translate(0, -0.135, 0);
  G.hand = new THREE.SphereGeometry(0.05, 7, 6).translate(0, -0.29, 0);
  G.head = new THREE.SphereGeometry(0.115, 12, 10).translate(0, 0.74, 0);
  G.neck = cyl(0.045, 0.05, 0.1).translate(0, 0.62, 0);
  G.hairShort = new THREE.SphereGeometry(0.124, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55).translate(0, 0.76, -0.005);
  G.hairLong = new THREE.SphereGeometry(0.128, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62).translate(0, 0.75, -0.02);
  G.ponytail = cyl(0.03, 0.045, 0.26, 6).translate(0, 0.62, -0.17);
  G.bun = new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.84, -0.09);
  G.cap = new THREE.SphereGeometry(0.128, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.5).translate(0, 0.78, 0);
  G.brim = new THREE.BoxGeometry(0.19, 0.02, 0.13).translate(0, 0.77, 0.14);
  G.band = new THREE.CylinderGeometry(0.122, 0.122, 0.04, 12, 1, true).translate(0, 0.81, 0);
  // racket: grip at the origin, head toward +y (turned forward by the hand)
  G.grip = cyl(0.016, 0.016, 0.16).translate(0, 0.08, 0);
  G.throat = new THREE.BoxGeometry(0.025, 0.12, 0.008).translate(0, 0.22, 0);
  const ring = new THREE.TorusGeometry(0.14, 0.009, 5, 18); ring.scale(0.82, 1.18, 1); ring.translate(0, 0.45, 0); G.frame = ring;
  const strings = new THREE.CircleGeometry(0.135, 14); strings.scale(0.8, 1.16, 1); strings.translate(0, 0.45, 0); G.strings = strings;
  return G;
}

const matCache = new Map();
const lambert = (color, opts = {}) => { const k = color + '|' + (opts.side || 0); if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color, ...opts })); return matCache.get(k); };
const racketM = new THREE.MeshBasicMaterial({ color: 0x1b1b20 });
const stringM = new THREE.MeshBasicMaterial({ color: 0xe8ecf0, transparent: true, opacity: 0.34, side: THREE.DoubleSide, depthWrite: false });
const gripM = new THREE.MeshLambertMaterial({ color: 0xf0f0f0 });

/** Build one figure. The look comes from the roster (`skin`, `hair`, `hairStyle`, `kit`, `kit2`, `scale`, `dress`). */
export function buildFigure({ skin = 0, scale = 1, woman = false, racket = true } = {}) {
  const g = geometries();
  const root = new THREE.Group(), hip = new THREE.Group(), torso = new THREE.Group();
  hip.position.y = 0.92; root.add(hip);
  const mk = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); parent.add(m); return m; };
  const skinM = lambert(SKIN[skin % SKIN.length]), white = lambert(0xffffff);
  const hips = mk(g.hips, white, hip);
  const skirt = mk(g.skirt, lambert(0xffffff, { side: THREE.DoubleSide }), hip); skirt.visible = false;
  const mkLeg = (x) => {
    const leg = new THREE.Group(); leg.position.set(x, -0.02, 0); hip.add(leg);
    const thigh = mk(g.thigh, skinM, leg), shorts = mk(g.shorts, white, leg);
    const knee = new THREE.Group(); knee.position.y = -0.44; leg.add(knee);
    const shin = mk(g.shin, skinM, knee), sock = mk(g.sock, white, knee), shoe = mk(g.shoe, lambert(SHOE), knee);
    return { leg, thigh, shorts, knee, shin, sock, shoe };
  };
  const L = mkLeg(0.1), R = mkLeg(-0.1);
  torso.position.y = 0.04; hip.add(torso);
  const shirt = mk(g.torso, white, torso), chest = mk(g.chest, white, torso);
  const mkArm = (x) => {
    const arm = new THREE.Group(); arm.position.set(x, 0.55, 0); torso.add(arm);
    const upper = mk(g.upper, white, arm), el = new THREE.Group(); el.position.y = -0.3; arm.add(el);
    const fore = mk(g.fore, skinM, el), hand = mk(g.hand, skinM, el), hold = new THREE.Group(); hold.position.y = -0.27; el.add(hold);
    return { arm, upper, el, fore, hand, hold };
  };
  const AL = mkArm(0.255), AR = mkArm(-0.255);
  AL.arm.rotation.order = AR.arm.rotation.order = 'XYZ';
  const head = mk(g.head, skinM, torso), neck = mk(g.neck, skinM, torso);
  const hair = mk(g.hairShort, lambert(0x222222), torso), tail = mk(g.ponytail, lambert(0x222222), torso), bun = mk(g.bun, lambert(0x222222), torso);
  tail.visible = false; bun.visible = false;
  const cap = mk(g.cap, lambert(0x222222), torso), brim = mk(g.brim, lambert(0x222222), torso), band = mk(g.band, lambert(0xffffff, { side: THREE.DoubleSide }), torso);
  cap.visible = brim.visible = band.visible = false;
  const rk = new THREE.Group(); rk.rotation.x = Math.PI / 2; AR.hold.add(rk);
  mk(g.grip, gripM, rk); mk(g.throat, racketM, rk); mk(g.frame, racketM, rk); mk(g.strings, stringM, rk);
  rk.visible = racket;
  root.scale.setScalar(scale);
  return {
    root, hip, torso, L, R, AL, AR, legL: L.leg, legR: R.leg, armL: AL.arm, armR: AR.arm, head, hair, tail, bun, cap, brim, band, skirt, hips, shirt, chest, racket: rk,
    parts: { shirt: [shirt, chest, AL.upper, AR.upper], shorts: [hips, L.shorts, R.shorts], skin: [head, neck, L.thigh, R.thigh, L.shin, R.shin, AL.fore, AR.fore, AL.hand, AR.hand], sock: [L.sock, R.sock] },
    woman, phase: Math.random() * 6, x: 0, z: 0, heading: 0, kind: 'idle', mirrored: false, baseScale: scale, px: null, pz: null, vs: 0,
  };
}

/** Dress a figure: the player's colours, hair and skin, or whites when the venue has a dress code. */
export function dress(fig, look, { whites = false, woman = false } = {}) {
  const mat = (v, o) => lambert(v, o);
  const shirtC = whites ? 0xf6f6f2 : look.kit, shortsC = whites ? 0xf6f6f2 : look.kit2, trim = whites ? (look.kit2 === 0xffffff ? look.kit : look.kit) : look.kit2;
  fig.parts.shirt.forEach((m) => { m.material = mat(shirtC); });
  fig.parts.shorts.forEach((m) => { m.material = mat(shortsC); });
  fig.parts.skin.forEach((m) => { m.material = mat(SKIN[look.skin % SKIN.length]); });
  fig.parts.sock.forEach((m) => { m.material = mat(0xffffff); });
  fig.skirt.material = mat(look.dress && !whites ? shirtC : shortsC, { side: THREE.DoubleSide });
  fig.hair.material = fig.tail.material = fig.bun.material = mat(look.hair);
  const long = look.hairStyle === 'ponytail' || look.hairStyle === 'bun' || woman;
  fig.hair.geometry = long ? G.hairLong : G.hairShort;
  fig.tail.visible = look.hairStyle === 'ponytail'; fig.bun.visible = look.hairStyle === 'bun';
  const capOn = look.hairStyle === 'cap' || look.hairStyle === 'visor';
  fig.cap.visible = look.hairStyle === 'cap'; fig.brim.visible = capOn; fig.band.visible = look.hairStyle === 'band' || look.hairStyle === 'ponytail' && !whites;
  fig.cap.material = fig.brim.material = mat(trim);
  fig.band.material = mat(trim, { side: THREE.DoubleSide });
  fig.hair.visible = look.hairStyle !== 'bald' && look.hairStyle !== 'cap';
  fig.skirt.visible = woman && !look.dress ? true : !!look.dress;
  if (look.dress) { fig.parts.shirt.forEach((m) => { m.material = mat(whites ? 0xf6f6f2 : shirtC); }); }
  fig.parts.shorts.forEach((m) => { m.visible = !(woman || look.dress) || m === fig.hips; });
  fig.parts.shorts[1].visible = fig.parts.shorts[2].visible = !(woman || look.dress);
  fig.woman = woman;
}

/** Dress an official, ball kid or line judge in one colour pair. */
export function uniform(fig, { top, bottom = top, skin = 1, hair = 0x2a2018, cap = null, racket = false, skirt = false }) {
  const mat = lambert;
  fig.parts.shirt.forEach((m) => { m.material = mat(top); }); fig.parts.shorts.forEach((m) => { m.material = mat(bottom); });
  fig.parts.skin.forEach((m) => { m.material = mat(SKIN[skin % SKIN.length]); }); fig.parts.sock.forEach((m) => { m.material = mat(bottom); });
  fig.hair.material = mat(hair); fig.hair.visible = !cap; fig.cap.visible = !!cap; fig.brim.visible = !!cap;
  if (cap) { fig.cap.material = fig.brim.material = mat(cap); }
  fig.racket.visible = racket; fig.skirt.visible = skirt; if (skirt) { fig.skirt.material = mat(bottom, { side: THREE.DoubleSide }); fig.parts.shorts[1].visible = fig.parts.shorts[2].visible = false; }
  // long trousers for officials: the legs wear the bottom colour
  if (!skirt && bottom !== top) { for (const l of [fig.L, fig.R]) { l.thigh.material = mat(bottom); l.shin.material = mat(bottom); } }
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const sm = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const seg = (p, a, b) => sm((p - a) / (b - a));      // 0 before a, 1 after b, eased

function reset(f) {
  const r = f.root; r.position.y = 0; r.rotation.x = 0; r.rotation.z = 0;
  f.hip.rotation.set(0, 0, 0); f.hip.position.y = 0.92; f.torso.rotation.set(0, 0, 0); f.head.rotation.set(0, 0, 0);
  for (const l of [f.L, f.R]) { l.leg.rotation.set(0, 0, 0); l.knee.rotation.set(0, 0, 0); }
  for (const a of [f.AL, f.AR]) { a.arm.rotation.set(0, 0, 0); a.el.rotation.set(0, 0, 0); }
  f.racket.rotation.set(Math.PI / 2, 0, 0);
}

/** Run cycle: `ph` is the stride phase, `s` 0..1 how fast. */
function runPose(f, ph, s) {
  const sw = Math.sin(ph) * (0.4 + 0.7 * s), sw2 = Math.sin(ph + Math.PI);
  f.L.leg.rotation.x = -sw; f.R.leg.rotation.x = sw;
  f.L.knee.rotation.x = Math.max(0, sw2) * (0.6 + 0.9 * s); f.R.knee.rotation.x = Math.max(0, sw) * (0.6 + 0.9 * s);
  f.AL.arm.rotation.x = sw * 0.8 - 0.3; f.AL.el.rotation.x = -1.0;
  f.AR.arm.rotation.x = -0.7 - sw * 0.2; f.AR.el.rotation.x = -1.0 + sw * 0.15; f.racket.rotation.x = Math.PI / 2 + 0.2;
  f.torso.rotation.x = 0.06 + 0.22 * s; f.torso.rotation.y = sw * 0.2; f.hip.position.y = 0.92 - 0.03 - Math.abs(Math.cos(ph)) * 0.05 * (0.4 + s);
}
/** Side-shuffle (when the ball is off to one side and the player stays square): `dir` +1 toward the figure's left. */
function shufflePose(f, ph, s, dir) {
  const sw = Math.sin(ph) * (0.35 + 0.35 * s);
  f.L.leg.rotation.z = 0.12 + sw * 0.18 * dir; f.R.leg.rotation.z = -0.12 + sw * 0.18 * dir;
  f.L.leg.rotation.x = -0.35; f.R.leg.rotation.x = -0.25; f.L.knee.rotation.x = 0.55; f.R.knee.rotation.x = 0.5;
  f.hip.position.y = 0.92 - 0.1 - Math.abs(Math.sin(ph)) * 0.03; f.torso.rotation.x = 0.3;
  f.AL.arm.rotation.x = -0.9; f.AL.el.rotation.x = -0.7; f.AR.arm.rotation.x = -0.9; f.AR.el.rotation.x = -0.8; f.racket.rotation.x = Math.PI / 2 + 0.3;
}

function stance(f, depth = 0.1) {
  f.hip.position.y = 0.92 - depth; f.L.leg.rotation.set(-0.5 * depth * 5, 0, 0.14); f.R.leg.rotation.set(-0.4 * depth * 5, 0, -0.14);
  f.L.knee.rotation.x = 0.9 * depth * 5; f.R.knee.rotation.x = 0.8 * depth * 5;
}

/** A groundstroke. side 'fh' | 'bh' (a right-hander's forehand is on the right, -x); p anchors 0 ready, 0.25 backswing, 0.42 contact, 1 recovery. */
function stroke(f, p, side, kind) {
  const fh = side === 'fh', K = clamp(p, 0, 1.2);
  const back = seg(K, 0, 0.25) * (1 - seg(K, 0.25, 0.42)), thru = seg(K, 0.25, 0.42), foll = seg(K, 0.42, 0.7), rec = seg(K, 0.7, 1);
  const lowK = kind === 'slice' || kind === 'drop' ? 1 : 0, topK = kind === 'topspin' || kind === 'lob' ? 1 : 0;
  stance(f, 0.16 - 0.06 * rec + (kind === 'lob' ? 0 : 0));
  // coil to the hitting side, uncoil through the ball, finish across
  const dir = fh ? -1 : 1;                     // fh coils toward -x (the racket side)
  const coil = back + 0.0, open = thru * (1 - foll) + 0.0;
  f.hip.rotation.y = dir * (0.55 * coil - 0.1 * thru) * 0.6 + (-dir) * 0.5 * foll * (1 - rec);
  f.torso.rotation.y = dir * (1.0 * coil - 0.1 * thru) + (-dir) * 1.25 * foll * (1 - rec);
  f.torso.rotation.x = 0.2 - 0.14 * foll;
  if (fh) {
    // racket arm: back and low, whip forward to contact in front of the hip, finish over the opposite shoulder
    f.AR.arm.rotation.set(lerp(0.3, -0.35, back) + (-1.1) * thru * 0.9 + (-0.9) * foll * (topK ? 1 : 0.55), 0, lerp(0, -0.55, back) + 0.7 * thru - 0.9 * foll * 0.5);
    f.AR.arm.rotation.x = lerp(-0.9, 0.35, back) + (-0.9 - 0.45 * topK) * thru + (-0.6) * foll;
    f.AR.arm.rotation.z = lerp(-0.1, -0.7, back) + 0.55 * thru + 0.2 * foll;
    f.AR.el.rotation.x = lerp(-0.7, -0.45, back) - 0.35 * thru - 1.0 * foll * (1 - rec);
    f.racket.rotation.set(Math.PI / 2 + 0.3 * (1 - back) - 0.6 * topK * foll + 0.3 * lowK, -0.4 * back + 0.2 * thru, 0.2 * foll);
    f.AL.arm.rotation.set(-0.9 + 0.2 * back - 0.5 * foll, 0, 0.45 + 0.9 * thru * (1 - foll) + 0.2 * foll); f.AL.el.rotation.x = -0.4 - 0.4 * (1 - thru);
  } else {
    // two-handed backhand: both hands on the grip, swung from the other side
    f.AR.arm.rotation.set(lerp(-0.9, -0.2, back) - 0.75 * thru - 0.5 * foll, 0.1, lerp(-0.1, 0.5, back) - 0.6 * thru - 0.4 * foll);
    f.AL.arm.rotation.set(lerp(-0.9, -0.3, back) - 0.7 * thru - 0.5 * foll, -0.1, lerp(0.1, 0.9, back) - 0.9 * thru - 0.4 * foll);
    f.AR.el.rotation.x = lerp(-0.7, -0.9, back) - 0.15 * thru - 0.9 * foll * (1 - rec); f.AL.el.rotation.x = lerp(-0.7, -1.0, back) - 0.3 * thru - 0.9 * foll * (1 - rec);
    f.racket.rotation.set(Math.PI / 2 + 0.2 - 0.4 * topK * foll + 0.3 * lowK, 0.3 * back - 0.25 * thru, 0);
  }
  // weight transfer: front leg steps in, back leg pushes up
  f.R.leg.rotation.x += -0.3 * thru; f.L.leg.rotation.x += 0.1 * thru;
  if (foll > 0.2) { f.hip.position.y += 0.08 * foll * (1 - rec); (fh ? f.R : f.L).leg.rotation.x += 0.5 * foll * (1 - rec); (fh ? f.R : f.L).knee.rotation.x += 0.5 * foll * (1 - rec); }
}

/** The serve. p 0..1: 0-0.5 toss with the trophy pose, 0.5-0.66 swing up to contact, then finish. */
function serve(f, p, kind) {
  const K = clamp(p, 0, 1), set = seg(K, 0, 0.2), toss = seg(K, 0.15, 0.4), trophy = seg(K, 0.35, 0.55), drop = seg(K, 0.5, 0.58), up = seg(K, 0.56, 0.66), fin = seg(K, 0.66, 0.9);
  const crouch = 0.04 + 0.2 * trophy * (1 - up) - 0.0;
  f.hip.position.y = 0.92 - crouch + 0.1 * up * (1 - fin) + 0.03 * fin;
  f.L.leg.rotation.set(-0.15 * trophy, 0, 0.2); f.R.leg.rotation.set(0.15 * trophy, 0, -0.2); f.L.knee.rotation.x = 0.35 * trophy * (1 - up); f.R.knee.rotation.x = 0.5 * trophy * (1 - up);
  f.hip.rotation.y = -0.5 * (1 - fin) * (1 - up * 0.8);                      // side-on to the net
  f.torso.rotation.y = -0.7 * (1 - up) * (0.3 + 0.7 * set) + 0.9 * fin; f.torso.rotation.x = -0.18 * trophy * (1 - up) + 0.3 * fin;
  f.torso.rotation.z = -0.12 * trophy * (1 - up);
  // tossing arm (left) goes straight up and stays; hitting arm cocks in "trophy" then reaches
  f.AL.arm.rotation.set(-1.0 - 1.95 * toss * (1 - 0.0) + 1.5 * fin, 0, 0.15); f.AL.el.rotation.x = -0.2 * (1 - toss);
  const cock = trophy * (1 - drop);
  f.AR.arm.rotation.set(lerp(-0.35, 0.15, set) - 0.0 * cock, 0, -1.55 * (set * (1 - up)) - 0.2 * up);
  f.AR.arm.rotation.x = lerp(-0.2, -0.3, set) * (1 - up) + (-2.95) * up * (1 - fin * 0.5) + (0.2 * fin);
  f.AR.arm.rotation.z = lerp(0, -1.4, set) * (1 - up) - 0.1 * up + 0.6 * fin;
  f.AR.el.rotation.x = -2.0 * cock - 0.3 * (set * (1 - cock)) - (1 - up) * 0 - 1.0 * fin * (1 - 0) * 0.8 + 0.0 * up;
  f.AR.el.rotation.x = -(0.2 + 1.9 * cock * (1 - up)) * (1 - up) - 0.3 * fin;
  f.racket.rotation.set(Math.PI / 2 - 1.0 * cock + 0.6 * up, 0, 0);
  if (fin > 0) { f.hip.position.y = 0.92 - 0.02; f.R.leg.rotation.x = -0.4 * fin; f.L.leg.rotation.x = 0.4 * fin; f.R.knee.rotation.x += 0.4 * fin; }
}

/** An overhead smash: shorter and faster than the serve. */
function smash(f, p) {
  const K = clamp(p, 0, 1.1), a = seg(K, 0, 0.3), up = seg(K, 0.3, 0.45), fin = seg(K, 0.45, 0.8);
  f.hip.position.y = 0.92 - 0.05 + 0.1 * up * (1 - fin); f.L.leg.rotation.set(-0.2, 0, 0.2); f.R.leg.rotation.set(0.2 * a, 0, -0.2);
  f.hip.rotation.y = -0.4 * (1 - fin); f.torso.rotation.y = -0.6 * (1 - up) + 0.7 * fin; f.torso.rotation.x = -0.2 * a * (1 - up) + 0.3 * fin;
  f.AL.arm.rotation.set(-2.2 * a * (1 - fin) + 0.8 * fin, 0, 0.5); f.AL.el.rotation.x = -0.3;
  f.AR.arm.rotation.set(-0.3 - 2.55 * up * (1 - fin * 0.3) + 0.0, 0, -1.1 * a * (1 - up) - 0.1 * up + 0.5 * fin);
  f.AR.el.rotation.x = -(1.7 * a * (1 - up) + 0.2) - 0.4 * fin; f.racket.rotation.set(Math.PI / 2 - 0.8 * a * (1 - up) + 0.5 * up, 0, 0);
}

/** A volley: short punch, no backswing. */
function volley(f, p, side) {
  const fh = side === 'fh', K = clamp(p, 0, 1.1), hit = seg(K, 0.15, 0.42), rec = seg(K, 0.6, 1);
  stance(f, 0.2 - 0.05 * rec); f.torso.rotation.x = 0.3; f.torso.rotation.y = (fh ? -1 : 1) * (0.3 - 0.35 * hit * (1 - rec));
  const reach = hit * (1 - rec);
  if (fh) { f.AR.arm.rotation.set(-1.0 - 0.45 * reach, 0, -0.35 - 0.3 * reach); f.AR.el.rotation.x = -0.55 + 0.3 * reach; f.AL.arm.rotation.set(-0.9, 0, 0.5); f.AL.el.rotation.x = -0.8; }
  else { f.AR.arm.rotation.set(-0.95 - 0.4 * reach, 0, 0.2 - 0.4 * reach); f.AL.arm.rotation.set(-0.95 - 0.4 * reach, 0, 0.5 + 0.3 * reach); f.AR.el.rotation.x = -0.75; f.AL.el.rotation.x = -0.85; }
  f.racket.rotation.set(Math.PI / 2 - 0.5 + 0.2 * reach, 0, 0); f.R.leg.rotation.x += -0.2 * hit;
}

/**
 * Pose a figure for `mode`:
 *  idle (standing, breathing)   ready (split-step crouch)   run (v in m/s)   shuffle (v, dir)   stroke (p, side, kind)   serve (p, kind)
 *  smash (p)   volley (p, side)   celebrate   dejected   walk (v)   sit   crouch (ball kid)   squat   point (line judge call)   wave   bow
 */
export function pose(f, mode, { p = 0, v = 0, dt = 1 / 60, t = 0, side = 'fh', kind = 'topspin', dir = 1 } = {}) {
  reset(f); f.kind = mode;
  if (mode === 'run') { f.phase += dt * (6.5 + v * 1.1); runPose(f, f.phase, clamp(v / 8, 0, 1)); return; }
  if (mode === 'shuffle') { f.phase += dt * (8 + v); shufflePose(f, f.phase, clamp(v / 6, 0, 1), dir); return; }
  if (mode === 'walk') {
    f.phase += dt * (4.6 + v); const sw = Math.sin(f.phase) * 0.45;
    f.L.leg.rotation.x = -sw; f.R.leg.rotation.x = sw; f.L.knee.rotation.x = Math.max(0, sw) * 0.5; f.R.knee.rotation.x = Math.max(0, -sw) * 0.5;
    f.AL.arm.rotation.x = sw * 0.6; f.AR.arm.rotation.x = -sw * 0.45; f.AL.el.rotation.x = -0.2; f.AR.el.rotation.x = -0.25; f.racket.rotation.x = Math.PI / 2 + 0.7; f.hip.position.y = 0.92 - Math.abs(Math.cos(f.phase)) * 0.015; return;
  }
  if (mode === 'idle') {
    const br = Math.sin(t * 1.7 + f.phase) * 0.015; f.torso.rotation.x = br; f.AL.arm.rotation.z = 0.08; f.AR.arm.rotation.z = -0.08; f.AL.el.rotation.x = -0.15; f.AR.el.rotation.x = -0.25; f.racket.rotation.x = Math.PI / 2 + 0.8; f.L.leg.rotation.z = 0.05; f.R.leg.rotation.z = -0.05; return;
  }
  if (mode === 'ready') {
    stance(f, 0.13 + Math.sin(t * 3 + f.phase) * 0.012); f.torso.rotation.x = 0.28; f.AL.arm.rotation.set(-0.95, 0, 0.3); f.AR.arm.rotation.set(-0.85, 0, -0.2); f.AL.el.rotation.x = -0.85; f.AR.el.rotation.x = -0.85; f.racket.rotation.x = Math.PI / 2 + 0.25; return;
  }
  if (mode === 'stroke') { stroke(f, p, side, kind); return; }
  if (mode === 'serve') { serve(f, p, kind); return; }
  if (mode === 'smash') { smash(f, p); return; }
  if (mode === 'volley') { volley(f, p, side); return; }
  if (mode === 'celebrate') {
    const w = Math.sin(t * 7 + f.phase) * 0.15; f.hip.position.y = 0.92 + Math.abs(Math.sin(t * 5 + f.phase)) * 0.05; f.AL.arm.rotation.set(-2.9 + w, 0, 0.35); f.AR.arm.rotation.set(-2.7 - w, 0, -0.35); f.AL.el.rotation.x = -0.3; f.AR.el.rotation.x = -0.35; f.racket.rotation.x = Math.PI / 2 + 0.4; f.torso.rotation.x = -0.18; f.head.rotation.x = -0.25; return;
  }
  if (mode === 'trophy') {
    f.AL.arm.rotation.set(-2.5, 0, 0.5); f.AR.arm.rotation.set(-2.2, 0, -0.45); f.AR.el.rotation.x = -0.6; f.AL.el.rotation.x = -0.7; f.racket.visible = false; f.torso.rotation.x = -0.1; return;
  }
  if (mode === 'dejected') {
    f.torso.rotation.x = 0.35; f.head.rotation.x = 0.35; f.hip.position.y = 0.92 - 0.03; f.AL.arm.rotation.set(0.15, 0, 0.15); f.AR.arm.rotation.set(0.1, 0, -0.1); f.AL.el.rotation.x = -0.2; f.AR.el.rotation.x = -0.15; f.racket.rotation.x = Math.PI / 2 + 1.1; return;
  }
  if (mode === 'bow') { f.torso.rotation.x = 0.55; f.AL.arm.rotation.z = 0.1; f.AR.arm.rotation.z = -0.1; f.racket.visible = false; return; }
  if (mode === 'wave') { f.AR.arm.rotation.set(-2.6 + Math.sin(t * 6) * 0.15, 0, -0.5 + Math.sin(t * 6) * 0.25); f.AR.el.rotation.x = -0.5; f.AL.arm.rotation.z = 0.1; f.racket.visible = false; return; }
  if (mode === 'sit') {
    f.hip.position.y = 0.5; f.L.leg.rotation.set(-1.5, 0, 0.1); f.R.leg.rotation.set(-1.5, 0, -0.1); f.L.knee.rotation.x = 1.45; f.R.knee.rotation.x = 1.45;
    f.torso.rotation.x = 0.05 + (p ? 0.0 : 0); f.AL.arm.rotation.set(-0.5, 0, 0.1); f.AR.arm.rotation.set(-0.55, 0, -0.1); f.AL.el.rotation.x = -1.2; f.AR.el.rotation.x = -1.2; f.racket.rotation.x = Math.PI / 2 + 0.9; return;
  }
  if (mode === 'sitTowel') {
    f.hip.position.y = 0.5; f.L.leg.rotation.set(-1.5, 0, 0.1); f.R.leg.rotation.set(-1.5, 0, -0.1); f.L.knee.rotation.x = 1.45; f.R.knee.rotation.x = 1.45;
    f.torso.rotation.x = 0.45; f.head.rotation.x = 0.3; f.AL.arm.rotation.set(-1.0, 0, 0.1); f.AR.arm.rotation.set(-1.0, 0, -0.1); f.AL.el.rotation.x = -1.7; f.AR.el.rotation.x = -1.7; f.racket.visible = false; return;
  }
  if (mode === 'point') {            // line judge: arm out to the side (out) or both arms (fault / foot fault)
    f.hip.position.y = 0.5; f.L.leg.rotation.set(-1.5, 0, 0.1); f.R.leg.rotation.set(-1.5, 0, -0.1); f.L.knee.rotation.x = 1.45; f.R.knee.rotation.x = 1.45;
    f.AR.arm.rotation.set(-0.1, 0, -1.55); f.AL.arm.rotation.set(-0.5, 0, 0.1); f.AL.el.rotation.x = -1.2; f.torso.rotation.x = 0.02; return;
  }
  if (mode === 'crouch') {            // ball kid at the ready
    f.hip.position.y = 0.92 - 0.38; f.L.leg.rotation.set(-1.15, 0, 0.3); f.R.leg.rotation.set(-1.15, 0, -0.3); f.L.knee.rotation.x = 1.9; f.R.knee.rotation.x = 1.9;
    f.torso.rotation.x = 0.55; f.AL.arm.rotation.set(-0.5, 0, 0.1); f.AR.arm.rotation.set(-0.5, 0, -0.1); f.AL.el.rotation.x = -0.6; f.AR.el.rotation.x = -0.6; f.racket.visible = false; return;
  }
  if (mode === 'stand') { f.AL.arm.rotation.z = 0.08; f.AR.arm.rotation.z = -0.08; f.AL.el.rotation.x = -0.1; f.AR.el.rotation.x = -0.1; f.racket.visible = false; return; }
  if (mode === 'throw') {            // ball kid / player rolling or tossing the ball underarm
    const k = clamp(p, 0, 1); f.torso.rotation.x = 0.3; f.AR.arm.rotation.set(lerp(0.5, -0.9, sm(k)), 0, -0.1); f.AR.el.rotation.x = -0.3; f.racket.visible = false; f.hip.position.y = 0.92 - 0.1; return;
  }
}

/** The ball, drawn oversized so it can be followed from the stands, with its shadow, a short trail and a ring for close-up spin. */
export function buildBall() {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const g = cv.getContext('2d');
  g.fillStyle = '#d6e83a'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#ffffff'; g.lineWidth = 2.4;
  g.beginPath(); g.arc(8, 16, 12, -1.15, 1.15); g.stroke(); g.beginPath(); g.arc(56, 16, 12, Math.PI - 1.15, Math.PI + 1.15); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x4a5210 }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  const N = 14, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false }));
  trail.frustumCulled = false;
  group.add(ball, shadow, trail);
  const hist = [];
  return {
    group, ball, shadow, trail, N,
    set(x, y, z, shadowY = 0.02, spin = 0) { ball.position.set(x, y, z); ball.rotation.x += spin; shadow.position.set(x, shadowY, z); shadow.scale.setScalar(clamp(1.2 - y * 0.12, 0.5, 1.2)); shadow.material.opacity = clamp(0.5 - y * 0.06, 0.12, 0.5); },
    pushTrail(x, y, z) {
      hist.push(x, y, z); if (hist.length > N * 3) hist.splice(0, 3);
      const n = hist.length / 3; for (let i = 0; i < n; i++) { pos[i * 3] = hist[i * 3]; pos[i * 3 + 1] = hist[i * 3 + 1]; pos[i * 3 + 2] = hist[i * 3 + 2]; const k = (i + 1) / n; col[i * 3] = k * 0.9; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 0.45; }
      tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.setDrawRange(0, n);
    },
    clearTrail() { hist.length = 0; tg.setDrawRange(0, 0); },
  };
}
