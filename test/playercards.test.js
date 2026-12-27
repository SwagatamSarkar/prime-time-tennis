import test from 'node:test';
import assert from 'node:assert/strict';
import { PLAYERS } from '../src/roster.js';
import { SLOTS, slotsFor, playerPickerHtml, portraitSvg } from '../src/playercards.js';

const ids = { you: 'ferrer', opp: 'holloway', partner: 'moretti', opp2: 'delacroix' };
const pick = (mode, slot, o = ids) => playerPickerHtml({ mode, ids: o, slot, surface: 'hard' });
const cards = (html) => [...html.matchAll(/<button type="button" class="pc" data-k="(\w+)" data-v="(\w+)" aria-pressed="(\w+)"( disabled)?/g)].map((m) => ({ slot: m[1], id: m[2], on: m[3] === 'true', off: !!m[4] }));

test('each match type has a tab for every place on court', () => {
  assert.deepEqual(slotsFor('singles'), ['you', 'opp']);
  assert.deepEqual(slotsFor('versus'), ['you', 'opp']);
  assert.deepEqual([...slotsFor('doubles')].sort(), [...SLOTS].sort());
  for (const mode of ['singles', 'doubles']) assert.equal((pick(mode, 'you').match(/data-k="slot"/g) || []).length, slotsFor(mode).length);
});

test('you and an opponent choose from every player, men and women apart', () => {
  for (const slot of ['you', 'opp']) {
    const html = pick('singles', slot), list = cards(html);
    assert.equal(list.length, PLAYERS.length);
    assert.ok(html.includes('aria-label="Men"') && html.includes('aria-label="Women"'));
    assert.deepEqual(list.filter((c) => c.on).map((c) => c.id), [ids[slot]]);
  }
});

test('doubles partners come from your own draw', () => {
  const women = { you: 'vasquez', opp: 'thornton', partner: 'kovac', opp2: 'campbell' };
  for (const slot of ['partner', 'opp2']) {
    const list = cards(pick('doubles', slot, women));
    assert.equal(list.length, 8);
    assert.ok(list.every((c) => PLAYERS.find((p) => p.id === c.id).draw === 'women'));
  }
});

test('a place cannot take a player who is ahead of it, and picking yourself is never blocked', () => {
  const off = (slot) => cards(pick('doubles', slot)).filter((c) => c.off).map((c) => c.id).sort();
  assert.deepEqual(off('you'), []);
  assert.deepEqual(off('opp'), ['ferrer']);
  assert.deepEqual(off('partner'), ['ferrer', 'holloway']);
  assert.deepEqual(off('opp2'), ['ferrer', 'holloway', 'moretti']);
});

test('a place the match type does not have falls back to you', () => {
  assert.ok(cards(pick('singles', 'opp2')).every((c) => c.slot === 'you'));
});

test('every player has a portrait with their own kit and hair', () => {
  const seen = new Set();
  for (const p of PLAYERS) {
    const svg = portraitSvg(p);
    assert.ok(svg.includes('#' + p.look.kit.toString(16).padStart(6, '0')), p.id);
    assert.ok(!svg.includes('undefined'), p.id);
    seen.add(svg);
  }
  assert.equal(seen.size, PLAYERS.length);
});
