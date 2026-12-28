import test from 'node:test';
import assert from 'node:assert/strict';
import { newMomentum, addPoint, addGame, runText, pressureOf, wpChart } from '../src/momentum.js';

test('momentum leans to whoever is winning points, more for big ones, and swings back', () => {
  const s = newMomentum(); for (let i = 0; i < 6; i++) addPoint(s, 0, 0.15, 0.6); const up = s.value; assert.ok(up > 0.4 && up <= 1);
  for (let i = 0; i < 6; i++) addPoint(s, 1, 0.65, 0.4); assert.ok(s.value < -0.4 && s.value >= -1);
  const a = addPoint(newMomentum(), 0, 0.1).value, b = addPoint(newMomentum(), 0, 1).value; assert.ok(b > a);
});
test('the run line speaks up only for a real run', () => {
  const s = newMomentum(), n = ['FER', 'HOL']; for (const w of [0, 1, 0, 1]) addPoint(s, w); assert.equal(runText(s, n), '');
  for (let i = 0; i < 5; i++) addPoint(s, 1); assert.equal(runText(s, n), 'HOL has won 6 points in a row');
  for (let i = 0; i < 3; i++) addGame(s, 0, true); assert.equal(runText(s, n), 'FER has won 3 games in a row');
  const t = newMomentum(); for (const w of [0, 0, 1, 0, 0, 1, 0, 0, 1, 0]) addPoint(t, w); assert.equal(runText(t, n), 'FER has won 7 of the last 10 points');
});
test('pressure: a named big point is always High; the chart is a clean SVG', () => {
  assert.equal(pressureOf(0.15).word, 'Steady'); assert.equal(pressureOf(0.35).word, 'Rising'); assert.equal(pressureOf(0, { breakPoint: true }).word, 'High'); assert.equal(pressureOf(5).v, 1);
  const s = newMomentum(); assert.ok(!/NaN/.test(wpChart(s, ['#fff', '#000']))); addPoint(s, 0, 0.2, 2); assert.equal(s.wp.at(-1), 1); assert.match(wpChart(s, ['#fff', '#000']), /^<svg /);
});
