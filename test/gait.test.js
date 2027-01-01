import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGait, stepGait, cadence, follow } from '../src/gait.js';

const DT = 1 / 60;
/** Drive a body at (vx, vz) with the pose's feet 0.2 m either side; returns each frame's feet and body. */
function walk(g, vx, vz, n, from = [0, 0]) {
  const frames = []; let [x, z] = from;
  for (let i = 0; i < n; i++) {
    x += vx * DT; z += vz * DT;
    const want = [{ x: x - 0.2, z }, { x: x + 0.2, z }];
    const feet = stepGait(g, { dt: DT, body: [x, z], vel: [vx, vz], want, side: Math.abs(vx) > Math.abs(vz) ? 1 : 0 });
    frames.push({ x, z, feet: feet.map((f) => ({ x: f.x, z: f.z, lift: f.lift, air: f.air })) });
  }
  return frames;
}
const plantedDrift = (frames) => {
  let worst = 0;
  for (let i = 1; i < frames.length; i++) for (const k of [0, 1]) {
    const a = frames[i - 1].feet[k], b = frames[i].feet[k];
    if (!a.air && !b.air) worst = Math.max(worst, Math.hypot(a.x - b.x, a.z - b.z));
  }
  return worst;
};

test('a planted foot does not move while the body runs, forward or sideways, and both feet step', () => {
  for (const [vx, vz] of [[0, 2.5], [0, 6], [3.5, 0], [-5, 1]]) {
    const g = makeGait(); walk(g, 0, 0, 5); const fr = walk(g, vx, vz, 240);
    const settled = fr.slice(30);   // the test jumps to full speed, which the game never does: the first stride may stretch to its reach
    assert.ok(plantedDrift(settled) < 0.01, `drift ${plantedDrift(settled)} at ${vx},${vz}`);
    for (const k of [0, 1]) assert.ok(fr.some((f) => f.feet[k].lift > 0.05) && fr.some((f) => !f.feet[k].air), `foot ${k} at ${vx},${vz}`);
    for (const f of fr) for (const k of [0, 1]) assert.ok(Math.hypot(f.feet[k].x - f.x, f.feet[k].z - f.z) < 0.85, 'a foot stays within reach');
  }
});

test('steps come quicker at speed, and quicker again sideways', () => {
  assert.ok(cadence(6).f > cadence(2).f);
  assert.ok(cadence(4, 1).f > cadence(4, 0).f);
});

test('standing still the feet stay put; after a stop they settle under the body', () => {
  const g = makeGait(); walk(g, 0, 0, 5);
  const still = walk(g, 0, 0, 60);
  assert.ok(still.every((f) => f.feet.every((s) => !s.air)) && plantedDrift(still) === 0);
  const run = walk(g, 0, 4, 90), end = run.at(-1), rest = walk(g, 0, 0, 60, [end.x, end.z]);
  const last = rest.at(-1);
  for (const k of [0, 1]) assert.ok(!last.feet[k].air && Math.abs(last.feet[k].z - last.z) < 0.15 && last.feet[k].lift === 0);
});

test('a body moved by the game (change of ends) takes its feet with it, and no time means no change', () => {
  const g = makeGait(); walk(g, 0, 0, 5);
  const feet = stepGait(g, { dt: DT, body: [0, 20], vel: [0, 0], want: [{ x: -0.2, z: 20 }, { x: 0.2, z: 20 }] });
  assert.deepEqual(feet.map((f) => f.z), [20, 20]);
  const same = stepGait(g, { dt: 0, body: [0, 20], vel: [0, 5], want: [{ x: -0.2, z: 21 }, { x: 0.2, z: 21 }] });
  assert.deepEqual(same.map((f) => f.z), [20, 20]);
});

test('a limb follower takes a skip over a few frames, and follows an ordinary move exactly', () => {
  const s = { on: false };
  follow(s, 0, 0, 0, DT, 6);
  for (let i = 1; i <= 30; i++) follow(s, i * 0.05, 0, 0, DT, 6);   // 3 m/s, reached in the first frame
  assert.ok(Math.abs(s.x - 1.5) < 1e-9);
  follow(s, 2.2, 0, 0, DT, 6);                                      // a 0.7 m skip in one frame
  assert.ok(s.x - 1.5 <= 9 / 60 + 1e-9, 'no faster than its old speed plus the limit');
  for (let i = 0; i < 60; i++) follow(s, 2.2, 0, 0, DT, 6);
  assert.ok(Math.abs(s.x - 2.2) < 0.01, 'and it settles on the target');
  follow(s, 20, 0, 0, DT, 6); assert.equal(s.x, 20);                // a change of ends is not eased
});
