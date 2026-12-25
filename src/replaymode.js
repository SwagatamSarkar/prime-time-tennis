// How fast a replay runs and where it starts (pure). Two modes: the last shot (a couple of seconds before the final swing) and the whole
// point (from the serve, as far back as the recorder holds). Slow motion is only around the final swing; the rest runs at real speed.

export const MODES = ['shot', 'point'];
export const SPEEDS = { half: 0.5, quarter: 0.25 };
export const LEAD = { shot: 2.6, point: 999 };         // seconds before the final swing the replay starts (999: from the start of the recording)
const SLOW_IN = 1.0, SLOW_OUT = 0.9;                   // slow from this long before the swing to this long after it

/** The playback rate at recording time `t` (`hitAt`: the time of the final swing, or null). */
export function rateAt(plan, t, hitAt) {
  if (hitAt === null || hitAt === undefined) return plan.slow;
  return t >= hitAt - SLOW_IN && t <= hitAt + SLOW_OUT ? plan.slow : 1;
}
/** Move a playback clock on by `dt` real seconds; never past `end`. */
export function advance(plan, t, dt, hitAt, end) { return Math.min(end, t + dt * rateAt(plan, t, hitAt)); }
export const planOf = (prefs) => ({ mode: prefs.mode, slow: SPEEDS[prefs.speed] ?? 0.5 });

/** How long the whole replay takes in real seconds (for the tests and for a sanity bound on long points). */
export function realDuration(plan, t0, end, hitAt, dt = 1 / 60) { let t = t0, s = 0; while (t < end - 1e-9 && s < 600) { t = advance(plan, t, dt, hitAt, end); s += dt; } return s; }

/** The camera for the replay at recording time `t`: the side view, then the high view after the swing, then straight down after the last bounce. */
export function shotFor(t, hitAt, lastBounceT) {
  if (lastBounceT >= 0 && t >= lastBounceT + 0.15 && (hitAt === null || lastBounceT > hitAt)) return 'replayTop';
  if (hitAt !== null && t > hitAt + 0.5) return 'replayHigh';
  return 'replaySide';
}

/** The stretch of court the side view must show at time `t`, as [zMin, zMax]: the ball, where it was last struck and where it is struck next. */
export function sideSpan(hits, t, ballZ) {
  let prev = null, next = null;
  for (const h of hits) { if (h.t <= t) prev = h; else { next = h; break; } }
  const zs = [ballZ, prev?.z, next?.z].filter(Number.isFinite).map((z) => Math.max(-17, Math.min(17, z)));
  return [Math.min(...zs), Math.max(...zs)];
}
/** The side camera for that span: how far along the court it looks, and a horizontal lens that holds the span with room for the players. */
export const SIDE = { x: -18, y: 12.5, look: 1, margin: 2.5, min: 40, max: 78 };
export function sideFrame([z0, z1]) {
  const mid = (z0 + z1) / 2, half = (z1 - z0) / 2 + SIDE.margin, dist = Math.hypot(SIDE.x, SIDE.y - SIDE.look);
  return { mid, hfov: Math.max(SIDE.min, Math.min(SIDE.max, 2 * Math.atan(half / dist) * 180 / Math.PI)) };
}
