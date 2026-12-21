import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, simulate } from '../src/game.js';
import { VENUES } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';

const men = PLAYERS.filter((p) => p.draw === 'men');
const dbl = (seed, extra = {}) => { seedRandom(seed); return new Match({ venue: VENUES[seed % 4], players: [men[0], men[1]], partners: [men[2], men[3]], doubles: true, format: 'set', difficulty: 'pro', firstServer: 0, ...extra }); };
const play = (m, max = 120 * 3600 * 3, each = () => {}) => { m.begin(); for (let i = 0; i < max && !m.done; i++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); each(m, i); m.drain(); } return m; };

test('doubles puts four bodies on court, two to a side, and only body 0 can be a human', () => {
  const m = dbl(3, { humans: [0, 1, 2, 3] });
  assert.equal(m.pl.length, 4);
  assert.deepEqual(m.pl.map((p) => p.team), [0, 1, 0, 1]);
  assert.deepEqual(m.humans, [0]);                                  // one person at most in doubles: the others are all AI
  assert.deepEqual(m.pl.map((p) => p.human), [true, false, false, false]);
  assert.ok(m.pl[0].end === m.pl[2].end && m.pl[1].end === m.pl[3].end && m.pl[0].end !== m.pl[1].end);
});

test('an all-AI doubles match finishes, all four players hit the ball, and the alleys are in play', () => {
  const m = dbl(5, { human: -1 }); const hits = [0, 0, 0, 0]; let alley = 0;
  play(m, undefined, () => { for (const e of m.events) { if (e.type === 'hit' && !e.serve) hits[e.player]++; if (e.type === 'bounce' && !e.serve && e.n === 1 && Math.abs(e.x) > 4.2 && Math.abs(e.x) < 5.4 && Math.abs(e.z) < 11.8) alley++; } });
  assert.ok(m.done);
  for (const h of hits) assert.ok(h > 5, `every player hits: ${hits}`);
  assert.ok(alley > 0, 'a ball landing in the alley is still in play in doubles');
});

test('the two players on a side take turns to serve and keep their order', () => {
  const m = dbl(9, { human: -1, format: 'best3' }); const order = [];
  let lastGame = -1;
  play(m, undefined, () => { if (m.phase === 'ready' && m.sc.gameNo !== lastGame && m.sc.points[0] + m.sc.points[1] === 0 && !m.sc.tiebreak) { lastGame = m.sc.gameNo; order.push(m.sBody); } });
  const first = order.slice(0, 8);
  assert.ok(first.length >= 6);
  // team 0 serves games 0, 2, 4: bodies 0, 2, 0 ...; team 1 serves games 1, 3, 5: bodies 1, 3, 1 ...
  const t0 = first.filter((_, i) => i % 2 === 0), t1 = first.filter((_, i) => i % 2 === 1);
  assert.deepEqual(t0.slice(0, 3), [0, 2, 0]);
  assert.deepEqual(t1.slice(0, 3), [1, 3, 1]);
});

test('the server and the receiver are on opposite diagonals, and the partners are away from them', () => {
  const m = dbl(2, { human: -1 }); m.begin();
  for (let i = 0; i < 400; i++) m.step();
  const s = m.serverBody, r = m.receiverBody;
  assert.ok(s.team !== r.team);
  assert.ok(s.x * r.x < 0, 'the serve goes cross court');
  const sp = m.pl[s.idx < 2 ? s.idx + 2 : s.idx - 2];
  assert.ok(Math.abs(sp.z) < 5, 'the server\'s partner waits at the net');
});

test('a human in doubles controls one body; the partner is AI and teammates keep apart', () => {
  const m = dbl(4, { human: 0 }); m.begin(); let minGap = 9;
  for (let i = 0; i < 120 * 60 && !m.done; i++) {
    m.inputs[0].x = Math.sin(i / 90); m.inputs[0].y = Math.cos(i / 130);
    if (m.phase === 'ready' && m.sBody === 0) m.serveKey('flat'); if (m.phase === 'toss' && m.sBody === 0 && m.toss.t > 0.55) m.serveKey('flat');
    if (m.phase === 'flight' && !m.pl[0].swing && i % 30 === 0) m.press('topspin');
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain();
    const a = m.pl[0], b = m.pl[2]; minGap = Math.min(minGap, Math.hypot(a.x - b.x, a.z - b.z));
  }
  assert.ok(m.stats[0].shots > 0 || m.stats[1].shots > 0);
  assert.ok(minGap > 0.5, `teammates never stack on each other (${minGap.toFixed(2)})`);
  assert.ok(m.pl[2].human === false);
});

test('singles still works, and the same seed plays the same doubles match', () => {
  seedRandom(21);
  const a = simulate({ venue: VENUES[0], players: [men[0], men[1]], format: 'quick', difficulty: 'pro', firstServer: 0 });
  assert.ok(a.done && a.pl.length === 2);
  const sig = (m) => JSON.stringify([m.sc.sets, m.stats.map((s) => [s.aces, s.df, s.ptsWon, s.shots])]);
  seedRandom(33); const x = simulate({ venue: VENUES[2], players: [men[0], men[1]], partners: [men[2], men[3]], doubles: true, format: 'quick', difficulty: 'pro', firstServer: 1 });
  seedRandom(33); const y = simulate({ venue: VENUES[2], players: [men[0], men[1]], partners: [men[2], men[3]], doubles: true, format: 'quick', difficulty: 'pro', firstServer: 1 });
  assert.equal(sig(x), sig(y));
});
