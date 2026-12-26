// Slice 4.2: the computer opponent remembers where you put your aimed shots, from each side of the court, and stands a little toward
// where you are likely to go. Pure: no randomness, no three.js. Aim is stored from the hitter's own end, so changing ends keeps it.
export const FADE = 0.8;          // each new shot counts this much more than the one before (about the last eight)
export const SURE_AFTER = 3;      // the weight at which it is fully sure
export const HOME_K = 0.6;        // how far of the way to your usual target it stands, at strength 1
export const HOME_MAX = 3;        // metres from the middle of the baseline, at most
export const TELL_M = 0.9;        // a lean this big (metres) is said aloud
export const TELL_EVERY = 10;     // points between two such lines

export class Habits {
  constructor() { this.m = {}; }
  /** `side`: which half you hit from ('l' or 'r'); `aim`: the stick, -1 to 1, 0 when you did not aim. */
  add(side, aim) { const e = this.m[side] || (this.m[side] = { s: 0, w: 0 }); e.s = e.s * FADE + aim; e.w = e.w * FADE + 1; }
  /** The faded mean aim from that side, scaled down while there are few shots; 0 when nothing is known. */
  lean(side) { const e = this.m[side]; return e ? (e.s / e.w) * Math.min(1, e.w / SURE_AFTER) : 0; }
}
/** Was the lean from `side` toward the line or crosscourt? */
export const leanKind = (side, lean) => ((lean > 0) === (side === 'r') ? 'line' : 'cross');
