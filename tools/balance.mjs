// Plays seeded AI-vs-AI matches and prints how tennis-like they are. Usage: node tools/balance.mjs [matches] [venue] [formatId] [a] [b]
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { simulate, TUNE } from '../src/game.js';
if (process.env.TUNE) Object.assign(TUNE, JSON.parse(process.env.TUNE));
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
const n = Number(process.argv[2] || 6), venue = venueById(process.argv[3] || 'melbourne'), fmt = process.argv[4] || 'set';
const a = playerById(process.argv[5] || 'moretti'), b = playerById(process.argv[6] || 'petrovic');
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
