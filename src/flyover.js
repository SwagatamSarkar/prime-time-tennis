// The venue flyover before a match, pure (no three.js, no DOM). A drone shot past the stadium at the city, then over the near rim and
// down into the exact Broadcast frame, so play starts with no jump. After cricket's `camera/flyover.js`: a path is a function of time that
// returns { pos, look, hfov, shift }. It stays outside or above everything solid (test/flyover.test.js walks it past the stands and the roof).
import { broadcastFrame, PORTRAIT } from './broadcastcam.js';
import { venuePlan } from './venueplan.js';

export const FLY_SECONDS = 5.4;
/** With the roof shut the camera cannot come in from above: the city shot holds, then the picture cuts to the court. */
export const FLY_SHUT_SECONDS = 3.6;
export const flySeconds = (shut) => (shut ? FLY_SHUT_SECONDS : FLY_SECONDS);
/** Wide enough for the stadium and the landmark together; a tall phone gets a narrower lens or its picture would be nearly all sky. */
export const flyLens = (aspect) => (aspect < PORTRAIT ? 40 : aspect < 1.3 ? 52 : 60);

// time (s) and position of the drone: the last is replaced by the Broadcast position for the screen's shape
const KEYS = [[0, [-58, 60, 150]], [2.5, [-30, 60, 106]], [3.6, [-6, 62, 66]], [4.5, [0, 35, 36]], [FLY_SECONDS, null]];
const TURN = [2.1, 4.5];                                      // when the camera turns from the city to the court

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smooth = (a, b, t) => { const u = clamp01((t - a) / (b - a)); return u * u * (3 - 2 * u); };
const mix = (a, b, u) => a + (b - a) * u;

/** A smooth curve through the keys (cubic Hermite on uneven times) that arrives with no speed. */
function along(keys, t) {
  if (t <= keys[0][0]) return [...keys[0][1]];
  const n = keys.length; if (t >= keys[n - 1][0]) return [...keys[n - 1][1]];
  let i = 0; while (t > keys[i + 1][0]) i++;
  const [t0, p0] = keys[i], [t1, p1] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, u2 = u * u, u3 = u2 * u;
  const slope = (j, k) => (j === n - 1 ? 0 : j === 0 ? (keys[1][1][k] - keys[0][1][k]) / (keys[1][0] - keys[0][0]) : (keys[j + 1][1][k] - keys[j - 1][1][k]) / (keys[j + 1][0] - keys[j - 1][0]));
  return [0, 1, 2].map((k) => (2 * u3 - 3 * u2 + 1) * p0[k] + (u3 - 2 * u2 + u) * h * slope(i, k) + (3 * u2 - 2 * u3) * p1[k] + (u3 - u2) * h * slope(i + 1, k));
}
const yawPitch = (from, to) => { const x = to[0] - from[0], y = to[1] - from[1], z = to[2] - from[2]; return [Math.atan2(x, -z), Math.atan2(y, Math.hypot(x, z))]; };

/** The point the drone looks at: between the stadium and the city's landmark, low enough to hold both. */
export function flyTarget(venueId) {
  const p = venuePlan(venueId), a = p ? p.aim : 0, y = p ? p.aimY : 40;
  return [Math.sin(a) * 200, y, -Math.cos(a) * 200];
}

/** The camera `t` seconds in. `shut`: the roof is closed, so it never comes down. */
export function flyoverCamera(t, { venueId, aspect = 16 / 9, shut = false } = {}) {
  const end = broadcastFrame(aspect), lens = flyLens(aspect), keys = KEYS.map(([s, p]) => [s, p || end.pos]);
  const tt = shut ? Math.min(t, FLY_SHUT_SECONDS) * 0.7 : t;  // the shut version drifts along the same first stretch, slower
  if (!shut && t >= FLY_SECONDS) return { pos: [...end.pos], look: [...end.look], hfov: end.hfov, shift: end.shift };
  const pos = along(keys, tt), city = yawPitch(pos, flyTarget(venueId)), rest = yawPitch(end.pos, end.look), down = shut ? 0 : smooth(TURN[0], TURN[1], t), late = shut ? 0 : smooth(3.4, FLY_SECONDS, t);
  // half way down it looks at the court itself, or the turn would sweep over the stands
  const court = yawPitch(pos, [0, 0, -2]), via = [mix(court[0], rest[0], late), mix(court[1], rest[1], late)];
  const yaw = mix(city[0], via[0], down), pitch = mix(city[1], via[1], down), c = Math.cos(pitch) * 20;
  return { pos, look: [pos[0] + Math.sin(yaw) * c, pos[1] + Math.sin(pitch) * 20, pos[2] - Math.cos(yaw) * c], hfov: mix(lens, end.hfov, late), shift: end.shift * late };
}

/**
 * Does this match open with the flyover? With the setting on, not under reduced motion, not behind the title screen,
 * and not in the check tools (`?cuts=off`).
 */
export const wantsFlyover = ({ venueId, setting = 'on', reduced = false, splash = false, cuts = true }) => !!venuePlan(venueId) && setting !== 'off' && !reduced && !splash && cuts;

/** The still Broadcast camera sees only the court and the stands (tools/sceneryhidden.cjs compares the pictures), so the scenery round the venue is not drawn under it. */
export const sceneryHidden = (shot) => shot === 'broadcast';

/**
 * The picture behind the title screen and the menus: the same drone, in no hurry, swinging a few degrees either way with the stadium low in the frame and
 * the city above it. `still` (reduced motion) holds it.
 */
export function cityCamera(t, { venueId, aspect = 16 / 9, still = false } = {}) {
  const a = -0.37 + (still ? 0 : 0.2 * Math.sin(t * 0.07)), r = 158 - (still ? 0 : 8 * Math.sin(t * 0.05)), tall = aspect < PORTRAIT, to = flyTarget(venueId);
  return { pos: [Math.sin(a) * r, tall ? 66 : 56, Math.cos(a) * r], look: [to[0], to[1] - (tall ? 14 : 4), to[2]], hfov: tall ? 44 : aspect > 1.9 ? 66 : 60 };
}
