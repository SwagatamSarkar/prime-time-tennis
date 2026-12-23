import { run, f, TUNE } from './lib.mjs';
const base = { ...TUNE }; const N = Number(process.env.N || 30);
const C = { base: {}, A: { err: 2.2, aiAgg: 5, vb: 2.6 }, B: { err: 2.0, aiAgg: 4, vb: 2.4, vs: 2.0 } };
const pairs = [['moretti', 'whitaker'], ['petrovic', 'lindgren'], ['moretti', 'petrovic']];
for (const [name, c] of Object.entries(C)) {
  Object.assign(TUNE, base, c);
  console.log('== candidate', name, JSON.stringify(c));
  for (const [a, b] of pairs) {
    let line = `${a} v ${b}:`.padEnd(24);
    let tw = 0, tn = 0, ue = 0, win = 0, fo = 0, P = 0;
    for (const v of ['melbourne', 'paris', 'london', 'newyork']) { const r = run(N, { a, b, venue: v }); tw += r.aWon; tn += N; ue += r.tot.ue; win += r.tot.win; fo += r.tot.forced; P += r.P; line += ` ${v.slice(0, 3)} ${r.aWon}/${N} (ue${f(r.ue, 0)} w${f(r.win, 0)} 1st${f(r.firstIn, 0)})`; }
    console.log(line, ` => A ${f(100 * tw / tn, 0)}%  ue ${f(100 * ue / P, 0)} win ${f(100 * win / P, 0)} forced ${f(100 * fo / P, 0)}`);
  }
}
