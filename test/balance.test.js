import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate, Match, TUNE, PACE_ERR, paceErr, PRESSURE_GAIN } from '../src/game.js';
import { venueById } from '../src/courts.js';
import { playerById, DIFFICULTY } from '../src/roster.js';
import * as R from '../src/rules.js';

test('the AI is worse against pace: error grows with the incoming ball speed, 1 below 24 m/s, capped', () => {
  assert.equal(paceErr(20), 1); assert.equal(paceErr(24), 1);
  assert.ok(paceErr(40) > paceErr(30)); assert.ok(Math.abs(paceErr(80) - (1 + PACE_ERR)) < 1e-9);
});
test('pressure counts for more in the error model than the plain leverage the crowd and graphics read', () => {
  seedRandom(5);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', human: -1, humans: [] });
  assert.equal(m.pressure, R.leverage(m.sc) * PRESSURE_GAIN);
  assert.ok(PRESSURE_GAIN >= 4 && PRESSURE_GAIN <= 8);
});
test('the three AI levels are ordered: rookie weaker than pro weaker than champion in skill', () => {
  assert.ok(DIFFICULTY.rookie.skill < DIFFICULTY.pro.skill && DIFFICULTY.pro.skill < DIFFICULTY.champion.skill);
});
test('the tuned mix is tennis-like at the Standard AI (loose bands; tools/balance.mjs --check holds the tight ones)', () => {
  const T = { P: 0, ue: 0, win: 0, forced: 0, f1: 0, f1in: 0 };
  for (let i = 0; i < 6; i++) {
    seedRandom(1000 + i);
    const m = simulate({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', firstServer: i % 2 });
    assert.ok(m.done); const s = m.stats, sum = (k) => s[0][k] + s[1][k];
    T.P += sum('ptsWon'); T.ue += sum('ue'); T.win += sum('winners'); T.forced += sum('forced'); T.f1 += sum('firstTotal'); T.f1in += sum('firstIn');
  }
  const pc = (x) => 100 * x / T.P;
  assert.ok(pc(T.ue) < 62 && pc(T.ue) > 38, `unforced ${pc(T.ue)}`); assert.ok(pc(T.win) > 15, `winners ${pc(T.win)}`); assert.ok(pc(T.forced) > 8, `forced ${pc(T.forced)}`);
  assert.ok(100 * T.f1in / T.f1 > 58 && 100 * T.f1in / T.f1 < 76, 'first serve');
  assert.ok(TUNE.err < 3, 'tuned below the pre-1.6 error scale');
});
