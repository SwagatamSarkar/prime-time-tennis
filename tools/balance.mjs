// Plays seeded AI-vs-AI matches and prints how tennis-like they are. Usage: node tools/balance.mjs [matches] [venue] [formatId] [a] [b]
//   node tools/balance.mjs --check     compare the point statistics with tools/balance.baseline.json (exit 1 outside the drift band)
//   node tools/balance.mjs --update    rewrite the baseline (only when a change to play is meant; say why in the commit)
// The baseline: 24 seeded quick matches, Moretti v Petrovic, on each surface (Melbourne hard, Paris clay, London grass) at the Standard AI, and
// Melbourne at the Easy and Pro AIs. The drift band is in BAND below (docs/Slice 1.6 numbers.md, section 5).
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate, TUNE } from '../src/game.js';
if (process.env.TUNE) Object.assign(TUNE, JSON.parse(process.env.TUNE));
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
const ARGS = process.argv.slice(2).filter((x) => !x.startsWith('--')), MODE = process.argv.includes('--update') ? 'update' : process.argv.includes('--check') ? 'check' : null;
const n = Number(ARGS[0] || 6), venue = venueById(ARGS[1] || 'melbourne'), fmt = ARGS[2] || 'set';
const a = playerById(ARGS[3] || 'moretti'), b = playerById(ARGS[4] || 'petrovic');

// ---- the baseline and the gate
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const BASE = fileURLToPath(new URL('./balance.baseline.json', import.meta.url));
const BAND = { first: 2, aces: 2, df: 1, win: 3, ue: 3, forced: 3, spp: 0.10 };   // points (percent) except spp, a fraction of the baseline
const CELLS = [['melbourne', 'pro'], ['paris', 'pro'], ['london', 'pro'], ['melbourne', 'rookie'], ['melbourne', 'champion']];
function cell(venueId, difficulty, count = 24) {
  const t = { P: 0, f1: 0, f1in: 0, aces: 0, df: 0, win: 0, ue: 0, forced: 0, shots: 0 }, v = venueById(venueId);
  for (let i = 0; i < count; i++) {
    seedRandom(1000 + i);
    const m = simulate({ venue: v, players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty, firstServer: i % 2 });
    const s = m.stats, sum = (k) => s[0][k] + s[1][k];
    t.P += sum('ptsWon'); t.aces += sum('aces'); t.df += sum('df'); t.win += sum('winners'); t.ue += sum('ue'); t.forced += sum('forced'); t.f1 += sum('firstTotal'); t.f1in += sum('firstIn'); t.shots += s[0].shots + s[1].shots;
  }
  const pc = (x) => Math.round(1000 * x / t.P) / 10;
  return { first: Math.round(1000 * t.f1in / t.f1) / 10, aces: pc(t.aces), df: pc(t.df), win: pc(t.win), ue: pc(t.ue), forced: pc(t.forced), spp: Math.round(100 * t.shots / t.P) / 100 };
}
if (MODE) {
  const now = {}; for (const [v, d] of CELLS) now[`${v}/${d}`] = cell(v, d);
  if (MODE === 'update') { writeFileSync(BASE, JSON.stringify(now, null, 1) + '\n'); console.log('balance baseline written:', Object.keys(now).join(', ')); process.exit(0); }
  if (!existsSync(BASE)) { console.log('no tools/balance.baseline.json yet: run with --update'); process.exit(1); }
  const was = JSON.parse(readFileSync(BASE, 'utf8')); let bad = 0;
  for (const k of Object.keys(was)) for (const m of Object.keys(BAND)) {
    const a = was[k][m], b = now[k] && now[k][m], tol = m === 'spp' ? a * BAND.spp : BAND[m], off = b === undefined || Math.abs(b - a) > tol;
    if (off) { bad++; console.log(`DRIFT ${k} ${m}: baseline ${a}, now ${b} (band +-${tol.toFixed(1)})`); }
  }
  for (const k of Object.keys(now)) if (!was[k]) { bad++; console.log(`NEW cell ${k}: run with --update`); }
  console.log(bad ? `BALANCE DRIFTED: ${bad} number(s) outside the band. If play was meant to change, run with --update and say so in the commit.` : `Balance matches the baseline: ${Object.keys(was).length} cells inside the band.`);
  process.exit(bad ? 1 : 0);
}
const T = { points: 0, rally: 0, serves1: 0, in1: 0, aces: 0, df: 0, win: 0, ue: 0, forced: 0, hold: 0, games: 0, wins0: 0, ms: 0, steps: 0 };
const t0 = performance.now();
for (let i = 0; i < n; i++) {
  seedRandom(1000 + i);
  const m = simulate({ venue, players: [a, b], format: fmt, difficulty: 'pro', firstServer: i % 2 });
  const s = m.stats, sum = (k) => s[0][k] + s[1][k];
  T.points += sum('ptsWon'); T.aces += sum('aces'); T.df += sum('df'); T.win += sum('winners'); T.ue += sum('ue'); T.forced += sum('forced');
  T.serves1 += sum('firstTotal'); T.in1 += sum('firstIn'); T.wins0 += m.sc.winner === 0 ? 1 : 0;
  T.games += m.sc.sets.reduce((x, y) => x + y[0] + y[1], 0); T.rally += m.stats[0].shots + m.stats[1].shots; T.steps += m.t;
  if (!m.done) console.log('NOT DONE', i, m.phase, m.t, JSON.stringify(m.sc));
  else console.log(`match ${i}: ${m.sc.sets.map((x) => x.join('-')).join(' ')}  points ${sum('ptsWon')}  ${Math.round(m.t / 60)} min sim time`);
}
const P = T.points;
console.log(`\n${n} matches on ${venue.surface} (${a.short} v ${b.short})  ${((performance.now() - t0) / 1000).toFixed(1)} s wall`);
console.log(`points ${P}  games ${T.games}  shots/point ${(T.rally / P).toFixed(2)}`);
console.log(`first serve in ${(100 * T.in1 / T.serves1).toFixed(0)}%  aces ${(100 * T.aces / P).toFixed(1)}% of points  double faults ${(100 * T.df / P).toFixed(1)}%`);
console.log(`winners ${(100 * T.win / P).toFixed(0)}%  unforced ${(100 * T.ue / P).toFixed(0)}%  forced ${(100 * T.forced / P).toFixed(0)}%  of points`);
console.log(`player A won ${T.wins0} of ${n}`);
