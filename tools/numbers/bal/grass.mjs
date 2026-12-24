// Grass dials (read-only): override SURFACES.grass per run and report aces and the mix on London. Usage: node tools/numbers/bal/grass.mjs [N] '[{"e":0.70},{"mu":0.4}]'
import { run } from './lib.mjs';
const { SURFACES } = await import(new URL('../../../src/courts.js', import.meta.url).pathname);
const N = +process.argv[2] || 30, grid = JSON.parse(process.argv[3] || '[{}]'), orig = { ...SURFACES.grass };
for (const g of grid) {
  Object.assign(SURFACES.grass, orig, g); const row = [];
  for (const [a, b] of [['moretti', 'petrovic'], ['holloway', 'whitaker'], ['nakagawa', 'marchetti']]) { const r = run(N, { venue: 'london', difficulty: 'pro', a, b, format: 'set' }); row.push(`${a.slice(0, 4)}/${b.slice(0, 4)} aces ${r.aces.toFixed(1)} (${(2 * r.aces).toFixed(0)}/serve pt) df ${r.df.toFixed(1)} 1st ${r.firstIn.toFixed(0)} spp ${r.spp.toFixed(1)}`); }
  console.log(JSON.stringify(g), '|', row.join(' | '));
}
