// The built hold on the finished 1.6 sim: points won by the scripted human at hold 0 / 150 / 300 ms. N=24 node tools/numbers/bal/holdbuilt.mjs
import { cell } from './human.mjs';
const N = Number(process.env.N || 24);
for (const [assist, diff, name] of [['standard', 'pro', 'Standard'], ['pro', 'champion', 'Pro'], ['easy', 'rookie', 'Easy']]) for (const prof of ['perfect', 'good']) {
  console.log(name.padEnd(9), prof.padEnd(8), [0, 150, 300].map((h) => { const r = cell(N, { assist, diff, prof, holdMs: h }); return `${r.pts.toFixed(0)}±${r.err.toFixed(0)}`.padEnd(7); }).join(' '));
}
