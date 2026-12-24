import test from 'node:test';
import assert from 'node:assert/strict';
import { seedRandom } from '@prime-time/engine/core/rng.js';
import { Match } from '../src/game.js';
import { venueById } from '../src/courts.js';
import { playerById } from '../src/roster.js';
import { PointLog } from '../src/pointlog.js';
import { teamData } from '../src/broadcast.js';
import { Commentator, normalizeCommentary, COMMENTARY_MODES, COMMENTARY_LABEL, COMMENTARY_NOTE, surname, callAfter } from '../src/commentary.js';

/** Play a whole seeded match and feed the commentator the way main.js does: one call per event. Returns [{ kind, set, line }]. */
function commentate(seed, mode, o = {}) {
  seedRandom(seed);
  const m = new Match({ venue: venueById('melbourne'), players: [playerById(o.a || 'moretti'), playerById(o.b || 'petrovic')], format: o.format || 'best3', difficulty: 'pro', assist: 'standard', human: -1, humans: [], firstServer: seed % 2 });
  const com = new Commentator(), plog = new PointLog(), out = [], names = [0, 1].map((i) => teamData(m, i).name); let setNo = 0, rally = 0;
  const say = (kind, e, extra = {}) => { const line = com.say(kind, { mode, names, stats: m.stats, e, ...extra }); if (line) out.push({ kind, set: setNo, line, e }); return line; };
  m.begin();
  for (let i = 0; i < 120 * 3600 * 2 && !m.done; i++) {
    m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview();
    for (const e of m.drain()) {
      switch (e.type) {
        case 'ready': rally = 0; say('ready', e, { flags: e.flags, server: e.server }); break;
        case 'toss': plog.reset(); break;
        case 'hit': rally++; plog.hit(i / 120, e); if (rally === 8 || rally === 12) say('rally', { n: rally }); break;
        case 'fault': if (!e.double) say('fault', e); break;
        case 'point': plog.finish(i / 120, e); say('point', e, { last: plog.lastHit, top: plog.topKmh, after: callAfter(m.sc, e.winner, ['A', 'B']) }); break;
        case 'game': say('game', e); break;
        case 'set': say('set', e); com.newSet(); setNo++; break;
        case 'break': say('break', e, { games: [...m.sc.games], setsText: m.sc.sets.map((x) => x.join('-')).join(' ') }); break;
        default: break;
      }
    }
  }
  return { out, m };
}

test('the mode setting normalises, and Off says nothing', () => {
  assert.deepEqual(COMMENTARY_MODES, ['off', 'key', 'full']);
  assert.equal(normalizeCommentary('full'), 'full'); assert.equal(normalizeCommentary('off'), 'off'); assert.equal(normalizeCommentary(undefined), 'key'); assert.equal(normalizeCommentary('zzz'), 'key');
  for (const k of COMMENTARY_MODES) { assert.ok(COMMENTARY_LABEL[k]); assert.ok(COMMENTARY_NOTE[k]); }
  assert.equal(commentate(5, 'off').out.length, 0);
});

test('names: a surname, a pair', () => {
  assert.equal(surname('Mateo Ferrer'), 'Ferrer'); assert.equal(surname('Mateo Ferrer / Jack Holloway'), 'Ferrer/Holloway');
});

test('Key moments says less than Full, and only about the big moments', () => {
  const key = commentate(11, 'key').out, full = commentate(11, 'full').out;
  assert.ok(key.length > 5, `key had ${key.length}`); assert.ok(full.length > key.length * 1.5, `full ${full.length} v key ${key.length}`);
  for (const x of key) assert.equal(x.line.tier, 'key');
  assert.ok(full.some((x) => x.line.tier === 'full'));
  const kinds = new Set(full.map((x) => x.kind)); for (const k of ['point', 'game', 'ready', 'break', 'fault']) assert.ok(kinds.has(k), `Full never spoke for ${k}`);
  assert.ok(key.every((x) => x.kind !== 'break' && x.kind !== 'fault'), 'changeover talk and faults are Full only');
});

test('no line repeats within a set, in either mode, on several matches', () => {
  for (const mode of ['key', 'full']) for (const seed of [1, 2, 3, 4, 5, 6]) {
    const { out } = commentate(seed, mode), seen = new Map();
    for (const x of out) for (const t of [x.line.caller, x.line.analyst].filter(Boolean)) {
      const k = `${x.set}|${t}`; assert.ok(!seen.has(k), `set ${x.set} repeated "${t}" (${mode}, seed ${seed})`); seen.set(k, 1);
    }
  }
});

test('every point and event kind has lines, and the lines are plain text', () => {
  const all = [];
  for (let s = 1; s <= 12; s++) all.push(...commentate(s, 'full').out);
  const reasons = new Set(all.filter((x) => x.kind === 'point').map((x) => x.e.reason));
  for (const r of ['ace', 'winner', 'out', 'double']) assert.ok(reasons.has(r), `no line for a point ending in ${r}`);
  for (const k of ['point', 'ready', 'game', 'set', 'break', 'fault', 'rally']) assert.ok(all.some((x) => x.kind === k), `no ${k} line`);
  for (const x of all) {
    assert.ok(x.line.caller.length > 6 && x.line.caller.length < 120, x.line.caller);
    assert.ok(x.line.analyst.length < 140, x.line.analyst);
    for (const t of [x.line.caller, x.line.analyst]) assert.ok(!/[{}]|undefined|NaN|null/.test(t), `bad text: ${t}`);
  }
});

test('a verdict gets a line, and review lines name the result and the margin', () => {
  const c = new Commentator();
  const l = c.say('verdict', { mode: 'key', names: ['Mateo Ferrer', 'Jack Holloway'], stats: [{}, {}], e: { team: 0, overturn: true, truthIn: false, close: 0.012, left: 1 } });
  assert.ok(l); assert.match(l.caller, /OUT/); assert.match(l.caller, /12/); assert.ok(l.analyst.length > 5);
  assert.equal(c.say('verdict', { mode: 'off', names: ['A', 'B'], stats: [{}, {}], e: {} }), null);
});

test('words come from the match, not from chance: the same match says the same things', () => {
  const a = commentate(9, 'full').out.map((x) => x.line.caller + '|' + x.line.analyst), b = commentate(9, 'full').out.map((x) => x.line.caller + '|' + x.line.analyst);
  assert.deepEqual(a, b);
});

test('a used set of lines goes quiet rather than repeating, and a new set frees them', () => {
  const c = new Commentator(), ev = { winner: 0, server: 0, reason: 'ace', label: 'ace', shots: 1, kmh: 180, flags: {} }, ctx = { mode: 'key', names: ['Ana Ruiz', 'Bo Tan'], stats: [{ aces: 3, firstIn: 5, firstTotal: 8, srvPts: 9, srvWon: 8 }, {}], e: ev };
  const seen = new Set(); let said = 0, quiet = 0;
  for (let i = 0; i < 40; i++) { const l = c.say('point', ctx); if (!l) { quiet++; continue; } said++; assert.ok(!seen.has(l.caller), l.caller); seen.add(l.caller); }
  assert.ok(said >= 10 && quiet > 0, `said ${said}, quiet ${quiet}`);
  c.newSet(); assert.ok(c.say('point', ctx), 'after a new set it talks again');
});
