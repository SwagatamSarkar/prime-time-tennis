import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match, DEEPEST } from '../src/game.js';
import { play, share } from '../tools/lib/habits.mjs';

test('the AI gets to a human lob: it never plans to stand behind the fence, and rarely swings and misses', () => {
  let lobs = 0, miss = 0, deep = 0, pending = false;
  const assign = Match.prototype.assignIncoming, emit = Match.prototype.emit;
  Match.prototype.assignIncoming = function (team, only) { assign.call(this, team, only); if (team === 1 && this.cur && this.cur.kind === 'lob') { lobs++; pending = true; if (Math.abs(this.pl[1].plan.dest[1]) > DEEPEST) deep++; } };
  Match.prototype.emit = function (kind, d) { if (pending && d && d.player === 1 && (kind === 'hit' || kind === 'whiff')) { if (kind === 'whiff') miss++; pending = false; } return emit.call(this, kind, d); };
  try { for (let i = 0; i < 6; i++) play(500 + i, { kind: 'lob', level: 'pro' }); } finally { Match.prototype.assignIncoming = assign; Match.prototype.emit = emit; seedRandom(1); }
  assert.ok(lobs > 80, `lobs ${lobs}`); assert.equal(deep, 0); assert.ok(miss / lobs < 0.05, `missed ${miss} of ${lobs}`);
});
test('lobbing every ball wins less than plain topspin (tools/habits.mjs --check holds all three levels)', () => {
  assert.ok(share(12, { kind: 'lob', level: 'standard' }) < share(12, { kind: 'topspin', level: 'standard' }));
});
