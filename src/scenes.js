// The numbers behind the cutscenes (slice 3.6, "short and clean"): how long each may run, the stat a changeover shows, and the wipe that hides
// the change of ends. Pure; src/main.js drives the scenes.

/** The longest each scene runs, in seconds (the table under "Visuals and cutscenes" in the upgrade plan). The "short" setting scales these down. */
export const LENGTH = { intro: 6, changeover: 3, setBreak: 4, matchEnd: 4.5 };
/** The wipe over a change of ends: its whole length in seconds. The ends swap at the middle, while the screen is covered. */
export const WIPE = 0.6;

/** Where the wipe panel sits at `u` (0..1 through the wipe): a percentage of the screen width (-100 off the left, 0 covering, 100 off the right), or null when it is not up. */
export function wipeAt(u) {
  if (!(u > 0 && u < 1)) return null;
  if (u < 0.4) return -100 + (u / 0.4) * 100;
  return u <= 0.6 ? 0 : ((u - 0.6) / 0.4) * 100;
}

const PICK = ['Aces', 'Winners', 'Unforced errors', '1st serve in %'];
/** The one stat a changeover shows: of the telling rows in `Match.statLines()`, the one where the two sides differ most (relative), else points won. */
export function keyStat(rows) {
  let best = null, gap = 0;
  for (const r of rows) {
    if (!PICK.includes(r[0])) continue;
    const g = Math.abs(r[1] - r[2]) / Math.max(4, r[1] + r[2]);   // the floor stops "1 ace to 0" from beating a real difference
    if (g > gap) { gap = g; best = r; }
  }
  return best || rows.find((r) => r[0] === 'Points won') || rows[0];
}
