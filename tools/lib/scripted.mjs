// Shared by the determinism check and the sim fingerprints: plays a whole match through the pure sim with no browser and no human
// (the same loop as src/game.js `simulate`, but it keeps a trace of the events). The seed goes through the engine's rng, as in the game.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';

const r1 = (v) => (Number.isFinite(v) ? Math.round(v * 10) / 10 : v);
// the events that decide a match, written as short strings (position to a tenth of a metre, time to a tenth of a second)
const LINE = {
  serve: (e) => `S${e.player}${e.no}${e.kind}${e.kmh}`, fault: (e) => `F${e.player}${e.no}${e.why}`,
  hit: (e) => `H${e.player}${e.kind}${r1(e.speed)}@${r1(e.x)},${r1(e.z)}`, bounce: (e) => `B${e.n}@${r1(e.x)},${r1(e.z)}`,
  net: () => 'N', cord: () => 'C', let: () => 'L', point: (e) => `P${e.winner}${e.reason}${e.shots}`,
  game: (e) => `G${e.winner}`, set: (e) => `T${e.winner}`, match: (e) => `M${e.winner}`, challenge: (e) => `Q${e.team}${e.kind}`, verdict: (e) => `V${e.overturn ? 1 : 0}`,
};

/** Play one match. `o`: { venue, a, b, format, difficulty, doubles, partners: [idA, idB], firstServer }. Returns { m, trace, steps }. */
export function playMatch(seed, o = {}) {
  seedRandom(seed);
  const doubles = !!o.doubles;
  const m = new Match({
    venue: venueById(o.venue || 'melbourne'), players: [playerById(o.a || 'moretti'), playerById(o.b || 'petrovic')], format: o.format || 'quick',
    difficulty: o.difficulty || 'pro', assist: o.assist || 'standard', human: -1, humans: [], firstServer: o.firstServer ?? seed % 2,
    doubles, partners: doubles ? [playerById(o.partners ? o.partners[0] : 'ferrer'), playerById(o.partners ? o.partners[1] : 'vasquez')] : undefined,
  });
  const trace = []; let steps = 0;
  m.begin();
  for (const max = 120 * 3600 * 2; steps < max && !m.done; steps++) {
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) { const f = LINE[e.type]; if (f) trace.push(f(e)); }
  }
  trace.push(`end:${m.sc.sets.map((s) => s.join('-')).join(',')}:${m.done ? 'done' : 'unfinished'}`);
  return { m, trace, steps };
}
