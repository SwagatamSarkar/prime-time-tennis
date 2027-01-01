// The Broadcast camera: one still TV camera behind the human's baseline, framed on the court: both players, the net and both baselines.
// Pure maths (no three.js). The position is fixed; for each screen shape the lens (field of view) and the downward tilt are solved so the
// "must see" box fits inside the safe frame. It never follows the ball, so the picture is calm and the ball's path is easy to read.
// Written for the human's end being +z; the director mirrors it when the players swap ends.
export const POS = [0, 10.5, 30.5];
// The box that must stay in frame: the doubles court and a little run-off. Players are within 13.8 m of the net 95% of the time and within
// 15 m 99.9% of the time (24 computer matches); the bottom margin covers most of the rest. The lens does not change during play.
export const SEE = { halfX: 5.6, nearZ: 13.6, farZ: -13.2, top: 2.0 };
// A singles match on a tall screen comes in at the sides, where the width is what holds the picture small: players within 4.82 m of the centre line
// 99.9% of the time in singles (6 computer matches). Doubles and wide screens keep SEE.
export const SEE_SINGLES_TALL = { ...SEE, halfX: 5.0, nearZ: 13.0 };
/** A screen this tall and narrow (width / height) gets the tall frame. */
export const PORTRAIT = 0.85;
// The tall frame: the camera swings a little up the same arc, the same distance away, and the picture is shifted down towards the thumb controls (a lens
// shift, so nothing changes size), which keeps the far stand, the scoreboard and the venue's name in view.
export const TALL_ELEVATION = 40;   // 36 left the court filling under half a phone's height with an empty apron under it; much higher tilts the camera past what reads as TV
const R = Math.hypot(POS[1], POS[2]), E = TALL_ELEVATION * Math.PI / 180;
export const TALL_POS = [0, R * Math.sin(E), R * Math.cos(E)];
/** Where the near edge of the must-see box sits on a tall screen, as a fraction of the height from the top: above the stick and shot buttons. */
export const TALL_FOOT = 0.72;   // any lower and the near court runs under the commentary card (tools/lib/cardcheck.cjs)
// in a lesson the card sits above the thumb controls, so the court's near edge stops higher up the screen
export const DRILL_TALL_FOOT = 0.63;
// On such a screen the frame reaches down into the near stand, where the seats nearest the camera were large blocks behind the stick and shot buttons.
// Seats closer than this to the camera (metres) are not drawn while one of these shots is up.
export const NEAR_SEATS = 30;
export const nearSeatsHidden = (shot, aspect) => (aspect < PORTRAIT && ['broadcast', 'replaySide'].includes(shot) ? NEAR_SEATS : 0);
// Safe margins as a fraction of the screen: top, bottom, each side (the score bug sits top-left, the shot buttons bottom-centre).
/** A wide screen keeps this much of the height above the far end for the stands and scoreboard. */
export const WIDE_TOP = 0.23;
export const MARGIN = { top: 0.04, bottom: 0.08, side: 0.02 };

function corners(see = SEE) {
  const { halfX: x, nearZ, farZ, top } = see, out = [];
  for (const sx of [-1, 1]) for (const z of [nearZ, farZ, 0]) for (const y of [0, top]) out.push([sx * x, y, z]);
  return out;
}
/** Solve the frame for a screen aspect (width / height): returns { pos, look, hfov, pitch, shift } with hfov and pitch in degrees, and shift the
 *  fraction of the screen's height the picture is moved down (tall screens only). */
export function broadcastFrame(aspect = 16 / 9, see = SEE) {
  const pts = corners(see), a = Math.max(0.3, aspect), M = MARGIN, tall = a < PORTRAIT, pos = tall ? TALL_POS : POS;
  let best = null;
  for (let deg = 8; deg <= (tall ? 47.9 : 50); deg += 0.1) {   // a tall screen tilts no further: the shift places the picture
    const th = deg * Math.PI / 180, fwd = [0, -Math.sin(th), -Math.cos(th)], up = [0, Math.cos(th), -Math.sin(th)];
    let tyMin = Infinity, tyMax = -Infinity, txMax = 0, ok = true;
    for (const p of pts) {
      const r = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]], z = r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2];
      if (z <= 0.1) { ok = false; break; }
      const ty = (r[0] * up[0] + r[1] * up[1] + r[2] * up[2]) / z; tyMin = Math.min(tyMin, ty); tyMax = Math.max(tyMax, ty); txMax = Math.max(txMax, Math.abs(r[0]) / z);
    }
    if (!ok) continue;
    // tan(vfov / 2) needed. A tall screen moves the picture afterwards, so only the box's height counts there, between the top margin and the controls
    const wide = txMax / (1 - 2 * M.side) / a, T = tall ? Math.max((tyMax - tyMin) / (2 * (TALL_FOOT - M.top)), wide) : Math.max(-tyMin / (1 - 2 * M.bottom), tyMax / (1 - 2 * WIDE_TOP), wide);
    if (!best || T < best.T) best = { T, th };
  }
  const th = best.th, d = 20;
  let shift = 0;
  if (tall) {
    const ry = -pos[1], rz = see.nearZ - pos[2], z = -ry * Math.sin(th) - rz * Math.cos(th), ty = (ry * Math.cos(th) - rz * Math.sin(th)) / z;
    shift = TALL_FOOT - (1 - ty / best.T) / 2;
  }
  return { shift, pos: [...pos], look: [pos[0], pos[1] - Math.sin(th) * d, pos[2] - Math.cos(th) * d], hfov: 2 * Math.atan(best.T * a) * 180 / Math.PI, pitch: th * 180 / Math.PI };
}
