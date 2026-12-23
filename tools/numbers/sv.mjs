// Slice 1.4: serve to bounce, and bounce to return contact, and serve speeds. Usage: node tools/numbers/sv.mjs
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const q = (a, p) => a.slice().sort((x, y) => x - y)[Math.floor(p * (a.length - 1))];
const tb = [], bc = [], sp = [];
for (let seed = 1; seed <= 6; seed++) { seedRandom(300 + seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', human: -1, humans: [], firstServer: seed % 2 });
  m.begin(); let sT = null, bT = null;
  for (let i = 0; i < 120 * 3600 && !m.done; i++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) { if (e.type === 'serve') { sT = m.t; bT = null; sp.push(e.kmh); }
      else if (e.type === 'bounce' && sT !== null && bT === null && e.serve) { bT = m.t; tb.push(m.t - sT); }
      else if (e.type === 'hit' && bT !== null) { bc.push(m.t - bT); bT = null; sT = null; } } } }
console.log(`serve -> bounce ${q(tb,.1).toFixed(2)} / ${q(tb,.5).toFixed(2)} / ${q(tb,.9).toFixed(2)} s (n ${tb.length}); bounce -> return contact ${q(bc,.1).toFixed(2)} / ${q(bc,.5).toFixed(2)} / ${q(bc,.9).toFixed(2)} s (n ${bc.length}); serve speed ${q(sp,.1)} / ${q(sp,.5)} / ${q(sp,.9)} km/h`);
