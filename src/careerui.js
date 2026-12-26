// The words and tables of the challenges and records screens: pure strings, drawn by main.js.
import { esc } from '@prime-time/engine/core/esc.js';
import { CHALLENGES, liveStreak } from './career.js';
import { LEVELS, LEVEL_IDS } from './level.js';
import { playerById } from './roster.js';
import { venueById } from './courts.js';

const passed = (n) => (n ? `✓ Passed on ${LEVELS[LEVEL_IDS[n - 1]].label}` : 'Not passed yet');

export function challengesHtml(records, levelId) {
  const tiles = CHALLENGES.map((c) => `<button type="button" class="tile" data-challenge="${c.id}"><b>${esc(c.name)}</b><span>${esc(c.goal)}</span><span>${esc(playerById(c.you).short)} v ${esc(playerById(c.opp).short)} · ${esc(venueById(c.venue).city)}</span><em>${passed(records.challenges[c.id])}</em></button>`).join('');
  return `<div class="note">Played at your difficulty: ${esc(LEVELS[levelId].label)} (change it in Match setup). Passing on a harder one replaces the mark.</div><div class="tiles">${tiles}</div>`;
}

export function recordsHtml(records, today, mph) {
  const r = records, rows = [
    ['Matches won', `${r.wins} of ${r.matches}`], ['Best winning run', r.bestStreak], ['Fastest serve', r.fastest ? mph(r.fastest) : '—'],
    ['Most aces in a match', r.aces], ['Longest rally', r.rally], ['Titles', r.titles], ['Grand Slam titles', r.slams],
    ['Calendar Grand Slams', r.calendarSlams], ['Year-end No. 1', r.yearEndNo1],
    ['Daily streak', `${liveStreak(r, today)} (best ${r.daily.best})`], ['Challenges passed', `${Object.keys(r.challenges).length} of ${CHALLENGES.length}`],
  ];
  const seasons = [...r.seasons].reverse().map((s) => `<tr><td>${s.year}</td><td>${esc(playerById(s.you).short)}</td><td>${s.events === 4 ? 'Slams' : 'Full'}</td><td>No. ${s.pos}</td><td>${s.pts} pts</td><td>${s.titles} title${s.titles === 1 ? '' : 's'}</td></tr>`).join('');
  return `<div class="note">Singles against the computer, saved in this browser.</div>
    <table class="recs">${rows.map(([k, v]) => `<tr><td>${k}</td><td>${esc(String(v))}</td></tr>`).join('')}</table>
    ${seasons ? `<span class="lbl">Seasons</span><table class="recs">${seasons}</table>` : ''}
    <span class="lbl">Save code</span>
    <div class="note">Your records and career as text, to move to another phone or browser.</div>
    <div class="row"><button type="button" class="big alt" id="codeCopy">Copy save code</button></div>
    <input id="codeText" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Paste a save code here" aria-label="Save code">
    <div class="row"><button type="button" class="big alt" id="codeLoad">Load this code</button></div>
    <div class="note" id="codeNote" role="status"></div>`;
}
