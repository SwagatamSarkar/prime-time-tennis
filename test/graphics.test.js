import test from 'node:test';
import assert from 'node:assert/strict';
import { tierFor, canChooseGraphics, sunShadowFor, exposureLift } from '../src/graphics.js';

test('a laptop runs Standard until High is chosen; a phone stays on Low whatever is saved', () => {
  assert.equal(tierFor({ url: null, saved: undefined, phone: false }), 'standard');
  assert.equal(tierFor({ url: null, saved: 'high', phone: false }), 'high');
  assert.equal(tierFor({ url: null, saved: 'nonsense', phone: false }), 'standard');
  assert.equal(tierFor({ url: null, saved: 'high', phone: true }), 'low');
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
