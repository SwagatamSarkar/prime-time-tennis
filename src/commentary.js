// Commentary (slice 3.4): a caller and an analyst, as text. Pure: it reads events, the score and the stats the match already keeps (and the point log's
// last shot), never the sim's random numbers or the clock, so the same match gives the same words. Nothing here changes play.
//
// A line is { caller, analyst } (the analyst may be ''), or null when there is nothing to say. Modes: off (nothing), key (aces, winners, double faults,
// break/set/match point, breaks, sets, long rallies, challenges) and full (also every other point, serve faults, holds, changeover talk).
// No repeat in a set: every text shown is remembered until the set ends; a line whose texts are all used goes quiet instead of repeating.
import * as R from './rules.js';

export const COMMENTARY_MODES = ['off', 'key', 'full'];
export const normalizeCommentary = (v) => (COMMENTARY_MODES.includes(v) ? v : 'key');
export const COMMENTARY_LABEL = { off: 'Off', key: 'Key moments', full: 'Full' };
export const COMMENTARY_NOTE = { off: 'No commentary lines', key: 'Aces, winners, breaks, set points, long rallies', full: 'A line after almost every point, and changeover talk' };

/** "Mateo Ferrer" is "Ferrer"; a pair "Mateo Ferrer / Jack Holloway" is "Ferrer/Holloway". */
export const surname = (name) => String(name || '').split(' / ').map((s) => s.trim().split(/\s+/).pop()).join('/');
const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
const fill = (s, v) => s.replace(/\{(\w+)\}/g, (_, k) => (v[k] === undefined ? '' : String(v[k]))).replace(/\s+/g, ' ').replace(/\s([.,!?])/g, '$1').trim();
const SHOT = { topspin: 'drive', flat: 'flat shot', slice: 'slice', lob: 'lob', drop: 'drop shot', volley: 'volley', smash: 'smash' };
const SHOT_CALL = {
  topspin: ['a heavy drive', 'a big forehand-side drive'], flat: ['a flat one, hit hard', 'a flat, low missile'], slice: ['a sliced ball that stayed low', 'a biting slice'],
  lob: ['a lob that drops in behind', 'a lob over the net player'], drop: ['a delicate drop shot', 'a drop shot that dies'], volley: ['a crisp volley', 'a punched volley'], smash: ['a smash', 'an overhead, put away'],
};
const NUM = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const word = (n) => (n >= 0 && n < NUM.length ? NUM[n] : String(n));

// ------------------------------------------------------------------ the callers (what happened)
const CALLER = {
  ace: ['Ace! {w} serves it past {l}.', '{w} fires an ace down the middle.', 'Too good: an ace from {w}.', 'Aced! {l} never saw it.', '{w} finds the line, and that is an ace.', 'Ace. {l} can only watch it go.', 'Unreturnable from {w}.', 'Straight through the box: ace.', '{w} serves, and it is gone. Ace.', 'No answer to that one: ace for {w}.', 'A free point for {w}: ace.', 'Out wide and away: ace.'],
  double: ['Double fault. {s} gives it away.', 'Two serves, no point: double fault from {s}.', '{s} double faults.', 'Another miss, and that is a double fault.', 'The second serve goes the same way: double fault.', 'Double fault, a gift for {r}.', '{s} cannot find the box twice.', 'A double fault at the wrong moment.'],
  winner: ['{w} hits {shot}, and that is a winner.', 'Winner! {w} with {shot}.', '{l} cannot reach it: {shot} from {w}.', '{w} leaves {l} standing.', 'Cleanly struck, and gone: winner.', 'What a shot from {w}.', 'Beautifully done by {w}: a winner.', '{w} puts it away.', 'Nothing {l} could do about that one.', 'A clean winner from {w}.', '{w} picks the corner and takes the point.', 'Superb from {w}.'],
  rallyEnd: ['What a point! {n} shots, and {w} takes it.', 'A long one, {n} shots, and {w} comes out on top.', '{w} wins a {n}-shot battle.', '{n} shots later, {w} has the point.', 'That was a grind, {n} shots. {w} wins it.', 'A marathon of {n} shots goes to {w}.', 'The crowd enjoyed that: {n} shots, point {w}.'],
  rallyMid: ['A long one. The crowd is leaning in.', 'Twelve shots and counting.', 'Neither will give way here.', 'This is a proper rally now.', 'Both are hanging on in this one.'],
  rallyMidFull: ['Eight shots in. Who blinks first?', 'A decent rally building here.', 'They are trading from the baseline.', 'Settling into a rally now.', 'Neither is taking a risk yet.'],
  errorUE: ['{l} sends it long.', '{l} finds the net.', 'An unforced error from {l}.', 'That one just got away from {l}.', '{l} misses it. {w} did not have to do much.', 'Wide from {l}.', '{l} puts it into the tape.', 'A loose one from {l}, long.', 'Into the net from {l}.', 'Over the baseline from {l}.', '{l} gives {w} the point.', '{l} mistimes it.', 'Sprayed wide by {l}.', 'A routine shot, and {l} misses it.', '{l} hits it out on shot {n}.', '{l} loses the point on shot {n}.'],
  errorForced: ['{l} was stretched there, and the shot fails.', 'Forced error: {w} had {l} on the run.', '{l} could only get a frame to it.', 'Under pressure, {l} cannot keep it in.', '{w} makes {l} play it on the stretch, and it goes.', 'That was hit with a lot on it, and {l} cannot control it.', '{l} is rushed and misses.', 'Too much pace for {l} there.'],
  plain: ['Point {w}.', '{w} takes it.', 'That one goes to {w}.', 'Point to {w}: {call}.', '{w} wins the point, {call}.', 'And {w} is ahead on that one.', '{w} gets it done.'],
  fault: ['Fault. {s} misses the first serve.', 'First serve out.', 'Fault, a second serve to come.', '{s} misses long.', '{s} just wide of the line.', 'A first serve that does not land.', 'Off target, fault.'],
  breakPoint: ['Break point for {who}.', 'A chance to break: {who} needs one point.', '{who} has a break point.', 'Break point, and the crowd knows it.', 'Here comes a break chance for {who}.', 'This is a big point: break point for {who}.'],
  setPoint: ['Set point for {who}.', '{who} is one point from the set.', 'Set point. {who} has it.', 'One point decides the set: {who} leads it.'],
  matchPoint: ['Match point for {who}!', '{who} is one point from the match.', 'Match point, and a hush falls.', 'Here it is: match point for {who}.'],
  breakGame: ['And there is the break! {w} takes the game.', 'Broken! {w} takes {l}\'s serve.', '{w} breaks, and the momentum has turned.', 'The break for {w}.', '{w} gets the break at last.', 'That is the break. {l} cannot hold.'],
  holdGame: ['{w} holds serve.', 'Game {w}, comfortably.', '{w} closes out the game on serve.', 'A hold for {w}.', 'Game to {w}, as expected.', '{w} stays on serve.', 'Another service game safely won by {w}.'],
  setWon: ['{w} takes the set, {score}.', 'The set goes to {w}, {score}.', '{w} wins it {score}.', 'Set {w}: {score}.', '{w} closes the set, {score}.'],
  changeover: ['Changeover. {a} {ga}, {b} {gb}.', 'A breather at {ga}-{gb}.', 'The players change ends, {ga}-{gb}.', 'Ends change with {a} {ga}, {b} {gb}.'],
  setBreak: ['Set break. The score is {sets}.', 'Time between sets: {sets}.', 'A pause after the set, {sets}.', 'The players take their set break. {sets}.'],
  readCross: ['{w} is leaning toward the crosscourt.', '{w} has seen that crosscourt before.', '{w} is waiting crosscourt.'],
  readLine: ['{w} is leaning down the line.', '{w} is waiting for it down the line.', '{w} has spotted that line shot.'],
  review: ['{res} by {mm} mm.', 'Review: the call is {res}, {mm} mm.', 'The replay says {res}, by {mm} mm.', 'On review it is {res}, {mm} millimetres.'],
};

// ------------------------------------------------------------------ the analysts (why it matters), built from the match so far
// Each builder returns candidate lines in order of interest; the first unused one is shown.
const A = {
  ace: (c) => [
    c.kmh >= 100 && `${c.kmh} km/h, and ${c.l} had no chance.`, c.st.aces >= 2 && `That is ace number ${c.st.aces} for ${c.w}.`, c.st.firstTotal > 3 && `${c.w} has landed ${pct(c.st.firstIn, c.st.firstTotal)}% of first serves.`,
    `Hard to read, that placement.`, c.kmh >= 100 && `${c.kmh} km/h on the radar.`, c.st.aces >= 4 && `Aces are winning ${c.w} cheap points today.`, c.st.srvPts > 4 && `${c.w} has won ${c.st.srvWon} of ${c.st.srvPts} service points.`, 'Free points like that take the pressure off a service game.',
  ],
  double: (c) => [
    c.st.df >= 2 && `That is double fault number ${c.st.df} for ${c.s}.`, c.flags && c.flags.breakPoint && `And on a break point, which makes it worse.`, c.st.firstTotal > 3 && `${c.s} has made ${pct(c.st.firstIn, c.st.firstTotal)}% of first serves, so the second is under strain.`,
    'The second serve has to land, and the nerves show.', 'Pressure on the second serve, and it tells.', c.st.df === 1 && 'The first of the match.',
  ],
  winner: (c) => [
    c.rally >= 6 && `That ended a ${c.rally}-shot rally.`, c.kmh >= 100 && `${c.kmh} km/h off the racket.`, c.st.winners >= 3 && `${c.w} has ${c.st.winners} winners now.`, c.streak >= 3 && `${c.w} has won the last ${c.streak} points.`,
    c.st.winners > c.stO.winners + 2 && `${c.w} is the one hitting out: ${c.st.winners} winners to ${c.stO.winners}.`, `${c.l} was a step late to it.`, `A shot that takes the initiative away.`, `${c.w} is playing with real freedom.`,
  ],
  rallyEnd: (c) => [`Top speed in that point: ${c.top} km/h.`, c.st.ptsWon > 0 && `${c.w} has won ${c.st.ptsWon} points in all.`, 'Those are the points that sap legs.', 'Fitness will matter if this keeps up.', `${c.l} will be breathing hard after that.`],
  rallyMid: () => ['Whoever strikes first will take it.', 'The legs will decide this one.', 'Patience is the word.', 'Both are moving well.'],
  rallyMidFull: () => ['Early in the rally, nothing forced yet.', 'The crosscourt exchange is the safe one.', 'Watch for the first short ball.', 'Someone will go down the line soon.'],
  errorUE: (c) => [
    c.stL.ue >= 4 && `${c.stL.ue} unforced errors for ${c.l} now.`, c.stL.ue >= 4 && c.stL.ue > c.st.ue + 2 && `${c.w} has only ${c.st.ue}: the difference is in the mistakes.`, c.rally <= 3 && 'A short point, and the error was the whole story.', c.rally >= 8 && `After ${c.rally} shots, ${c.l} loses patience.`,
    c.streak >= 3 && `${c.w} has won the last ${c.streak} points.`, 'The kind of mistake that stays in the mind.', 'It is a wide margin for error, and still it goes.', `${c.l} will want that one back.`, 'Timing, not power, was the problem there.',
  ],
  errorForced: (c) => [c.stL.forced >= 2 && `${c.l} has been forced into ${c.stL.forced} errors.`, 'That is what depth does to a return.', `${c.w} is dictating the point.`, 'Pressure, not a mistake.', 'The pace was too much to control.', c.rally >= 6 && `After ${c.rally} shots of being pushed around.`],
  plain: (c) => [c.streak >= 2 && `${c.w} has won the last ${c.streak} points.`, c.stS.firstTotal > 3 && `${c.s} has landed ${pct(c.stS.firstIn, c.stS.firstTotal)}% of first serves.`, c.rally >= 5 && `A ${c.rally}-shot point.`, 'Steady, nothing flashy.', 'Both are finding their range.'],
  fault: (c) => [c.stS.firstTotal > 3 && `${c.s} is getting ${pct(c.stS.firstIn, c.stS.firstTotal)}% of first serves in.`, 'The second serve will be a safer one.', 'A little more margin needed.', `${c.r} will step in on the second.`],
  breakPoint: (c) => [c.bpOpp >= 1 && `${c.who} has converted ${c.bpWon} of ${c.bpOpp} break points so far.`, c.stS.firstTotal > 3 && `${c.s} has made ${pct(c.stS.firstIn, c.stS.firstTotal)}% of first serves, so the second serve matters.`, 'A first serve in would settle it.', 'The next point could swing this game.', 'Watch the return position.'],
  setPoint: (c) => [c.bpOpp >= 1 && `${c.who} has converted ${c.bpWon} of ${c.bpOpp} break points.`, 'The set is on the line.', 'Nerves are the opponent now.', 'A long game of tennis comes down to this.'],
  matchPoint: () => ['It all comes down to this one.', 'Nerves are the opponent now.', 'Every shot here is heavy.', 'The stadium is on its feet.'],
  breakGame: (c) => [c.bpOpp >= 1 && `${c.w} has converted ${c.bpWon} of ${c.bpOpp} break points.`, c.st.ue >= 3 && `${c.l} has ${c.stL.ue} unforced errors, and they cost the game.`, `Now ${c.w} serves with the lead.`, 'The pressure had been building.', c.st.aces >= 1 && `${c.l}'s serve has not found its edge.`],
  holdGame: (c) => [c.st.firstTotal > 3 && `${c.w} is landing ${pct(c.st.firstIn, c.st.firstTotal)}% of first serves.`, c.st.aces >= 2 && `${c.st.aces} aces behind it.`, c.st.srvPts > 8 && `${c.w} has won ${pct(c.st.srvWon, c.st.srvPts)}% of service points.`, 'No chance for the returner.', 'Quiet and efficient.', 'Serving well enough to stay ahead.'],
  setWon: (c) => [`${c.w} had ${c.st.aces} aces and ${c.st.winners} winners to ${c.stO.aces} and ${c.stO.winners}.`, `${c.l} made ${c.stL.ue} unforced errors.`, c.bpOpp >= 1 && `${c.w} converted ${c.bpWon} of ${c.bpOpp} break points.`, `${c.w} was the more patient player.`, `The set went to ${c.w} on the key points.`],
  changeover: (c) => [c.leadName && `${c.leadName} holds the edge, ${c.edgeText}.`, c.st0.firstTotal > 3 && `${c.n0} is at ${pct(c.st0.firstIn, c.st0.firstTotal)}% first serves, ${c.n1} at ${pct(c.st1.firstIn, c.st1.firstTotal)}%.`, `Winners to errors: ${c.n0} ${c.st0.winners} and ${c.st0.ue}, ${c.n1} ${c.st1.winners} and ${c.st1.ue}.`, (c.st0.aces + c.st1.aces) > 0 && `${c.st0.aces + c.st1.aces} aces so far, ${c.n0} ${c.st0.aces}, ${c.n1} ${c.st1.aces}.`, 'A moment for water and a plan.', 'Hard to see who has the upper hand.'],
  setBreak: (c) => [`${c.n0} has ${c.st0.winners} winners and ${c.st0.ue} unforced errors; ${c.n1} has ${c.st1.winners} and ${c.st1.ue}.`, c.st0.firstTotal > 3 && `First serves in: ${c.n0} ${pct(c.st0.firstIn, c.st0.firstTotal)}%, ${c.n1} ${pct(c.st1.firstIn, c.st1.firstTotal)}%.`, 'A chance to reset before the next set.', 'The next set starts from scratch.'],
  readCross: () => ['Time to change it up.', 'The line is open.', 'Go behind the movement.'],
  readLine: () => ['Time to change it up.', 'The crosscourt is open.', 'Go behind the movement.'],
  review: (c) => [c.over ? `${c.who} was right, and keeps the challenge.` : `${c.who} loses a challenge.`, c.over ? 'The umpire gets overruled.' : 'The call stands.', c.left === 0 && `${c.who} has no challenges left this set.`],
};

export class Commentator {
  constructor() { this.reset(); }
  reset() { this.used = new Set(); this.n = 0; this.last = -1; this.streak = 0; this.sets = 0; return this; }
  /** A set ended: the lines may be used again. */
  newSet() { this.used.clear(); this.sets++; }
  _take(pool, v) {
    const ok = pool.filter((t) => v.call || !t.includes('{call}')), n = ok.length; if (!n) return '';
    const start = (this.n * 7 + this.sets * 3 + (v.salt || 0)) % n;
    for (let i = 0; i < n; i++) { const t = fill(ok[(start + i) % n], v); if (t && !this.used.has(t)) { this.used.add(t); this.n++; return t; } }
    return '';
  }
  _analyst(builder, v) {
    const cands = builder(v).filter(Boolean); if (!cands.length) return '';
    const start = (this.n * 5 + this.sets) % cands.length;
    for (let i = 0; i < cands.length; i++) { const t = cands[(start + i) % cands.length]; if (!this.used.has(t)) { this.used.add(t); return t; } }
    return '';
  }
  _line(poolKey, builderKey, v) {
    const caller = this._take(CALLER[poolKey], v); if (!caller) return null;
    return { caller, analyst: this._analyst(A[builderKey || poolKey], v) };
  }

  /**
   * `kind` is an event of the match: 'point', 'ready', 'fault', 'rally', 'game', 'set', 'break', 'verdict'. `c`:
   *   mode ('off'|'key'|'full'), names [teamA, teamB] (full names or pairs), stats (m.stats), e (the event), sc (the score, before this point),
   *   last (the point log's last swing: { kind, kmh }), top (fastest shot of the point), after (the call after the point, e.g. 'thirty-fifteen')
   * Returns { caller, analyst, tier } or null.
   */
  say(kind, c) {
    const mode = normalizeCommentary(c.mode); if (mode === 'off') return null;
    const full = mode === 'full', nm = (c.names || ['Player A', 'Player B']).map(surname), st = c.stats || [{}, {}], e = c.e || {};
    const base = { names: nm, st0: st[0] || {}, st1: st[1] || {}, n0: nm[0], n1: nm[1] };
    const side = (w) => ({ w: nm[w], l: nm[1 - w], st: st[w] || {}, stO: st[1 - w] || {}, stL: st[1 - w] || {} });
    switch (kind) {
      case 'point': {
        const w = e.winner, sv = e.server, v = { ...base, ...side(w), s: nm[sv], r: nm[1 - sv], stS: st[sv] || {}, flags: e.flags || {}, rally: e.shots || 0, kmh: e.kmh || 0, top: c.top || e.kmh || 0, call: c.after || '', n: e.shots || 0, shot: (SHOT_CALL[c.last && c.last.kind] || ['a winner'])[this.n % 2], salt: w + sv };
        if (this.last === w) this.streak++; else { this.last = w; this.streak = 1; }
        v.streak = this.streak;
        const label = String(e.label || e.reason), pressure = !!(e.flags && (e.flags.breakPoint || e.flags.setPoint || e.flags.matchPoint));
        let out = null, tier = 'full';
        if (e.reason === 'ace') { tier = 'key'; out = this._line('ace', 'ace', v); } else if (e.reason === 'double') { tier = 'key'; out = this._line('double', 'double', v); }
        else if (e.reason === 'winner' || e.reason === 'passed') { tier = 'key'; out = (e.shots || 0) >= 12 ? this._line('rallyEnd', 'rallyEnd', v) : this._line('winner', 'winner', v); }
        else if ((e.shots || 0) >= 12) { tier = 'key'; out = this._line('rallyEnd', 'rallyEnd', v); }
        else if (/-forced$/.test(label)) { tier = pressure ? 'key' : 'full'; out = this._line('errorForced', 'errorForced', v); }
        else if (/-ue$/.test(label)) { tier = pressure ? 'key' : 'full'; out = this._line('errorUE', 'errorUE', v); }
        else out = this._line('plain', 'plain', v);
        if (!out) return null; if (tier === 'full' && !full) { this._forget(out); return null; }
        return { ...out, tier };
      }
      case 'ready': {
        const f = c.flags || e.flags; if (!f || f.who === null || f.who === undefined) return null;
        const k = f.matchPoint ? 'matchPoint' : f.setPoint ? 'setPoint' : f.breakPoint ? 'breakPoint' : null; if (!k) return null;
        const who = f.who, sv = c.server ?? 0, v = { ...base, who: nm[who], w: nm[who], s: nm[sv], r: nm[1 - sv], stS: st[sv] || {}, bpWon: (st[who] || {}).bpWon || 0, bpOpp: (st[who] || {}).bpOpp || 0, salt: who };
        const out = this._line(k, k, v); return out && { ...out, tier: 'key' };
      }
      case 'fault': {
        if (!full || e.double) return null; const sv = e.team ?? e.player ?? 0;
        const v = { ...base, s: nm[sv], r: nm[1 - sv], stS: st[sv] || {}, salt: sv }; const out = this._line('fault', 'fault', v); return out && { ...out, tier: 'full' };
      }
      case 'rally': {
        const long = (e.n || 0) >= 12; if (!long && !full) return null;
        const out = long ? this._line('rallyMid', 'rallyMid', base) : this._line('rallyMidFull', 'rallyMidFull', base); return out && { ...out, tier: long ? 'key' : 'full' };
      }
      case 'game': {
        const w = e.winner, hold = !!e.hold; if (hold && !full) return null;
        const v = { ...base, ...side(w), bpWon: (st[w] || {}).bpWon || 0, bpOpp: (st[w] || {}).bpOpp || 0, salt: w };
        const out = hold ? this._line('holdGame', 'holdGame', v) : this._line('breakGame', 'breakGame', v); return out && { ...out, tier: hold ? 'full' : 'key' };
      }
      case 'set': {
        const w = e.winner, sets = e.sets || [], lastSet = sets[sets.length - 1] || [0, 0];
        const v = { ...base, ...side(w), score: `${lastSet[w]}-${lastSet[1 - w]}`, bpWon: (st[w] || {}).bpWon || 0, bpOpp: (st[w] || {}).bpOpp || 0, salt: w };
        const out = this._line('setWon', 'setWon', v); return out && { ...out, tier: 'key' };
      }
      case 'break': {
        if (!full) return null; const set = e.kind === 'set', g = c.games || [0, 0];
        const lead = st[0].ptsWon === st[1].ptsWon ? -1 : st[0].ptsWon > st[1].ptsWon ? 0 : 1;
        const v = { ...base, a: nm[0], b: nm[1], ga: g[0], gb: g[1], sets: c.setsText || '', leadName: lead < 0 ? '' : nm[lead], edgeText: lead < 0 ? '' : `${Math.max(st[0].ptsWon, st[1].ptsWon)} points won to ${Math.min(st[0].ptsWon, st[1].ptsWon)}` };
        const out = set ? this._line('setBreak', 'setBreak', v) : this._line('changeover', 'changeover', v); return out && { ...out, tier: 'full' };
      }
      case 'read': {
        const t = e.team ?? 1, k = e.kind === 'line' ? 'readLine' : 'readCross';
        const out = this._line(k, k, { ...base, ...side(t), salt: t }); return out && { ...out, tier: 'key' };
      }
      case 'verdict': {
        const t = e.team ?? 0, over = !!e.overturn, v = { ...base, res: e.truthIn ? 'IN' : 'OUT', mm: Math.round((e.close || 0) * 1000), who: nm[t], over, left: e.left, salt: t + (over ? 1 : 0) };
        const out = this._line('review', 'review', v); return out && { ...out, tier: 'key' };
      }
      default: return null;
    }
  }
  _forget(out) { this.used.delete(out.caller); if (out.analyst) this.used.delete(out.analyst); }
}

/** The call after a point, for the 'plain' lines: null when the point ends a game. Pure over a score. */
export function callAfter(sc, who, names) {
  const c = R.cloneScore(sc), r = R.pointWon(c, who);
  if (r.game !== null) return '';
  return R.umpireCall(c, names);
}
