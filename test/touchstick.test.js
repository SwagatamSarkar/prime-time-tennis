import test from 'node:test';
import assert from 'node:assert/strict';
import { stickDown, stickMove, STICK_R } from '../src/touchstick.js';

test('touching anywhere starts at rest, and a resting thumb does not move the player', () => {
  const s = stickDown(300, 200); assert.deepEqual([s.x, s.y], [0, 0]);
  const t = stickMove(s, 303, 201); assert.deepEqual([t.x, t.y], [0, 0]);
});
test('full speed at the radius, up is positive', () => {
  const s = stickMove(stickDown(100, 100), 100, 100 - STICK_R); assert.ok(Math.abs(s.y - 1) < 1e-9 && s.x === 0);
});
test('the centre follows a thumb that runs far past the edge, so reversing is immediate', () => {
  let s = stickMove(stickDown(100, 100), 300, 100); assert.ok(Math.abs(s.x - 1) < 1e-9); assert.equal(s.ox, 300 - STICK_R);
  s = stickMove(s, 300 - STICK_R * 1.6, 100); assert.ok(s.x < -0.4, `x ${s.x}`);   // 77 px back, still far right of where the thumb first landed
});
