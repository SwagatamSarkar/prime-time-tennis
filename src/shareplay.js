// Seeds for a match: a random one, today's daily match, or one from a share link. The link format, the date key and the daily
// seed come from the engine; this file only decides what a tennis link carries (the seed, the build, the players, venue, format).
import { randomSeed } from '@prime-time/engine/core/rng.js';
import { dateKey, dailySeed, makeShareHash, readShareParams, shareNote } from '@prime-time/engine/modes/share.js';
import { PLAYERS } from './roster.js';
import { VENUES, ALL_VENUES, venueId } from './courts.js';

export const SHARE_KEY = 'tennis';
const FORMAT_IDS = ['quick', 'set', 'best3'];
const pid = new Set(PLAYERS.map((p) => p.id)), vid = new Set(ALL_VENUES.map((v) => v.id));
const pickFrom = (arr, seed, salt) => arr[(seed >>> (salt * 3)) % arr.length];

/** Today's match: the same slam, draw and two players for everyone on the same date and build. */
export function dailyGame(date, build) {
  const seed = dailySeed(date, build), venue = pickFrom(VENUES, seed, 1).id, draw = (seed >>> 5) % 2 ? 'men' : 'women';
  const pool = PLAYERS.filter((p) => p.draw === draw), a = pickFrom(pool, seed, 2);
  let b = pickFrom(pool, seed, 3); if (b.id === a.id) b = pool[(pool.indexOf(b) + 1) % pool.length];
  return { kind: 'daily', date, seed, venue, you: a.id, opp: b.id, format: 'set' };
}
export const randomGame = (setup = {}) => ({ kind: 'random', seed: randomSeed(), ...setup });
export const linkFor = ({ seed, build, you, opp, venue, format, time, weather, difficulty }) =>
  makeShareHash(SHARE_KEY, { y: you || '', o: opp || '', v: venue || '', f: format || '', t: time || '', w: weather || '', d: difficulty || '' }, seed, build);
export function gameFromLink(text) {
  const r = readShareParams(text, SHARE_KEY);
  if (!r) return null;
  const get = (k) => (r.params && typeof r.params.get === 'function' ? r.params.get(k) : null);
  const y = get('y'), o = get('o'), v = venueId(get('v')), f = get('f');
  return { kind: 'shared', seed: r.seed, build: r.build, you: pid.has(y) ? y : null, opp: pid.has(o) ? o : null, venue: vid.has(v) ? v : null, format: FORMAT_IDS.includes(f) ? f : null, time: get('t') || null, weather: get('w') || null, difficulty: get('d') || null };
}
export { dateKey, shareNote };
