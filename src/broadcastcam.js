// The Broadcast camera: one still, high camera behind the human's baseline, framed on the court: both players, the net and both baselines.
// Pure maths (no three.js). The position is fixed; for each screen shape the lens (field of view) and the downward tilt are solved so the
// "must see" box fits inside the safe frame. It never follows the ball, so the picture is calm and the ball's path is easy to read.
// Written for the human's end being +z; the director mirrors it when the players swap ends.
export const POS = [0, 17, 40];
// The box that must stay in frame: the doubles court and a little run-off. Players are within 13.8 m of the net 95% of the time and within
// 15 m 99.9% of the time (24 computer matches); the bottom margin covers most of the rest. The lens does not change during play.
export const SEE = { halfX: 5.6, nearZ: 13.6, farZ: -13.2, top: 2.0 };
/** A screen this tall and narrow (width / height) gets the serve frame. */
export const PORTRAIT = 0.85;
// On such a screen the frame reaches down into the near stand, where the seats nearest the camera were large blocks behind the stick and shot buttons.
// Seats closer than this to the camera (metres) are not drawn while one of these shots is up.
export const NEAR_SEATS = 30;
export const nearSeatsHidden = (shot, aspect) => (aspect < PORTRAIT && ['broadcast', 'replaySide'].includes(shot) ? NEAR_SEATS : 0);
// Safe margins as a fraction of the screen: top, bottom, each side (the score bug sits top-left, the shot buttons bottom-centre).
export const MARGIN = { top: 0.04, bottom: 0.08, side: 0.02 };

function corners(see = SEE) {
  const { halfX: x, nearZ, farZ, top } = see, out = [];
  for (const sx of [-1, 1]) for (const z of [nearZ, farZ, 0]) for (const y of [0, top]) out.push([sx * x, y, z]);
  return out;
}
/** Solve the frame for a screen aspect (width / height): returns { pos, look, hfov, pitch } with hfov and pitch in degrees. */
export function broadcastFrame(aspect = 16 / 9, pos = POS, see = SEE) {
  const pts = corners(see), a = Math.max(0.3, aspect), M = MARGIN;
  let best = null;
  for (let deg = 8; deg <= 50; deg += 0.1) {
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
  }
  const th = best.th, d = 20;
  return { pos: [...pos], look: [pos[0], pos[1] - Math.sin(th) * d, pos[2] - Math.cos(th) * d], hfov: 2 * Math.atan(best.T * a) * 180 / Math.PI, pitch: th * 180 / Math.PI };
}
