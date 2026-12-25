import test from 'node:test';
import assert from 'node:assert/strict';
import { CrowdActs } from '../src/crowdacts.js';
import { reaction, perform } from '../src/crowdaudio.js';

const run = (a, sec, o) => { for (let i = 0; i < sec * 60; i++) a.step(1 / 60, o); return a.v; };
const play = (kind, ctx) => { const a = new CrowdActs(); perform(reaction(kind, ctx), null, null, a); return a; };

test('a side stands for its own big moment, then sits down again', () => {
  const a = play('set', { e: { winner: 0 } });
  const up = { ...run(a, 1) }; assert.ok(up.a > 0.9 && up.neutral > 0.9 && up.b < 0.1);
  assert.ok(run(a, 8).a < 0.01);
});
test('big points bring people up, ordinary ones only clap', () => {
  const small = play('point', { e: { winner: 1, reason: 'winner', shots: 4 } });
  assert.ok(small.t.b === 0 && small.t.clap > 0);
  const long = play('point', { e: { winner: 1, reason: 'out', shots: 16 } });
  assert.ok(long.t.a > 0 && long.t.b > 0 && long.t.clap > small.t.clap, 'everyone stands and claps longer after a long rally');
  const decider = play('point', { e: { winner: 1, reason: 'winner', shots: 2, flags: { who: 1, setPoint: true } } });
  assert.ok(decider.t.b > 0 && decider.t.a === 0);
  assert.ok(play('game', { e: { winner: 0, hold: false } }).t.a > 0 && play('game', { e: { winner: 0, hold: true } }).t.a === 0);
});
test('the hush before the serve sits everyone down and stops the clapping', () => {
  const a = play('match', { e: { winner: 0 } }); run(a, 1); a.clap(5);
  const v = run(a, 2, { hush: true });
  assert.ok(v.hush > 0.99 && v.a < 0.01 && v.b < 0.01 && v.clap < 0.01);
});
