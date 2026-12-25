// Determinism check: the sim must give the same match from the same seed, every time, in any order. Pure node, no browser, no dependencies.
// For every surface x difficulty x format (and a doubles match) x seed it plays a whole AI-vs-AI match
//   1. twice from scratch and compares every serve, hit, bounce, fault and point (as a hash of the trace),
//   2. then all the matches a second time in reverse order, to catch state that leaks from one match to the next.
// Usage: node tools/determinism.mjs   (env SEEDS=4 how many seeds per case)
// Exit code 1 on any difference. It does not change or tune the sim.
import { createHash } from 'node:crypto';
import { playMatch } from './lib/scripted.mjs';
import { DIFFICULTY } from '../src/roster.js';

const SEEDS = Number(process.env.SEEDS || 3);
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);
const VENUES = ['melbourne', 'paris', 'london', 'newyork', 'palmsprings', 'montecarlo', 'tokyo', 'leipzig'];   // hard, clay, grass, hard, then the events: hard, clay, indoor hard, grass
const jobs = [];
for (const venue of VENUES) for (const difficulty of Object.keys(DIFFICULTY)) for (let i = 0; i < SEEDS; i++) jobs.push({ venue, difficulty, format: 'quick', seed: 1000 + i * 7919 });
for (let i = 0; i < SEEDS; i++) { jobs.push({ venue: 'paris', difficulty: 'pro', format: 'set', seed: 5000 + i * 31 }); jobs.push({ venue: 'london', difficulty: 'pro', format: 'quick', doubles: true, seed: 9000 + i * 17 }); }
const keyOf = (j) => `${j.venue}/${j.difficulty}/${j.format}${j.doubles ? '/doubles' : ''}/${j.seed}`;
const problems = [], first = new Map(); let events = 0;
const bad = (m) => { problems.push(m); if (problems.length <= 25) console.log('  DIFFERENT', m); };
const t0 = Date.now();

for (const j of jobs) {
  const k = keyOf(j), a = playMatch(j.seed, j), b = playMatch(j.seed, j);
  const ha = hash(a.trace.join('|')); events += a.trace.length; first.set(k, ha);
  if (!a.m.done) bad(`${k}: the match did not finish`);
  if (ha !== hash(b.trace.join('|'))) bad(`${k}: playing the same match twice gave different events (first difference at event ${a.trace.findIndex((t, i) => t !== b.trace[i])})`);
}
for (const j of [...jobs].reverse()) { const k = keyOf(j); if (hash(playMatch(j.seed, j).trace.join('|')) !== first.get(k)) bad(`${k}: gave a different match when played in reverse order`); }

console.log(`${jobs.length} matches, ${events} events, each played 3 times, in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
console.log(problems.length ? `DETERMINISM FAILED: ${problems.length} difference(s)` : 'Determinism check clean: every match repeated exactly and did not depend on order.');
process.exit(problems.length ? 1 : 0);
