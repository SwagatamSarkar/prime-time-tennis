// Slice 1.4 numbers: a scripted human (perfect movement to the sim's own plan, timing error on the press) against the AI.
// Usage: N=4 node tools/numbers/win.mjs sweep|jitter   (sweep: fixed press offsets; jitter: press error sd). Read-only; reports, never fails.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import * as G from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';
const { Match, LAG, SERVE_LAG, TOSS_APEX_T } = G;
const rows = [];
function run(seed, { assist, mu, sigma, serveMu = mu, serveSigma = sigma, diff = 'pro' }) {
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
      if (m.tFlight >= pressAt) { m.press('topspin', 0); }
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
const arg = process.argv[2] || 'sweep';
const N = Number(process.env.N || 6);
function agg(cfg) {
  let r = { n: 0, pts: 0, opp: 0, ue: 0, winners: 0, forced: 0, df: 0, aces: 0, f1: 0, f1t: 0, wins: 0, sw: 0, wh: 0, qs: 0, qn: 0, pts_tot: 0 };
  for (let i = 0; i < N; i++) { const x = run(500 + i, cfg); r.n++; r.pts += x.pts; r.opp += x.opp; r.ue += x.ue; r.winners += x.winners; r.forced += x.forced; r.df += x.df; r.aces += x.aces; r.f1 += x.f1; r.f1t += x.f1t; r.wins += x.win; r.sw += x.rec.hits.length; r.wh += x.rec.hits.filter((h) => h.w).length; for (const h of x.rec.hits) if (!h.w) { r.qs += h.q; r.qn++; } }
  return r;
}
const fmt = (c, r) => `${c}  swings ${r.sw}  whiff ${(100 * r.wh / r.sw).toFixed(0)}%  meanQ ${(r.qs / r.qn).toFixed(2)}  pts won ${(100 * r.pts / (r.pts + r.opp)).toFixed(0)}%  matches ${r.wins}/${r.n}  UE ${(100 * r.ue / (r.pts + r.opp)).toFixed(0)}%  win ${(100 * r.winners / (r.pts + r.opp)).toFixed(0)}%  forced ${(100 * r.forced / (r.pts + r.opp)).toFixed(0)}%  1st in ${(100 * r.f1 / Math.max(1, r.f1t)).toFixed(0)}% df ${(r.df / r.n).toFixed(1)}/match`;
if (arg === 'sweep') {
  for (const assist of ['pro', 'standard', 'easy']) { console.log(`\n== offset sweep, assist ${assist}, no jitter (groundstrokes only; serve on time) ==`);
    for (const mu of [-200, -150, -100, -60, -30, 0, 30, 60, 100, 150, 200]) console.log(fmt(`mu ${String(mu).padStart(4)} ms`, agg({ assist, mu, sigma: 0, serveMu: 0, serveSigma: 0 }))); }
} else if (arg === 'jitter') {
  for (const assist of ['pro', 'standard', 'easy']) { console.log(`\n== timing jitter (sd), assist ${assist}, mean 0, serve sd same ==`);
    for (const sigma of [0, 20, 40, 60, 80, 100, 130]) console.log(fmt(`sd ${String(sigma).padStart(4)} ms`, agg({ assist, mu: 0, sigma, serveMu: 0, serveSigma: sigma }))); }
}
