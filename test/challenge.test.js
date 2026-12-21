import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { VENUES } from '../src/courts.js';
import { PLAYERS } from '../src/roster.js';

const men = PLAYERS.filter((p) => p.draw === 'men');
const mk = (seed, opts = {}) => { seedRandom(seed); return new Match({ venue: VENUES[seed % 4], players: [men[seed % 4], men[4 + (seed % 4)]], format: 'set', difficulty: 'pro', human: -1, ...opts }); };

/** Run until the sim is in a state with `pred`, resolving the other things on the way. Returns the events seen. */
function runUntil(m, pred, { auto = true, max = 120 * 3600 } = {}) {
  const seen = []; m.begin();
  for (let i = 0; i < max && !m.done; i++) {
    m.step(); if (m.phase === 'between') m.resume();
    if (auto && m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) seen.push(e);
    if (pred(m)) return seen;
  }
  return null;
}

test('calls on close balls are sometimes wrong, and the match records them as challengeable', () => {
  let wrong = 0, total = 0;
  for (let s = 1; s <= 12; s++) {
    const m = mk(s * 3, { human: 0 });                              // a human side: no AI challenge, so calls stay in the result
    m.begin();
    for (let i = 0; i < 120 * 3600 && !m.done; i++) {
      m.inputs[0].x = 0; m.step(); if (m.phase === 'between') m.resume();
      if (m.phase === 'ready' && m.sBody === 0) m.serveKey('flat'); if (m.phase === 'toss' && m.sBody === 0 && m.toss.t > 0.55) m.serveKey('flat');
      const c = m.phase === 'result' && m.result && m.result.call; if (c && !c.counted) { c.counted = true; total++; if (c.calledIn !== c.truthIn) wrong++; }
      m.drain();
    }
  }
  assert.ok(total > 5, `close calls happen (${total})`);
  assert.ok(wrong > 0 && wrong < total, `some but not most are wrong (${wrong}/${total})`);
});

test('a review overturns exactly the wrong calls: a wrong challenge costs one, a right one is free', () => {
  let found = 0;
  for (let s = 1; s <= 40 && found < 3; s++) {
    const m = mk(s * 5), events = [];
    m.begin();
    for (let i = 0; i < 120 * 3600 && !m.done; i++) {
      m.step(); if (m.phase === 'between') m.resume();
      const ev = m.drain(); events.push(...ev);
      if (m.phase === 'review') {
        const rv = m.review, c = rv.call, before = m.chal[rv.team], wrongCall = c.calledIn !== c.truthIn;
        m.resolveReview();
        const v = m.drain().find((e) => e.type === 'verdict');
        assert.equal(v.overturn, wrongCall);
        assert.equal(m.chal[rv.team], wrongCall ? before : before - 1, 'a wrong challenge costs one; a right one does not');
        if (wrongCall) found++;
      }
    }
    assert.ok(m.done);
  }
  assert.ok(found >= 1, 'saw an overturned call');
});

test('a human can challenge only the call that went against them, and only once', () => {
  let tested = 0;
  for (let s = 1; s <= 60 && tested < 2; s++) {
    const m = mk(s * 7, { human: 0 }); m.begin();
    for (let i = 0; i < 120 * 3600 && !m.done && tested < 2; i++) {
      m.step(); if (m.phase === 'between') m.resume(); m.drain();
      if (m.phase === 'ready' && m.sBody === 0) m.serveKey('flat'); if (m.phase === 'toss' && m.sBody === 0 && m.toss.t > 0.55) m.serveKey('flat');
      const c = m.phase === 'result' && m.result && m.result.call;
      if (c && !c.used && c.team === 0 && m.chal[0] > 0) {
        assert.equal(m.challenge(1), false, 'body 1 is not human');
        assert.equal(m.challenge(0), true);
        assert.equal(m.phase, 'review');
        assert.equal(m.challenge(0), false, 'cannot challenge twice');
        const e = m.drain().find((x) => x.type === 'challenge'); assert.ok(e && e.team === 0);
        m.resolveReview(); m.drain(); tested++;
      } else if (c && !c.used && c.team === 1) { assert.equal(m.challenge(0), false, 'the other side\'s call is not yours to challenge'); }
    }
  }
  assert.ok(tested >= 1);
});

test('challenges come back at the start of a set', () => {
  const m = mk(1); m.chal = [0, 1]; m.sc.games = [5, 3]; m.sc.points = [3, 0];
  m.begin(); for (let i = 0; i < 120 * 600 && m.sc.sets.length === 0 && !m.done; i++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain(); }
  assert.ok(m.done || m.sc.sets.length === 1);
  assert.deepEqual(m.chal, [3, 3]);
});

test('an overturned out call either awards the point or replays it, and the score stays consistent', () => {
  let overturned = 0;
  for (let s = 1; s <= 80 && overturned < 3; s++) {
    const m = mk(s * 11); m.begin();
    for (let i = 0; i < 120 * 3600 && !m.done; i++) {
      m.step(); if (m.phase === 'between') m.resume();
      if (m.phase === 'review') { const wrong = m.review.call.calledIn !== m.review.call.truthIn; m.resolveReview(); if (wrong) overturned++; }
      m.drain();
      assert.ok(m.sc.points[0] >= 0 && m.sc.points[1] >= 0);
    }
    assert.ok(m.done, `seed ${s * 11} finishes`);
  }
  assert.ok(overturned >= 1);
});
