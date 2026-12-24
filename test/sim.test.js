import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate } from '../src/game.js';
import { ALL_VENUES as VENUES } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';

const run = (seed, venue, a, b, format = 'quick') => { seedRandom(seed); return simulate({ venue, players: [a, b], format, difficulty: 'pro', firstServer: seed % 2 }); };
const sig = (m) => JSON.stringify([m.sc.sets, m.stats.map((s) => [s.aces, s.df, s.ptsWon, s.shots]), Math.round(m.t * 100)]);

test('every venue finishes a match, quickly and with a winner', () => {
  VENUES.forEach((v, i) => { const m = run(40 + i, v, PLAYERS[0], PLAYERS[1]); assert.ok(m.done, v.id); assert.ok(m.sc.winner === 0 || m.sc.winner === 1); });
});

test('the same seed plays the same match', () => {
  const a = sig(run(7, VENUES[1], PLAYERS[2], PLAYERS[3])), b = sig(run(7, VENUES[1], PLAYERS[2], PLAYERS[3]));
  assert.equal(a, b);
  assert.notEqual(a, sig(run(8, VENUES[1], PLAYERS[2], PLAYERS[3])));
});

test('best-of-three matches between every pairing of two draws finish', () => {
  for (const [a, b] of [[0, 3], [5, 7], [8, 11], [12, 15]]) { const m = run(100 + a, VENUES[(a + b) % 4], PLAYERS[a], PLAYERS[b], 'best3'); assert.ok(m.done, `${PLAYERS[a].id} v ${PLAYERS[b].id}`); }
});

test('the numbers look like tennis', () => {
  let pts = 0, aces = 0, df = 0, first = 0, firstIn = 0, shots = 0;
  for (let i = 0; i < 6; i++) { const m = run(300 + i, VENUES[i % 4], PLAYERS[i], PLAYERS[8 + i]); for (const s of m.stats) { pts += s.ptsWon; aces += s.aces; df += s.df; first += s.firstTotal; firstIn += s.firstIn; shots += s.shots; } }
  const fs = firstIn / first;
  assert.ok(fs > 0.5 && fs < 0.85, `first serve ${fs}`);
  assert.ok(aces / pts < 0.15, `aces ${aces / pts}`);
  assert.ok(df / pts < 0.06, `double faults ${df / pts}`);
  const rally = shots / pts; assert.ok(rally > 3 && rally < 14, `shots per point ${rally}`);
});
