// Usage: node tools/habits.mjs [matches]           table of points won by each habit
//        node tools/habits.mjs --check [matches]   exit 1 unless lob-only wins less than plain topspin at every level
import { share, LEVELS } from './lib/habits.mjs';
const check = process.argv.includes('--check'), n = Number(process.argv.slice(2).find((x) => !x.startsWith('--')) || 60);
const rows = [['topspin (reference)', { kind: 'topspin' }], ['lob only', { kind: 'lob' }]];
if (!check) rows.push(['lob only, clay', { kind: 'lob', venue: 'paris' }], ['lob only, grass', { kind: 'lob', venue: 'london' }], ['flat only', { kind: 'flat' }], ['drop only', { kind: 'drop' }]);
const t = {};
console.log(`points won by the scripted player, ${n} quick matches each\n${'habit'.padEnd(22)}${Object.keys(LEVELS).map((l) => l.padStart(10)).join('')}`);
for (const [name, o] of rows) {
  t[name] = Object.keys(LEVELS).map((level) => share(n, { ...o, level }));
  console.log(name.padEnd(22) + t[name].map((v) => `${v.toFixed(0)}%`.padStart(10)).join(''));
}
if (check) {
  const bad = Object.keys(LEVELS).filter((_, i) => t['lob only'][i] >= t['topspin (reference)'][i]);
  console.log(bad.length ? `LOB CHECK FAILED at: ${bad.join(', ')}` : 'Lob-only wins less than plain topspin at every level.');
  process.exit(bad.length ? 1 : 0);
}
