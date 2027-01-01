// The Broadcast camera: the must-see box (both players with room behind the baselines, the net, a racket reaching up) fits the safe frame at
// every screen shape, from a tall phone to an ultra-wide desktop, and the lens never goes silly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { broadcastFrame, SEE, MARGIN, POS, TALL_POS, TALL_FOOT, PORTRAIT } from '../src/broadcastcam.js';

// project a world point with the solved frame (independent of the solver's own maths): returns [x, y] in -1..1 screen units, or null behind the camera
function project(f, aspect, p) {
  const fwd = [f.look[0] - f.pos[0], f.look[1] - f.pos[1], f.look[2] - f.pos[2]], l = Math.hypot(...fwd); fwd.forEach((v, i) => { fwd[i] = v / l; });
  const h = Math.hypot(fwd[1], fwd[2]), up = [0, -fwd[2] / h, fwd[1] / h];   // yaw is 0: right is +x, up lies in the plane of forward and y
  const r = [p[0] - f.pos[0], p[1] - f.pos[1], p[2] - f.pos[2]], z = r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2];
  if (z <= 0) return null;
  const T = Math.tan(f.hfov * Math.PI / 360) / aspect;   // tan of half the vertical field of view
  return [r[0] / z / (T * aspect), (r[1] * up[1] + r[2] * up[2]) / z / T - 2 * f.shift];
}

test('the must-see box fits the safe frame at every screen shape', () => {
  for (const aspect of [0.46, 0.56, 0.75, 1, 1.33, 1.6, 1.78, 2.16, 2.4]) {
    const f = broadcastFrame(aspect);
    for (const sx of [-1, 1]) for (const z of [SEE.nearZ, SEE.farZ, 0]) for (const y of [0, SEE.top]) {
      const s = project(f, aspect, [sx * SEE.halfX, y, z]);
      assert.ok(s, `aspect ${aspect}: point behind the camera`);
      const tol = 0.02;
      assert.ok(Math.abs(s[0]) <= 1 - 2 * MARGIN.side + tol, `aspect ${aspect}: x ${s[0].toFixed(2)} outside the side margin`);
      assert.ok(s[1] <= 1 - 2 * MARGIN.top + tol && s[1] >= -(1 - 2 * MARGIN.bottom) - tol, `aspect ${aspect}: y ${s[1].toFixed(2)} outside the top and bottom margins`);
      // a tall screen keeps everything above the thumb controls
      if (aspect < PORTRAIT) assert.ok((1 - s[1]) / 2 <= TALL_FOOT + 0.01, `aspect ${aspect}: ${((1 - s[1]) / 2).toFixed(2)} of the way down, into the controls`);
    }
  }
});

test('the lens stays sane and the camera is still', () => {
  for (const aspect of [0.46, 1, 1.78, 2.4]) { const f = broadcastFrame(aspect); assert.ok(f.hfov > 10 && f.hfov < 75, `hfov ${f.hfov} at ${aspect}`); assert.ok(f.pitch > 15 && f.pitch < (aspect < PORTRAIT ? 48 : 45), `pitch ${f.pitch} at ${aspect}`); }
  const a = broadcastFrame(1.78), b = broadcastFrame(1.78); assert.deepEqual(a, b);
  assert.deepEqual(broadcastFrame(1).pos, broadcastFrame(2.2).pos, 'one place for every wide screen; only the lens changes');
  assert.deepEqual(broadcastFrame(0.46).pos, broadcastFrame(0.8).pos, 'and one for every tall screen');
  assert.equal(broadcastFrame(16 / 9).shift, 0, 'only a tall screen shifts the picture');
});

test('a tall screen looks from higher up the same arc, at the same distance, and uses more of its height', () => {
  assert.ok(Math.abs(Math.hypot(...TALL_POS) - Math.hypot(...POS)) < 1e-9);
  assert.ok(Math.abs(Math.atan2(TALL_POS[1], TALL_POS[2]) * 180 / Math.PI - 40) < 1e-9);
  const aspect = 390 / 844, f = broadcastFrame(aspect), at = (z) => (1 - project(f, aspect, [0, 0, z])[1]) / 2;
  assert.ok(at(11.885) - at(-11.885) > 0.39, `the court fills ${(at(11.885) - at(-11.885)).toFixed(2)} of the height`);
});

// Slice follow-up: on a tall phone the serve frame comes in at the sides so the far player is not a speck (Sego, Dec 24, 2026: "could not see opponent in portrait mode")
import { serveShot, SHOTS } from '../src/director.js';

test('in a lesson on a tall phone the court sits higher, clear of the card, with the far player still on screen', () => {
  const aspect = 393 / 750, f = SHOTS.broadcast({ aspect, m: { drill: 'tutorial', pl: [1, 2] } }), y = (h, z) => (1 - project(f, aspect, [0, h, z])[1]) / 2;
  assert.ok(f.shift < SHOTS.broadcast({ aspect, m: {} }).shift);
  assert.ok(y(1.9, -12.4) > 0, 'the far player’s head is on the screen');
  assert.ok(y(0, 11.885) < 0.59, 'the near baseline is above the lesson card');
  assert.equal(SHOTS.broadcast({ aspect: 16 / 9, m: { drill: 'tutorial', pl: [1, 2] } }).shift, 0);
});

test('the serve and the rally share one frame: the lens never zooms during a point', () => {
  for (const aspect of [0.46, PORTRAIT + 0.01, 16 / 9]) assert.equal(serveShot(null, 'broadcast', aspect), 'broadcast');
  assert.ok(!SHOTS.broadcastServe);
});

// Review, Dec 24, 2026: on a tall phone, two large near-stand figures sat behind the stick and buttons
import { nearSeatsHidden, NEAR_SEATS } from '../src/broadcastcam.js';
test('a tall screen drops the seats nearest the play camera, and only then', () => {
  for (const shot of ['broadcast', 'replaySide']) assert.equal(nearSeatsHidden(shot, 0.46), NEAR_SEATS, shot);
  assert.equal(nearSeatsHidden('broadcast', 16 / 9), 0); assert.equal(nearSeatsHidden('tv', 0.46), 0); assert.equal(nearSeatsHidden('free', 0.46), 0);
  const d = (x, y, z) => Math.hypot(x - TALL_POS[0], y - TALL_POS[1], z - TALL_POS[2]);
  assert.ok(d(0, 1.3, 21.7) < NEAR_SEATS, 'the front row behind the near baseline is hidden');
  assert.ok(d(0, 1.3, -21.7) > NEAR_SEATS && d(12.5, 1.3, 0) > NEAR_SEATS, 'the far end and the side stands level with the net stay');
});

test('a singles match on a tall screen is framed closer than doubles, and a wide screen is the same for both', () => {
  const m = (n) => ({ pl: Array(n).fill({}) });
  const one = SHOTS.broadcast({ aspect: 0.52, m: m(2) }), two = SHOTS.broadcast({ aspect: 0.52, m: m(4) });
  assert.ok(one.hfov < two.hfov - 1, `singles ${one.hfov.toFixed(1)}, doubles ${two.hfov.toFixed(1)}`);
  assert.deepEqual(SHOTS.broadcast({ aspect: 16 / 9, m: m(2) }), SHOTS.broadcast({ aspect: 16 / 9, m: m(4) }));
});
