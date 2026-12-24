// Easy aids against Champion: scripted good and casual players, Easy assist, grid over reach and movement help (TUNE easyReach, easyHelp).
// node tools/numbers/bal/easyaids.mjs [N] '[{"easyReach":0.3,"easyHelp":0.5}]'  
import { cell } from './human.mjs';
import { TUNE } from './lib.mjs';
const N = +process.argv[2] || 24, grid = JSON.parse(process.argv[3] || '[{}]'), base = { ...TUNE };
for (const g of grid) {
  Object.assign(TUNE, base, g); const row = [];
  for (const [diff, prof] of [['champion', 'good'], ['champion', 'casual'], ['rookie', 'good'], ['rookie', 'casual']]) { const c = cell(N, { assist: 'easy', diff, prof, format: 'set' }); row.push(`${diff}/${prof} ${c.pts.toFixed(0)}±${c.err.toFixed(0)} w${c.wins}/${c.N}`); }
  console.log(JSON.stringify(g), '|', row.join(' | '));
}
