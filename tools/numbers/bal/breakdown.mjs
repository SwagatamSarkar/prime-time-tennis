import { run, f, row } from './lib.mjs';
const r = run(Number(process.argv[2] || 30)); console.log(row(r), `(${f(r.wall)}s)`);
const E = r.recs.filter((x) => x.error); console.log('errors', E.length, 'of', r.recs.length, 'points');
const by = (key, fn, list = E) => { const m = {}; for (const x of list) { const k = fn(x); m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => a[0] > b[0] ? 1 : -1).map(([k, v]) => `${k}:${f(100 * v / list.length, 0)}%`).join('  '); };
console.log('reason   ', by('', (x) => x.reason));
console.log('error by serve/rally', by('', (x) => x.reason === 'double' ? 'double' : x.rally <= 1 ? 'ret/1st shot' : x.rally <= 3 ? '2-3' : x.rally <= 6 ? '4-6' : '7+'));
console.log('kind     ', by('', (x) => x.kind || 'none'));
console.log('Q bucket ', by('', (x) => x.q == null ? 'n/a' : x.q < 0.34 ? '<.34' : x.q < 0.5 ? '.34-.5' : x.q < 0.7 ? '.5-.7' : '>=.7'));
console.log('stretch  ', by('', (x) => x.stretch == null ? 'n/a' : x.stretch < 0.3 ? '<.3' : x.stretch < 0.62 ? '.3-.62' : '>.62'));
// error rate per pressure level, as share of points at that pressure
const P = {}; for (const x of r.recs) { const k = x.pres.toFixed(2); (P[k] ||= { n: 0, ue: 0, fe: 0, df: 0 }).n++; if (x.error) (x.stretch > 0.62 || x.q < 0.34 ? P[k].fe++ : P[k].ue++); if (x.reason === 'double') P[k].df++; }
console.log('pressure level: points, %error, %unforced-ish');
for (const k of Object.keys(P).sort()) console.log(' ', k, P[k].n, f(100 * (P[k].ue + P[k].fe) / P[k].n, 0) + '%', f(100 * P[k].ue / P[k].n, 0) + '%');
