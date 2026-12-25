// Scripted human players, each keeping one habit, for the outside review's finding (docs/Prime Time Tennis independent review.md):
// lobbing every ball must not beat hitting ordinary topspin. Human-like reaction delay, lagged stick, noisy target and press error.
// Like the reviewer's players they read where the sim expects the ball (`plan`), so they are an upper bound on movement.
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, LAG, SERVE_LAG, TOSS_APEX_T } from '../../src/game.js';
import { venueById } from '../../src/courts.js';
import { playerById } from '../../src/roster.js';

export const LEVELS = { easy: { difficulty: 'rookie', assist: 'easy' }, standard: { difficulty: 'pro', assist: 'standard' }, pro: { difficulty: 'champion', assist: 'pro' } };
const PROFILE = { react: 0.20, tau: 0.08, posSd: 0.25, press: 40 };

/** One quick match; the human is player 0 and always plays `kind`. Returns points won and played. */
export function play(seed, { level = 'standard', kind = 'topspin', venue = 'melbourne', aim = 'none', hold = 0 } = {}) {
  const P = PROFILE;
  seedRandom(seed);
  const m = new Match({ venue: venueById(venue), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', ...LEVELS[level], human: 0, firstServer: seed % 2 });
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
      // 'open': toward the side the opponent is not on; 'deep': the stick held up. A held shot is charged for `hold` seconds and let go at the same moment a tap would be.
      m.inputs[0].aimX = aim === 'open' ? -Math.sign(m.pl[1].x || 1) * m.view : 0; m.inputs[0].aimY = aim === 'deep' ? 1 : 0;
      if (hold && !h.charge && m.tFlight >= pressAt - hold && m.tFlight < pressAt) m.hold(kind, 0);
      if (m.tFlight >= pressAt) { if (h.charge) m.release(0); else m.press(kind, 0); }
    }
    const a = 1 - Math.exp(-dt / P.tau); sx += (tx - sx) * a; sy += (ty - sy) * a; m.inputs[0].x = sx; m.inputs[0].y = sy;
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) { m.serveKey('flat', 0); serveAt = null; }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (P.press * gs()) / 1000; if (m.toss.t >= serveAt) { m.serveKey('flat', 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain();
  }
  return { done: m.done, won: m.stats[0].ptsWon, pts: m.stats[0].ptsWon + m.stats[1].ptsWon };
}
/** Share of points (percent) won by the scripted player over `n` seeded matches. */
export function share(n, o) {
  let won = 0, pts = 0;
  for (let i = 0; i < n; i++) { const r = play(500 + i, o); won += r.won; pts += r.pts; }
  return 100 * won / pts;
}
