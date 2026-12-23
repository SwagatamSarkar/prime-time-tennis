import { run, f, row, Match, TUNE, RU } from './lib.mjs';
const desc = Object.getOwnPropertyDescriptor(Match.prototype, 'pressure');
const N = Number(process.env.N || 60); Object.assign(TUNE, process.argv[2] ? JSON.parse(process.argv[2]) : {});
const origStrike = Match.prototype.strike;
for (const k of [1, 3, 6, 10]) {
  Object.defineProperty(Match.prototype, 'pressure', { get() { return desc.get.call(this) * k; }, configurable: true });
  const S = {}; const key = (m) => { const fl = RU.pressureFlags(m.sc); return fl.matchPoint || fl.setPoint ? 'set/match pt' : fl.breakPoint ? 'break pt' : fl.gamePoint ? 'game pt' : m.sc.tiebreak ? 'tiebreak' : 'normal'; };
  Match.prototype.strike = function (...a) { const s = (S[key(this)] ||= { shots: 0, err: 0 }); s.shots++; return origStrike.apply(this, a); };
  const r = run(N);
  for (const x of r.recs) if (x.error && x.reason !== 'double') { const fl = x.flags; const kk = fl.matchPoint || fl.setPoint ? 'set/match pt' : fl.breakPoint ? 'break pt' : fl.gamePoint ? 'game pt' : 'normal'; (S[kk] ||= { shots: 0, err: 0 }).err++; }
  Match.prototype.strike = origStrike;
  console.log(`x${k}  win ${f(r.win,0)} ue ${f(r.ue,0)} spp ${f(r.spp,1)} | error per shot:`, Object.entries(S).map(([a, v]) => `${a} ${f(100 * v.err / v.shots, 1)}% (${v.shots})`).join(' | '));
}
