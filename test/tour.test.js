import test from 'node:test';
import assert from 'node:assert/strict';
import { newTour, nextMatch, recordResult, standings, seasonSummary, bracketView, winChance, SLAM_POINTS } from '../src/tour.js';
import { PLAYERS } from '../src/roster.js';
import { VENUES } from '../src/courts.js';

const play = (t, wins) => { let n = 0; while (!t.done) { const nx = nextMatch(t); if (!nx) break; recordResult(t, wins(nx, n++), '6-4'); } return t; };

test('a season is four slams, each an eight-player draw of quarter, semi and final', () => {
  const t = newTour({ you: 'ferrer', year: 2026, seed: 5 });
  assert.equal(t.field.length, 8);
  assert.ok(t.field.every((id) => PLAYERS.find((p) => p.id === id).draw === 'men'));
  const nx = nextMatch(t);
  assert.equal(nx.slam, 0); assert.equal(nx.venue, VENUES[0].id); assert.equal(nx.roundName, 'Quarter-final'); assert.ok(nx.opp !== 'ferrer');
  const women = newTour({ you: 'kovac', year: 2026, seed: 5 }); assert.ok(women.field.every((id) => PLAYERS.find((p) => p.id === id).draw === 'women'));
});

test('winning every match wins the calendar slam, with the full points and a perfect season', () => {
  const t = play(newTour({ you: 'ferrer', year: 2026, seed: 9 }), () => true);
  assert.ok(t.done); assert.equal(t.titles, 4); assert.equal(t.results.length, 4);
  assert.ok(t.results.every((r) => r.placing === 'Champion' && r.champion === 'ferrer'));
  const sum = seasonSummary(t); assert.ok(sum.calendarSlam && sum.yearEndNo1 && sum.pos === 1);
  assert.equal(t.points.ferrer, 4 * SLAM_POINTS[3]);
  assert.equal(nextMatch(t), null);
});

test('losing in the quarter-final ends that slam at once and the next one begins', () => {
  const t = newTour({ you: 'holloway', year: 2026, seed: 3 });
  const r = recordResult(t, false, '3-6');
  assert.ok(r.slamOver); assert.equal(r.placing, 'Quarter-finalist');
  assert.equal(t.slam, 1); assert.equal(t.round, 0); assert.ok(t.alive);
  assert.equal(nextMatch(t).venue, VENUES[1].id);
  assert.equal(t.points.holloway, SLAM_POINTS[0]);
  const champ = t.results[0].champion; assert.ok(t.points[champ] >= SLAM_POINTS[3]);
});

test('placings and points follow how far you went', () => {
  const places = [];
  for (const exit of [0, 1, 2, 3]) {                                // lose in round `exit` (3 means win it all)
    const t = newTour({ you: 'moretti', year: 2026, seed: 7 });
    for (let r = 0; r < 3; r++) { if (!nextMatch(t)) break; recordResult(t, r !== exit, '6-3'); }
    places.push([t.results[0].placing, t.results[0].pts]);
  }
  assert.deepEqual(places, [['Quarter-finalist', 180], ['Semi-finalist', 360], ['Runner-up', 720], ['Champion', 1300]]);
});

test('the other matches are settled from the ratings, the same way every time, and the stronger player usually wins', () => {
  const sig = (t) => JSON.stringify(t.results.map((r) => r.bracket));
  const a = play(newTour({ you: 'whitaker', year: 2026, seed: 12 }), (nx, n) => n % 2 === 0);
  const b = play(newTour({ you: 'whitaker', year: 2026, seed: 12 }), (nx, n) => n % 2 === 0);
  assert.equal(sig(a), sig(b));
  assert.ok(winChance('moretti', 'whitaker', 'hard') > 0.5 && winChance('whitaker', 'moretti', 'hard') < 0.5);
  let strong = 0, games = 0;
  for (let s = 1; s <= 30; s++) { const t = newTour({ you: 'ferrer', year: 2026, seed: s }); recordResult(t, false); const top = standings(t)[0]; games++; if (['moretti', 'ferrer', 'lindgren', 'petrovic', 'nakagawa'].includes(top.id)) strong++; }
  assert.ok(strong / games > 0.6, 'strong players usually top the table');
});

test('the draw is seeded by points, the table is sorted, and a saved season round-trips', () => {
  const t = newTour({ you: 'ferrer', year: 2026, seed: 4 });
  recordResult(t, true, '6-2'); recordResult(t, true, '6-4'); recordResult(t, true, '7-5');
  assert.equal(t.slam, 1);
  const st = standings(t); assert.equal(st[0].id, 'ferrer'); assert.ok(st.every((x, i) => i === 0 || st[i - 1].pts >= x.pts));
  assert.equal(t.bracket.seeds[0], 'ferrer', 'the leader is the top seed at the next slam');
  const back = JSON.parse(JSON.stringify(t));
  assert.deepEqual(nextMatch(back), nextMatch(t));
  assert.equal(bracketView(back).length, 3);
  recordResult(back, true); recordResult(t, true);
  assert.deepEqual(back.points, t.points);
});
