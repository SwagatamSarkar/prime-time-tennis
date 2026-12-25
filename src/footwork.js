// When a player's feet would be heard: a hard stop or a change of direction at speed. Pure (no random, no clock): main.js feeds it
// each sim step's velocity and plays the slide or squeak when it says so. The sim never reads it.
const WINDOW = 0.15, FAST = 3.5, KEEP = 0.45, GAP = 1.0;

export function makeSlideWatch() {
  const who = [];
  return {
    /** Player `i` at sim time `t` (seconds) with velocity (vx, vz) in m/s. Returns 0, or 0..1 for how hard the stop was. */
    step(i, t, vx, vz) {
      const w = who[i] || (who[i] = { hist: [], last: -Infinity });
      if (w.hist.length && t < w.hist[w.hist.length - 1].t) { w.hist = []; w.last = -Infinity; }   // a new match: time went back
      w.hist.push({ t, vx, vz });
      while (w.hist.length > 1 && w.hist[1].t <= t - WINDOW) w.hist.shift();
      const o = w.hist[0], was = Math.hypot(o.vx, o.vz);
      if (was < FAST || t - w.last < GAP) return 0;
      if ((vx * o.vx + vz * o.vz) / was >= KEEP * was) return 0;                                  // still going the same way
      w.last = t;
      return Math.min(1, was / 6);
    },
    reset() { who.length = 0; },
  };
}
