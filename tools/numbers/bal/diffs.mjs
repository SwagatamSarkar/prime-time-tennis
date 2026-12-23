// Mix at each AI level for a DIFFICULTY override: DIFFS='{"champion":{"skill":0.05,"speed":-0.03}}' N=40 node tools/numbers/bal/diffs.mjs
import { run, f, row } from './lib.mjs';
const N = Number(process.env.N || 40);
for (const d of ['rookie', 'pro', 'champion']) for (const v of ['melbourne', 'paris', 'london']) { const r = run(N, { difficulty: d, venue: v, format: 'quick' }); console.log(d.padEnd(9), v.padEnd(10), row(r).replace(/ A won.*/, '')); }
