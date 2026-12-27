import test from 'node:test';
import assert from 'node:assert/strict';
import { tierFor, canChooseGraphics, sunShadowFor, exposureLift, makeFrameWatch, STALL_MS, WARMUP_S } from '../src/graphics.js';

test('a laptop runs Standard until High is chosen; a phone starts on Standard whatever is saved; a slow phone and an Xbox run Low', () => {
  assert.equal(tierFor({ url: null, saved: undefined, phone: false }), 'standard');
  assert.equal(tierFor({ url: null, saved: 'high', phone: false }), 'high');
  assert.equal(tierFor({ url: null, saved: 'nonsense', phone: false }), 'standard');
  assert.equal(tierFor({ url: null, saved: 'high', phone: true }), 'standard');
  assert.equal(tierFor({ url: null, saved: 'standard', phone: true, slow: true }), 'low');
  assert.equal(tierFor({ url: null, saved: 'high', phone: true, xbox: true }), 'low');
  assert.equal(tierFor({ url: null, saved: 'standard', phone: false, slow: true }), 'standard');
});
const play = (w, ms, seconds) => { let drops = 0; for (let t = 0; t < seconds * 1000; t += ms) drops += w.step(ms) ? 1 : 0; return drops; };
test('the frame watch drops once after slow frames, and never for a fast device, a stall or the warm-up', () => {
  assert.equal(play(makeFrameWatch(), 1000 / 60, 60), 0);
  assert.equal(play(makeFrameWatch(), 33, WARMUP_S), 0);
  assert.equal(play(makeFrameWatch(), 33, 60), 1);
  assert.equal(play(makeFrameWatch(), STALL_MS + 50, 60), 0);
  const w = makeFrameWatch(); play(w, 33, WARMUP_S + 2); w.rest();
  assert.equal(play(w, 33, WARMUP_S + 2), 0);
});
test('the address bar wins, and hides the switch; so does a phone', () => {
  assert.equal(tierFor({ url: 'low', saved: 'high', phone: false }), 'low');
  assert.equal(tierFor({ url: 'high', saved: 'standard', phone: true }), 'high');
  assert.equal(canChooseGraphics({ url: null, phone: false }), true);
  assert.equal(canChooseGraphics({ url: 'high', phone: false }), false);
  assert.equal(canChooseGraphics({ url: null, phone: true }), false);
});
test('only High gets the finer sun shadow', () => {
  assert.deepEqual(sunShadowFor('standard'), sunShadowFor('low'));
  assert.ok(sunShadowFor('high').w > sunShadowFor('standard').w);
});
test('only High lifts the exposure', () => {
  assert.equal(exposureLift('standard', 'night'), 1);
  assert.ok(exposureLift('high', 'night') > exposureLift('high', 'day') && exposureLift('high', 'day') > 1);
});
