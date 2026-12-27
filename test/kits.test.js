import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYERS } from '../src/roster.js';
import { ALL_VENUES } from '../src/courts.js';
import { deltaE, kitAt, clearAt, dressedFor, CLEAR, APART } from '../src/kits.js';

test('the colour difference matches published CIEDE2000 behaviour', () => {
  assert.equal(deltaE(0x336699, 0x336699), 0);
  assert.ok(Math.abs(deltaE(0x000000, 0xffffff) - 100) < 0.1);
  assert.ok(Math.abs(deltaE(0x2f74c0, 0x1f4ea0) - deltaE(0x1f4ea0, 0x2f74c0)) < 1e-9);
});

test('every pair of players wears shirts clear of the court and of each other, at every venue', () => {
  const bad = [];
  for (const v of ALL_VENUES.filter((x) => !x.whites)) for (const a of PLAYERS) for (const b of PLAYERS) {
    if (a === b || a.draw !== b.draw) continue;
    const [x, y] = dressedFor(v, a, b);
    if (clearAt(x.look.kit, v) < CLEAR || clearAt(y.look.kit, v) < CLEAR || deltaE(x.look.kit, y.look.kit) < APART) bad.push(`${v.id}: ${a.id} v ${b.id}`);
  }
  assert.deepEqual(bad, []);
});

test('a player keeps their own colours where they stand out, and changes where they do not', () => {
  const holloway = PLAYERS.find((p) => p.id === 'holloway'), at = (id) => kitAt(holloway.look, ALL_VENUES.find((v) => v.id === id)).kit;
  assert.equal(at('paris'), holloway.look.kit);              // blue on red clay
  assert.equal(at('melbourne'), holloway.look.alt.kit);      // blue on the blue court
  assert.equal(at('london'), holloway.look.kit);             // whites are put on by the dress code, not here
});

test('dressing copies the player and leaves the roster alone', () => {
  const before = JSON.stringify(PLAYERS), [a] = dressedFor(ALL_VENUES[0], PLAYERS[1], PLAYERS[5]);
  assert.notEqual(a, PLAYERS[1]);
  assert.equal(a.id, PLAYERS[1].id);
  assert.equal(JSON.stringify(PLAYERS), before);
});
