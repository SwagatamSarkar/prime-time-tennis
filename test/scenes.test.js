import test from 'node:test';
import assert from 'node:assert/strict';
import { LENGTH, WIPE, wipeAt, keyStat } from '../src/scenes.js';

test('each scene is no longer than the upgrade plan allows', () => {
  assert.ok(LENGTH.intro <= 6 && LENGTH.changeover <= 3 && LENGTH.setBreak <= 4 && LENGTH.matchEnd <= 8);
  assert.ok(WIPE < LENGTH.changeover * 0.55, 'the wipe still fits with cutscenes set to short');
});

test('the wipe covers the screen at its middle, when the ends swap, and is gone outside it', () => {
  assert.equal(wipeAt(0.5), 0);
  assert.equal(wipeAt(-0.2), null); assert.equal(wipeAt(0), null); assert.equal(wipeAt(1), null); assert.equal(wipeAt(3), null);
  assert.ok(wipeAt(0.1) < 0 && wipeAt(0.9) > 0, 'comes in from the left, leaves to the right');
});

test('a changeover shows the stat where the two players differ most, else points won', () => {
  const rows = [['Aces', 1, 0], ['1st serve in %', 66, 62], ['Winners', 9, 2], ['Unforced errors', 5, 6], ['Points won', 30, 24]];
  assert.equal(keyStat(rows)[0], 'Winners');
  assert.equal(keyStat([['Aces', 0, 0], ['Winners', 0, 0], ['Points won', 4, 2]])[0], 'Points won');
});
