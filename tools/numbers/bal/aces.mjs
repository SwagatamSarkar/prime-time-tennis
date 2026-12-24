// Aces by surface: AI v AI, per surface and level and roster pair. Usage: node tools/numbers/bal/aces.mjs [N]
// Aces are shown as a share of ALL points (what tools/balance.mjs reports) and per service point (about twice that, as each player serves half the points).
import { run, PLAYERS } from './lib.mjs';
const N = +process.argv[2] || 40, venues = [['melbourne', 'hard'], ['paris', 'clay'], ['london', 'grass']];
const pairs = process.env.PAIRS ? JSON.parse(process.env.PAIRS) : [['moretti', 'petrovic']];
for (const [a, b] of pairs) for (const diff of (process.env.DIFFS_LIST || 'pro').split(',')) for (const [v, s] of venues) {
  const r = run(N, { venue: v, difficulty: diff, a, b, format: 'set' });
  console.log(`${a} v ${b} ${diff.padEnd(8)} ${s.padEnd(5)} aces ${r.aces.toFixed(1)}% of points (${(r.aces * 2).toFixed(1)}% per serve point)  df ${r.df.toFixed(1)}  first in ${r.firstIn.toFixed(0)}  win ${r.win.toFixed(0)} ue ${r.ue.toFixed(0)} forced ${r.forced.toFixed(0)}  shots/pt ${r.spp.toFixed(1)}  points ${r.P}`);
}
