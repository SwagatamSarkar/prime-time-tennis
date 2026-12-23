// Slice 1.4: quality and whiff rate by timing (ms) and by sideways spacing, from the hit/whiff events (tms, dlat). Usage: node tools/numbers/cal.mjs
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
      if (e.type === 'hit' && e.player === 0 && !e.serve) rec.hits.push({ q: e.q, tms: e.tms, dlat: e.dlat });
      if (e.type === 'whiff' && e.player === 0) { rec.whiffs++; rec.hits.push({ q: 0, w: 1, tms: e.tms, dlat: e.dlat }); }
    }
  }
  const st = m.stats[0], so = m.stats[1];
  return { m, rec, win: m.sc.winner === 0 ? 1 : 0, pts: st.ptsWon, opp: so.ptsWon, ue: st.ue, winners: st.winners, forced: st.forced, df: st.df, aces: st.aces, f1: st.firstIn, f1t: st.firstTotal };
}

const all = [];
for (const [assist, sigma] of [['pro', 60], ['pro', 110], ['standard', 70]]) for (let i = 0; i < 4; i++) { const x = run(700 + i, { assist, mu: 0, sigma, serveMu: 0, serveSigma: 0 }); all.push(...x.rec.hits); }
const mean = (a) => a.reduce((p, c) => p + c, 0) / (a.length || 1);
console.log('hits', all.length);
console.log('by timing (ms, + early):');
for (const [lo, hi] of [[-999, -150], [-150, -100], [-100, -70], [-70, -45], [-45, -25], [-25, -10], [-10, 10], [10, 25], [25, 45], [45, 70], [70, 100], [100, 150], [150, 999]]) { const b = all.filter((h) => h.tms >= lo && h.tms < hi && Math.abs(h.dlat) < 0.35); console.log(`  ${String(lo).padStart(5)}..${String(hi).padStart(4)}  n ${String(b.length).padStart(4)}  whiff ${(100 * b.filter((h) => h.w).length / (b.length || 1)).toFixed(0)}%  Q ${mean(b.filter((h) => !h.w).map((h) => h.q)).toFixed(2)}`); }
console.log('by lateral spacing dlat (m, + = ball too far out), timing within +-25 ms:');
for (const [lo, hi] of [[-9, -0.9], [-0.9, -0.6], [-0.6, -0.4], [-0.4, -0.2], [-0.2, 0.2], [0.2, 0.4], [0.4, 0.6], [0.6, 0.9], [0.9, 9]]) { const b = all.filter((h) => h.dlat >= lo && h.dlat < hi && Math.abs(h.tms) < 25); console.log(`  ${String(lo).padStart(5)}..${String(hi).padStart(4)}  n ${String(b.length).padStart(4)}  whiff ${(100 * b.filter((h) => h.w).length / (b.length || 1)).toFixed(0)}%  Q ${mean(b.filter((h) => !h.w).map((h) => h.q)).toFixed(2)}`); }
