// Slice 1.5 check of the BUILT hold (m.hold / m.release): scripted human holds for HOLDMS and releases at the best moment (+ press error). Usage: N=12 HOLDMS=0,150,300 node tools/numbers/holdplay.mjs
// (base text) Slice 1.4 numbers: a scripted human (perfect movement to the sim's own plan, timing error on the press) against the AI.
// Usage: N=4 node tools/numbers/win.mjs sweep|jitter   (sweep: fixed press offsets; jitter: press error sd). Read-only; reports, never fails.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import * as G from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const { Match, LAG, SERVE_LAG, TOSS_APEX_T } = G;
const rows = [];
function run(seed, { assist, mu, sigma, serveMu = mu, serveSigma = sigma, diff = 'pro', holdMs = 0 }) {
  seedRandom(seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: diff, assist, human: 0, firstServer: seed % 2 });
  const rec = { hits: [], whiffs: 0, swings: 0, serveOff: [] };
  const rr = seed * 7919 % 2147483647; let s = rr || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  const gs = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };   // ~N(0,1)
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
      m.inputs[0].x = dx / d * k * m.view; m.inputs[0].y = -dz / d * k * m.view; m.inputs[0].aimX = 0; m.inputs[0].aimY = 0.3;
      if (!h.charge && m.tFlight >= pressAt - holdMs / 1000 && m.tFlight < pressAt) m.hold('topspin', 0);
      if (m.tFlight >= pressAt) { if (h.charge) m.release(0); else if (!h.swing) m.press('topspin', 0); }
    } else { m.inputs[0].x = m.inputs[0].y = 0; }
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) { m.serveKey('flat', 0); serveAt = null; }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (serveMu + serveSigma * gs()) / 1000; if (m.toss.t >= serveAt) { m.serveKey('flat', 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) {
      if (e.type === 'hit' && e.player === 0 && !e.serve) rec.hits.push({ q: e.q, ...rec.last });
      if (e.type === 'whiff' && e.player === 0) { rec.whiffs++; rec.hits.push({ q: 0, w: 1, ...rec.last }); }
    }
  }
  const st = m.stats[0], so = m.stats[1];
  return { m, rec, win: m.sc.winner === 0 ? 1 : 0, pts: st.ptsWon, opp: so.ptsWon, ue: st.ue, winners: st.winners, forced: st.forced, df: st.df, aces: st.aces, f1: st.firstIn, f1t: st.firstTotal };
}
const N = Number(process.env.N || 12), HOLDS = (process.env.HOLDMS || '0,150,300').split(',').map(Number);
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length);
for (const assist of ['pro', 'standard', 'easy']) for (const sigma of [0, 40]) { console.log(`\n== built hold, assist ${assist}, press error sd ${sigma} ms ==`);
  for (const holdMs of HOLDS) {
    const R = []; for (let i = 0; i < N; i++) R.push(run(500 + i, { assist, mu: 0, sigma, serveMu: 0, serveSigma: 0, holdMs }));
    const sh = R.map((x) => x.pts / Math.max(1, x.pts + x.opp)), mu = mean(sh), se = Math.sqrt(mean(sh.map((v) => (v - mu) ** 2)) / (N - 1));
    const shots = R.reduce((s, x) => s + x.m.stats[0].shots, 0), ue = R.reduce((s, x) => s + x.ue, 0), sw = R.reduce((s, x) => s + x.rec.hits.length, 0), wh = R.reduce((s, x) => s + x.rec.hits.filter((h) => h.w).length, 0);
    console.log(`hold ${String(holdMs).padStart(3)} ms  pts won ${(100 * mu).toFixed(0)}% ±${(196 * se).toFixed(0)}  matches ${R.reduce((s, x) => s + x.win, 0)}/${N}  human errors/shot ${(100 * ue / Math.max(1, shots)).toFixed(1)}%  whiff ${(100 * wh / Math.max(1, sw)).toFixed(0)}%`);
  } }
