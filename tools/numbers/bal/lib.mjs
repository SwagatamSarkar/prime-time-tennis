// Slice 1.6 numbers (read-only): AI-vs-AI runs that record every point's end (error, quality, stretch, pressure). Other scripts here import it.
// Run from the repo root: node tools/numbers/bal/breakdown.mjs 30 | sweep.mjs '[{"err":2.2}]' | pershot.mjs | fav.mjs | levels.mjs | holdopts.mjs | cls.mjs. TUNE='{...}' overrides the dials.
const R = new URL('../../../', import.meta.url).pathname.replace(/\/$/, '');
export const { seedRandom } = await import('@prime-time/engine/core/rng.js');
export const G = await import(R + '/src/game.js');
export const { venueById } = await import(R + '/src/courts.js');
export const { playerById, PLAYERS } = await import(R + '/src/roster.js');
export const RU = await import(R + '/src/rules.js');
export const { Match, TUNE } = G;
export const { DIFFICULTY } = await import(R + '/src/roster.js');
if (process.env.DIFFS) for (const [k, v] of Object.entries(JSON.parse(process.env.DIFFS))) Object.assign(DIFFICULTY[k], v);   // e.g. DIFFS='{"pro":{"skill":-0.05}}'
if (process.env.TUNE) Object.assign(TUNE, JSON.parse(process.env.TUNE));
// run n AI-vs-AI matches; `rec` gets one record per point
export function run(n, o = {}) {
  const recs = []; const tot = { points: 0, shots: 0, f1: 0, f1in: 0, aces: 0, df: 0, win: 0, ue: 0, forced: 0, aWon: 0, games: 0, sets: 0, steps: 0, decided: 0 };
  const orig = Match.prototype.endPoint;
  let cur = null;
  Match.prototype.endPoint = function (winner, reason, info = {}) {
    const before = this.result && this.result.winner !== undefined;
    if (!before) {
      const loser = 1 - winner, c = this.cur && this.cur.hitter === loser ? this.cur : null;
      recs.push({ reason, error: !!info.error, winner, loser, hitter: this.ball.lastHitter, q: c ? c.q : null, stretch: c ? c.stretch : null, kind: c ? c.kind : null, rally: this.rally, pres: this.pressure, flags: RU.pressureFlags(this.sc), serve: this.ball.serve && this.ball.shots <= 1, focus: this.pl[loser].r.focus });
    }
    return orig.call(this, winner, reason, info);
  };
  const t0 = performance.now();
  for (let i = 0; i < n; i++) {
    seedRandom((o.seed0 ?? 1000) + i);
    const a = playerById(o.a || 'moretti'), b = playerById(o.b || 'petrovic');
    const m = new Match({ venue: venueById(o.venue || 'melbourne'), players: [a, b], format: o.format || 'set', difficulty: o.difficulty || 'pro', assist: 'standard', human: -1, humans: [], firstServer: i % 2 });
    m.begin();
    for (let s = 0; s < 120 * 3600 * 2 && !m.done; s++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain(); }
    const st = m.stats, sum = (k) => st[0][k] + st[1][k];
    tot.points += sum('ptsWon'); tot.aces += sum('aces'); tot.df += sum('df'); tot.win += sum('winners'); tot.ue += sum('ue'); tot.forced += sum('forced');
    tot.f1 += sum('firstTotal'); tot.f1in += sum('firstIn'); tot.aWon += m.sc.winner === 0 ? 1 : 0; tot.shots += st[0].shots + st[1].shots;
    tot.games += m.sc.sets.reduce((x, y) => x + y[0] + y[1], 0); tot.steps += m.t; tot.sets = tot.sets;
  }
  Match.prototype.endPoint = orig;
  const P = tot.points, pc = (x) => 100 * x / P;
  return { n, recs, tot, P, firstIn: 100 * tot.f1in / tot.f1, aces: pc(tot.aces), df: pc(tot.df), win: pc(tot.win), ue: pc(tot.ue), forced: pc(tot.forced), spp: tot.shots / P, ppm: P / n, minutes: tot.steps / n / 60, aWon: tot.aWon, wall: (performance.now() - t0) / 1000 };
}
export const f = (x, d = 1) => (typeof x === 'number' ? x.toFixed(d) : x);
export const row = (r) => `first ${f(r.firstIn, 0)}%  ace ${f(r.aces)}  df ${f(r.df)}  win ${f(r.win, 0)}  ue ${f(r.ue, 0)}  forced ${f(r.forced, 0)}  shots/pt ${f(r.spp, 2)}  pts/match ${f(r.ppm, 0)}  A won ${r.aWon}/${r.n}`;
