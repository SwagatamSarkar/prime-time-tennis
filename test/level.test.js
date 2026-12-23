import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS, LEVEL_IDS, levelFromLegacy, levelFromDifficulty, levelOf, timingWord, landingPoint, pressIn } from '../src/level.js';
import { DIFFICULTY } from '../src/roster.js';
import { Match, LAG } from '../src/game.js';
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
import { seedRandom } from '@prime-time/engine/core/rng.js';

test('every level maps to a real sim difficulty and assist', () => {
  for (const id of LEVEL_IDS) { const l = LEVELS[id]; assert.ok(DIFFICULTY[l.difficulty], id); assert.ok(['easy', 'standard', 'pro'].includes(l.assist), id); assert.equal(l.id, id); }
});
test('the aids table: marker and ring per level', () => {
  assert.deepEqual([LEVELS.easy.marker, LEVELS.standard.marker, LEVELS.pro.marker], ['full', 'brief', 'none']);
  assert.deepEqual([LEVELS.easy.ring, LEVELS.standard.ring, LEVELS.pro.ring], [true, true, false]);
});
test('saved settings and share links migrate', () => {
  assert.equal(levelFromLegacy('pro', 'standard'), 'standard');   // the old defaults
  assert.equal(levelFromLegacy('rookie', 'standard'), 'easy');
  assert.equal(levelFromLegacy('pro', 'easy'), 'easy');
  assert.equal(levelFromLegacy('champion', 'standard'), 'pro');
  assert.equal(levelFromLegacy('rookie', 'pro'), 'pro');           // the harder reading wins
  assert.equal(levelFromLegacy(undefined, undefined), 'standard');
  for (const id of LEVEL_IDS) assert.equal(levelFromDifficulty(LEVELS[id].difficulty), id);
  assert.equal(levelFromDifficulty('nonsense'), null); assert.equal(levelOf('nonsense').id, 'standard');
});
test('timing words follow the measured cut-offs', () => {
  const w = (tms, dlat = 0, o = {}) => timingWord({ tms, dlat, ...o }).text;
  assert.equal(w(0), 'Perfect'); assert.equal(w(-20), 'Perfect'); assert.equal(w(25), 'Perfect');
  assert.equal(w(40), 'Good'); assert.equal(w(-40), 'Good'); assert.equal(w(10, 0.3), 'Good');
  assert.equal(w(60), 'Early'); assert.equal(w(-60), 'Late'); assert.equal(w(130), 'Very early'); assert.equal(w(-130), 'Very late');
  assert.equal(w(0, 0.5, { side: 'fh' }), 'Stretched'); assert.equal(w(0, -0.5, { side: 'fh' }), 'Cramped');
  assert.equal(w(0, -0.5, { side: 'bh' }), 'Stretched'); assert.equal(w(0, 0.5, { side: 'bh' }), 'Cramped');
  assert.equal(w(140, 0, { whiff: true }), 'Too early'); assert.equal(w(-140, 0, { whiff: true }), 'Too late'); assert.equal(w(10, 1.4, { whiff: true }), 'Out of reach');
});
test('landing point and press time for a ball coming to the human', () => {
  seedRandom(5);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', human: 0, firstServer: 1 });
  m.begin(); let seen = 0;
  for (let i = 0; i < 120 * 600 && seen < 5; i++) {
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain();
    const lp = landingPoint(m);
    if (lp) { seen++; assert.ok(lp.t > 0 && lp.t < 3, 'time to bounce'); assert.ok(lp.z * m.pl[0].end > 0, 'on the human side'); assert.ok(Math.abs(lp.x) < 8); assert.equal(typeof pressIn(m, LAG), 'number'); i += 120; }
  }
  assert.ok(seen >= 3, 'saw balls coming to the human');
  assert.equal(landingPoint(m, -1), null);
});
