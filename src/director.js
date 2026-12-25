// The TV director: which camera, where, how wide, when to cut. A real tennis broadcast cuts between fixed positions, so each shot here is a
// named position with its own lens; a cut snaps to the new shot, and inside a shot the camera only eases after the ball.
// Shots are described by a position, a look-at point and a *horizontal* field of view (the vertical one follows the screen shape).
// Positions are written for the human's end of the court being +z; the director mirrors them (x,z -> -x,-z) when the players have swapped ends.
import * as THREE from 'three';
import { COURT } from './courts.js';
import { broadcastFrame, SEE_SERVE, PORTRAIT, WINNER_SPOT } from './broadcastcam.js';
import { splashPose } from './splash.js';
import { SIDE, sideFrame } from './replaymode.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const vfovFor = (hfovDeg, aspect) => 2 * Math.atan(Math.tan(hfovDeg * Math.PI / 360) / Math.max(0.3, aspect)) * 180 / Math.PI;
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
  // CLASSIC: the earlier broadcast camera, high behind one baseline and easing after the ball, with the low serve shot
  tv: (c) => ({ pos: [c.ball.x * 0.1, 17, 40], look: [c.ball.x * 0.28, 0.2, 0 + c.ball.z * 0.03], hfov: 33, ease: [2.2, 3.5, 1.5] }),
  // a gameplay camera: closer and lower behind the human, easier to judge the ball
  gameplay: (c) => ({ pos: [c.ball.x * 0.18, 10.5, 30.5], look: [c.ball.x * 0.3, 0, 0 + c.ball.z * 0.04], hfov: 46, ease: [2.6, 4, 1.5] }),
  // low over the server's shoulder, the shot for the toss and the serve
  serve: (c) => { const e = c.srv, s = c.pl[c.m.sBody ?? c.m.server]; return { pos: [s.x * 0.8, 3.6, s.z + e * 6.5], look: [-s.x * 0.2, 0, s.z - e * 5.5], hfov: 46, fixed: true }; },
  // the same, but a touch higher and wider for the human's own serve
  serveHigh: (c) => { const e = c.srv; return { pos: [0, 5.2, e * (hL + 11)], look: [0, 0.6, -e * 6], hfov: 38, fixed: true }; },
  // a line-call review: from high behind the end the ball landed at, looking at the mark. The close look itself is the drawn mark (broadcast.js),
  // so this stays far enough back that no player is taller than the in-play cap.
  challengeCam: (c, t, o) => { const b = o.at || [c.ball.x, c.ball.z]; return { pos: [b[0] * 0.4, 25, (b[1] >= 0 ? 1 : -1) * 36], look: [b[0], 0.3, b[1]], hfov: 30, noFlip: true }; },
  // the opening aerial: the stadium from steeply above, filling the frame with little of what lies beyond, drifting slowly (still with `o.reduce`).
  // A shut roof (`o.roof`) is seen from under it. The lens follows the screen's shape so the bowl's depth fits a wide phone too.
  aerial: (c, t, o) => {
    const a = 0.5 + (o.reduce ? 0 : t * 0.05), r = o.roof ? 38 : 66, h = o.roof ? 33 : 114;
    const wide = (c.aspect || 16 / 9) >= 1, lens = 2 * Math.atan(Math.tan((o.roof ? 27 : 24) * Math.PI / 180) * (c.aspect || 16 / 9)) * 180 / Math.PI;
    const d = wide ? (o.roof ? 8 : 15) : 6;                       // aim nearer than the net, so the bowl sits above the title card
    return { pos: [Math.sin(a) * r, h, Math.cos(a) * r], look: [Math.sin(a) * d, 0, Math.cos(a) * d], hfov: Math.max(o.roof ? 55 : 46, Math.min(o.roof ? 86 : 90, lens)), noFlip: true };
  },
  // the winner with the cup, at mid-distance, facing the camera (stage.js places them). With `o.card` the frame makes room for the result card:
  // the winner moves to the left of a wide screen, or to the top of a tall one.
  winner: (c, t, o) => {
    const tall = (c.aspect || 16 / 9) < PORTRAIT, [x, , z] = WINNER_SPOT;
    return { pos: tall ? [x, 7.5, z + 17] : [x, 10.5, z + 26], look: [x + (o.card && !tall ? 3.2 : 0), 1 - (o.card && tall ? 3.6 : 0), z], hfov: 28, noFlip: true, ease: [3, 3, 2] };
  },
  // no shot of the game: the check tools (tools/closeshots.cjs, tools/venueshots.cjs) place the camera themselves
  free: (c, t, o) => (o.pos ? { pos: o.pos, look: o.look, hfov: o.hfov, noFlip: true } : SHOTS.broadcast(c)),
  // the menu's backdrop: an establishing sweep over the court
  orbit: (c, t) => { const a = -0.55 + t * 0.07; return { pos: [Math.sin(a) * 48, 27, Math.cos(a) * 48], look: [0, 1, 0], hfov: 55, noFlip: true }; },
  // the splash: a slow flight round the venue (ping-pong, so it never stops); `o.reduce` slows it, `o.aspect` widens it for a phone held upright
  splash: (c, t, o) => splashPose(t, { reduce: !!o.reduce, aspect: o.aspect }),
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
