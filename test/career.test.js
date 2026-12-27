import test from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../src/game.js';
import { playerById } from '../src/roster.js';
import { VENUES, venueById } from '../src/courts.js';
import { newTour, nextMatch, recordResult, calendarOf, isSlamId, seasonSummary, EVENT_POINTS, SLAM_POINTS } from '../src/tour.js';
import { CHALLENGES, applyStart, blankRecords, cleanRecords, noteMatch, noteSeason, noteChallenge, noteDaily, liveStreak, resultText, saveCode, loadCode, cleanTour } from '../src/career.js';

const play = (t, wins = () => true) => { let n = 0; while (nextMatch(t)) recordResult(t, wins(nextMatch(t), n++), '4-2'); return t; };

test('a full season: eight events, a same-surface lead-in before each slam, repeatable from the seed', () => {
  const t = newTour({ you: 'ferrer', year: 2026, seed: 5, calendar: 'full' }), cal = calendarOf(t);
  assert.equal(cal.length, 8);
  assert.deepEqual(cal.filter(isSlamId), VENUES.map((v) => v.id));
  for (let i = 0; i < 8; i += 2) { assert.ok(!isSlamId(cal[i])); assert.equal(venueById(cal[i]).surface, venueById(cal[i + 1]).surface); }
  assert.deepEqual(calendarOf(newTour({ you: 'ferrer', year: 2026, seed: 5, calendar: 'full' })), cal);
  play(t);
  const sum = seasonSummary(t);
  assert.equal(sum.pts, 4 * SLAM_POINTS[3] + 4 * EVENT_POINTS[3]);
  assert.deepEqual([sum.titles, sum.slams, sum.calendarSlam, t.done], [8, 4, true, true]);
});

test('titles at the smaller events are not a calendar slam', () => {
  const t = play(newTour({ you: 'ferrer', year: 2026, seed: 5, calendar: 'full' }), (nx) => !isSlamId(nx.venue));
  assert.equal(seasonSummary(t).slams, 0); assert.equal(seasonSummary(t).titles, 4); assert.equal(seasonSummary(t).calendarSlam, false);
});

test('the next season is seeded by the last table', () => {
  const last = { ferrer: 0, holloway: 0, moretti: 0, delacroix: 0, nakagawa: 0, lindgren: 0, petrovic: 0, whitaker: 5000 };
  assert.equal(newTour({ you: 'ferrer', seed: 1, seedPoints: last }).bracket.seeds[0], 'whitaker');
});

test('every challenge is a match between real players of one draw, and its start is a legal score', () => {
  for (const c of CHALLENGES) {
    assert.equal(playerById(c.you).draw, playerById(c.opp).draw, c.id);
    assert.equal(venueById(c.venue).id, c.venue);
    const m = new Match({ venue: venueById(c.venue), players: [playerById(c.you), playerById(c.opp)], format: 'quick', difficulty: 'pro', human: -1, seed: 1 });
    applyStart(m.sc, c.start);
    if (c.start) { assert.deepEqual(m.sc.games, c.start.games); assert.equal(m.sc.gameNo, c.start.games[0] + c.start.games[1]); }
    assert.equal(c.met(m), false, c.id + ' is not met before a ball is hit');
  }
});

test('records: a match, a season, challenge levels, the daily streak', () => {
  const r = blankRecords(), m = { sc: { winner: 0 }, stats: [{ fastest: 190, aces: 2 }, {}], longest: 9 };
  noteMatch(r, m); noteMatch(r, m); noteMatch(r, { ...m, sc: { winner: 1 } });
  assert.deepEqual([r.matches, r.wins, r.streak, r.bestStreak, r.fastest, r.aces, r.rally], [3, 2, 0, 2, 190, 2, 9]);
  noteSeason(r, play(newTour({ you: 'ferrer', year: 2026, seed: 2 })));
  assert.deepEqual([r.seasons.length, r.calendarSlams, r.yearEndNo1], [1, 1, 1]);
  assert.equal(noteChallenge(r, 'aces', 'standard'), true); assert.equal(noteChallenge(r, 'aces', 'easy'), false); assert.equal(noteChallenge(r, 'aces', 'pro'), true);
  noteDaily(r, '2026-12-31'); noteDaily(r, '2027-01-01'); noteDaily(r, '2027-01-01');
  assert.deepEqual([r.daily.streak, r.daily.tries, liveStreak(r, '2027-01-02'), liveStreak(r, '2027-01-03')], [2, 2, 2, 0]);
});

test('the daily result: score, one square a game, the streak from two days', () => {
  const text = resultText({ date: '2026-12-26', won: true, score: '6-4', games: [0, 1, 0], you: 'FER', opp: 'MOR', city: 'Paris', level: 'Standard', streak: 1, url: 'https://x/' });
  assert.equal(text, 'Prime Time Tennis · Daily 2026-12-26\nWon 6-4 · FER v MOR · Paris (Standard)\n🟩🟥🟩\nhttps://x/');
});

test('a save code round-trips records and a season, mid-slam and finished', () => {
  const r = blankRecords(); r.wins = 3; r.challenges.aces = 2;
  const mid = newTour({ you: 'kovac', year: 2026, seed: 8, calendar: 'full' }); recordResult(mid, true); recordResult(mid, false);
  for (const t of [mid, play(newTour({ you: 'ferrer', year: 2026, seed: 3 }))]) {
    const got = loadCode(saveCode(t, r));
    assert.equal(got.ok, true); assert.deepEqual(got.records, r); assert.deepEqual(got.tour ?? got.slams, JSON.parse(JSON.stringify(t)));
  }
});

test('a broken code or a made-up season is turned away', () => {
  const code = saveCode(null, blankRecords());
  assert.equal(loadCode(code.slice(0, -4)).ok, false);
  assert.equal(loadCode('hello').ok, false);
  const t = newTour({ you: 'ferrer', year: 2026, seed: 1 });
  for (const bad of [{ ...t, you: '<img>' }, { ...t, slam: 9 }, { ...t, calendar: ['nowhere'] }, { ...t, bracket: null }, { ...t, points: {} }]) assert.equal(cleanTour(bad), null);
  assert.deepEqual(cleanRecords({ wins: 'x', seasons: [{ you: 'nobody' }], challenges: { nope: 3 } }), blankRecords());
});

test('the save code carries the career and the Grand Slam tour apart, and reads an older code with a slam tour under `tour`', () => {
  const career = newTour({ you: 'moretti', calendar: 'full', seed: 4 }), slams = newTour({ you: 'moretti', calendar: 'slams', seed: 5 }), r = blankRecords();
  const both = loadCode(saveCode(career, r, slams));
  assert.equal(both.tour.seed, 4); assert.equal(both.slams.seed, 5);
  const old = loadCode(saveCode(slams, r));
  assert.equal(old.tour, null); assert.equal(old.slams.seed, 5);
});
