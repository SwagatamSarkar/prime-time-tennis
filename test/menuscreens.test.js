import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nextScreen, menuKeyAction, pickNext, venueSceneSvg, SCREENS } from '../src/menuscreens.js';
import { ALL_VENUES as VENUES } from '../src/courts.js';

test('screens open from home and go back to it', () => {
  for (const s of ['setup', 'settings', 'help']) { assert.equal(nextScreen('home', s), s); assert.equal(nextScreen(s, 'back'), 'home'); }
  assert.equal(nextScreen('setup', 'help'), 'setup', 'help does not open from setup');
  assert.equal(nextScreen('nonsense', 'bogus'), 'home');
  assert.deepEqual(SCREENS, ['home', 'setup', 'challenges', 'records', 'settings', 'help']);
});

test('keys: escape goes back off home, arrows move, backspace leaves a field alone', () => {
  assert.equal(menuKeyAction('home', 'Escape'), null);
  assert.deepEqual(menuKeyAction('setup', 'Escape'), { type: 'back' });
  assert.deepEqual(menuKeyAction('help', 'Backspace'), { type: 'back' });
  assert.equal(menuKeyAction('setup', 'Backspace', { field: true }), null);
  assert.deepEqual(menuKeyAction('home', 'ArrowDown'), { type: 'move', dir: 'down' });
  assert.equal(menuKeyAction('home', 'x'), null);
});

test('arrow focus: in a grid a column stays a column, and the edge stays put', () => {
  const box = (c, r) => ({ l: c * 100, t: r * 60, r: c * 100 + 90, b: r * 60 + 50 }), g = [box(0, 0), box(1, 0), box(0, 1), box(1, 1), box(0, 2)];
  assert.equal(pickNext(g, 0, 'right'), 1); assert.equal(pickNext(g, 0, 'down'), 2); assert.equal(pickNext(g, 1, 'down'), 3);
  assert.equal(pickNext(g, 3, 'up'), 1); assert.equal(pickNext(g, 3, 'left'), 2); assert.equal(pickNext(g, 3, 'down'), 4, 'down from the right column reaches the last row');
  assert.equal(pickNext(g, 1, 'right'), 1); assert.equal(pickNext(g, 0, 'up'), 0);
});

test('arrow focus: from a wide tile down to two equal ones, the first in the page wins', () => {
  const r = [{ l: 0, t: 0, r: 200, b: 80 }, { l: 0, t: 90, r: 95, b: 150 }, { l: 105, t: 90, r: 200, b: 150 }];
  assert.equal(pickNext(r, 0, 'down'), 1);
});

test('a venue card paints each of the four venues, in all three times of day', () => {
  for (const v of VENUES) for (const t of ['day', 'dusk', 'night']) { const s = venueSceneSvg(v, t); assert.match(s, /^<svg /); assert.ok(s.includes(v.city)); assert.ok(!/NaN|undefined/.test(s), `${v.id} ${t}`); }
  assert.notEqual(venueSceneSvg(VENUES[0]), venueSceneSvg(VENUES[1]));
  assert.equal(venueSceneSvg(VENUES[0], 'dusk'), venueSceneSvg(VENUES[0], 'dusk'));
});
