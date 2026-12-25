import test from 'node:test';
import assert from 'node:assert/strict';
import { Match, LAG, HOLD_MAX, HOLD_POWER, POWER_TAP, riskErr } from '../src/game.js';
import { LEVELS } from '../src/level.js';
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
import { seedRandom, drawCount } from '@prime-time/engine/core/rng.js';

const mk = (seed, assist = 'pro') => { seedRandom(seed); return new Match({ venue: venueById('melbourne'), players: [playerById('moretti'), playerById('petrovic')], format: 'quick', difficulty: 'pro', assist, human: 0, firstServer: 1 }); };
const chase = (m) => { const h = m.pl[0]; if (h.plan && m.phase === 'flight' && m.ball.lastHitter !== h.team) { const dx = h.plan.dest[0] - h.x, dz = h.plan.dest[1] - h.z, d = Math.hypot(dx, dz) || 1, k = Math.min(1, d * 6 / h.vmax); m.inputs[0].x = dx / d * k * m.view; m.inputs[0].y = -dz / d * k * m.view; } else m.inputs[0].x = m.inputs[0].y = 0; };
const tick = (m) => { chase(m); m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); return m.drain(); };
/** Play until a ball is coming to the human with a plan, serving for the human when needed. */
function toIncoming(m, n = 60) {
  m.begin();
  for (let i = 0; i < 120 * 900; i++) {
    const h = m.pl[0];
    if (m.phase === 'ready' && m.sBody === 0 && m.timer >= 0.55) m.serveKey('flat', 0);
    if (m.phase === 'toss' && m.toss && !m.toss.swing && m.toss.t > 0.5) m.serveKey('flat', 0);
    tick(m);
    if (m.phase === 'flight' && h.plan && m.ball.lastHitter !== h.team && !h.swing && m.tFlight < h.plan.t - LAG - 0.50 && !m.ball.dead && !n--) return true;
  }
  return false;
}

test('the risk curve: 1 for a plain tap, rising with power, about 1.8 at full (shot balance)', () => {
  assert.ok(Math.abs(riskErr(POWER_TAP) - 1) < 1e-9);
  let last = 0; for (let p = 0.2; p <= 1.0001; p += 0.1) { const r = riskErr(p); assert.ok(r > last); last = r; }
  assert.ok(riskErr(1) > 1.7 && riskErr(1) < 1.9, String(riskErr(1)));
  assert.equal(HOLD_MAX, 0.30);
});
test('hold charges, release swings with the power held, a hold past the limit caps', () => {
  const m = mk(11); assert.ok(toIncoming(m));
  assert.equal(m.hold('topspin', 0), true); assert.equal(m.pl[0].swing, null, 'no swing yet');
  assert.equal(m.hold('topspin', 0), false, 'one hold at a time');
  for (let i = 0; i < 120 * 0.1; i++) tick(m);
  assert.ok(Math.abs(m.pl[0].charge.t - 0.1) < 0.02);
  assert.equal(m.release(0), true);
  assert.ok(Math.abs(m.pl[0].swing.hold - 0.1 / HOLD_MAX) < 0.08, String(m.pl[0].swing.hold)); assert.equal(m.pl[0].charge, null);
  const m2 = mk(11); toIncoming(m2); m2.hold('topspin', 0); for (let i = 0; i < 120 * 0.34; i++) tick(m2);
  assert.equal(m2.pl[0].charge ? Math.min(1, m2.pl[0].charge.t / HOLD_MAX) : 1, 1);
  m2.release(0); assert.equal(m2.pl[0].swing.hold, 1);
});
test('sliding off cancels: no swing, no shot', () => {
  const m = mk(12); assert.ok(toIncoming(m));
  m.hold('flat', 0); for (let i = 0; i < 20; i++) tick(m);
  assert.equal(m.cancelHold(0), true); assert.equal(m.release(0), false); assert.equal(m.pl[0].swing, null);
  assert.equal(m.cancelHold(0), false);
});
test('a press still swings at once (no hold), and a hold is dropped when the point ends', () => {
  const m = mk(13); assert.ok(toIncoming(m));
  assert.equal(m.press('topspin', 0), true); assert.equal(m.pl[0].swing.hold, 0);
  const m2 = mk(14); assert.ok(toIncoming(m2)); m2.hold('topspin', 0);
  for (let i = 0; i < 120 * 6 && m2.pl[0].charge; i++) tick(m2);
  assert.equal(m2.pl[0].charge, null, 'dropped once the ball is dead or the point over');
});
test('more hold, more power in the shot; the tap is unchanged', () => {
  const speed = (hold, seed) => { const m = mk(seed); toIncoming(m, 0); const h = m.pl[0];   // the release lands on the best moment either way (the plan is refined at the bounce, so read it as we go)
    while (h.plan && m.tFlight < h.plan.t - LAG - hold * HOLD_MAX) tick(m);
    if (!h.plan) return null;
    m.hold('topspin', 0); for (let i = 0; i < Math.round(hold * HOLD_MAX * 120); i++) tick(m); m.release(0);
    for (let i = 0; i < 120 * 2; i++) for (const e of tick(m)) if (e.type === 'hit' && e.player === 0 && !e.serve) return e; return null; };
  let pairs = 0, tapSpeed = 0, heldSpeed = 0;                      // the plan is refined at the bounce, so a few seeds miss the timing; compare the ones that connect
  for (let seed = 21; seed < 33; seed++) {
    const a = speed(0, seed), b = speed(1, seed); if (!a || !b) continue; pairs++;
    assert.equal(a.hold, 0); assert.ok(b.hold > 0.9); assert.ok(b.power > a.power + 0.3 && b.power <= 1, `${a.power} ${b.power}`); tapSpeed += a.speed; heldSpeed += b.speed;
  }
  assert.ok(pairs >= 2, `pairs ${pairs}`); assert.ok(heldSpeed > tapSpeed, `a full hold is a faster ball on average: ${heldSpeed / pairs} v ${tapSpeed / pairs}`);   // one seed's larger error can aim shorter, so compare the sum
});
test('Easy: the sim swings at the best moment with the power charged so far', () => {
  let seen = 0;
  for (let seed = 31; seed < 41 && seen < 3; seed++) {                 // some incoming balls are out and the point ends before the swing: use the ones that are in play
    const m = mk(seed, 'easy'); if (!toIncoming(m)) continue; m.hold('topspin', 0);
    let swung = null; for (let i = 0; i < 120 * 2 && !swung && m.phase === 'flight'; i++) { tick(m); if (m.pl[0].swing) swung = m.pl[0].swing; }
    if (!swung) continue; seen++;
    assert.ok(swung.auto && swung.hold > 0.5, `auto-swing with a charge: ${swung.hold}`); assert.equal(m.pl[0].charge, null);
  }
  assert.ok(seen >= 1, 'saw an auto-swing');
});
test('the serve target: only for the human server, display only, follows the stick, scatter by level is shown', () => {
  const m = mk(41); m.begin();
  while (m.phase !== 'ready') tick(m);
  const server = m.sBody;
  if (server === 0) {
    const d0 = drawCount(); const a = m.serveTarget(0); assert.equal(drawCount(), d0, 'no random draw');
    m.inputs[0].aimX = 1; const b = m.serveTarget(0); m.inputs[0].aimX = -1; const c = m.serveTarget(0);
    assert.ok(a && b && c); assert.ok(Math.abs(b.x - c.x) > 2, 'the stick moves the target across the box'); assert.ok(a.sx > 0.3 && a.sx < 2 && a.sz > 0.3 && a.sz < 2);
    m.inputs[0].aimY = 1; const deep = m.serveTarget(0); m.inputs[0].aimY = -1; const shallow = m.serveTarget(0); assert.ok(Math.abs(deep.z) > Math.abs(shallow.z));
  } else assert.equal(m.serveTarget(0), null, 'not the human server');
  assert.equal(m.serveTarget(-1), null);
  assert.deepEqual([LEVELS.easy.serveTarget, LEVELS.standard.serveTarget, LEVELS.pro.serveTarget], ['dot', 'scatter', 'none']);
});
