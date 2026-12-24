// The splash's camera: a slow flight round the venue, pure maths (no three.js, no DOM) so a test can walk it.
// It goes out and back along one path (a ping-pong), so it never stops and never cuts while the page waits for a tap.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (u) => { const k = clamp(u, 0, 1); return k * k * (3 - 2 * k); };
const lerp = (a, b, t) => a + (b - a) * t;

/** Seconds for one way along the path, and how much slower the flight is under reduced motion. */
export const SPLASH_LEG = 16, SPLASH_CALM = 0.35;

/** Where along the path (0 start, 1 end) the camera is `t` seconds in. */
export function splashU(t, reduce = false) {
  const leg = SPLASH_LEG / (reduce ? SPLASH_CALM : 1), p = (((t / leg) % 2) + 2) % 2;   // 0..2: out, then back
  return ease(p < 1 ? p : 2 - p);
}

/** The camera at `t` seconds: from high and outside, in over the stands (the way the match opener's fly-over goes) and down to a view of the court. `aspect` below 1 widens the lens. */
export function splashPose(t, { reduce = false, aspect = 16 / 9 } = {}) {
  const u = splashU(t, reduce), v = ease(clamp((u - 0.05) / 0.95, 0, 1));
  const tall = aspect < 1 ? 1 - aspect : 0, widen = 1 + tall * 0.55;   // upright phone: a wider lens, and the view tilted up so the venue sits below the title
  return {
    pos: [lerp(-95, -10, v), lerp(72, 9.5, u), lerp(140, 31, v)],
    look: [lerp(0, 0, u), lerp(14, 0.9, u) + tall * 22 * (1 - u * 0.6), lerp(-24, -4, u)],
    hfov: lerp(50, 38, u) * widen,
    noFlip: true,
  };
}
