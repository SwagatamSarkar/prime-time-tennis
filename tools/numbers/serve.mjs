// Slice 1.5 numbers (serve target; derived from power.mjs)
// Usage: N=12 node tools/numbers/serve.mjs grid|types.   (earlier header follows)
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
function run(seed, { assist, mu, sigma, serveMu = mu, serveSigma = sigma, diff = 'pro', power = null, errF = null, marF = null, aim = 0, aimY = 0, stype = 'flat' }) {
  seedRandom(seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: diff, assist, human: 0, firstServer: seed % 2 });
  const rec = { hits: [], whiffs: 0, swings: 0, serveOff: [], pw: [], spd: [], sv: [] };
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
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55 && !m.toss) { m.inputs[0].aimX = aim; m.inputs[0].aimY = aimY; m.serveKey(stype, 0); serveAt = null; }
    if (m.phase === 'toss' && m.toss && !m.toss.swing) { if (serveAt === null) serveAt = TOSS_APEX_T - SERVE_LAG + (serveMu + serveSigma * gs()) / 1000; if (m.toss.t >= serveAt) { m.inputs[0].aimX = aim; m.inputs[0].aimY = aimY; m.serveKey(stype, 0); serveAt = null; } }
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) {
      if (e.type === 'hit' && e.player === 0 && !e.serve) { rec.hits.push({ q: e.q, ...rec.last }); rec.spd.push(e.speed); }
      if (e.type === 'serve' && e.player === 0) rec.sv.push({ no: e.no, court: e.court, q: e.q, kmh: e.kmh, fault: false, x: null, z: null });
      if (e.type === 'bounce' && e.serve && e.n === 1 && rec.sv.length && rec.sv.at(-1).x === null) { rec.sv.at(-1).x = e.x; rec.sv.at(-1).z = e.z; }
      if (e.type === 'fault' && e.player === 0 && rec.sv.length) { rec.sv.at(-1).fault = true; if (rec.sv.at(-1).x === null && e.x != null) { rec.sv.at(-1).x = e.x; rec.sv.at(-1).z = e.z; } }
      if (e.type === 'whiff' && e.player === 0) { rec.whiffs++; rec.hits.push({ q: 0, w: 1, ...rec.last }); }
    }
  }
  const st = m.stats[0], so = m.stats[1];
  return { m, rec, win: m.sc.winner === 0 ? 1 : 0, pts: st.ptsWon, opp: so.ptsWon, ue: st.ue, winners: st.winners, forced: st.forced, df: st.df, aces: st.aces, f1: st.firstIn, f1t: st.firstTotal };
}
const arg = process.argv[2] || 'grid';
const N = Number(process.env.N || 12);
const mean = (a) => a.reduce((x, y) => x + y, 0) / Math.max(1, a.length), sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((v) => (v - m) ** 2))); };
function cell(cfg) {
  const R = []; for (let i = 0; i < N; i++) R.push(run(500 + i, { assist: 'standard', mu: 0, sigma: 0, ...cfg }));
  const sv = R.flatMap((x) => x.rec.sv), first = sv.filter((v) => v.no === 1), second = sv.filter((v) => v.no === 2);
  const out = {}; out.n1 = first.length;
  out.in1 = first.filter((v) => !v.fault).length / Math.max(1, first.length);
  out.dfRate = second.filter((v) => v.fault).length / Math.max(1, second.length);   // second serves that faulted
  out.aces = R.reduce((s, x) => s + x.aces, 0) / Math.max(1, first.length + second.length);
  out.df = R.reduce((s, x) => s + x.df, 0) / N;
  out.kmh = mean(first.map((v) => v.kmh)); out.q = mean(first.map((v) => v.q));
  const land = first.filter((v) => v.x !== null && Math.abs(v.z) > 3 && Math.abs(v.z) < 8).map((v) => ({ ...v, x: Math.abs(v.x), z: Math.abs(v.z) })), byCourt = {};   // x as seen by a server standing on the end whose box this is: + is toward ... (see report); z is distance from the net, service line at 6.4
  out.landed = land.length / Math.max(1, first.length);
  for (const c of ['deuce', 'ad']) { const a = land.filter((v) => v.court === c); byCourt[c] = { n: a.length, mx: mean(a.map((v) => v.x)), mz: mean(a.map((v) => v.z)), sx: sd(a.map((v) => v.x)), sz: sd(a.map((v) => v.z)) }; }
  out.byCourt = byCourt; out.winPts = mean(R.map((x) => x.pts / Math.max(1, x.pts + x.opp)));
  return out;
}
const f = (c, o) => `${c}  1st serves ${String(o.n1).padStart(3)}  in ${(100 * o.in1).toFixed(0).padStart(3)}%  2nd-serve fault ${(100 * o.dfRate).toFixed(0).padStart(3)}%  aces/serve ${(100 * o.aces).toFixed(1)}%  df ${o.df.toFixed(1)}/match  ${o.kmh.toFixed(0)} km/h  meanQ ${o.q.toFixed(2)}  landed ${(100 * o.landed).toFixed(0)}% | deuce x ${o.byCourt.deuce.mx.toFixed(2)} (sd ${o.byCourt.deuce.sx.toFixed(2)}) z ${o.byCourt.deuce.mz.toFixed(2)} (sd ${o.byCourt.deuce.sz.toFixed(2)})  ad x ${o.byCourt.ad.mx.toFixed(2)} (sd ${o.byCourt.ad.sx.toFixed(2)}) z ${o.byCourt.ad.mz.toFixed(2)} (sd ${o.byCourt.ad.sz.toFixed(2)})  pts ${(100 * o.winPts).toFixed(0)}%`;
if (arg === 'grid') {
  for (const sg of [0, 20, 40, 80]) { console.log(`\n== flat serve, toss-timing error sd ${sg} ms; aim stick x, depth stick 0 ==`);
    for (const aim of [-1, -0.8, -0.5, 0, 0.5, 0.8, 1]) console.log(f(`aim ${aim.toFixed(1).padStart(4)}`, cell({ aim, serveMu: 0, serveSigma: sg }))); }
  console.log('\n== flat serve, aim 0.8, fixed toss-timing offset (ms; + = early) ==');
  for (const mu of [-150, -100, -50, -25, 0, 25, 50, 100, 150]) console.log(f(`off ${String(mu).padStart(4)}`, cell({ aim: 0.8, serveMu: mu, serveSigma: 0 })));
} else if (arg === 'types') {
  for (const stype of ['flat', 'slice', 'kick']) for (const aim of [0, 0.8]) console.log(f(`${stype} aim ${aim}`, cell({ aim, stype, serveMu: 0, serveSigma: 0 })));
  console.log('\n== depth stick (aimY): aim 0.8 flat ==');
  for (const aimY of [-1, 0, 1]) console.log(f(`aimY ${aimY}`, cell({ aim: 0.8, aimY, serveMu: 0, serveSigma: 0 })));
}
