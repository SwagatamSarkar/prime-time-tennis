// What a player keeps between matches: records, past seasons, challenges, the daily result and the save code. Pure (no DOM): main.js
// stores it under `tennis-records` and draws it. Only matches a person plays alone against the computer are recorded.
import { encodeSaveCode, decodeSaveCode } from '@prime-time/engine/modes/savecode.js';
import { PLAYERS } from './roster.js';
import { ALL_VENUES } from './courts.js';
import { TOUR_VERSION, seasonSummary, isSlamTour } from './tour.js';
import { LEVEL_IDS } from './level.js';

export const RECORDS_KEY = 'tennis-records';
export const CODE_PREFIX = 'TENNIS1';
const SEASONS_KEPT = 30;

// ---------------------------------------------------------------- challenges
/** A fixed match with a goal. `start` sets the score before the first point (a scenario: the rules of play do not change). */
export const CHALLENGES = [
  { id: 'aces', name: 'Ace machine', goal: 'Serve 3 aces in a quick set', you: 'holloway', opp: 'nakagawa', venue: 'london',
    met: (m) => m.stats[0].aces >= 3 },
  { id: 'nodouble', name: 'Clean serving', goal: 'Win a quick set without a double fault', you: 'moretti', opp: 'petrovic', venue: 'melbourne',
    met: (m) => m.sc.winner === 0 && m.stats[0].df === 0 },
  { id: 'rally', name: 'Long haul', goal: 'Play a rally of 12 shots or more', you: 'ferrer', opp: 'nakagawa', venue: 'paris',
    met: (m) => (m.longest || 0) >= 12 },
  { id: 'breaker', name: 'Tie-break', goal: 'Start at 3-3 and win the tie-break', you: 'lindqvist', opp: 'thornton', venue: 'newyork',
    start: { games: [3, 3], tiebreak: true }, met: (m) => m.sc.winner === 0 },
  { id: 'comeback', name: 'Comeback', goal: 'Win the set from 0-3 down', you: 'vasquez', opp: 'beaumont', venue: 'rome',
    start: { games: [0, 3] }, met: (m) => m.sc.winner === 0 },
  { id: 'rout', name: 'Runaway', goal: 'Win a quick set losing one game at most', you: 'lindgren', opp: 'whitaker', venue: 'montecarlo',
    met: (m) => m.sc.winner === 0 && m.sc.sets[0][1] <= 1 },
];
export const challengeById = (id) => CHALLENGES.find((c) => c.id === id) || null;
/** Put a match that has not begun at the challenge's score. */
export function applyStart(sc, start) {
  if (!start) return sc;
  sc.games = [...start.games]; sc.gameNo = start.games[0] + start.games[1];
  if (start.tiebreak) { sc.tiebreak = true; sc.tbFirst = sc.server; }
  return sc;
}

// ---------------------------------------------------------------- records
export const blankRecords = () => ({
  v: 1, matches: 0, wins: 0, streak: 0, bestStreak: 0, fastest: 0, aces: 0, rally: 0,
  titles: 0, slams: 0, calendarSlams: 0, yearEndNo1: 0,
  seasons: [],                                           // newest last: { year, you, events, pos, pts, titles, slams }
  daily: { last: '', tries: 0, streak: 0, best: 0 },
  challenges: {},                                        // id -> the hardest level passed, 1 Easy, 2 Standard, 3 Pro
});

const num = (v, max = 1e6) => Math.max(0, Math.min(max, Math.floor(+v || 0)));
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s);
const playerIds = new Set(PLAYERS.map((p) => p.id)), venueIds = new Set(ALL_VENUES.map((v) => v.id));

/** Anything read from storage or a save code, as clean records. */
export function cleanRecords(raw) {
  const o = blankRecords(); if (!raw || typeof raw !== 'object') return o;
  for (const k of ['matches', 'wins', 'streak', 'bestStreak', 'aces', 'rally', 'titles', 'slams', 'calendarSlams', 'yearEndNo1']) o[k] = num(raw[k]);
  o.fastest = num(raw.fastest, 400);
  o.seasons = (Array.isArray(raw.seasons) ? raw.seasons : []).filter((s) => s && playerIds.has(s.you)).slice(-SEASONS_KEPT)
    .map((s) => ({ year: num(s.year, 9999), you: s.you, events: num(s.events, 8), pos: num(s.pos, 8), pts: num(s.pts), titles: num(s.titles, 8), slams: num(s.slams, 4) }));
  const d = raw.daily || {};
  o.daily = { last: isDate(d.last) ? d.last : '', tries: num(d.tries, 999), streak: num(d.streak, 99999), best: num(d.best, 99999) };
  for (const c of CHALLENGES) { const n = num(raw.challenges && raw.challenges[c.id], LEVEL_IDS.length); if (n) o.challenges[c.id] = n; }
  return o;
}

/** A finished match against the computer: you are team 0. */
export function noteMatch(r, m) {
  const won = m.sc.winner === 0, s = m.stats[0];
  r.matches++; if (won) r.wins++;
  r.streak = won ? r.streak + 1 : 0; r.bestStreak = Math.max(r.bestStreak, r.streak);
  r.fastest = Math.max(r.fastest, num(s.fastest, 400)); r.aces = Math.max(r.aces, s.aces); r.rally = Math.max(r.rally, m.longest || 0);
  return r;
}

/** A tournament won. */
export function noteTitle(r, slam) { r.titles++; if (slam) r.slams++; return r; }
/** A finished season goes into the history (once: `t.done` turns true only once). */
export function noteSeason(r, t) {
  const sum = seasonSummary(t);
  r.seasons.push({ year: t.year, you: t.you, events: t.results.length, pos: sum.pos, pts: sum.pts, titles: sum.titles, slams: sum.slams });
  if (r.seasons.length > SEASONS_KEPT) r.seasons.shift();
  if (sum.calendarSlam) r.calendarSlams++;
  if (sum.yearEndNo1) r.yearEndNo1++;
  return r;
}

/** A challenge attempt that met its goal at `level` ('easy' | 'standard' | 'pro'). True when it is a new best. */
export function noteChallenge(r, id, level) {
  const n = LEVEL_IDS.indexOf(level) + 1; if (!n || !challengeById(id) || n <= (r.challenges[id] || 0)) return false;
  r.challenges[id] = n; return true;
}

// ---------------------------------------------------------------- the daily match
const dayBefore = (date) => { const [y, m, d] = date.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d - 1)).toISOString().slice(0, 10); };
/** A finished daily match: a day in a row extends the streak; a second go the same day counts as a further try. */
export function noteDaily(r, date) {
  const d = r.daily;
  if (d.last === date) { d.tries++; return d; }
  d.streak = d.last === dayBefore(date) ? d.streak + 1 : 1; d.best = Math.max(d.best, d.streak); d.last = date; d.tries = 1;
  return d;
}
/** The streak as it stands on `today` (a skipped day ends it). */
export const liveStreak = (r, today) => (r.daily.last === today || r.daily.last === dayBefore(today) ? r.daily.streak : 0);

/** The result to paste to a friend: one square per game, green won and red lost. `games` is the winner of each game in order (0 is you). */
export function resultText({ date, won, score, games, you, opp, city, level, tries = 1, streak = 0, url }) {
  return [
    `Prime Time Tennis · Daily ${date}${tries > 1 ? ` (try ${tries})` : ''}`,
    `${won ? 'Won' : 'Lost'} ${score} · ${you} v ${opp} · ${city} (${level})`,
    games.map((w) => (w === 0 ? '🟩' : '🟥')).join(''),
    streak > 1 ? `🔥 ${streak} day streak` : '',
    url,
  ].filter(Boolean).join('\n');
}

// ---------------------------------------------------------------- the save code
const obj = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
/** A saved season that the game can safely draw and play on, or null. */
export function cleanTour(t) {
  if (!obj(t) || t.v !== TOUR_VERSION || !playerIds.has(t.you)) return null;
  const draw = PLAYERS.find((p) => p.id === t.you).draw, field = PLAYERS.filter((p) => p.draw === draw).map((p) => p.id), inField = (id) => field.includes(id);
  const events = t.calendar === undefined ? 4 : Array.isArray(t.calendar) && t.calendar.length === 8 && t.calendar.every((id) => venueIds.has(id)) ? 8 : 0;
  const int = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  if (!events || t.draw !== draw || !Array.isArray(t.field) || t.field.length !== field.length || !field.every((id) => t.field.includes(id))) return null;
  if (!int(t.year, 1, 9999) || !Number.isFinite(t.seed) || !int(t.slam, 0, events) || !int(t.round, 0, 3) || !int(t.titles, 0, events)) return null;
  if (!obj(t.points) || !field.every((id) => int(t.points[id], 0, 1e6))) return null;
  if (!Array.isArray(t.results) || t.results.length !== t.slam || !t.results.every((r) => obj(r) && venueIds.has(r.venue) && typeof r.placing === 'string' && int(r.pts, 0, 1e5) && inField(r.champion))) return null;
  if (!!t.done !== (t.slam === events) || !Array.isArray(t.log)) return null;
  if (!t.done) {
    const b = t.bracket, row = (x) => Array.isArray(x) && x.every((p) => Array.isArray(p) && p.length === 2 && p.every(inField));
    if (!obj(b) || !venueIds.has(b.venue) || !Array.isArray(b.seeds) || !b.seeds.every(inField) || !Array.isArray(b.rounds) || !b.rounds.every(row)) return null;
    if (!Array.isArray(b.winners) || !b.winners.every((w) => Array.isArray(w) && w.every(inField)) || !obj(b.reached) || !b.rounds[t.round]) return null;
  }
  return t;
}
export const saveCode = (tour, records, slams = null) => encodeSaveCode(CODE_PREFIX, { tour: tour || null, slams, records });
/** { ok, tour, slams, records } or { ok: false, error }; `tour` is the career season, `slams` the Grand Slam tour (older codes hold either under `tour`). Never throws. */
export function loadCode(text) {
  const d = decodeSaveCode(CODE_PREFIX, text);
  if (!d.ok) return d;
  if (!obj(d.raw) || !obj(d.raw.records)) return { ok: false, error: 'This code holds no records.' };
  const a = cleanTour(d.raw.tour), b = cleanTour(d.raw.slams);
  return { ok: true, tour: isSlamTour(a) ? null : a, slams: isSlamTour(b) ? b : isSlamTour(a) ? a : null, records: cleanRecords(d.raw.records) };
}
