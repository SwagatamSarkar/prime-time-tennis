import { run, f, TUNE } from './lib.mjs';
const base = { ...TUNE }; const N = Number(process.env.N || 20);
const cells = JSON.parse(process.argv[2]);
console.log('dial'.padEnd(34), 'first  ace  df  win   ue forced  spp  pts/m  min  Awon');
for (const c of cells) {
  Object.assign(TUNE, base, c);
  const r = run(N);
  console.log(JSON.stringify(c).padEnd(34), `${f(r.firstIn,0).padStart(4)}% ${f(r.aces).padStart(4)} ${f(r.df).padStart(4)} ${f(r.win,0).padStart(4)} ${f(r.ue,0).padStart(4)} ${f(r.forced,0).padStart(5)} ${f(r.spp,1).padStart(5)} ${f(r.ppm,0).padStart(5)} ${f(r.minutes,0).padStart(4)}  ${r.aWon}/${N}`);
}
