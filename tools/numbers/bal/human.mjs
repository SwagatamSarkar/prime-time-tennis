// Human-like scripted player: reaction delay, lagged + speed-limited stick, noisy target, press error, hold policy.
import { seedRandom, Match, TUNE, venueById, playerById, G } from './lib.mjs';
const { LAG, SERVE_LAG, TOSS_APEX_T } = G;
export const PROFILES = {
  perfect: { react: 0, tau: 0, posSd: 0, press: 0 },
  good:    { react: 0.20, tau: 0.08, posSd: 0.25, press: 40 },
  casual:  { react: 0.30, tau: 0.12, posSd: 0.45, press: 70 },
};
export function play(seed, { assist = 'standard', diff = 'pro', prof = 'good', holdMs = 0, format = 'quick', venue = 'melbourne', a = 'moretti', b = 'petrovic' }) {
  const P = PROFILES[prof];
  seedRandom(seed);
  const m = new Match({ venue: venueById(venue), players: [playerById(a), playerById(b)], format, difficulty: diff, assist, human: 0, firstServer: seed % 2 });
  let s = (seed * 7919 % 2147483647) || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  const gs = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  m.begin();
  let lastPlan = null, planT0 = 0, pressAt = 0, off = [0, 0], sx = 0, sy = 0, serveAt = null;
  const dt = 1 / 120;
  for (let i = 0; i < 120 * 3600 * 2 && !m.done; i++) {
    const h = m.pl[0];
    let tx = 0, ty = 0;
    if (m.phase === 'flight' && h.plan && m.ball.lastHitter !== h.team && !h.swing && !m.ball.dead) {
      if (lastPlan !== h.plan) { lastPlan = h.plan; planT0 = m.tFlight; pressAt = h.plan.t - LAG + (P.press * gs()) / 1000; off = [P.posSd * gs(), P.posSd * gs()]; }
      if (m.tFlight - planT0 >= P.react) {
        const dx = h.plan.dest[0] + off[0] - h.x, dz = h.plan.dest[1] + off[1] - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 4 / h.vmax);
        tx = dx / d * k * m.view; ty = -dz / d * k * m.view;
      }
      m.inputs[0].aimX = 0; m.inputs[0].aimY = 0.3;
      if (!h.charge && m.tFlight >= pressAt - holdMs / 1000 && m.tFlight < pressAt) m.hold('topspin', 0);
      if (m.tFlight >= pressAt) { if (h.charge) m.release(0); else if (!h.swing) m.press('topspin', 0); }
    }
    const a1 = P.tau ? 1 - Math.exp(-dt / P.tau) : 1; sx += (tx - sx) * a1; sy += (ty - sy) * a1; m.inputs[0].x = sx; m.inputs[0].y = sy;
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) { m.serveKey('flat', 0); serveAt = null; }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (P.press * gs()) / 1000; if (m.toss.t >= serveAt) { m.serveKey('flat', 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain();
  }
  const st = m.stats[0], so = m.stats[1];
  return { win: m.sc.winner === 0 ? 1 : 0, share: st.ptsWon / Math.max(1, st.ptsWon + so.ptsWon), pts: st.ptsWon + so.ptsWon, ue: st.ue, shots: st.shots, win0: st.winners };
}
export function cell(N, o) { const R = []; for (let i = 0; i < N; i++) R.push(play(500 + i, o)); const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length; const sh = R.map((r) => r.share), mu = mean(sh), se = Math.sqrt(mean(sh.map((v) => (v - mu) ** 2)) / (N - 1)); return { pts: 100 * mu, err: 196 * se, wins: R.reduce((x, r) => x + r.win, 0), N, ue: 100 * R.reduce((x, r) => x + r.ue, 0) / Math.max(1, R.reduce((x, r) => x + r.shots, 0)), len: mean(R.map((r) => r.pts)) }; }
