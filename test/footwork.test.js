import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSlideWatch } from '../src/footwork.js';

const run = (w, v, from = 0, i = 0) => v.map((s, k) => w.step(i, from + k / 120, s, 0)).filter((x) => x > 0);
const fill = (n, v) => Array(n).fill(v);
test('a hard stop from a sprint is one slide, harder from more speed', () => {
  const fast = run(makeSlideWatch(), [...fill(30, 6), ...fill(30, 0)]), slower = run(makeSlideWatch(), [...fill(30, 4), ...fill(30, 0)]);
  assert.equal(fast.length, 1); assert.equal(slower.length, 1); assert.ok(fast[0] > slower[0] && fast[0] <= 1);
});
test('a change of direction counts; steady running and a slow stop do not', () => {
  assert.equal(run(makeSlideWatch(), [...fill(30, 5), ...fill(30, -5)]).length, 1);
  assert.equal(run(makeSlideWatch(), fill(120, 5)).length, 0);
  assert.equal(run(makeSlideWatch(), [...fill(30, 2), ...fill(30, 0)]).length, 0);
  assert.equal(run(makeSlideWatch(), Array.from({ length: 240 }, (_, k) => 6 - k / 40)).length, 0);
});
test('each player is watched apart, with a gap between slides, and a new match starts clean', () => {
  const w = makeSlideWatch(), stop = [...fill(30, 6), ...fill(10, 0)];
  assert.equal(run(w, stop, 0, 0).length, 1); assert.equal(run(w, stop, 0.4, 0).length, 0); assert.equal(run(w, stop, 0, 1).length, 1);
  assert.equal(run(w, stop, 0, 0).length, 1);
});
