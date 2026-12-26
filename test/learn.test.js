// Slice 4.2: the opponent's memory of where you aim.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Habits, leanKind } from '../src/learn.js';
import { Match } from '../src/game.js';
import { Drill } from '../src/drill.js';
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
import { Commentator } from '../src/commentary.js';

const make = (o = {}) => new Match({ venue: venueById('melbourne'), players: [playerById('ferrer'), playerById('holloway')], format: 'quick', difficulty: 'pro', human: 0, ...o });
/** The opponent's recovery spot after it hits to world x `tx`, once the human has aimed `aim` from that side `n` times. */
function home(m, aim, n, tx = 2) {
  const ai = m.pl[1], you = m.pl[0];
  for (let i = 0; i < n; i++) m.habits.add(tx * you.end >= 0 ? 'r' : 'l', aim);
  m.recoverPlan(ai, { kind: 'topspin' }, tx);
  return ai.home[0];
}

test('unaimed shots teach nothing; aimed ones do, more with repetition, and old ones fade', () => {
  const h = new Habits();
  assert.equal(h.lean('r'), 0);
  for (let i = 0; i < 8; i++) h.add('r', 0);
  assert.equal(h.lean('r'), 0);
  h.add('l', 1); const once = h.lean('l'); h.add('l', 1); h.add('l', 1);
  assert.ok(once > 0 && h.lean('l') > once && h.lean('l') <= 1);
  for (let i = 0; i < 6; i++) h.add('l', -1);
  assert.ok(h.lean('l') < 0);
});

test('the opponent stands toward your habit, further at higher difficulty, never at Rookie', () => {
  const plain = home(make(), 1, 0);
  const pro = home(make(), 1, 6), champ = home(make({ difficulty: 'champion' }), 1, 6);
  assert.ok(Math.abs(pro - plain) > 1 && Math.abs(champ - plain) > Math.abs(pro - plain));
  assert.equal(Math.sign(pro - plain), make().pl[0].end);
  assert.ok(Math.abs(champ) <= 3);
  assert.equal(home(make({ difficulty: 'rookie' }), 1, 6), home(make({ difficulty: 'rookie' }), 1, 0));
});

test('no memory in two-player, watched, doubles or drill matches', () => {
  const partners = [playerById('moretti'), playerById('petrovic')];
  for (const m of [make({ humans: [0, 1] }), make({ human: -1 }), make({ doubles: true, partners })]) assert.equal(m.learn, 0);
  assert.equal(new Drill({ venue: venueById('melbourne'), you: playerById('ferrer'), coach: playerById('holloway'), kind: 'practice', difficulty: 'champion', assist: 'pro' }).learn, 0);
});

test('a big lean is said aloud, at most once in ten points', () => {
  const m = make();
  home(m, 1, 6); home(m, 1, 1);
  const reads = m.drain().filter((e) => e.type === 'read');
  assert.equal(reads.length, 1);
  assert.equal(reads[0].team, 1);
  const line = new Commentator().say('read', { mode: 'key', names: ['Mateo Ferrer', 'Jack Holloway'], stats: m.stats, e: reads[0] });
  assert.match(line.caller, /Holloway/);
  assert.equal(leanKind('r', 0.5), 'line');
  assert.equal(leanKind('r', -0.5), 'cross');
});
