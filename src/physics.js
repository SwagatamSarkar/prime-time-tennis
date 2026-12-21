// The ball. Pure, no three.js, no randomness (the same start gives the same flight). Gravity, air drag, the Magnus effect of spin,
// a bounce that depends on the surface (grip, springiness, the spin it carries in and out) and the net.
// Metres and seconds, y up. Spin is a vector in rad/s: topspin on a ball travelling along (dx, dz) is w * (dz, 0, -dx).
import { COURT, BALL_R, netHeight } from './courts.js';

export const STEP = 1 / 120;
export const G = 9.81;
const KD = 0.0198;          // drag: a = -KD |v| v (a tennis ball at 60 m/s loses about a third of its speed over a court length)
const KM = 0.00105;         // Magnus: a = KM (w x v)
const SPIN_DECAY = 0.10;    // per second
const RPM = Math.PI / 30;   // rpm -> rad/s

export const rpm = (r) => r * RPM;
export const newBall = (x = 0, y = 1, z = 0, vx = 0, vy = 0, vz = 0, wx = 0, wy = 0, wz = 0) => ({ x, y, z, vx, vy, vz, wx, wy, wz, rest: false });
export const speedOf = (b) => Math.hypot(b.vx, b.vy, b.vz);
export const cloneBall = (b) => ({ ...b });

/** Spin vector for `topRpm` of topspin (negative = backspin) and `sideRpm` of sidespin, for a ball travelling toward the unit vector (ux, uz). */
export function spinFor(topRpm, sideRpm, ux, uz) {
  const w = topRpm * RPM;
  return [w * uz, sideRpm * RPM, -w * ux];
}

/** Advance the ball by `dt` in the air or on the ground. Returns a list of events: { type: 'bounce' | 'net' | 'cord', x, z, ... } (usually empty). */
export function stepBall(b, surf, dt = STEP, out = []) {
  out.length = 0;
  if (b.rest) return out;
  const sp = Math.hypot(b.vx, b.vy, b.vz);
  const ax = -KD * sp * b.vx + KM * (b.wy * b.vz - b.wz * b.vy);
  const ay = -G - KD * sp * b.vy + KM * (b.wz * b.vx - b.wx * b.vz);
  const az = -KD * sp * b.vz + KM * (b.wx * b.vy - b.wy * b.vx);
  const z0 = b.z, x0 = b.x, y0 = b.y;
  b.vx += ax * dt; b.vy += ay * dt; b.vz += az * dt;
  b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
  const k = 1 - SPIN_DECAY * dt; b.wx *= k; b.wy *= k; b.wz *= k;

  // the net: the ball crossed the plane z = 0 this step
  if ((z0 > 0 && b.z <= 0) || (z0 < 0 && b.z >= 0)) {
    const f = Math.abs(z0) / (Math.abs(z0) + Math.abs(b.z) || 1), xc = x0 + (b.x - x0) * f, yc = y0 + (b.y - y0) * f, h = netHeight(xc);
    if (Math.abs(xc) < 6.45 && yc < h + BALL_R) {
      if (yc >= h - 0.3 * BALL_R) {                        // it clipped the tape: slower, a little lift, still going over
        b.vz *= 0.55; b.vx *= 0.7; b.vy = Math.max(b.vy, 0) * 0.3 + 1.3;
        out.push({ type: 'cord', x: xc, y: yc, z: 0 });
      } else {                                              // into the net: it drops back
        b.z = z0 > 0 ? 0.04 : -0.04; b.vz = -b.vz * 0.12; b.vx *= 0.3; b.vy = Math.min(b.vy, 0) * 0.2; b.x = xc; b.y = Math.max(yc, BALL_R);
        out.push({ type: 'net', x: xc, y: yc, z: 0 });
      }
    }
  }

  // the ground
  if (b.y <= BALL_R && b.vy < 0) {
    const vyIn = -b.vy;
    if (vyIn < 0.6) {                                       // too slow to bounce: it rolls
      b.y = BALL_R; b.vy = 0; b.rest = Math.hypot(b.vx, b.vz) < 0.15;
      const r = Math.max(0, 1 - 1.4 * dt); b.vx *= r; b.vz *= r; b.wx *= 0.9; b.wz *= 0.9;
    } else {
      const e = surf.e, ux = b.vx + BALL_R * b.wz, uz = b.vz - BALL_R * b.wx, us = Math.hypot(ux, uz);
      const Jt = Math.min(surf.mu * (1 + e) * vyIn, us / 2.5);
      const dvx = us > 1e-6 ? -Jt * ux / us : 0, dvz = us > 1e-6 ? -Jt * uz / us : 0;
      const vxIn = b.vx, vzIn = b.vz;
      b.vx += dvx; b.vz += dvz; b.vy = e * vyIn; b.y = BALL_R;
      b.wx += (1.5 / BALL_R) * (-dvz); b.wz += (1.5 / BALL_R) * dvx; b.wy *= 0.6;
      out.push({ type: 'bounce', x: b.x, z: b.z, vyIn, vxIn, vzIn });
    }
  }
  return out;
}

/** The ball's path from now on, sampled every `every` steps up to `tMax` seconds: arrays x, y, z, plus bounce times. Pure: the ball itself is not touched. */
export function predictPath(ball, surf, { tMax = 4, every = 2 } = {}) {
  const b = cloneBall(ball), n = Math.ceil(tMax / STEP), xs = [], ys = [], zs = [], bounces = [], ev = [];
  xs.push(b.x); ys.push(b.y); zs.push(b.z);
  for (let i = 1; i <= n; i++) {
    stepBall(b, surf, STEP, ev);
    for (const e of ev) if (e.type === 'bounce') bounces.push({ t: i * STEP, x: e.x, z: e.z });
    if (i % every === 0) { xs.push(b.x); ys.push(b.y); zs.push(b.z); }
  }
  return { dt: STEP * every, xs, ys, zs, bounces };
}
export function pathAt(path, t) {
  const f = Math.max(0, t) / path.dt, i = Math.min(path.xs.length - 2, Math.floor(f)), u = Math.min(1, f - i);
  if (i < 0) return [path.xs[0], path.ys[0], path.zs[0]];
  return [path.xs[i] + (path.xs[i + 1] - path.xs[i]) * u, path.ys[i] + (path.ys[i + 1] - path.ys[i]) * u, path.zs[i] + (path.zs[i + 1] - path.zs[i]) * u];
}

// ---------------------------------------------------------------- the solver: what hit lands where
const _free = { type: 'free' };
function flyTo(p0, v, w, dist, ux, uz) {
  // fly without bouncing until the ball comes down; report how far it went along (ux, uz) and how high it crossed the net
  const b = newBall(p0.x, p0.y, p0.z, v[0], v[1], v[2], w[0], w[1], w[2]);
  let clearance = null, t = 0;
  const ground = { e: 0, mu: 0 };
  for (let i = 0; i < 600; i++) {
    const z0 = b.z;
    // inline of stepBall without the net or the ground (cheaper): the solver only needs the arc
    const sp = Math.hypot(b.vx, b.vy, b.vz);
    const ax = -KD * sp * b.vx + KM * (b.wy * b.vz - b.wz * b.vy);
    const ay = -G - KD * sp * b.vy + KM * (b.wz * b.vx - b.wx * b.vz);
    const az = -KD * sp * b.vz + KM * (b.wx * b.vy - b.wy * b.vx);
    const x0 = b.x, y0 = b.y;
    b.vx += ax * STEP; b.vy += ay * STEP; b.vz += az * STEP; b.x += b.vx * STEP; b.y += b.vy * STEP; b.z += b.vz * STEP;
    const k = 1 - SPIN_DECAY * STEP; b.wx *= k; b.wy *= k; b.wz *= k; t += STEP;
    if (clearance === null && ((z0 > 0 && b.z <= 0) || (z0 < 0 && b.z >= 0))) {
      const f = Math.abs(z0) / (Math.abs(z0) + Math.abs(b.z) || 1), xc = x0 + (b.x - x0) * f, yc = y0 + (b.y - y0) * f;
      clearance = yc - netHeight(xc);
    }
    if (b.y <= BALL_R && b.vy < 0) return { d: (b.x - p0.x) * ux + (b.z - p0.z) * uz, clearance: clearance === null ? 9 : clearance, t, x: b.x, z: b.z };
  }
  void dist; void ground; void _free;
  return { d: 99, clearance: clearance === null ? 9 : clearance, t, x: b.x, z: b.z };
}

/**
 * Find a launch that lands the ball on (tx, tz). The flattest arc that clears the net by at least `margin` metres is taken
 * (a flat drive has a small margin, a topspin drive a big one, a lob is told to start steep). `from`: { x, y, z }.
 * Returns { vx, vy, vz, wx, wy, wz, speed, theta, clearance, t } (theta in degrees above the horizontal), or null when nothing reaches.
 */
export function solveShot(from, to, { topRpm = 0, sideRpm = 0, margin = 0.3, thetaMin = -12, thetaMax = 58, sMin = 5, sMax = 78 } = {}) {
  const dx = to.x - from.x, dz = to.z - from.z, dist = Math.hypot(dx, dz) || 1e-6, ux = dx / dist, uz = dz / dist;
  const w = spinFor(topRpm, sideRpm, ux, uz);
  let best = null;
  for (let th = thetaMin; th <= thetaMax; th += 2) {
    const r = th * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    const at = (sp) => flyTo(from, [sp * c * ux, sp * s, sp * c * uz], w, dist, ux, uz);
    let lo = sMin, hi = sMax;
    if (at(hi).d < dist) continue;                         // cannot reach even at full speed
    if (at(lo).d > dist) { if (th > 0) break; else continue; }   // too far even at the slowest: a higher angle only goes further
    for (let i = 0; i < 12; i++) { const mid = (lo + hi) / 2; if (at(mid).d < dist) lo = mid; else hi = mid; }
    const sp = (lo + hi) / 2, r2 = at(sp);
    best = { vx: sp * c * ux, vy: sp * s, vz: sp * c * uz, wx: w[0], wy: w[1], wz: w[2], speed: sp, theta: th, clearance: r2.clearance, t: r2.t };
    if (r2.clearance >= margin) return best;
  }
  return best;
}

/** Where on the ground a shot (a solved launch) would come down if nothing disturbed it. */
export function landingOf(from, shot) {
  const r = flyTo(from, [shot.vx, shot.vy, shot.vz], [shot.wx, shot.wy, shot.wz], 0, 1, 0);
  return { x: r.x, z: r.z, t: r.t, clearance: r.clearance };
}

// ---------------------------------------------------------------- the court: in, out, which side
/** Is a ball landing at (x, z) inside the singles court? A ball touching a line is in. */
export function inSingles(x, z) { return Math.abs(x) <= COURT.halfW + BALL_R && Math.abs(z) <= COURT.halfL + BALL_R; }
/** The service box for a serve from the +z side (`side` 'deuce' | 'ad') or the -z side; returns true when (x, z) lands in the box the serve must reach. */
export function inServiceBox(x, z, serverSide, court) {
  const zOk = serverSide > 0 ? (z <= BALL_R && z >= -(COURT.serviceZ + BALL_R)) : (z >= -BALL_R && z <= COURT.serviceZ + BALL_R);
  // from the +z end, the deuce court serves to the receiver's deuce side, which is the diagonal: server at x > 0 serves to x < 0
  const xOk = (serverSide > 0 ? (court === 'deuce' ? x <= BALL_R && x >= -(COURT.halfW + BALL_R) : x >= -BALL_R && x <= COURT.halfW + BALL_R)
                              : (court === 'deuce' ? x >= -BALL_R && x <= COURT.halfW + BALL_R : x <= BALL_R && x >= -(COURT.halfW + BALL_R)));
  return zOk && xOk;
}
/** Distance from (x, z) to the nearest court line it could be touching (singles lines, baselines, service line, centre line), in metres. */
export function lineDistance(x, z, side = COURT.halfW) {
  const ax = Math.abs(x), az = Math.abs(z);
  let d = Math.min(Math.abs(ax - side), Math.abs(az - COURT.halfL));
  if (ax <= COURT.halfW) d = Math.min(d, Math.abs(az - COURT.serviceZ));
  if (az <= COURT.serviceZ) d = Math.min(d, ax);
  return d;
}
