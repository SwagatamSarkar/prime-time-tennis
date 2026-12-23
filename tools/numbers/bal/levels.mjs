import { cell, PROFILES } from './human.mjs'; import { TUNE } from './lib.mjs';
const N = Number(process.env.N || 16); Object.assign(TUNE, process.argv[2] ? JSON.parse(process.argv[2]) : {});
console.log('TUNE', process.argv[2] || '{}', 'N', N);
const D = { rookie: 'rookie', pro: 'pro', champion: 'champion' };
for (const prof of (process.env.PROFS || 'perfect,good,casual').split(',')) {
  console.log(`\n-- human profile ${prof}: points won % (±95%), matches won`);
  console.log('assist \\ AI'.padEnd(12), ...Object.keys(D).map((d) => d.padEnd(22)));
  for (const assist of ['easy', 'standard', 'pro']) {
    const cells = Object.keys(D).map((d) => { const r = cell(N, { assist, diff: d, prof }); return `${r.pts.toFixed(0)}% ±${r.err.toFixed(0)}  ${r.wins}/${r.N} ue${r.ue.toFixed(0)}`.padEnd(22); });
    console.log(assist.padEnd(12), ...cells);
  }
}
