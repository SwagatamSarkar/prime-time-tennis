// The tutorial and ball machine (slice 4.1), played by a scripted new player: it walks where it should, but its swing and its toss are
// off by a random amount, as a person's are. It proves a lesson can be passed, not that a person will enjoy it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Drill, STEPS, RALLY_GOAL, POWER_HOLD, MACHINE_OPTIONS, DEFAULT_MACHINE, normalizeMachine, normalizeProgress, teaches } from '../src/drill.js';
import { LAG, SERVE_LAG, TOSS_APEX_T } from '../src/game.js';
import { venueById } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';

const noise = (seed) => { let a = seed >>> 0; const u = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; return () => (u() + u() + u() + u() - 2) * 1.732; };
const make = (seed, o = {}) => {
  seedRandom(seed);
  const m = new Drill({ venue: venueById('melbourne'), you: PLAYERS[0], coach: PLAYERS[1], kind: 'tutorial', difficulty: 'rookie', assist: 'standard', ...o });
  m.begin(); return m;
};

/** `sigma`: the spread of the press time in seconds. Returns { reps, seconds, rallies } up to `limit` seconds of play or the end. */
function play(m, seed, { sigma = 0.07, limit = 900 } = {}) {
  const g = noise(seed), out = { reps: 0, steps: [], faults: 0, maxRally: 0, t: 0 };
  let press = null, tossAt = null, hitAt = null, aimSide = 1;
  for (let i = 0; i < 120 * limit && !m.finished; i++) {
    const you = m.pl[0], L = m.lesson, inp = m.inputs[0];
    inp.x = inp.y = inp.aimX = inp.aimY = 0;
    const toward = (x, z) => { const dx = (x - you.x) * m.view, dy = -(z - you.z) * m.view, d = Math.hypot(dx, dy); if (d > 0.25) { inp.x = dx / d; inp.y = dy / d; } };
    if (m.question) { m.answer(m.question.right); }
    if (m.spot) toward(...m.spot);
    else if (m.phase === 'flight' && you.plan && !you.swing && m.ball.lastHitter === 1) {
      toward(...you.plan.dest);
      if (press === null) press = { at: you.plan.t - LAG + g() * sigma, held: false };
      const kind = L.id === 'shots' ? L.want.find((k) => !m.got.has(k)) : 'topspin';
      const lead = L.id === 'power' ? POWER_HOLD + 0.03 : 0;
      if (lead && !press.held && m.tFlight >= press.at - lead) press.held = m.hold(kind);
      if (m.tFlight >= press.at) {
        if (L.id === 'aim') { aimSide = m.got.has(1) ? -1 : 1; inp.aimX = aimSide; }
        if (lead) m.release(); else m.press(kind);
      }
    } else if (m.phase !== 'flight') press = null;
    if (m.sBody === 0 && m.phase === 'ready' && m.timer > 0.8) { if (m.serveKey('flat')) { hitAt = TOSS_APEX_T - SERVE_LAG + g() * sigma * 0.7; tossAt = 0; } }
    else if (m.phase === 'toss' && m.toss && !m.toss.swing && m.toss.t >= hitAt) m.serveKey('flat');
    void tossAt;
    m.step(); out.t += 1 / 120;
    for (const e of m.drain()) {
      if (e.type === 'rep') { out.reps++; out.maxRally = Math.max(out.maxRally, e.shots); if (e.reason.startsWith('fault')) out.faults++; press = null; }
      if (e.type === 'step') out.steps.push(e.id);
    }
  }
  return out;
}

test('a scripted new player passes every lesson in order and ends with a five-shot rally, in a few minutes', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const m = make(seed), r = play(m, seed + 100);
    assert.ok(m.finished, `seed ${seed}: stopped at "${m.lesson.id}" with ${m.count} after ${r.reps} reps`);
    assert.deepEqual(r.steps, STEPS.map((s) => s.id));
    assert.ok(r.maxRally >= RALLY_GOAL);
    assert.ok(r.t < 420, `seed ${seed}: ${Math.round(r.t)} s`);
  }
});

test('the same seed and inputs give the same lesson', () => {
  const run = () => { const m = make(9), r = play(m, 9); return [r.reps, r.t, m.tally]; };
  assert.deepEqual(run(), run());
});

test('nothing is scored: no points, no statistics, no line-call review', () => {
  const m = make(3); play(m, 3);
  assert.deepEqual([...m.sc.points], [0, 0]); assert.deepEqual([...m.sc.games], [0, 0]);
  assert.equal(m.stats[0].ptsWon + m.stats[1].ptsWon, 0); assert.equal(m.review, null);
});

test('lessons can be skipped, one at a time or to the end', () => {
  const m = make(1);
  assert.equal(m.lesson.id, 'move'); assert.ok(m.spot);
  m.nextStep(); assert.equal(m.lesson.id, 'hit'); assert.equal(m.spot, null); assert.equal(m.sBody, 1, 'the coach feeds, so the buttons are shot buttons');
  for (let i = 1; i < STEPS.length; i++) m.nextStep();
  assert.ok(m.finished); for (let i = 0; i < 600; i++) m.step(); assert.equal(m.ball.visible, false);
  const q = make(1); q.finish(); assert.ok(q.finished);
});

test('a player who does nothing is never moved on, and a serve waits for them', () => {
  const m = make(2); for (let i = 0; i < 120 * 60; i++) m.step();
  assert.equal(m.lesson.id, 'move');
  m.nextStep(); for (let i = 0; i < 120 * 60; i++) m.step();
  assert.equal(m.lesson.id, 'hit'); assert.equal(m.count, 0); assert.ok(m.tally.balls > 5, 'the feeds keep coming');
  while (m.lesson.kind !== 'serve') m.nextStep();
  for (let i = 0; i < 120 * 60; i++) m.step();
  assert.equal(m.phase, 'ready'); assert.equal(m.toss, null);
});

test('every machine setting feeds a ball that lands on the player’s side, for a right and a left hander', () => {
  for (const you of [PLAYERS.find((p) => p.hand === 'R'), PLAYERS.find((p) => p.hand === 'L')]) {
    for (const pace of MACHINE_OPTIONS.pace) for (const side of MACHINE_OPTIONS.side) for (const ball of MACHINE_OPTIONS.ball) {
      const m = make(5, { kind: 'practice', you, coach: PLAYERS[2], machine: { drill: 'machine', pace, side, ball } });
      for (let i = 0; i < 240 && m.phase !== 'flight'; i++) m.step();
      assert.equal(m.phase, 'flight', `${pace} ${side} ${ball}: no feed`);
      let b = null; for (let i = 0; i < 600 && !b; i++) { m.step(); b = m.drain().find((e) => e.type === 'bounce'); }
      assert.ok(b && b.z > 4 && b.z < 11.9 && Math.abs(b.x) < 4.1, `${pace} ${side} ${ball}: bounced at ${b && [b.x.toFixed(1), b.z.toFixed(1)]}`);
      const fh = b.x * (you.hand === 'L' ? -1 : 1);
      if (side === 'forehand') assert.ok(fh > 0.4, `forehand went to ${fh}`);
      if (side === 'backhand') assert.ok(fh < -0.3, `backhand went to ${fh}`);
    }
  }
});

test('practice never ends, counts balls, and serve practice lets you serve', () => {
  const m = make(4, { kind: 'practice' }); play(m, 4, { limit: 60 });
  assert.equal(m.finished, false); assert.ok(m.tally.balls >= 8 && m.tally.in > 0, JSON.stringify(m.tally));
  m.setMachine({ ...DEFAULT_MACHINE, drill: 'serve' }); assert.equal(m.sBody, 0); assert.equal(m.phase, 'ready');
});

test('machine settings from storage are checked', () => {
  assert.deepEqual(normalizeMachine(null), DEFAULT_MACHINE);
  assert.deepEqual(normalizeMachine({ pace: 'warp', side: 'backhand', ball: 7 }), { ...DEFAULT_MACHINE, side: 'backhand' });
});

test('the scoring lesson only moves on for right answers, and a wrong one is explained by a tip after two', () => {
  const m = make(3, { start: 'score' });
  assert.equal(m.lesson.id, 'score');
  const wrong = (m.question.right + 1) % 3;
  assert.equal(m.answer(wrong), false); assert.equal(m.answer(wrong), false); assert.equal(m.misses, 2); assert.equal(m.count, 0);
  while (m.question) assert.equal(m.answer(m.question.right), true);
  assert.ok(m.passed);
});

test('a lesson picked from the list is played on its own, and stored progress is checked', () => {
  const m = make(4, { start: 'net', single: true });
  assert.equal(m.lesson.id, 'net'); assert.deepEqual(teaches(m).shots, ['topspin']);
  m.nextStep(); assert.ok(m.finished);
  assert.deepEqual(normalizeProgress({ passed: ['net', 'nonsense', 'move'] }), ['move', 'net']);
  assert.deepEqual(normalizeProgress('junk'), []);
});
