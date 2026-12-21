import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { VENUES } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';

const men = PLAYERS.filter((p) => p.draw === 'men');
/** Two scripted "people": each moves toward the ball when it comes and presses a shot a moment before it arrives. */
function drive(m, who, i) {
  const inp = m.inputs[who], p = m.pl[who];
  if (m.phase === 'ready' && m.sBody === who && m.timer > 0.8) m.serveKey('flat', who);
  if (m.phase === 'toss' && m.sBody === who && m.toss.t > 0.5) m.serveKey('flat', who);
  inp.x = inp.y = 0;
  if (m.phase === 'flight' && m.ball.lastHitter !== p.team && p.plan) {
    const dx = p.plan.dest[0] - p.x, dz = p.plan.dest[1] - p.z;
    inp.x = Math.max(-1, Math.min(1, dx)) * m.view; inp.y = -Math.max(-1, Math.min(1, dz)) * m.view;
    if (m.rally < 7 + (who + i % 3) && p.plan.t - m.tFlight < 0.14 && !p.swing) m.press(['topspin', 'flat', 'slice'][i % 3], who);
  }
}

test('two humans: both bodies are human, each serves with their own key, and the other cannot', () => {
  seedRandom(5);
  const m = new Match({ venue: VENUES[0], players: [men[0], men[1]], format: 'quick', difficulty: 'pro', humans: [0, 1], firstServer: 1 });
  assert.deepEqual(m.humans, [0, 1]); assert.ok(m.pl[0].human && m.pl[1].human);
  m.begin(); for (let i = 0; i < 400; i++) m.step();
  assert.equal(m.phase, 'ready'); assert.equal(m.sBody, 1);
  assert.equal(m.serveKey('flat', 0), false, 'player 1 cannot serve player 2\'s game');
  assert.equal(m.serveKey('flat', 1), true);
});

test('two humans play a whole quick set between them on separate inputs', () => {
  seedRandom(8);
  const m = new Match({ venue: VENUES[1], players: [men[2], men[3]], format: 'quick', difficulty: 'pro', humans: [0, 1], firstServer: 0 });
  m.begin(); const hit = [0, 0];
  for (let i = 0; i < 120 * 3000 && !m.done; i++) {
    drive(m, 0, i); drive(m, 1, i); m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) if (e.type === 'hit') hit[e.player]++;
  }
  assert.ok(m.done, 'the match ends');
  assert.ok(hit[0] > 10 && hit[1] > 10, `both people hit the ball (${hit})`);
  assert.notEqual(m.inputs[0], m.inputs[1]);
});

test('screen-terms keys work for the far player too: pushing right always moves toward the right of the screen', () => {
  seedRandom(2);
  const m = new Match({ venue: VENUES[0], players: [men[0], men[1]], format: 'quick', difficulty: 'pro', humans: [0, 1], firstServer: 0 });
  m.begin(); for (let i = 0; i < 300; i++) m.step();
  m.phase = 'flight'; m.ball.lastHitter = 0; m.ball.dead = false;      // a rally state so both can be moved
  const x0 = m.pl[0].x, x1 = m.pl[1].x; m.inputs[0].x = 1; m.inputs[1].x = 1;
  for (let i = 0; i < 40; i++) m.step();
  assert.ok(m.pl[0].x > x0 + 0.3 && m.pl[1].x > x1 + 0.3, 'both move to +x when both push right');
});
