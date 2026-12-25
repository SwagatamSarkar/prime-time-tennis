// The TV director: which camera, where, how wide, when to cut. A real tennis broadcast cuts between fixed positions, so each shot here is a
// named position with its own lens; a cut snaps to the new shot, and inside a shot the camera only eases after the ball.
// Shots are described by a position, a look-at point and a *horizontal* field of view (the vertical one follows the screen shape).
// Positions are written for the human's end of the court being +z; the director mirrors them (x,z -> -x,-z) when the players have swapped ends.
import * as THREE from 'three';
import { COURT } from './courts.js';
import { CHAIR } from './view.js';
import { broadcastFrame, SEE_SERVE, PORTRAIT } from './broadcastcam.js';
import { splashPose } from './splash.js';
import { SIDE, sideFrame } from './replaymode.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const vfovFor = (hfovDeg, aspect) => 2 * Math.atan(Math.tan(hfovDeg * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI;
const ease = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;
const hL = COURT.halfL;

/** The shots. Each gets (ctx, t, opts) and returns { pos, look, hfov, ease?, fixed? } where `ease` is the follow rate (per second) for position, look and lens; none means locked.
 *  `fixed: true` means the numbers are already in world space (not mirrored). ctx = { ball, flip, srv (server's end), m, pl: [{x,z,end}] }. */
export const SHOTS = {
  // BROADCAST (the default camera): one still, high camera behind the human's baseline that keeps both players, the net and both baselines in frame
  // at every screen shape (src/broadcastcam.js). It never follows the ball and never cuts away mid-point.
  broadcast: (c, t, o) => ({ ...broadcastFrame(c.aspect || 16 / 9), ...(o && o.glide ? { ease: [5, 5, 4] } : {}) }),
  // BROADCAST SERVE (tall screens only): the same still camera with the lens tightened for the toss and serve, so the far player is not a speck; it
  // eases back out to the full frame when the ball is struck (`glide`)
  broadcastServe: (c, t, o) => ({ ...broadcastFrame(c.aspect || 16 / 9, undefined, SEE_SERVE), ...(o && o.glide ? { ease: [5, 5, 4] } : {}) }),
  // CLASSIC: the earlier broadcast camera, high behind one baseline and easing after the ball, with the low serve shot and reaction close-ups
  tv: (c) => ({ pos: [c.ball.x * 0.1, 17, 40], look: [c.ball.x * 0.28, 0.2, 0 + c.ball.z * 0.03], hfov: 33, ease: [2.2, 3.5, 1.5] }),
  // a gameplay camera: closer and lower behind the human, easier to judge the ball
  gameplay: (c) => ({ pos: [c.ball.x * 0.18, 10.5, 30.5], look: [c.ball.x * 0.3, 0, 0 + c.ball.z * 0.04], hfov: 46, ease: [2.6, 4, 1.5] }),
  // low over the server's shoulder, the shot for the toss and the serve
  serve: (c) => { const e = c.srv, s = c.pl[c.m.sBody ?? c.m.server]; return { pos: [s.x * 0.8, 3.6, s.z + e * 6.5], look: [-s.x * 0.2, 0, s.z - e * 5.5], hfov: 46, fixed: true }; },
  // the same, but a touch higher and wider for the human's own serve
  serveHigh: (c) => { const e = c.srv; return { pos: [0, 5.2, e * (hL + 11)], look: [0, 0.6, -e * 6], hfov: 38, fixed: true }; },
  // the sideline camera across the court, following the ball down the court
  side: (c) => ({ pos: [-9.2, 3.6, c.ball.z * 0.5], look: [0, 1.0, c.ball.z * 0.85], hfov: 50, ease: [2, 3, 1.2] }),
  // the camera on the umpire's side, low and long
  sideLow: (c) => ({ pos: [9.2, 2.2, c.ball.z * 0.5], look: [0, 1.0, c.ball.z * 0.85], hfov: 46, ease: [2, 3, 1.2], noFlip: true }),
  // straight down on the ball: the line-call and shot-path angle
  overhead: (c) => ({ pos: [c.ball.x * 0.6, 27, c.ball.z * 0.6 + 7], look: [c.ball.x, 0, c.ball.z], hfov: 26, ease: [3, 6, 2], noFlip: true }),
  // the macro cam at the line: close on the mark
  // a line-call review: low and a few metres off the mark, wide enough to see the ball come down
  challengeCam: (c, t, o) => { const b = o.at || [c.ball.x, c.ball.z], sx = b[0] >= 0 ? 1 : -1, sz = b[1] >= 0 ? 1 : -1; return { pos: [b[0] + sx * 4.5, 2.6, b[1] + sz * 7.5], look: [b[0], 0.3, b[1]], hfov: 34, noFlip: true }; },
  lineCam: (c, t, o) => { const b = o.at || [c.ball.x, c.ball.z]; return { pos: [b[0] + 2.1, 0.85, b[1] + 3.0], look: [b[0], 0.05, b[1]], hfov: 15, noFlip: true }; },
  // a close-up of a player from the front, across the net
  isoA: (c) => iso(c, 0), isoB: (c) => iso(c, 1),
  // a closer look at the server, side on
  isoServe: (c) => { const s = c.pl[c.m.sBody ?? c.m.server]; return { pos: [s.x + 3.6, 1.7, s.z + s.end * 0.8], look: [s.x, 1.35, s.z], hfov: 20, noFlip: true }; },
  // the umpire in the chair
  umpire: () => ({ pos: [CHAIR.x - 6, 3.4, 3.6], look: [CHAIR.x, CHAIR.seatY + 0.85, 0], hfov: 17, noFlip: true }),
  // the net cord: a low shot from beside the net
  net: (c) => ({ pos: [2.4, 0.55, c.ball.z > 0 ? 3.0 : -3.0], look: [0, 0.9, 0], hfov: 28, noFlip: true }),
  // the crowd: low shot into one section
  crowd: (c, t, o) => { const side = o.side ?? 1, z = (o.z ?? 4) , x = side * 11; return { pos: [side * 8, 1.7 + t * 0.05, z], look: [side * 22, 7.5, z + 2 + t * 0.6], hfov: 24, noFlip: true }; },
  crowdEnd: (c, t, o) => { const e = o.end ?? 1; return { pos: [o.x ?? 0, 1.9, e * 14], look: [(o.x ?? 0) * 3, 8, e * 28], hfov: 26, noFlip: true }; },
  // changeover: the players on their chairs
  bench: (c, t, o) => { const k = o.who ?? 0; return { pos: [-2.2, 1.9, k ? 7.4 : -7.4], look: [-8.8, 1.0, k ? 3.4 : -3.4], hfov: 36, noFlip: true }; },
  // an establishing sweep over the court
  orbit: (c, t) => { const a = -0.55 + t * 0.07; return { pos: [Math.sin(a) * 48, 27, Math.cos(a) * 48], look: [0, 1, 0], hfov: 55, noFlip: true }; },
  // the opening fly-over: from outside the stadium, down over the stands to the court
  flyover: (c, t, o) => {
    const T = o.dur || 8, u = ease(t / T), v = ease(clamp((t - 0.5) / (T - 0.5), 0, 1));
    return { pos: [lerp(-95, 0, v), lerp(80, 15.5, u), lerp(150, 36, v)], look: [lerp(0, 0, u), lerp(30, 0.4, u), lerp(-50, -3, u)], hfov: lerp(62, 27, u), noFlip: true };
  },
  // the splash: a slow flight round the venue (ping-pong, so it never stops); `o.reduce` slows it, `o.aspect` widens it for a phone held upright
  splash: (c, t, o) => splashPose(t, { reduce: !!o.reduce, aspect: o.aspect }),
  // the city: a slow pan across the skyline from the top of the stadium
  city: (c, t, o) => { const a = (o.a0 ?? -0.8) + t * (o.rate ?? 0.07); return { pos: [0, 58, 30], look: [Math.sin(a) * 400, 66, -Math.cos(a) * 400], hfov: 46, noFlip: true }; },
  // the stadium from above and outside, a slow arc
  exterior: (c, t) => { const a = 0.4 + t * 0.06; return { pos: [Math.sin(a) * 120, 46, Math.cos(a) * 120], look: [0, 12, 0], hfov: 44, noFlip: true }; },
  // the trophy ceremony, from the front
  podium: (c, t) => ({ pos: [Math.sin(t * 0.25) * 1.6, 1.8, 10.6], look: [0, 1.35, 4.0], hfov: 34, noFlip: true }),
  // replay angles
  // from above the near stand, zoomed to the ball and the contact points either side of it; a tall screen cannot hold that, so it gets the reverse angle from the other end
  replaySide: (c) => {
    if ((c.aspect || 16 / 9) < PORTRAIT) { const s = SHOTS.broadcast(c), f = -(c.flip ?? 1); return { ...s, pos: [s.pos[0] * f, s.pos[1], s.pos[2] * f], look: [s.look[0] * f, s.look[1], s.look[2] * f], noFlip: true }; }
    const q = sideFrame(c.span || [c.ball.z, c.ball.z]); return { pos: [SIDE.x, SIDE.y, q.mid], look: [0, SIDE.look, q.mid], hfov: q.hfov, ease: [2.5, 3, 2], noFlip: true };
  },
  replayHigh: (c) => SHOTS.tv(c),
  // straight down on the court for the end of the point, with the trace and the bounce marks in view; the long side runs up the screen
  replayTop: (c) => ({ pos: [0, 32, 1.2], look: [0, 0, 0], hfov: topFov(c.aspect || 16 / 9), noFlip: true }),
};
/** The lens for the overhead replay camera 32 m up: the whole court (27 m long with its margin, 15 m wide) fits whatever the screen's shape. */
const topFov = (aspect) => 2 * Math.atan(Math.max(0.42 * aspect, 7.5 / 32)) * 180 / Math.PI;
function iso(c, i) { const p = c.pl[i]; return { pos: [p.x * 0.5 + 1.8, 1.7, p.z - p.end * 9], look: [p.x, 1.38, p.z], hfov: 19, ease: [4, 6, 2], noFlip: true }; }

export class Director {
  constructor() { this.name = 'tv'; this.t = 0; this.opts = {}; this.fresh = true; this.pos = new THREE.Vector3(0, 15.5, 36); this.look = new THREE.Vector3(0, 0.4, -3); this.hfov = 27; this.cuts = 0; this.flip = 1; }
  /** `opts.glide`: do not snap; ease from where the camera is now (the shot must give an `ease`). */
  cut(name, opts = {}) { if (!SHOTS[name]) throw new Error('no shot ' + name); this.name = name; this.t = 0; this.opts = opts; this.fresh = !opts.glide; this.cuts++; }
  /** Advance the camera. `ctx` = { ball: {x,y,z}, flip (+1/-1), srv (the server's end), m, pl }. */
  update(dt, ctx) {
    this.t += dt; this.flip = ctx.flip ?? 1;
    const s = SHOTS[this.name](ctx, this.t, this.opts), f = s.noFlip || s.fixed ? 1 : ctx.flip ?? 1;
    const p = new THREE.Vector3(s.pos[0] * f, s.pos[1], s.pos[2] * f), l = new THREE.Vector3(s.look[0] * f, s.look[1], s.look[2] * f);
    if (this.fresh || !s.ease || !(s.ease[0] + s.ease[1] + s.ease[2])) { this.pos.copy(p); this.look.copy(l); this.hfov = s.hfov; this.fresh = false; return this; }
    const k = (r) => 1 - Math.exp(-r * dt);
    this.pos.lerp(p, k(s.ease[0])); this.look.lerp(l, k(s.ease[1])); this.hfov += (s.hfov - this.hfov) * k(s.ease[2]);
    return this;
  }
  /** Put the result on a three.js camera (shake is added by the caller). */
  apply(camera, aspect) { camera.position.copy(this.pos); camera.lookAt(this.look); camera.fov = vfovFor(this.hfov, aspect); camera.aspect = aspect; camera.updateProjectionMatrix(); }
}

/** The side of the court the human (or the first player, when watching) defends: +1 or -1. */
export const humanEnd = (m) => (m.human >= 0 ? m.pl[m.human].end : m.pl[0].end);

/** Which shot the director should be on for the match's phase. Called once a frame; cuts only when the choice changes. */
/** The camera modes: 'broadcast' (still, high, both players), 'classic' (the earlier TV camera with the low serve shot), 'gameplay' (close behind you). */
export const CAMERAS = ['broadcast', 'gameplay', 'classic'];
export const CAMERA_LABEL = { broadcast: 'broadcast (still, high, both players)', gameplay: 'gameplay (close behind you)', classic: 'classic (the earlier TV camera)' };
/** The shot to cut to at the start of a point: the serve view of the chosen camera. */
export function serveShot(m, camera, aspect = 16 / 9) {
  if (camera === 'broadcast') return aspect < PORTRAIT ? 'broadcastServe' : 'broadcast';
  if (camera === 'gameplay') return m && m.human >= 0 && m.sBody === m.human ? 'serveHigh' : 'gameplay';
  return 'serve';
}
/** The shot for the rally of the chosen camera. */
export const playShot = (camera) => (camera === 'broadcast' ? 'broadcast' : camera === 'gameplay' ? 'gameplay' : 'tv');

/** Which shot the director should be on for the match's phase. Called once a frame; cuts only when the choice changes. */
export function chooseShot(d, m, st) {
  const gameplay = st.camera === 'gameplay', classic = st.camera === 'classic', main = playShot(st.camera);
  const want = (name, opts) => { if (d.name !== name) d.cut(name, opts ?? ((d.name === 'broadcast' && name === 'broadcastServe') || (d.name === 'broadcastServe' && name === 'broadcast') ? { glide: true } : undefined)); };
  if (st.cutscene || st.lock) return;                                         // a cutscene owns the camera
  switch (m.phase) {
    case 'ready': case 'toss': want(serveShot(m, st.camera, st.aspect)); break;
    case 'flight': {
      const serving = classic && m.ball.serve && m.ball.shots <= 1 && m.tFlight < 1.15;
      want(serving ? 'serve' : main); break;
    }
    case 'result': break;                                                       // main.js picks the reaction shot
    default: break;
  }
  void gameplay;
}
