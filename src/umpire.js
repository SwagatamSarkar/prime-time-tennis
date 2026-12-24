// The chair umpire and the line judges, as text (slice 3.5). Pure. Spoken through the browser voice setting only; with the voice off nothing new plays.
import { umpireCall } from './rules.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth'];
const WORD = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen'];
const num = (n) => WORD[n] ?? String(n);

/** The score before a serve: "Fifteen-love", "Deuce", "Advantage Moretti". */
export const scoreCall = (sc, names) => cap(umpireCall(sc, names));

/** After a game: "Game, Moretti. Moretti leads three games to two" (or "...two games all"). `games` is the games in the set so far, `winner` 0 or 1. */
export function gameCall(winner, games, names) {
  const a = games[winner], b = games[1 - winner];
  const tail = a === b ? `${num(a)} games all` : a > b ? `${names[winner]} leads ${num(a)} games to ${num(b)}` : `${names[1 - winner]} leads ${num(b)} games to ${num(a)}`;
  return `Game, ${names[winner]}. ${tail}`;
}
/** After a set: "Game and first set, Moretti, six games to four." `sets` includes the set just won. */
export function setCall(winner, sets, names) {
  const k = sets.length, s = sets[k - 1] || [0, 0];
  return `Game and ${ORD[k] || num(k)} set, ${names[winner]}, ${num(s[winner])} games to ${num(s[1 - winner])}.`;
}
export const matchCall = (winner, names) => `Game, set and match, ${names[winner]}.`;
/** The line judge's call. */
export const lineJudge = (kind) => ({ fault: 'Fault!', out: 'Out!', foot: 'Foot fault!', let: 'Let!' }[kind] || '');
export const challengeCall = (overturn) => (overturn ? 'The call is overturned.' : 'The call stands.');
