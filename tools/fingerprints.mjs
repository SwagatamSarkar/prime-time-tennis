// Sim fingerprints: short hashes of fixed shots and fixed matches, kept in tools/fingerprints.baseline.json, so a change to the physics,
// the rules, the AI or the tour cannot slip in unseen. Pure node, no browser, no dependencies.
//   node tools/fingerprints.mjs            compare with the baseline; exit 1 and name every difference if anything moved
//   node tools/fingerprints.mjs --update   rewrite the baseline (only when a change to play is meant, and say so in the commit)
// What is fingerprinted:
//   venue/<id>             the venue data (surface, time, roof, whites) the sim reads
//   flight/<surface>       a hit ball flown and bounced on each surface (pure physics)
//   solve                  the shot solver for a few from-to pairs
//   match/<venue>/<diff>   a scripted AI match over 3 seeds: every serve, hit, bounce, fault and point
//   doubles/<venue>        a doubles match over 2 seeds
//   rules/win              the win-probability model over fixed scores
//   tour/<seed>            the tour draw and its settled rounds for a few seeds
// It does not tune or change the sim. A visual change must not move any of these.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { VENUES, ALL_VENUES, SURFACES } from '../src/courts.js';
import { DIFFICULTY } from '../src/roster.js';
import * as P from '../src/physics.js';
import * as R from '../src/rules.js';
import * as T from '../src/tour.js';
import { playMatch } from './lib/scripted.mjs';

const FILE = fileURLToPath(new URL('./fingerprints.baseline.json', import.meta.url));
const hash = (s) => createHash('sha1').update(s).digest('hex').slice(0, 12);
const f = (v) => (Number.isFinite(v) ? v.toFixed(4) : String(v));
const prints = {};

for (const v of ALL_VENUES) prints[`venue/${v.id}`] = hash(JSON.stringify([v.surface, v.time, v.roof, v.whites, v.id]));
for (const s of Object.values(SURFACES)) {
  const rows = [];
  for (const [vx, vy, vz, wx] of [[0, 3, -30, -180], [4, 6, -38, 220], [-3, 8, -20, 0]]) {
    const b = P.newBall(0, 1, 11, vx, vy, vz, wx, 0, 0), out = [];
    for (let i = 0; i < 480; i++) {
      P.stepBall(b, s, P.STEP, out);
      for (const e of out) rows.push(`${e.type}@${i}:${f(e.x)},${f(e.z)}`);
      if (i % 40 === 0) rows.push([b.x, b.y, b.z, b.vx, b.vy, b.vz].map(f).join(','));
    }
  }
  prints[`flight/${s.id}`] = hash(rows.join('|'));
}
{
  const rows = [];
  for (const [a, b] of [[[0, 1, 11], [3, 0, -8]], [[-2, 1.2, -11], [1, 0, 9]], [[5, 0.4, 12], [-4, 0, -10]]]) { const s = P.solveShot({ x: a[0], y: a[1], z: a[2] }, { x: b[0], z: b[2] }, { topRpm: 1800 }); rows.push(JSON.stringify(s, (k, v) => (typeof v === 'number' ? Number(v.toFixed(4)) : v))); }
  prints.solve = hash(rows.join('|'));
}
for (const v of ALL_VENUES) for (const d of Object.keys(DIFFICULTY)) prints[`match/${v.id}/${d}`] = hash([11, 222, 3333].map((seed) => playMatch(seed, { venue: v.id, difficulty: d, format: 'quick' }).trace.join('|')).join('||'));
for (const v of ['paris', 'london']) prints[`doubles/${v}`] = hash([7, 77].map((seed) => playMatch(seed, { venue: v, doubles: true, format: 'quick' }).trace.join('|')).join('||'));
{
  const rows = [], A = { rA: 0.7, rB: 0.62 };
  const s = R.newScore(R.FORMATS.set, 0);
  for (let i = 0; i < 40; i++) { R.pointWon(s, (i * 7 + (i >> 2)) % 3 === 0 ? 1 : 0); rows.push(`${f(R.winProbability(s, A, A))}:${f(R.leverage(s))}:${R.umpireCall(s, ['A', 'B'])}`); }
  prints['rules/win'] = hash(rows.join('|'));
}
for (const seed of [1, 2, 99]) {
  const t = T.newTour({ you: 'moretti', year: 2026, seed }), rows = [];
  for (let i = 0; i < 24 && t.over !== true; i++) { const nm = T.nextMatch(t); if (!nm) break; rows.push(JSON.stringify(nm.opp ?? nm)); T.recordResult(t, i % 3 !== 0, '6-4'); }
  prints[`tour/${seed}`] = hash(rows.join('|') + JSON.stringify(T.standings(t)));
}

if (process.argv.includes('--update')) {
  writeFileSync(FILE, JSON.stringify(prints, null, 1) + '\n');
  console.log(`Wrote ${Object.keys(prints).length} fingerprints to tools/fingerprints.baseline.json`); process.exit(0);
}
if (!existsSync(FILE)) { console.error('No baseline yet: run  node tools/fingerprints.mjs --update'); process.exit(2); }
const base = JSON.parse(readFileSync(FILE, 'utf8')), changed = [], added = [], gone = [];
for (const k of Object.keys(prints)) { if (!(k in base)) added.push(k); else if (base[k] !== prints[k]) changed.push(k); }
for (const k of Object.keys(base)) if (!(k in prints)) gone.push(k);
for (const k of changed) console.log('  CHANGED', k);
for (const k of added) console.log('  NEW (not in the baseline)', k);
for (const k of gone) console.log('  MISSING (in the baseline, no longer made)', k);
const bad = changed.length + added.length + gone.length;
console.log(bad ? `FINGERPRINTS MOVED: ${changed.length} changed, ${added.length} new, ${gone.length} missing, of ${Object.keys(prints).length}. If play was meant to change, run with --update and say so in the commit.` : `Fingerprints match: ${Object.keys(prints).length} of ${Object.keys(prints).length}.`);
process.exit(bad ? 1 : 0);
