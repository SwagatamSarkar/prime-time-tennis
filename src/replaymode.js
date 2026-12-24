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
