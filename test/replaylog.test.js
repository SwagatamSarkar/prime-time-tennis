import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PointLog, samplesUpTo, beadsAlong, chartOf } from '../src/pointlog.js';
import { rateAt, advance, planOf, realDuration, shotFor, SPEEDS } from '../src/replaymode.js';

const feed = () => {
  const L = new PointLog();
  L.hit(0.1, { player: 0, speed: 50, serve: true, x: 0, y: 2.6, z: 11.9 });
  for (let i = 0; i < 30; i++) L.sample(0.1 + i / 60, { x: 0, y: 2 - i * 0.05, z: 11.9 - i * 0.7, visible: true });
  L.bounce(0.6, { x: 1, z: -4, serve: true });
  L.hit(1.2, { player: 1, speed: 30, x: 1, y: 0.7, z: -11 });
  L.bounce(1.9, { x: -2, z: 11.5 });
  L.finish(2.1, { reason: 'out', label: 'Long', shots: 2, winner: 0, kmh: 90 });
  return L;
};

test('the log records swings, bounces, the path, and marks an out ball red', () => {
  const L = feed();
  assert.equal(L.hits.length, 2); assert.equal(L.marks.length, 2); assert.equal(L.samples.length, 30);
  assert.equal(L.marks[0].out, false); assert.equal(L.marks[1].out, true);
  assert.equal(L.marks[1].by, 1);
  assert.equal(L.hits[0].kmh, 180);
});

test('samples before the first swing, or of a ball that is not in play, are not kept', () => {
  const L = new PointLog(); L.sample(0, { x: 0, y: 1, z: 0 }); assert.equal(L.samples.length, 0);
  L.hit(0, { player: 0, speed: 10, x: 0, y: 1, z: 0 }); L.sample(0.1, { x: 0, y: 1, z: 0, visible: false }); assert.equal(L.samples.length, 0);
  L.sample(0.2, { x: 0, y: 1, z: 0, visible: true }); assert.equal(L.samples.length, 1);
  L.reset(); assert.equal(L.samples.length, 0); assert.equal(L.marks.length, 0);
});

test('the path up to a time, and beads along it spaced evenly, skipping a jump', () => {
  const L = feed();
  const part = samplesUpTo(L, 0.3); assert.ok(part.length > 5 && part.length < 30 && part.every((s) => s.t <= 0.3));
  assert.equal(samplesUpTo(L, 99).length, 30); assert.equal(samplesUpTo(L, -1).length, 0);
  const beads = beadsAlong(L.samples, 0.5); assert.ok(beads.length > 20);
  for (let i = 1; i < beads.length; i++) assert.ok(Math.hypot(beads[i].x - beads[i - 1].x, beads[i].y - beads[i - 1].y, beads[i].z - beads[i - 1].z) < 0.6);
  assert.equal(beadsAlong([{ x: 0, y: 0, z: 0, by: 0 }, { x: 0, y: 0, z: 20, by: 0 }], 0.5).length, 0, 'a jump of 20 m is not a flight');
  assert.equal(beadsAlong(L.samples, 0.01, 50).length, 50, 'capped');
});

test('the chart card has the numbered bounces, the top speed and the call', () => {
  const c = chartOf(feed());
  assert.deepEqual(c.marks.map((k) => k.n), [1, 2]); assert.equal(c.top, 180); assert.equal(c.shots, 2); assert.equal(c.label, 'Long'); assert.equal(c.reason, 'out');
});

test('slow motion only around the final swing, and the quarter speed is slower', () => {
  const half = planOf({ mode: 'shot', speed: 'half' }), q = planOf({ mode: 'shot', speed: 'quarter' });
  assert.equal(SPEEDS.quarter, 0.25);
  assert.equal(rateAt(half, 0, 5), 1); assert.equal(rateAt(half, 4.5, 5), 0.5); assert.equal(rateAt(q, 4.5, 5), 0.25); assert.equal(rateAt(half, 6, 5), 1);
  assert.equal(rateAt(half, 1, null), 0.5);
  assert.equal(advance(half, 4.9, 10, 5, 7), 7, 'never past the end');
  assert.ok(realDuration(q, 2.4, 7, 5) > realDuration(half, 2.4, 7, 5));
  assert.ok(realDuration(half, 2.4, 7, 5) < 8, 'a last-shot replay stays short');
});

test('the camera goes side, high, then straight down after the last bounce', () => {
  assert.equal(shotFor(0, 5, 5.6), 'replaySide'); assert.equal(shotFor(5.7, 5, 5.9), 'replayHigh'); assert.equal(shotFor(6.1, 5, 5.9), 'replayTop');
  assert.equal(shotFor(6, 5, -1), 'replayHigh'); assert.equal(shotFor(1, null, -1), 'replaySide');
  assert.equal(shotFor(6, 5, 4), 'replayHigh', 'a bounce before the swing does not send it overhead');
});

import { chartSvg, chartLine, describe } from '../src/replaychart.js';
test('the chart is one SVG with a numbered circle per bounce, red for out, and turns round for the far end', () => {
  const c = chartOf(feed());
  const s = chartSvg(c); assert.ok(s.startsWith('<svg') && s.endsWith('</svg>'));
  assert.equal((s.match(/class="mk"/g) || []).length, 2); assert.ok(s.includes('#ff5a5a'));
  assert.notEqual(chartSvg(c, { flip: -1 }), s);
  assert.equal(chartLine(c), '2 shots · top 180 km/h'); assert.ok(describe(c).includes('Long'));
  assert.ok(!/NaN|undefined/.test(s));
  assert.ok(chartSvg(chartOf(new PointLog())).includes('</svg>'), 'an empty point still draws the court');
});

test('the call under the chart reads as words', () => {
  const L = new PointLog(); L.finish(1, { reason: 'out', label: 'out-ue', shots: 3 }); assert.equal(chartOf(L).label, 'Out, unforced');
  L.finish(1, { reason: 'out', label: 'out-forced', shots: 3 }); assert.equal(chartOf(L).label, 'Out, forced');
  L.finish(1, { reason: 'ace', label: 'ace', shots: 1 }); assert.equal(chartOf(L).label, 'Ace');
});

test('the side replay frames the ball and both contact points, with a lens that holds them', async () => {
  const { sideSpan, sideFrame, SIDE } = await import('../src/replaymode.js');
  const hits = [{ t: 0, z: 13 }, { t: 1, z: -12 }, { t: 2, z: 11 }];
  assert.deepEqual(sideSpan(hits, 1.4, -3), [-12, 11]);
  assert.deepEqual(sideSpan(hits, 2.5, 4), [4, 11]);
  assert.deepEqual(sideSpan([], 0, 5), [5, 5]);
  const wide = sideFrame([-12, 13]), near = sideFrame([4, 11]);
  assert.ok(wide.hfov > near.hfov && near.hfov >= SIDE.min && wide.hfov <= SIDE.max);
  const dist = Math.hypot(SIDE.x, SIDE.y - SIDE.look), halfSeen = dist * Math.tan(wide.hfov * Math.PI / 360);
  assert.ok(halfSeen >= 12.5 + 1.5, `sees ${halfSeen} m either side of the middle`);
});
