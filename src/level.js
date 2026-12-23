// One difficulty choice sets both the opponent and the aids (slice 1.4; before it, "Difficulty" and "Assist" were two menu settings).
// Pure (no DOM, no three.js, no randomness): the menu, the share link and the timing readout use it, and it is tested.
//
//   serve target (slice 1.5): easy a dot where the stick aims, standard the dot and the ellipse a serve scatters in, pro none (the stick still aims).
//   level      opponent (sim difficulty)   help moving (sim assist)   landing marker      contact ring
//   easy       rookie                      strong                     full flight         shown
//   standard   pro                         light                      brief, after hit    shown
//   pro        champion                    none                       none                none
//
// The early/late/spacing word is shown on every level. Easy also keeps the sim's auto-swing on groundstrokes (Sego, Dec 23, 2026).
export const LEVELS = Object.freeze({
  easy: { id: 'easy', label: 'Easy', difficulty: 'rookie', assist: 'easy', marker: 'full', ring: true, serveTarget: 'dot', short: 'marker, ring, helping hand, gentler opponent', note: 'A helping hand: the ball is marked where it will land, a ring shows the moment to swing, your serve target is shown, and the opponent makes more errors.' },
  standard: { id: 'standard', label: 'Standard', difficulty: 'pro', assist: 'standard', marker: 'brief', ring: true, serveTarget: 'scatter', short: 'brief marker, ring, even match', note: 'An even match. A short landing mark after the opponent hits, a ring for the moment to swing, and your serve target with its scatter.' },
  pro: { id: 'pro', label: 'Pro', difficulty: 'champion', assist: 'pro', marker: 'none', ring: false, serveTarget: 'none', short: 'no aids, full-strength opponent', note: 'No marker, no ring, no help moving, and the opponent plays to its full rating.' },
});
export const LEVEL_IDS = Object.keys(LEVELS);
export const DEFAULT_LEVEL = 'standard';

/** Seconds the brief landing marker stays up after the opponent's shot. */
export const BRIEF_MARK_S = 0.45;
/** Seconds before the best moment to swing that the contact ring starts to close. */
export const RING_LEAD_S = 0.45;

/** Saved settings from before the merge held `difficulty` (rookie/pro/champion) and `assist` (easy/standard/pro). Keep the harder reading. */
export function levelFromLegacy(difficulty, assist) {
  if (difficulty === 'champion' || assist === 'pro') return 'pro';
  if (difficulty === 'rookie' || assist === 'easy') return 'easy';
  return 'standard';
}
/** A share link carries the sim difficulty (`d`); the level it came from is the one that plays it. */
export const levelFromDifficulty = (d) => (d === 'rookie' ? 'easy' : d === 'champion' ? 'pro' : d === 'pro' ? 'standard' : null);
export const levelOf = (id) => LEVELS[id] || LEVELS[DEFAULT_LEVEL];

// The timing readout. `tms` is how far the ball was from the ideal contact point in milliseconds (+ early, - late); `dlat` the sideways error
// in metres; `side` 'fh' or 'bh'. Cut-offs from 1420 swings of a scripted player (CHANGELOG, slice 1.4): quality is about 0.77 within 25 ms,
// 0.70 within 45 ms, 0.5 to 0.6 out to 100 ms, and past 100 ms the swing often misses.
export const PERFECT_MS = 25, GOOD_MS = 45, MISS_MS = 100, STRETCH_M = 0.4, PERFECT_M = 0.25;
/** { text, tone } for a swing; tone is one of perfect, good, early, late, stretch, miss. */
export function timingWord({ tms, dlat, side = 'fh', whiff = false }) {
  const a = Math.abs(tms), early = tms > 0;
  const far = side === 'fh' ? dlat > 0 : dlat < 0;                  // the ball was out toward the racket hand, not jammed in on the body
  if (whiff) {
    if (a > 60 || Math.abs(dlat) < 0.9) return early ? { text: 'Too early', tone: 'miss' } : { text: 'Too late', tone: 'miss' };
    return { text: 'Out of reach', tone: 'miss' };
  }
  if (a > MISS_MS) return early ? { text: 'Very early', tone: 'early' } : { text: 'Very late', tone: 'late' };
  if (a > GOOD_MS) return early ? { text: 'Early', tone: 'early' } : { text: 'Late', tone: 'late' };
  if (Math.abs(dlat) > STRETCH_M) return far ? { text: 'Stretched', tone: 'stretch' } : { text: 'Cramped', tone: 'stretch' };
  if (a <= PERFECT_MS && Math.abs(dlat) <= PERFECT_M) return { text: 'Perfect', tone: 'perfect' };
  return { text: 'Good', tone: 'good' };
}

/**
 * The first bounce still to come on the human's side, for the landing marker: { x, z, t } with t seconds from now, or null.
 * `m` is the Match. Only for a ball coming to the human (the opponent hit it), before it bounces on that side.
 */
export function landingPoint(m, who = m.human) {
  if (who < 0 || m.phase !== 'flight' || !m.path || m.ball.dead || !m.pl[who]) return null;
  const pl = m.pl[who];
  if (m.ball.lastHitter === pl.team || m.ball.bounces > 0) return null;
  const b = m.path.bounces.find((q) => q.z * pl.end > 0 && q.t > m.tFlight);
  return b ? { x: b.x, z: b.z, t: b.t - m.tFlight } : null;
}
/** Seconds until the best moment to press for the human's planned contact (negative: it has passed), or null when no ball is coming. */
export function pressIn(m, lag, who = m.human) {
  if (who < 0 || m.phase !== 'flight' || m.ball.dead) return null;
  const pl = m.pl[who];
  if (!pl || !pl.plan || m.ball.lastHitter === pl.team || pl.swing) return null;
  return pl.plan.t - lag - m.tFlight;
}
