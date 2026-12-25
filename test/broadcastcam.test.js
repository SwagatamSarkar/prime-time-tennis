// The Broadcast camera: the must-see box (both players with room behind the baselines, the net, a racket reaching up) fits the safe frame at
// every screen shape, from a tall phone to an ultra-wide desktop, and the lens never goes silly.
import test from 'node:test';
import assert from 'node:assert/strict';
import { broadcastFrame, SEE, MARGIN } from '../src/broadcastcam.js';

// project a world point with the solved frame (independent of the solver's own maths): returns [x, y] in -1..1 screen units, or null behind the camera
function project(f, aspect, p) {
  const fwd = [f.look[0] - f.pos[0], f.look[1] - f.pos[1], f.look[2] - f.pos[2]], l = Math.hypot(...fwd); fwd.forEach((v, i) => { fwd[i] = v / l; });
  const h = Math.hypot(fwd[1], fwd[2]), up = [0, -fwd[2] / h, fwd[1] / h];   // yaw is 0: right is +x, up lies in the plane of forward and y
  const r = [p[0] - f.pos[0], p[1] - f.pos[1], p[2] - f.pos[2]], z = r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2];
  if (z <= 0) return null;
  const T = Math.tan(f.hfov * Math.PI / 360) / aspect;   // tan of half the vertical field of view
  return [r[0] / z / (T * aspect), (r[1] * up[1] + r[2] * up[2]) / z / T];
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
    }
  }
});

test('the lens stays sane and the camera is still', () => {
  for (const aspect of [0.46, 1, 1.78, 2.4]) { const f = broadcastFrame(aspect); assert.ok(f.hfov > 10 && f.hfov < 75, `hfov ${f.hfov} at ${aspect}`); assert.ok(f.pitch > 15 && f.pitch < 45); }
  const a = broadcastFrame(1.78), b = broadcastFrame(1.78); assert.deepEqual(a, b);
  assert.deepEqual(broadcastFrame(0.5).pos, broadcastFrame(2.2).pos, 'the camera stands in the same place for every screen; only the lens changes');
});

// Slice follow-up: on a tall phone the serve frame comes in at the sides so the far player is not a speck (Sego, Dec 24, 2026: "could not see opponent in portrait mode")
import { SEE_SERVE, PORTRAIT } from '../src/broadcastcam.js';
import { serveShot, Director, SHOTS, chooseShot } from '../src/director.js';
test('the serve frame on a portrait screen fits its box and shows the far player larger', () => {
  const height = (f, aspect, z) => { const a = project(f, aspect, [0, 0, z]), b = project(f, aspect, [0, 1.9, z]); return (b[1] - a[1]) / 2; };   // share of the screen height
  for (const aspect of [0.46, 0.56, 0.75]) {
    const wide = broadcastFrame(aspect), tight = broadcastFrame(aspect, undefined, SEE_SERVE);
    for (const sx of [-1, 1]) for (const z of [SEE_SERVE.nearZ, SEE_SERVE.farZ, 0]) for (const y of [0, SEE_SERVE.top]) {
      const s = project(tight, aspect, [sx * SEE_SERVE.halfX, y, z]);
      assert.ok(Math.abs(s[0]) <= 1 - 2 * MARGIN.side + 0.02 && s[1] <= 1 - 2 * MARGIN.top + 0.02 && s[1] >= -(1 - 2 * MARGIN.bottom) - 0.02, `aspect ${aspect}: serve box outside the frame`);
    }
    assert.ok(height(tight, aspect, -12) > 1.4 * height(wide, aspect, -12), `aspect ${aspect}: the far player should be at least 1.4 times as tall`);
    assert.deepEqual(tight.pos, wide.pos, 'the camera does not move');
  }
});
test('only a tall screen gets the serve shot, and the lens glides in and out', () => {
  assert.equal(serveShot(null, 'broadcast', 0.46), 'broadcastServe'); assert.equal(serveShot(null, 'broadcast', PORTRAIT + 0.01), 'broadcast'); assert.equal(serveShot(null, 'broadcast', 16 / 9), 'broadcast');
  const ctx = { aspect: 0.46, ball: { x: 0, y: 1, z: 0 }, flip: 1, srv: 1, m: null, pl: [] };
  const d = new Director(); d.cut('broadcast'); d.update(0.016, ctx); const wide = d.hfov;
  d.cut('broadcastServe', { glide: true }); d.update(0.016, ctx); assert.ok(Math.abs(d.hfov - wide) < 3, 'no snap: it starts from the wide lens');
  for (let i = 0; i < 120; i++) d.update(0.016, ctx); assert.ok(d.hfov < wide * 0.75, 'it settles on the tighter lens');
  assert.ok(SHOTS.broadcastServe);
});

// Review, Dec 24, 2026: on a tall phone, two large near-stand figures sat behind the stick and buttons
import { nearSeatsHidden, NEAR_SEATS, POS } from '../src/broadcastcam.js';
test('a tall screen drops the seats nearest the play camera, and only then', () => {
  for (const shot of ['broadcast', 'broadcastServe', 'replaySide']) assert.equal(nearSeatsHidden(shot, 0.46), NEAR_SEATS, shot);
  assert.equal(nearSeatsHidden('broadcast', 16 / 9), 0); assert.equal(nearSeatsHidden('tv', 0.46), 0); assert.equal(nearSeatsHidden('orbit', 0.46), 0);
  const d = (x, y, z) => Math.hypot(x - POS[0], y - POS[1], z - POS[2]);
  assert.ok(d(0, 1.3, 21.7) < NEAR_SEATS, 'the front row behind the near baseline is hidden');
  assert.ok(d(0, 1.3, -21.7) > NEAR_SEATS && d(12.5, 1.3, 0) > NEAR_SEATS, 'the far end and the side stands level with the net stay');
});
