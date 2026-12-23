// Slice 1.4: time from a shot to its first bounce, and from the bounce to the next contact, over AI-vs-AI matches. Usage: node tools/numbers/flight.mjs
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, LAG } from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const q = (a, p) => a.length ? a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))] : NaN;
for (const venue of ['melbourne', 'paris', 'london']) {
  const toBounce = [], bounceToContact = [], total = [], hitSp = [], bncSp = [], dist = [], serveTo = [];
  for (let seed = 1; seed <= 6; seed++) {
    seedRandom(300 + seed);
    const m = new Match({ venue: venueById(venue), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', human: -1, humans: [], firstServer: seed % 2 });
    m.begin(); let hitT = null, bT = null, serve = false, hs = 0;
    for (let i = 0; i < 120 * 3600 && !m.done; i++) {
      m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
      for (const e of m.drain()) {
        if (e.type === 'hit') { // contact of the previous incoming ball
          if (hitT !== null && bT !== null) bounceToContact.push(m.t - bT);
          hitT = m.t; bT = null; hs = e.speed; serve = false;
        }
        if (e.type === 'serve') { hitT = m.t; bT = null; serve = true; hs = (e.kmh || 0) / 3.6; }
        if (e.type === 'bounce' && e.n === 1 && hitT !== null && bT === null) { bT = m.t; (serve ? serveTo : toBounce).push(m.t - hitT); if (!serve) hitSp.push(hs); }
      }
    }
  }
  console.log(`${venue}: rally shot -> first bounce ${(q(toBounce, .1)).toFixed(2)} / ${q(toBounce, .5).toFixed(2)} / ${q(toBounce, .9).toFixed(2)} s (p10/p50/p90, n ${toBounce.length}); bounce -> contact ${q(bounceToContact, .1).toFixed(2)} / ${q(bounceToContact, .5).toFixed(2)} / ${q(bounceToContact, .9).toFixed(2)} s (n ${bounceToContact.length}); serve -> bounce ${q(serveTo, .1).toFixed(2)} / ${q(serveTo, .5).toFixed(2)} / ${q(serveTo, .9).toFixed(2)} s; shot speed ${q(hitSp, .1).toFixed(0)} / ${q(hitSp, .5).toFixed(0)} / ${q(hitSp, .9).toFixed(0)} m/s`);
}
