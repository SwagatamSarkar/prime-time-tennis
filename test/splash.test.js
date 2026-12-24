import { test } from 'node:test';
import assert from 'node:assert/strict';
import { splashPose, splashU, SPLASH_LEG, SPLASH_CALM } from '../src/splash.js';
import { canChange } from '../src/states.js';

const flat = (p) => [...p.pos, ...p.look, p.hfov];

test('the splash flight starts and ends at the same place, so the loop never cuts', () => {
  const a = flat(splashPose(0)), b = flat(splashPose(SPLASH_LEG * 2));
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `field ${i}`));
});

test('the splash flight is smooth: no step between frames is large, and the camera stays out of the ground', () => {
  let prev = flat(splashPose(0));
  for (let t = 1 / 60; t < SPLASH_LEG * 4; t += 1 / 60) {
    const p = splashPose(t), f = flat(p);
    f.forEach((v, i) => { assert.ok(Number.isFinite(v)); assert.ok(Math.abs(v - prev[i]) < 0.6, `jump in field ${i} at ${t.toFixed(2)}s`); });
    assert.ok(p.pos[1] > 1.5, 'above the ground');
    prev = f;
  }
});

test('the reduced-motion flight is the same path, flown about three times slower', () => {
  assert.ok(Math.abs(splashU(SPLASH_LEG * 0.4, false) - splashU(SPLASH_LEG * 0.4 / SPLASH_CALM, true)) < 1e-9);
  let fast = 0, calm = 0, a = flat(splashPose(0)), b = flat(splashPose(0, { reduce: true }));
  for (let t = 0.05; t < 10; t += 0.05) { const p = flat(splashPose(t)), q = flat(splashPose(t, { reduce: true })); fast += Math.abs(p[0] - a[0]); calm += Math.abs(q[0] - b[0]); a = p; b = q; }
  assert.ok(calm < fast * 0.5, `calm ${calm.toFixed(1)} v fast ${fast.toFixed(1)}`);
});

test('a phone held upright gets a wider lens; the splash leads only to the menu', () => {
  assert.ok(splashPose(5, { aspect: 0.46 }).hfov > splashPose(5, { aspect: 16 / 9 }).hfov);
  assert.ok(canChange('splash', 'menu') && !canChange('splash', 'game'));
});
