// Slice 1.5 numbers (power): copy of win.mjs; forces the human's power and can apply a PROPOSED risk curve by wrapping Match.strike at run time (no sim file changes).
// Usage: N=12 node tools/numbers/power.mjs curve|risk|hold   Read-only; reports, never fails.
// (base text) Slice 1.4 numbers: a scripted human (perfect movement to the sim's own plan, timing error on the press) against the AI.
// Usage: N=4 node tools/numbers/win.mjs sweep|jitter   (sweep: fixed press offsets; jitter: press error sd). Read-only; reports, never fails.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import * as G from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const { Match, LAG, SERVE_LAG, TOSS_APEX_T, TUNE, KINDS } = G;
const rows = [];
function run(seed, { assist, mu, sigma, serveMu = mu, serveSigma = sigma, diff = 'pro', power = null, errF = null, marF = null }) {
  seedRandom(seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: diff, assist, human: 0, firstServer: seed % 2 });
  const rec = { hits: [], whiffs: 0, swings: 0, serveOff: [], pw: [], spd: [] };
  const rr = seed * 7919 % 2147483647; let s = rr || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  const gs = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };   // ~N(0,1)
  const hs0 = m.humanShot.bind(m), st0 = m.strike.bind(m);
  if (power !== null) m.humanShot = function (...a) { const p = hs0(...a); p.power = typeof power === 'function' ? power() : power; return p; };
  m.strike = function (pl, plan, Q, side, dist) {            // proposed curve: scale error and net margin by power for the human only
    if (!pl.human || (!errF && !marF)) { if (pl.human && plan.power !== undefined) { rec.pw.push(plan.power); } return st0(pl, plan, Q, side, dist); }
    const k = KINDS[plan.kind] || KINDS.topspin, e0 = TUNE.err, m0 = k.margin, p = plan.power ?? 0.6;
    if (errF) TUNE.err = e0 * errF(p); if (marF) k.margin = m0 * marF(p);
    try { return st0(pl, plan, Q, side, dist); } finally { TUNE.err = e0; k.margin = m0; }
  };
  const c0 = m.contact.bind(m);
  m.contact = function (pl) {
    if (pl.human) {
      const b = this.ball, rel = (b.x - pl.x) * pl.end * pl.hand, fr = (b.z - pl.z) * -pl.end, side = rel >= -0.05 ? 'fh' : 'bh', ideal = side === 'fh' ? 0.85 : -0.68;
      const dLat = rel - ideal, dFr = fr - 0.3, sp = Math.max(3, Math.hypot(b.vx, b.vz));
      rec.swings++; const before = this.drain ? 0 : 0; rec.last = { dFr, dLat, ms: dFr / sp * 1000, sp, y: b.y };
    }
    return c0(pl);
  };
  const press = { done: false, at: 0 }, ev0 = [];
  m.begin();
  let pressAt = null, lastPlan = null, serveAt = null;
  for (let i = 0; i < 120 * 3600 && !m.done; i++) {
    const h = m.pl[0];
    if (m.phase === 'flight' && h.plan && m.ball.lastHitter !== h.team && !h.swing && !m.ball.dead) {
      if (lastPlan !== h.plan) { lastPlan = h.plan; pressAt = h.plan.t - LAG + (mu + sigma * gs()) / 1000; }
      const dx = h.plan.dest[0] - h.x, dz = h.plan.dest[1] - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 6 / h.vmax);
      m.inputs[0].x = dx / d * k * m.view; m.inputs[0].y = -dz / d * k * m.view; m.inputs[0].aimX = 0; m.inputs[0].aimY = 0.3;   // aimY only matters for depth; power is forced above
      if (m.tFlight >= pressAt) { m.press('topspin', 0); }
    } else { m.inputs[0].x = m.inputs[0].y = 0; }
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) { m.serveKey('flat', 0); serveAt = null; }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (serveMu + serveSigma * gs()) / 1000; if (m.toss.t >= serveAt) { m.serveKey('flat', 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) {
      if (e.type === 'hit' && e.player === 0 && !e.serve) { rec.hits.push({ q: e.q, ...rec.last }); rec.spd.push(e.speed); }
      if (e.type === 'whiff' && e.player === 0) { rec.whiffs++; rec.hits.push({ q: 0, w: 1, ...rec.last }); }
    }
  }
  const st = m.stats[0], so = m.stats[1];
  return { m, rec, win: m.sc.winner === 0 ? 1 : 0, pts: st.ptsWon, opp: so.ptsWon, ue: st.ue, winners: st.winners, forced: st.forced, df: st.df, aces: st.aces, f1: st.firstIn, f1t: st.firstTotal };
}
const arg = process.argv[2] || 'curve';
const N = Number(process.env.N || 12);
const mean = (a) => a.reduce((s, x) => s + x, 0) / Math.max(1, a.length);
function agg(cfg) {
  const R = []; for (let i = 0; i < N; i++) R.push(run(500 + i, cfg));
  const sum = (f) => R.reduce((s, x) => s + f(x), 0);
  const pts = sum((x) => x.pts), opp = sum((x) => x.opp), tot = pts + opp, swings = sum((x) => x.rec.hits.length);
  const shots = sum((x) => x.m.stats[0].shots), ue = sum((x) => x.ue);
  // per-match points-won share, for an error bar (sd of the mean over matches)
  const sh = R.map((x) => x.pts / Math.max(1, x.pts + x.opp)), mu = mean(sh), se = Math.sqrt(mean(sh.map((v) => (v - mu) ** 2)) / (N - 1 || 1));
  return { N, share: mu, se, wins: sum((x) => x.win), spd: mean(R.flatMap((x) => x.rec.spd)), ueRate: ue / Math.max(1, shots), ue: ue / tot, winners: sum((x) => x.winners) / tot, forced: sum((x) => x.forced) / tot, whiff: sum((x) => x.rec.hits.filter((h) => h.w).length) / Math.max(1, swings), f1: sum((x) => x.f1) / Math.max(1, sum((x) => x.f1t)), df: sum((x) => x.df) / N };
}
const pct = (v) => (100 * v).toFixed(0).padStart(3) + '%';
const fmt = (c, r) => `${c}  pts won ${pct(r.share)} ±${(100 * 1.96 * r.se).toFixed(0)}  matches ${r.wins}/${r.N}  speed ${r.spd.toFixed(1)} m/s  human err/shot ${(100 * r.ueRate).toFixed(1)}%  UE ${pct(r.ue)}  winners ${pct(r.winners)}  forced ${pct(r.forced)}  whiff ${pct(r.whiff)}`;
const P = [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
if (arg === 'curve') {                    // 1. today's curve: forced power, three press errors
  for (const assist of ['pro', 'standard', 'easy']) for (const sigma of [0, 40, 80]) { console.log(`\n== TODAY's rules, forced power, assist ${assist}, press error sd ${sigma} ms ==`);
    for (const p of P) console.log(fmt(`power ${p.toFixed(1)}`, agg({ assist, mu: 0, sigma, serveMu: 0, serveSigma: 0, power: p }))); }
} else if (arg === 'risk2') {            // gentler curves (D, E) after A and C proved too steep
  const curves = { 'D: err x(0.9+0.5p^2)': [(p) => 0.9 + 0.5 * p * p, null], 'E: err x(0.8+0.5p^2) + margin x(1.1-0.2p)': [(p) => 0.8 + 0.5 * p * p, (p) => 1.1 - 0.2 * p] };
  for (const assist of ['standard', 'pro']) for (const [name, [errF, marF]] of Object.entries(curves)) for (const sigma of [0, 40, 80]) { console.log(`\n== ${name}; assist ${assist}, press error sd ${sigma} ms ==`);
    for (const p of [0.3, 0.5, 0.7, 0.85, 1.0]) console.log(fmt(`power ${p.toFixed(2)}`, agg({ assist, mu: 0, sigma, serveMu: 0, serveSigma: 0, power: p, errF, marF }))); }
} else if (arg === 'risk') {              // 2. proposed curves
  const curves = { today: [null, null], 'A: err x(0.8+0.8p^2)': [(p) => 0.8 + 0.8 * p * p, null], 'B: A + margin x(1.5-0.9p)/(1.55-0.95p)... lower net clr': [(p) => 0.8 + 0.8 * p * p, (p) => (1.15 - 0.75 * p) / (1.55 - 0.95 * p)], 'C: err x(0.6+1.4p^2)': [(p) => 0.6 + 1.4 * p * p, null] };
  for (const [name, [errF, marF]] of Object.entries(curves)) for (const sigma of [0, 40, 80]) { console.log(`\n== ${name}; assist standard, press error sd ${sigma} ms ==`);
    for (const p of [0.3, 0.5, 0.7, 0.85, 1.0]) console.log(fmt(`power ${p.toFixed(2)}`, agg({ assist: 'standard', mu: 0, sigma, serveMu: 0, serveSigma: 0, power: p, errF, marF }))); }
}
