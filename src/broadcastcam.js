// The Broadcast camera: one still, high camera behind the human's baseline that keeps both players, the net and both baselines in frame.
// Pure maths (no three.js). The position is fixed; for each screen shape the lens (field of view) and the downward tilt are solved so the
// "must see" box fits inside the safe frame. It never follows the ball, so the picture is calm and the ball's path is easy to read.
// Written for the human's end being +z; the director mirrors it when the players swap ends.
export const POS = [0, 12, 40];   // low enough that the far end shows the venue above the wall
// The box that must stay in frame: the court plus the room a player needs behind a baseline, and a racket reaching up for a smash.
export const SEE = { halfX: 6.4, nearZ: 15.2, farZ: -14.6, top: 2.6 };
// The tighter box for a serve on a tall (portrait) screen, where the width is what limits the frame: both players stand within 1.5 m of the centre mark at the
// toss, so the sides can come in. The lens eases back out to SEE once the ball is hit (src/director.js).
export const SEE_SERVE = { halfX: 3.4, nearZ: 14.2, farZ: -14.2, top: 3.2 };
/** Where the winner stands with the cup at the end of a match (x, y, z): stage.js places them there and director.js's `winner` shot looks at it. */
/** A screen this tall and narrow (width / height) gets the serve frame. */
export const PORTRAIT = 0.85;
// On such a screen the frame reaches down into the near stand, where the seats nearest the camera were large blocks behind the stick and shot buttons.
// Seats closer than this to the camera (metres) are not drawn while one of these shots is up.
export const NEAR_SEATS = 30;
export const nearSeatsHidden = (shot, aspect) => (aspect < PORTRAIT && ['broadcast', 'broadcastServe', 'replaySide'].includes(shot) ? NEAR_SEATS : 0);
// Safe margins as a fraction of the screen: top, bottom, each side (the score bug sits top-left, the shot buttons bottom-centre).
export const MARGIN = { top: 0.24, bottom: 0.1, side: 0.04 };   // the top quarter is for the view beyond the far end

function corners(see = SEE) {
  const { halfX: x, nearZ, farZ, top } = see, out = [];
  for (const sx of [-1, 1]) for (const z of [nearZ, farZ, 0]) for (const y of [0, top]) out.push([sx * x, y, z]);
  return out;
}
/** How much of a tall screen is kept clear under the court, for the stick and the shot buttons. */
export const TALL_BOTTOM = 0.16;
/** Solve the frame for a screen aspect (width / height): returns { pos, look, hfov, pitch } with hfov and pitch in degrees. */
export function broadcastFrame(aspect = 16 / 9, pos = POS, see = SEE) {
  const pts = corners(see), a = Math.max(0.3, aspect), tall = a < PORTRAIT;
  // a tall screen is limited by its width, so there is height to spare: the court sits low, above the buttons, and the venue fills the top
  const M = tall ? { ...MARGIN, bottom: TALL_BOTTOM } : MARGIN;
  let best = null; const fits = [];
  for (let deg = tall ? 15.1 : 8; deg <= 50; deg += 0.1) {
    const th = deg * Math.PI / 180, fwd = [0, -Math.sin(th), -Math.cos(th)], up = [0, Math.cos(th), -Math.sin(th)];
    let tyMin = Infinity, tyMax = -Infinity, txMax = 0, ok = true;
    for (const p of pts) {
      const r = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]], z = r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2];
      if (z <= 0.1) { ok = false; break; }
      const ty = (r[0] * up[0] + r[1] * up[1] + r[2] * up[2]) / z; tyMin = Math.min(tyMin, ty); tyMax = Math.max(tyMax, ty); txMax = Math.max(txMax, Math.abs(r[0]) / z);
    }
    if (!ok) continue;
    const T = Math.max(-tyMin / (1 - 2 * M.bottom), tyMax / (1 - 2 * M.top), txMax / (1 - 2 * M.side) / a);   // tan(vfov / 2) needed
    if (!best || T < best.T) best = { T, th };
    fits.push({ T, th });
  }
  // tall: the first (flattest) tilt that costs no more than a few per cent of size puts the court lowest
  if (tall) best = fits.find((f) => f.T <= best.T * 1.04);
  const th = best.th, d = 20;
  return { pos: [...pos], look: [pos[0], pos[1] - Math.sin(th) * d, pos[2] - Math.cos(th) * d], hfov: 2 * Math.atan(best.T * a) * 180 / Math.PI, pitch: th * 180 / Math.PI };
}
