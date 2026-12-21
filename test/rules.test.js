import test from 'node:test';
import assert from 'node:assert/strict';
import { FORMATS, newScore, pointWon, courtSide, serverNow, winProbability, setsWon } from '../src/rules.js';

const play = (s, seq) => { const outs = []; for (const w of seq) outs.push(pointWon(s, w)); return outs; };

test('a love game goes to the server and the points read 0 to 4', () => {
  const s = newScore(FORMATS.best3, 0); const o = play(s, [0, 0, 0, 0]);
  assert.equal(o[3].game, 0); assert.deepEqual(s.games, [1, 0]);
});

test('deuce needs two clear points', () => {
  const s = newScore(FORMATS.best3, 0);
  play(s, [0, 0, 0, 1, 1, 1]);                    // 3-3 (deuce)
  assert.deepEqual(s.games, [0, 0]);
  play(s, [0]); assert.deepEqual(s.games, [0, 0]);  // advantage
  play(s, [1]); assert.deepEqual(s.games, [0, 0]);  // back to deuce
  play(s, [1, 1]); assert.deepEqual(s.games, [0, 1]);
});

test('the court side alternates deuce, ad', () => {
  const s = newScore(FORMATS.best3, 0);
  assert.equal(courtSide(s), 'deuce'); pointWon(s, 0); assert.equal(courtSide(s), 'ad'); pointWon(s, 0); assert.equal(courtSide(s), 'deuce');
});

test('the server changes every game and a set can reach a tiebreak', () => {
  const s = newScore(FORMATS.set, 0);
  for (let g = 0; g < 10; g++) { const sv = serverNow(s); play(s, [g % 2 === 0 ? 0 : 1, g % 2 === 0 ? 0 : 1, g % 2 === 0 ? 0 : 1, g % 2 === 0 ? 0 : 1]); assert.equal(serverNow(s), 1 - sv); }
  assert.deepEqual(s.games, [5, 5]);
  const s2 = newScore(FORMATS.set, 0);
  for (let g = 0; g < 12; g++) { const w = g % 2; play(s2, [w, w, w, w]); }
  assert.equal(s2.tiebreak, true, 'six all starts a tiebreak');
});

test('a tiebreak is won at seven by two and ends the set', () => {
  const s = newScore(FORMATS.set, 0);
  for (let g = 0; g < 12; g++) { const w = g % 2; play(s, [w, w, w, w]); }
  let last; for (let i = 0; i < 7; i++) last = pointWon(s, 0);
  assert.equal(last.match, 0); assert.deepEqual(setsWon(s), [1, 0]);
});

test('win probability is fair at the start and ends at 0 or 1', () => {
  const s = newScore(FORMATS.best3, 0);
  const p = winProbability(s, 0.64, 0.64);
  assert.ok(p > 0.4 && p < 0.65, `start ${p}`);
  const strong = winProbability(s, 0.72, 0.58); assert.ok(strong > 0.9, `strong ${strong}`);
  play(s, Array(48).fill(0));
  assert.ok(winProbability(s, 0.62, 0.62) > 0.99);
});
