// The career season: a calendar year of events, an eight-player draw at each (quarter-final, semi-final, final). The calendar is the four
// slams alone (the Grand Slam tour), or a full season with a smaller event on the same surface before each slam.
// You play your own matches; every other match is settled here from the ratings. Pure data and functions, no DOM: main.js keeps the
// saved state in localStorage and asks this file what comes next.
import { PLAYERS, overall } from './roster.js';
import { VENUES, EVENTS, venueById } from './courts.js';

export const ROUND_NAMES = ['Quarter-final', 'Semi-final', 'Final'];
/** Ranking points for how far a player got at a slam: out in the quarters, the semis, runner-up, champion. */
export const SLAM_POINTS = [180, 360, 720, 1300];
/** The smaller events pay about a quarter of a slam. */
export const EVENT_POINTS = [45, 90, 180, 300];
export const TOUR_VERSION = 1;
export const CALENDARS = ['slams', 'full'];

/** A small seeded generator (the tour has its own, so it never touches the match's random numbers). */
function mulberry(a) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const byId = (id) => PLAYERS.find((p) => p.id === id);
/** The chance `a` beats `b` on a surface, from the ratings (a stronger player wins most of the time, never always). */
export function winChance(aId, bId, surface) {
  const a = overall(byId(aId), surface), b = overall(byId(bId), surface);
  return 1 / (1 + Math.exp(-(a - b) * 13));
}

/** The venues of a season in order. A full one puts a circuit event on the same surface (drawn from the seed) before each slam. */
export function calendarFor(kind, seed) {
  if (kind !== 'full') return VENUES.map((v) => v.id);
  const r = mulberry(seed + 911);
  return VENUES.flatMap((s) => { const pool = EVENTS.filter((e) => e.surface === s.surface); return [pool[Math.floor(r() * pool.length)].id, s.id]; });
}
/** The venue ids of this season. A season saved before the calendar existed is the four slams. */
export const calendarOf = (t) => t.calendar || VENUES.map((v) => v.id);
export const isSlamId = (id) => VENUES.some((v) => v.id === id);
export const pointsFor = (venueId) => (isSlamId(venueId) ? SLAM_POINTS : EVENT_POINTS);

/** A fresh season for a player: points at zero, the first event about to start. `seedPoints` (last season's) orders the first draw. */
export function newTour({ you, year = new Date().getFullYear(), seed = (Math.random() * 2 ** 31) | 0, calendar = 'slams', seedPoints = null }) {
  const draw = byId(you).draw, field = PLAYERS.filter((p) => p.draw === draw).map((p) => p.id);
  const t = { v: TOUR_VERSION, year, seed, you, draw, field, slam: 0, round: 0, alive: true, done: false, points: Object.fromEntries(field.map((id) => [id, 0])), results: [], titles: 0, bracket: null, log: [] };
  if (calendar === 'full') t.calendar = calendarFor(calendar, seed);
  startSlam(t, seedPoints);
  return t;
}

/** Seed the field by points (ties by the roster's world rank) and set the quarter-finals 1v8, 4v5, 3v6, 2v7. */
function startSlam(t, seedPoints = null) {
  const by = seedPoints || t.points, order = [...t.field].sort((a, b) => (by[b] || 0) - (by[a] || 0) || byId(a).rank - byId(b).rank);
  const s = (n) => order[n - 1];
  t.bracket = { venue: calendarOf(t)[t.slam], seeds: order, rounds: [[[s(1), s(8)], [s(4), s(5)], [s(3), s(6)], [s(2), s(7)]]], winners: [], reached: Object.fromEntries(t.field.map((id) => [id, 0])) };
  t.round = 0; t.alive = true;
}

/** The match the player has to play next, or null when the season is over or they are out of this slam. */
export function nextMatch(t) {
  if (t.done || !t.alive) return null;
  const pair = t.bracket.rounds[t.round].find((m) => m.includes(t.you));
  if (!pair) return null;
  const opp = pair[0] === t.you ? pair[1] : pair[0];
  return { slam: t.slam, venue: t.bracket.venue, round: t.round, roundName: t.round === 2 ? 'Final' : ROUND_NAMES[t.round], opp, seed: t.bracket.seeds.indexOf(t.you) + 1, oppSeed: t.bracket.seeds.indexOf(opp) + 1 };
}

const surfaceOf = (venueId) => venueById(venueId).surface;

/** Settle every match of the current round except the player's, then move the draw on. `userWon` is the result of the player's own match. */
function playRound(t, userWon) {
  const br = t.bracket, rnd = br.rounds[t.round], r = mulberry(t.seed + t.slam * 101 + t.round * 13 + 7), surface = surfaceOf(br.venue), winners = [];
  for (const [a, b] of rnd) {
    let w;
    if (a === t.you || b === t.you) w = userWon ? t.you : (a === t.you ? b : a);
    else w = r() < winChance(a, b, surface) ? a : b;
    const l = w === a ? b : a; br.reached[l] = t.round; winners.push(w); br.reached[w] = t.round + 1;
  }
  br.winners[t.round] = winners;
  if (t.round < 2) {
    const next = []; for (let i = 0; i < winners.length; i += 2) next.push([winners[i], winners[i + 1]]);
    br.rounds[t.round + 1] = next;
  }
}

/**
 * The player's own match is over. Records it, plays out the rest of the round (and, if the player is out, the rest of the slam), and when
 * the slam is finished gives out the points and sets up the next slam or ends the season. Returns { slamOver, champion, done }.
 */
export function recordResult(t, userWon, score = '') {
  const m = nextMatch(t); if (!m) return { slamOver: false };
  t.log.push({ slam: t.slam, round: m.round, opp: m.opp, won: !!userWon, score });
  playRound(t, userWon);
  if (!userWon) t.alive = false;
  t.round++;
  // someone not in the draw any more: play the remaining rounds out
  while (t.round < 3 && !t.alive) { playRound(t, false); t.round++; }
  if (t.round < 3) return { slamOver: false, done: false };
  return finishSlam(t);
}

function finishSlam(t) {
  const br = t.bracket, champ = br.winners[2][0];
  for (const id of t.field) { const reached = br.reached[id], pts = pointsFor(br.venue)[Math.min(3, reached)]; t.points[id] += pts; }
  const youReached = br.reached[t.you], youPts = pointsFor(br.venue)[Math.min(3, youReached)];
  const placing = youReached >= 3 ? 'Champion' : youReached === 2 ? 'Runner-up' : youReached === 1 ? 'Semi-finalist' : 'Quarter-finalist';
  if (champ === t.you) t.titles++;
  t.results.push({ slam: t.slam, venue: br.venue, placing, pts: youPts, champion: champ, bracket: JSON.parse(JSON.stringify({ rounds: br.rounds, winners: br.winners })) });
  t.slam++;
  if (t.slam >= calendarOf(t).length) { t.done = true; t.alive = false; t.bracket = null; t.finalRank = standings(t).findIndex((x) => x.id === t.you) + 1; return { slamOver: true, champion: champ, done: true, placing }; }
  startSlam(t);
  return { slamOver: true, champion: champ, done: false, placing };
}

/** The ranking table: points, highest first (ties by world rank). */
export function standings(t) {
  return t.field.map((id) => ({ id, pts: t.points[id] })).sort((a, b) => b.pts - a.pts || byId(a.id).rank - byId(b.id).rank).map((x, i) => ({ ...x, pos: i + 1 }));
}
/** The slams the player has won this season. */
export const slamTitles = (t) => t.results.filter((r) => r.champion === t.you && isSlamId(r.venue)).length;
/** At the end of the season: how it reads. */
export function seasonSummary(t) {
  const st = standings(t), you = st.find((x) => x.id === t.you), top = st[0];
  return { pos: you.pos, pts: you.pts, titles: t.titles, slams: slamTitles(t), calendarSlam: slamTitles(t) === VENUES.length, yearEndNo1: top.id === t.you, champion: top.id };
}

/** Where each round of the current draw stands, for the bracket view: rows of [a, b, winner|null]. */
export function bracketView(t) {
  if (!t.bracket) return null;
  const br = t.bracket;
  return [0, 1, 2].map((r) => (br.rounds[r] || []).map(([a, b]) => ({ a, b, w: br.winners[r] ? br.winners[r][br.rounds[r].findIndex((x) => x[0] === a && x[1] === b)] : null })));
}

export const TOUR_KEY = 'tennis-tour';                                   // the career's saved season
export const SLAM_KEY = 'tennis-slams';                                  // the Grand Slam tour's, so neither can overwrite the other
/** The Grand Slam tour (four events) rather than a career season. Until 0.24.2 both were saved under TOUR_KEY. */
export const isSlamTour = (t) => !!t && calendarOf(t).length === VENUES.length;
