import test from 'node:test';
import assert from 'node:assert/strict';
import { secondFingerTaps, GHOST_MS } from '../src/tap.js';

function rig() {
  const on = {}, clock = { t: 0 }; let under = null;
  const doc = { addEventListener: (type, fn) => { on[type] = fn; }, elementFromPoint: () => under };
  secondFingerTaps(doc, () => clock.t);
  const button = () => { const b = { clicks: 0, closest: () => b, click: () => { b.clicks++; } }; return b; };
  const fire = (type, target, o = {}) => { under = o.over === undefined ? target : o.over; const e = { pointerType: 'touch', isPrimary: false, pointerId: 2, target, isTrusted: true, stopped: false, stopImmediatePropagation() { this.stopped = true; }, preventDefault() {}, ...o }; on[type](e); return e; };
  return { fire, button, clock };
}

test('a second finger that taps a button clicks it once', () => {
  const { fire, button } = rig(), b = button();
  fire('pointerdown', b); fire('pointerup', b);
  assert.equal(b.clicks, 1);
});
test('the first finger, a mouse, a slide off and a cancel are left alone', () => {
  const { fire, button } = rig(), b = button();
  fire('pointerdown', b, { isPrimary: true }); fire('pointerup', b, { isPrimary: true });
  fire('pointerdown', b, { pointerType: 'mouse' }); fire('pointerup', b, { pointerType: 'mouse' });
  fire('pointerdown', b); fire('pointerup', b, { over: null });
  fire('pointerdown', b); fire('pointercancel', b); fire('pointerup', b);
  assert.equal(b.clicks, 0);
});
test("a browser's own click for that tap is dropped, a later one is not", () => {
  const { fire, button, clock } = rig(), b = button();
  fire('pointerdown', b); fire('pointerup', b);
  assert.equal(fire('click', b).stopped, true);
  fire('pointerdown', b); fire('pointerup', b); clock.t += GHOST_MS + 1;
  assert.equal(fire('click', b).stopped, false);
});
