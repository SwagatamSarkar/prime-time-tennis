// Slice 4.2 numbers: what each AI style does on court today, AI against AI (the same opponent for all).
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../../../src/game.js';
import { venueById } from '../../../src/courts.js';
import { PLAYERS, STYLES } from '../../../src/roster.js';

const n = Number(process.argv[2] || 30), pct = (a, b) => (100 * a / Math.max(1, b)).toFixed(0);
console.log('style'.padEnd(18) + ['topspin', 'flat', 'slice', 'lob', 'drop', 'volley', 'hit at', 'net pts'].map((h) => h.padStart(8)).join(''));
for (const style of Object.keys(STYLES)) {
  const me = PLAYERS.find((p) => p.style === style && p.draw === 'men') || PLAYERS.find((p) => p.style === style);
  const k = {}; let shots = 0, depth = 0, pts = 0, net = 0;
  for (let i = 0; i < n; i++) {
    seedRandom(900 + i);
    const m = new Match({ venue: venueById('melbourne'), players: [me, PLAYERS.find((p) => p.id === 'petrovic')], format: 'quick', difficulty: 'pro', human: -1 });
    m.begin(); let came = false;
    for (let s = 0; s < 120 * 3600 && !m.done; s++) {
      m.step();
      if (Math.abs(m.pl[0].z) < 6 && m.phase === 'flight') came = true;
      for (const e of m.drain()) {
        if (e.type === 'hit' && !e.serve && e.team === 0) { k[e.kind] = (k[e.kind] || 0) + 1; shots++; depth += Math.abs(e.z); }
        if (e.type === 'point') { pts++; if (came) net++; came = false; }
      }
      if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    }
  }
  console.log(style.padEnd(18) + ['topspin', 'flat', 'slice', 'lob', 'drop'].map((x) => `${pct(k[x] || 0, shots)}%`.padStart(8)).join('') + `${pct((k.volley || 0) + (k.smash || 0), shots)}%`.padStart(8) + `${(depth / shots).toFixed(1)} m`.padStart(8) + `${pct(net, pts)}%`.padStart(8));
}
