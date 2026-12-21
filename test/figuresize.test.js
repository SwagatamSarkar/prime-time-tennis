// Figure-size report: how tall a player appears (px, 1080p) for every camera shot in the game, against cricket's Broadcast figure
// (about 110 to 130 px). Report only for now: it does not fail on size. The cap is set by eye from this table (CAP below).
// Needs engine 0.9.0 (camera/figuresize.js); on an older pin the test is skipped, not failed.
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { SHOTS } = await import('../src/director.js');
const fs = await import('@prime-time/engine/camera/figuresize.js').catch(() => null);

const CAP = Infinity;          // set by eye from the table, then this test starts to fail on shots over it
const TWICE = 2 * 130;         // twice cricket's main-view size (upper end), used only to mark the table
const PLAYER_M = 1.85;

// Shots whose subject is the look-at point (a seated umpire, players on chairs, the podium, the crowd): measured there.
// Every other shot is measured on the nearest player who is actually in frame (so a shot with no player in frame shows "-").
const LOOK_SUBJECT = new Set(['umpire', 'bench', 'podium', 'crowd', 'crowdEnd', 'isoA', 'isoB', 'isoServe']);
const TIMES = [0, 2, 6];

function scenarios() {
  const out = [];
  for (const flip of [1, -1]) for (const srv of [1, -1]) for (const [bx, bz] of [[0, 0], [3, 9], [-3, -9], [0, 12]]) {
    const pl = [{ x: 1.5, z: 11.9, end: 1 }, { x: -1.5, z: -11.9, end: -1 }];
    out.push({ flip, srv, ball: { x: bx, y: 1, z: bz }, m: { server: srv === 1 ? 0 : 1, sBody: undefined }, pl });
    out.push({ flip, srv, ball: { x: bx, y: 1, z: bz }, m: { server: srv === 1 ? 0 : 1, sBody: undefined }, pl: [{ x: 1, z: 3, end: 1 }, { x: -1, z: -3, end: -1 }] });
  }
  return out;
}
const inFrame = (pos, look, hfov, p) => {
  const f = [look[0] - pos[0], look[1] - pos[1], look[2] - pos[2]], d = [p[0] - pos[0], p[1] - pos[1], p[2] - pos[2]];
  const lf = Math.hypot(...f) || 1, ld = Math.hypot(...d) || 1, c = (f[0] * d[0] + f[1] * d[1] + f[2] * d[2]) / (lf * ld);
  return c > Math.cos((hfov / 2 + 4) * Math.PI / 180);
};

test('figure size by shot (report)', { skip: fs ? false : 'engine older than 0.9.0: no camera/figuresize.js' }, () => {
  const rows = [];
  for (const name of Object.keys(SHOTS)) {
    let worst = null;
    for (const sc of scenarios()) for (const t of TIMES) {
      const s = SHOTS[name](sc, t, { side: 1, z: 4, end: 1, x: 0, who: 0, dur: 8, at: [sc.ball.x, sc.ball.z] });
      const f = s.noFlip || s.fixed ? 1 : sc.flip;
      const pos = [s.pos[0] * f, s.pos[1], s.pos[2]* f], look = [s.look[0] * f, s.look[1], s.look[2] * f];
      const cands = LOOK_SUBJECT.has(name) ? [look] : sc.pl.map((p) => [p.x, PLAYER_M / 2, p.z]);
      for (const c of cands) {
        if (!LOOK_SUBJECT.has(name) && !inFrame(pos, look, s.hfov, c)) continue;
        const r = fs.figureHeightPx({ pos, target: look, hfov: s.hfov }, { subject: c, heightM: PLAYER_M, cap: CAP });
        if (!worst || r.wide > worst.wide) worst = { ...r, dist: r.distM, hfov: s.hfov };
      }
    }
    rows.push({ shot: name, hfov: worst?.hfov, dist: worst && +worst.dist.toFixed(1), wide: worst?.wide ?? null, portrait: worst?.portrait ?? null });
  }
  rows.sort((a, b) => (b.wide ?? -1) - (a.wide ?? -1));
  const line = (r) => `${r.shot.padEnd(14)} ${String(r.dist ?? '-').padStart(6)} m  ${String(r.wide ?? '-').padStart(5)} px  ${String(r.portrait ?? '-').padStart(5)} px  ${r.wide == null ? 'no player in frame' : (r.wide / 120).toFixed(1) + 'x' + (r.wide > TWICE ? '  > 2x' : '')}`;
  console.log(`\nTennis: tallest a player appears, per shot (1080p). Cricket Broadcast = ${fs.CRICKET_BROADCAST_PX.min}-${fs.CRICKET_BROADCAST_PX.max} px. Worst over court positions, ball positions, ends and times.\nshot            dist   16:9      portrait  vs 120 px\n` + rows.map(line).join('\n') + '\n');
  assert.ok(rows.length === Object.keys(SHOTS).length && rows.length > 10);
  assert.ok(rows.every((r) => r.wide == null || Number.isFinite(r.wide)));
});
