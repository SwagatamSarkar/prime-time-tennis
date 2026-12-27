import test from 'node:test';
import assert from 'node:assert/strict';
import { tierFor, canChooseGraphics, sunShadowFor, exposureLift, makeFrameWatch, STALL_MS, WARMUP_S } from '../src/graphics.js';

test('a laptop defaults to High and a phone to Standard, each one tier down when slow; an Xbox starts on Low', () => {
  assert.equal(tierFor({ url: null, chosen: '', phone: false }), 'high');
  assert.equal(tierFor({ url: null, chosen: '', phone: false, slow: true }), 'standard');
  assert.equal(tierFor({ url: null, chosen: '', phone: true }), 'standard');
  assert.equal(tierFor({ url: null, chosen: '', phone: true, slow: true }), 'low');
  assert.equal(tierFor({ url: null, chosen: 'nonsense', phone: false }), 'high');
  assert.equal(tierFor({ url: null, chosen: '', phone: false, xbox: true }), 'low');
});
test('a tier chosen in Settings is kept, on any device and however slow', () => {
  for (const chosen of ['low', 'standard', 'high']) for (const phone of [false, true]) assert.equal(tierFor({ url: null, chosen, phone, slow: true }), chosen);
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
test('the address bar wins, and hides the switch', () => {
  assert.equal(tierFor({ url: 'low', chosen: 'high', phone: false }), 'low');
  assert.equal(tierFor({ url: 'high', chosen: 'standard', phone: true }), 'high');
  assert.equal(canChooseGraphics({ url: null }), true);
  assert.equal(canChooseGraphics({ url: 'high' }), false);
});
test('only High gets the finer sun shadow', () => {
  assert.deepEqual(sunShadowFor('standard'), sunShadowFor('low'));
  assert.ok(sunShadowFor('high').w > sunShadowFor('standard').w);
});
test('only High lifts the exposure', () => {
  assert.equal(exposureLift('standard', 'night'), 1);
  assert.ok(exposureLift('high', 'night') > exposureLift('high', 'day') && exposureLift('high', 'day') > 1);
});
