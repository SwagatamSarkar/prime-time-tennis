// Player cards for match setup: a tab for each place on court, then a card for each player, men and women apart.
// Pure HTML strings (no DOM), so they are tested in node. A tap is a data-k / data-v button, read by the menu.
import { dressedFor, kitAt } from './kits.js';
import { SKIN, STYLES, playerById, drawOf, statLine, ratingsOn } from './roster.js';

export const SLOTS = ['you', 'opp', 'partner', 'opp2'];
/** The places to fill for a match type, in court order: your side, then theirs. */
export const slotsFor = (mode) => (mode === 'doubles' ? ['you', 'partner', 'opp', 'opp2'] : ['you', 'opp']);
export const slotLabel = (slot, mode) => ({
  you: mode === 'versus' ? 'Player 1' : 'You',
  opp: mode === 'versus' ? 'Player 2' : mode === 'doubles' ? 'Opponent 1' : 'Opponent',
  partner: 'Partner', opp2: 'Opponent 2',
}[slot]);
// the tag on a card is a quarter of a phone wide: shorter words
const TAG = { you: 'You', opp: 'Opp', partner: 'Partner', opp2: 'Opp 2' };
const tagText = (slot, mode) => (mode === 'versus' ? (slot === 'you' ? 'P1' : 'P2') : slot === 'opp' && mode === 'doubles' ? 'Opp 1' : TAG[slot]);
// a place cannot take a player who holds one of these (picking yourself again moves the others, so "you" is never blocked)
const BLOCKED_BY = { you: [], opp: ['you'], partner: ['you', 'opp'], opp2: ['you', 'opp', 'partner'] };
const DRAW_LABEL = { men: 'Men', women: 'Women' };
const RATINGS = [['serve', 'Serve'], ['fh', 'Forehand'], ['bh', 'Backhand'], ['ret', 'Return'], ['vol', 'Volley'], ['spd', 'Speed']];

const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const surname = (p) => p.name.split(' ').slice(1).join(' ') || p.name;

// hair drawn behind the head, then over it (viewBox 64 x 60, the head centred on 32,25)
const HAIR_BACK = {
  long: 'M18 24c0-20 28-20 28 0l2 20h-9V30H25v14h-9z',
  ponytail: 'M42 12c13 2 12 22 6 31-3-8-2-13-6-19z',
  bun: 'M25 8a7.5 7.5 0 1 1 14 0z',
  braids: 'M17 23h7l-1 23a3.5 3.5 0 0 1-7 0zM47 23h-7l1 23a3.5 3.5 0 0 0 7 0z',
};
const HAIR_TOP = {
  short: 'M19.5 23c-1-19 26-19 25 0-3-5-4-8-6-9-5 3-12 3-17 1z',
  swept: 'M19 24c-3-17 17-23 25-13 2 3 2 8 1 12-2-4-3-8-6-9-6 5-13 3-17 5z',
  long: 'M19 26c-3-23 29-23 26 0-3-6-4-11-7-12-5 5-12 6-17 6z',
  ponytail: 'M19.5 25c-2-21 27-21 25 0-2-6-4-10-6-11-6 4-13 4-17 3z',
  bun: 'M19.5 25c-2-20 27-20 25 0-2-6-4-10-6-11-5 3-12 3-17 3z',
  braids: 'M19 27c-3-23 29-23 26 0-2-7-5-12-13-13-8 1-11 6-13 13z',
};
/** A head and shoulders in the player's own skin, hair and kit: drawn here, so it needs no picture file. */
export function portraitSvg(p) {
  const l = p.look, skin = hex(SKIN[l.skin % SKIN.length]), hair = hex(l.hair), kit = hex(l.kit), trim = hex(l.kit2);
  const path = (d, fill) => (d ? `<path d="${d}" fill="${fill}"/>` : '');
  return `<svg class="pface" viewBox="0 0 64 60" aria-hidden="true">${path(HAIR_BACK[l.hairStyle], hair)}`
    + `<path d="M6 60c1-13 10-18 19-19h14c9 1 18 6 19 19z" fill="${kit}" stroke="#ffffff40" stroke-width=".8"/>`
    + `<path d="M27 33h10v9q-5 4-10 0z" fill="${skin}"/><path d="M25 41q7 8 14 0" fill="none" stroke="${trim}" stroke-width="2.6"/>`
    + `<ellipse cx="32" cy="25" rx="12" ry="13.5" fill="${skin}"/>${path(HAIR_TOP[l.hairStyle] || HAIR_TOP.short, hair)}`
    + '<path d="M26 26.500h3M35 26.500h3" stroke="#1a1410" stroke-width="1.8" stroke-linecap="round"/><path d="M29 33q3 1.6 6 0" fill="none" stroke="#00000066" stroke-width="1.2" stroke-linecap="round"/></svg>';
}

function tabHtml(slot, active, ids, mode, wear) {
  const p = wear(playerById(ids[slot]), slot);
  return `<button type="button" class="pslot" data-k="slot" data-v="${slot}" aria-pressed="${slot === active}">${portraitSvg(p)}<span><small>${slotLabel(slot, mode)}</small><b>${esc(surname(p))}</b></span></button>`;
}

function cardHtml(p, slot, ids, slots, mode, shown = p) {
  const holder = slots.find((s) => ids[s] === p.id), off = BLOCKED_BY[slot].some((s) => ids[s] === p.id);
  const tag = holder ? `<i class="${holder === slot ? 'on' : ''}">${tagText(holder, mode)}</i>` : '';
  return `<button type="button" class="pc" data-k="${slot}" data-v="${p.id}" aria-pressed="${holder === slot}"${off ? ' disabled' : ''} aria-label="${esc(p.name)}, ${p.cc}, number ${p.rank}${holder ? `, ${slotLabel(holder, mode)}` : ''}" style="--kit:${hex(shown.look.kit)}">${tag}${portraitSvg(shown)}<b>${esc(surname(p))}</b><span>${p.cc} · No. ${p.rank}</span></button>`;
}

/** What the player in the open place brings to this surface. */
function detailHtml(p, surface, shown = p) {
  const r = ratingsOn(p, surface);
  const bars = RATINGS.map(([k, label]) => `<span>${label}<u><s style="width:${Math.round(r[k] * 100)}%"></s></u><em>${Math.round(r[k] * 100)}</em></span>`).join('');
  return `<div id="pdetail" style="--kit:${hex(shown.look.kit)}"><b>${esc(p.name)}</b><span class="line">${esc(statLine(p))}</span><span class="line">${esc(p.tag)}</span><div class="bars">${bars}</div><span class="line">${esc(STYLES[p.style].label)} on ${esc(surface)}: ratings as they play here</span></div>`;
}

/** The whole picker. `slot` is the place being filled; one that the match type does not have falls back to you. */
export function playerPickerHtml({ mode, ids, slot, surface, venue = null }) {
  // what each player would wear here: the two teams as dressed for this venue (a doubles partner in their lead's colours), anyone else in their own first choice
  const teams = venue ? dressedFor(venue, playerById(ids.you), playerById(ids.opp)) : null;
  const wear = (p, s) => {
    if (!teams) return p;
    const lead = s === 'you' || s === 'partner' ? teams[0] : s === 'opp' || s === 'opp2' ? teams[1] : null;
    const k = lead ? { kit: lead.look.kit, kit2: lead.look.kit2 } : kitAt(p.look, venue);
    return { ...p, look: { ...p.look, ...k } };
  };
  const slots = slotsFor(mode), active = slots.includes(slot) ? slot : 'you';
  const partnered = active === 'partner' || active === 'opp2', yourDraw = playerById(ids.you).draw;
  const draws = partnered ? [yourDraw] : ['men', 'women'];   // doubles partners come from your own draw
  const sections = draws.map((d) => `<div class="pdraw" role="group" aria-label="${DRAW_LABEL[d]}"><span class="lbl">${DRAW_LABEL[d]}</span><div class="pgrid">${drawOf(d).map((p) => cardHtml(p, active, ids, slots, mode, wear(p, slots.find((s) => ids[s] === p.id)))).join('')}</div></div>`).join('');
  const note = partnered ? `<span class="sub">Partners come from the ${yourDraw === 'men' ? 'men' : 'women'}'s draw, like you.</span>` : '';
  return `<div id="plpick"><span class="lbl">Players</span><div class="pslots" role="group" aria-label="Choose a place to fill">${slots.map((s) => tabHtml(s, active, ids, mode, wear)).join('')}</div>${sections}${note}${detailHtml(playerById(ids[active]), surface, wear(playerById(ids[active]), active))}</div>`;
}
