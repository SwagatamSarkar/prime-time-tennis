import test from 'node:test';
import assert from 'node:assert/strict';
import { reaction, perform, sideScale, AWAY_SCALE, NEUTRAL_SCALE } from '../src/crowdaudio.js';
import { gameCall, setCall, matchCall, lineJudge, scoreCall } from '../src/umpire.js';

const cheer = (steps) => (steps.find((s) => s.do === 'cheer') || {}).v || 0;
test('the crowd is louder for the human than for the opponent, neutral in watch mode', () => {
  assert.equal(sideScale(0, 0), 1); assert.equal(sideScale(1, 0), AWAY_SCALE); assert.equal(sideScale(0, -1), NEUTRAL_SCALE);
  const ace = (w, human) => cheer(reaction('point', { human, e: { winner: w, reason: 'ace', shots: 1 } }));
  assert.ok(ace(0, 0) > ace(0, -1) && ace(0, -1) > ace(1, 0));
});
test('same input, same output (no random, no clock)', () => {
  const c = { human: 0, lev: 0.7, e: { winner: 1, reason: 'winner', shots: 10 } };
  assert.deepEqual(reaction('point', c), reaction('point', c));
});
test('moments give the right kind of reaction', () => {
  assert.ok(reaction('point', { e: { winner: 0, reason: 'double' } }).some((s) => s.do === 'groan'));
  assert.ok(reaction('point', { e: { winner: 0, reason: 'out', shots: 3 } }).every((s) => s.do !== 'cheer'));
  assert.ok(cheer(reaction('point', { e: { winner: 0, reason: 'winner', shots: 14 } })) > cheer(reaction('point', { e: { winner: 0, reason: 'winner', shots: 4 } })));
  assert.ok(cheer(reaction('point', { human: 0, e: { winner: 0, reason: 'out', shots: 4, flags: { matchPoint: true, who: 0 } } })) >= 0.6);
  assert.ok(reaction('ready', { flags: { who: 0, setPoint: true } }).some((s) => s.do === 'suspense'));
  assert.deepEqual(reaction('ready', { flags: { who: null } }), []);
  assert.ok(reaction('close', { e: { close: 0.01 } }).some((s) => s.do === 'gasp'));
  assert.ok(reaction('cord', {}).some((s) => s.do === 'ooh'));
  assert.ok(reaction('verdict', { e: { team: 0, overturn: false } }).some((s) => s.do === 'groan'));
  assert.ok(reaction('game', { e: { winner: 1, hold: false } }).some((s) => s.do === 'cheer'));
  assert.ok(reaction('game', { e: { winner: 1, hold: true } }).every((s) => s.do !== 'cheer'));
});
test('an ooh is rare: not for a fault or a close call, and once in a long rally', () => {
  const oohs = (kind, ctx) => reaction(kind, ctx).filter((s) => s.do === 'ooh').length;
  assert.equal(oohs('fault', {}), 0); assert.equal(oohs('close', { e: { close: 0.001 } }), 0); assert.equal(oohs('cord', {}), 1);
  let n = 0; for (let i = 1; i <= 40; i++) n += oohs('rally', { e: { n: i } }); assert.equal(n, 1);
});
test('levels stay within 0..1', () => {
  for (const kind of ['point', 'game', 'set', 'match', 'verdict']) for (const lev of [0, 1, 5]) for (const v of reaction(kind, { human: 0, lev, e: { winner: 0, reason: 'ace', shots: 20, hold: false, overturn: true, team: 0 } })) if (v.v !== undefined) assert.ok(v.v >= 0 && v.v <= 1);
});
test('perform calls the sound and the mood, and copes with missing ones', () => {
  const log = [], sound = { cheer: (v) => log.push(['cheer', v]), clap: () => log.push(['clap']), groan: () => log.push(['groan']), gasp: () => log.push(['gasp']), ooh: () => log.push(['ooh']), suspense: () => log.push(['suspense']) };
  perform(reaction('point', { e: { winner: 0, reason: 'ace', shots: 1 } }), sound, { hit: (k) => log.push(['mood', k]) });
  assert.deepEqual(log.map((l) => l[0]), ['cheer', 'clap', 'mood']);
  perform(reaction('set', { e: { winner: 1 } }), null, null);
});
test('umpire calls', () => {
  const n = ['Moretti', 'Petrovic'];
  assert.equal(gameCall(0, [3, 2], n), 'Game, Moretti. Moretti leads three games to two');
  assert.equal(gameCall(1, [2, 2], n), 'Game, Petrovic. two games all');
  assert.equal(gameCall(1, [3, 2], n), 'Game, Petrovic. Moretti leads three games to two');
  assert.equal(setCall(0, [[6, 4]], n), 'Game and first set, Moretti, six games to four.');
  assert.equal(setCall(1, [[6, 4], [3, 6]], n), 'Game and second set, Petrovic, six games to three.');
  assert.equal(matchCall(1, n), 'Game, set and match, Petrovic.');
  assert.equal(lineJudge('out'), 'Out!'); assert.equal(lineJudge('nope'), '');
  assert.equal(scoreCall({ points: [0, 0], games: [0, 0], sets: [], tiebreak: false, server: 0 }, n).charAt(0), scoreCall({ points: [0, 0], games: [0, 0], sets: [], tiebreak: false, server: 0 }, n).charAt(0).toUpperCase());
});
import { existsSync } from 'node:fs';
import { sampleFor, SAMPLE_PACK, SURFACE_TONE } from '../src/audio.js';
test('sampleFor rotates variants and returns null when the pack has no such sound', () => {
  const pack = { hit: ['a.ogg', 'b.ogg'], cheer: 'c.ogg' };
  assert.equal(sampleFor(pack, 'hit', 0), 'a.ogg'); assert.equal(sampleFor(pack, 'hit', 3), 'b.ogg'); assert.equal(sampleFor(pack, 'cheer', 5), 'c.ogg');
  assert.equal(sampleFor(pack, 'gasp'), null); assert.equal(sampleFor({}, 'hit'), null); assert.equal(sampleFor(null, 'hit'), null);
});
test('every file in the sample pack exists, and every surface has a bounce and a slide sound', () => {
  for (const f of Object.values(SAMPLE_PACK).flat()) assert.ok(existsSync('public/assets/sfx/' + f), f);
  for (const s of ['hard', 'clay', 'grass']) { assert.ok(SURFACE_TONE.bounce[s]); assert.ok(SAMPLE_PACK[SURFACE_TONE.slide[s].name]); }
});
