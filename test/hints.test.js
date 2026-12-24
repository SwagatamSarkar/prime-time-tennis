import test from 'node:test';
import assert from 'node:assert/strict';
import { HintCoach, HINTS, normalizeHints, MATCH_CAP, GAP_S, SHOW_S } from '../src/hints.js';

const idle = { on: true, serving: false, touch: false, coming: false, dist: null, oppNet: false };
const run = (h, c, secs, dt = 0.25) => { const seen = []; for (let t = 0; t < secs; t += dt) { const id = h.tick(c, dt); if (id && seen[seen.length - 1] !== id) seen.push(id); } return seen; };

test('hints are off when the setting or the level says so, and the setting normalises', () => {
  const h = new HintCoach();
  assert.deepEqual(run(h, { ...idle, on: false, serving: true }, 30), []);
  assert.equal(normalizeHints('off'), 'off'); assert.equal(normalizeHints('anything'), 'on'); assert.equal(normalizeHints(undefined), 'on');
});

test('the serve hint comes once a match, then waits; one hint at a time, with a gap', () => {
  const h = new HintCoach();
  assert.deepEqual(run(h, { ...idle, serving: true }, 10), ['serve']);          // shown once, not again while serving
  const far = { ...idle, coming: true, dist: 5 };
  const seen = run(h, far, GAP_S + SHOW_S);                                      // inside the gap nothing new, after it the move hint
  assert.deepEqual(seen, ['move']);
});

test('a hint stops after its lifetime count, across matches', () => {
  const store = { v: {}, get() { return this.v; }, set(o) { this.v = { ...o }; } };
  for (let i = 0; i < 5; i++) { const h = new HintCoach(store); run(h, { ...idle, serving: true }, 8); }
  assert.equal(store.v.serve, HINTS.serve.max);
});

test('the match cap, the lob and the power hints', () => {
  const h = new HintCoach();
  const seen = [];
  for (let i = 0; i < 3; i++) h.onHit({ hold: 0 });
  seen.push(...run(h, { ...idle, coming: true, dist: 1, oppNet: true }, 20));
  assert.ok(seen.includes('lob'));
  for (let i = 0; i < 4; i++) h.onHit({ hold: 0 });
  assert.ok(run(h, idle, 30).includes('power'));
  const h2 = new HintCoach(); for (let i = 0; i < 12; i++) h2.onHit({ hold: 0.5 });
  assert.ok(!run(h2, idle, 40).includes('power')); // the player already holds
  assert.ok(MATCH_CAP >= 1);
});
