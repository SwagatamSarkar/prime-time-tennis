// Slice 4.2 numbers: points won by scripted players with and without habits, against an AI that learns at strength L.
// L is the learning strength (0 is the AI before slice 4.2). Usage: node tools/numbers/learn/sweep.mjs [matches]  (env L=0,1 LV=standard H=habit,habit; REC=1 the player moves back to the middle after each shot; PROF='{"react":0.3,"posSd":0.6,"press":65}' a weaker player)
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, LAG, SERVE_LAG, TOSS_APEX_T } from '../../../src/game.js';
import { venueById } from '../../../src/courts.js';
import { playerById } from '../../../src/roster.js';
import { LEVELS } from '../../lib/habits.mjs';

const P = { react: 0.20, tau: 0.08, posSd: 0.25, press: 40, ...JSON.parse(process.env.PROF || '{}') };
// Each habit: aim (-1..1, screen terms) for a rally shot, serve aim for a serve, and the shot key.
const one = () => 'topspin';
const HABITS = {
  'no aim (reference)': { aim: () => 0, serve: () => 0 },
  'mixes it up': { aim: (c) => c.rnd() < 0.5 ? -1 : 1, serve: (c) => c.rnd() < 0.5 ? -1 : 1 },
  'always one side': { aim: () => -1, serve: (c) => c.rnd() < 0.5 ? -1 : 1 },
  'always crosscourt': { aim: (c) => -c.mySide, serve: (c) => c.rnd() < 0.5 ? -1 : 1 },
  'always down the line': { aim: (c) => c.mySide, serve: (c) => c.rnd() < 0.5 ? -1 : 1 },
  'always to open court': { aim: (c) => c.open, serve: (c) => c.rnd() < 0.5 ? -1 : 1 },
  'same serve every time': { aim: (c) => c.rnd() < 0.5 ? -1 : 1, serve: (c) => c.wide },
  'drop shot half the time': { aim: (c) => c.rnd() < 0.5 ? -1 : 1, serve: (c) => c.rnd() < 0.5 ? -1 : 1, kind: (c) => c.rnd() < 0.5 ? 'drop' : 'topspin' },
};

function play(seed, { level, habit, learn }) {
  const H = HABITS[habit];
  seedRandom(seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', ...LEVELS[level], human: 0, firstServer: seed % 2, learn });
  let s = (seed * 7919 % 2147483647) || 1; const rnd = () => (s = s * 48271 % 2147483647) / 2147483647;
  let s2 = (seed * 104729 % 2147483647) || 1; const pick = () => (s2 = s2 * 48271 % 2147483647) / 2147483647;
  const gs = () => { let u = 0; for (let i = 0; i < 6; i++) u += rnd(); return (u - 3) / 0.7071; };
  m.begin();
  let lastPlan = null, planT0 = 0, pressAt = 0, off = [0, 0], sx = 0, sy = 0, serveAt = null, aim = 0, kind = 'topspin', sAim = 0;
  const dt = 1 / 120;
  for (let i = 0; i < 120 * 3600 * 2 && !m.done; i++) {
    const h = m.pl[0];
    let tx = 0, ty = 0;
    if (m.phase === 'flight' && h.plan && m.ball.lastHitter !== h.team && !h.swing && !m.ball.dead) {
      if (lastPlan !== h.plan) {
        lastPlan = h.plan; planT0 = m.tFlight; pressAt = h.plan.t - LAG + (P.press * gs()) / 1000; off = [P.posSd * gs(), P.posSd * gs()];
        const c = { rnd: pick, mySide: Math.sign(h.plan.x * m.view) || 1, open: -Math.sign(m.pl[1].x * m.view) || 1 };
        aim = H.aim(c); kind = (H.kind || one)(c);
      }
      if (m.tFlight - planT0 >= P.react) {
        const dx = h.plan.dest[0] + off[0] - h.x, dz = h.plan.dest[1] + off[1] - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 4 / h.vmax);
        tx = dx / d * k * m.view; ty = -dz / d * k * m.view;
      }
      m.inputs[0].aimX = aim; m.inputs[0].aimY = 0;
      if (m.tFlight >= pressAt) m.press(kind, 0);
    }
    else if (process.env.REC && m.phase === 'flight' && m.ball.lastHitter === h.team && !m.ball.dead) {   // back toward the middle of the baseline
      const dx = -h.x, dz = h.end * 13 - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 4 / h.vmax);
      tx = dx / d * k * m.view; ty = -dz / d * k * m.view;
    }
    const a = 1 - Math.exp(-dt / P.tau); sx += (tx - sx) * a; sy += (ty - sy) * a; m.inputs[0].x = sx; m.inputs[0].y = sy;
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) {
      // "wide" in screen terms: away from the centre line of the box served into
      const wide = -(h.end * (m.court === 'deuce' ? 1 : -1)) * m.view;
      sAim = H.serve({ rnd: pick, wide }); m.inputs[0].aimX = sAim; m.serveKey('flat', 0); serveAt = null;
    }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { m.inputs[0].aimX = sAim; if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (P.press * gs()) / 1000; if (m.toss.t >= serveAt) { m.serveKey('flat', 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain();
  }
  return { won: m.stats[0].ptsWon, pts: m.stats[0].ptsWon + m.stats[1].ptsWon, matchWon: m.stats[0].ptsWon > m.stats[1].ptsWon };
}

const n = Number(process.argv[2] || 100), STRENGTHS = (process.env.L || '0,0.5,1,1.5').split(',').map(Number);
for (const level of (process.env.LV || Object.keys(LEVELS).join()).split(',')) {
  console.log(`\n${level}: points won % / matches won %, ${n} quick matches a cell`);
  console.log('habit'.padEnd(26) + STRENGTHS.map((l) => `L=${l}`.padStart(10)).join(''));
  for (const habit of Object.keys(HABITS).filter((h) => !process.env.H || process.env.H.split(',').includes(h))) {
    const row = STRENGTHS.map((learn) => { let won = 0, pts = 0, mw = 0; for (let i = 0; i < n; i++) { const r = play(500 + i, { level, habit, learn }); won += r.won; pts += r.pts; mw += r.matchWon ? 1 : 0; } return `${(100 * won / pts).toFixed(1)}/${Math.round(100 * mw / n)}`; });
    console.log(habit.padEnd(26) + row.map((v) => v.padStart(10)).join(''));
  }
}
