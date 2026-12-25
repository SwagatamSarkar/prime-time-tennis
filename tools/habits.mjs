// Usage: node tools/habits.mjs [matches]           table of points won by each habit
//        node tools/habits.mjs --check [matches]   exit 1 if a habit beats plain play: lob only, holding, flat only, or aiming punished
import { share, LEVELS } from './lib/habits.mjs';
const SLACK = 8;   // points a percentage may sit above plain topspin
const check = process.argv.includes('--check'), n = Number(process.argv.slice(2).find((x) => !x.startsWith('--')) || 60);
const rows = [['topspin (reference)', { kind: 'topspin' }], ['lob only', { kind: 'lob' }]];
rows.push(['flat only', { kind: 'flat' }], ['hold for power', { hold: 0.3 }], ['aim at open court', { aim: 'open' }]);
if (!check) rows.push(['lob only, clay', { kind: 'lob', venue: 'paris' }], ['lob only, grass', { kind: 'lob', venue: 'london' }], ['drop only', { kind: 'drop' }], ['aim deep', { aim: 'deep' }]);
const t = {};
console.log(`points won by the scripted player, ${n} quick matches each\n${'habit'.padEnd(22)}${Object.keys(LEVELS).map((l) => l.padStart(10)).join('')}`);
for (const [name, o] of rows) {
  t[name] = Object.keys(LEVELS).map((level) => share(n, { ...o, level }));
  console.log(name.padEnd(22) + t[name].map((v) => `${v.toFixed(0)}%`.padStart(10)).join(''));
}
if (check) {
  // lob-only must lose to plain topspin; holding and flat shots must not be the automatic choice; aiming at the open court must not be punished
  const ref = t['topspin (reference)'], bad = [];
  Object.keys(LEVELS).forEach((level, i) => {
    if (t['lob only'][i] >= ref[i]) bad.push(`lob only at ${level}`);
    for (const k of ['hold for power', 'flat only']) if (t[k][i] > ref[i] + SLACK) bad.push(`${k} at ${level} (+${(t[k][i] - ref[i]).toFixed(0)})`);
    if (t['aim at open court'][i] < ref[i]) bad.push(`aiming punished at ${level}`);
  });
  console.log(bad.length ? `HABIT CHECK FAILED: ${bad.join(', ')}` : 'No habit beats plain play by more than it should.');
  process.exit(bad.length ? 1 : 0);
}
