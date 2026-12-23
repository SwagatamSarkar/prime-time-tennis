import { cell } from './human.mjs'; import { Match, TUNE, G } from './lib.mjs';
const { riskErr } = G; const N = Number(process.env.N || 16);
const POWER_TAP = 0.55; void POWER_TAP;
const OPTS = {
  'R0 as built': {},
  'R1 gentler risk (0.9+0.3p^2)': { risk: (p) => (0.9 + 0.3 * p * p) / (0.9 + 0.3 * 0.55 * 0.55) },
  'R2 flat risk (none)': { risk: () => 1 },
  'R3 AI weaker vs pace (+0.6 err at 54 m/s)': { pace: 0.6 },
  'R4 gentler risk + AI vs pace 0.4': { risk: (p) => (0.9 + 0.3 * p * p) / (0.9 + 0.3 * 0.55 * 0.55), pace: 0.4 },
  'R5 built risk + AI vs pace 1.0': { pace: 1.0 },
};
const orig = Match.prototype.strike; const E0 = TUNE.err;
const wrap = (o) => { Match.prototype.strike = function (pl, plan, Q, side, dist) {
  let k = 1;
  if (pl.human) { if (o.risk) { const p = Math.min(1, Math.max(0.15, plan.power ?? 0.6)); k = o.risk(p) / riskErr(p); } }
  else if (o.pace) { const sp = this.ball.speed || 25; k = 1 + o.pace * Math.min(1, Math.max(0, (sp - 24) / 30)); }
  TUNE.err = E0 * k; try { return orig.call(this, pl, plan, Q, side, dist); } finally { TUNE.err = E0; } }; };
Object.assign(TUNE, process.argv[2] ? JSON.parse(process.argv[2]) : {}); const E1 = TUNE.err;
console.log('TUNE', JSON.stringify(TUNE), 'N', N, ' (points won %, ±95%)  hold 0 / 150 / 300 ms');
for (const [name, o] of Object.entries(OPTS)) { wrap(o);
  for (const [assist, diff] of [['standard', 'pro'], ['pro', 'champion']]) for (const prof of ['perfect', 'good']) {
    const cs = [0, 150, 300].map((h) => { const r = cell(N, { assist, diff, prof, holdMs: h }); return `${r.pts.toFixed(0)}±${r.err.toFixed(0)}`.padEnd(7); });
    console.log(name.padEnd(42), (assist === 'standard' ? 'Standard' : 'Pro').padEnd(9), prof.padEnd(8), cs.join(' '));
  } }
Match.prototype.strike = orig; void E1;
