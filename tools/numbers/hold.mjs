// Slice 1.5 numbers: how much time a hold leaves. Time from the opponent's shot (or serve) to the human's contact, over AI-vs-AI matches (both sides' shots count as "incoming").
// A hold of h seconds, released to hit, must START at contact - LAG - h; the player also needs a reaction time (R) to see the shot before pressing.
// Share of balls where h + LAG + R exceeds the time available = holds that cannot be completed. Usage: node tools/numbers/hold.mjs. Read-only; reports, never fails.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, LAG } from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const q = (a, p) => !a.length ? NaN : a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const rally = [], ret = [], vol = [];
for (const venue of ['melbourne', 'paris', 'london']) for (let seed = 1; seed <= 6; seed++) {
  seedRandom(300 + seed);
  const m = new Match({ venue: venueById(venue), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', human: -1, humans: [], firstServer: seed % 2 });
  m.begin(); let t0 = null, kind = null;
  for (let i = 0; i < 120 * 3600 && !m.done; i++) {
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) {
      if (e.type === 'serve') { t0 = m.t; kind = 'ret'; }
      else if (e.type === 'hit' && !e.serve) { if (t0 !== null) (kind === 'ret' ? ret : e.kind === 'volley' || e.kind === 'smash' ? vol : rally).push(m.t - t0); t0 = m.t; kind = 'rally'; }
    }
  }
}
const row = (n, a) => { const R = 0.25; const f = (h) => (100 * a.filter((t) => t < h + LAG + R).length / a.length).toFixed(0) + '%'; return `${n.padEnd(22)} n ${String(a.length).padStart(5)}  p5/p10/p50/p90 ${[.05, .1, .5, .9].map((p) => q(a, p).toFixed(2)).join(' / ')} s   cannot finish a hold (reaction 0.25 s) of 0 ${f(0)}  150 ${f(0.15)}  300 ${f(0.3)}  450 ${f(0.45)}  600 ${f(0.6)}`; };
console.log(row('rally shot -> contact', rally)); console.log(row('serve -> return contact', ret)); if (vol.length) console.log(row('volley/smash -> contact', vol));
console.log(`LAG ${LAG} s: a hold of h released to hit puts the racket on the ball h + ${LAG} s after the press; the contact POINT is unchanged if the release is timed like today's press.`);
