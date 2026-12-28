// Who is on top, and how much the next point matters: the numbers behind the momentum bar, the pressure meter and the scorecards.
// Pure and view only: the sim has its own pressure (game.js) and never reads this.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const FADE = 0.84;          // each point back counts for this much less, so about the last ten decide it

export function newMomentum() { return { points: [], games: [], wp: [0.5], value: 0 }; }
/** One point: its winner (0 or 1), how big it was (`leverage`, 0..1) and side 0's chance of the match after it. */
export function addPoint(s, winner, leverage = 0, wp = 0.5) {
  s.points.push(winner); s.wp.push(clamp(wp, 0, 1));
  s.value = clamp(s.value * FADE + (winner === 0 ? 1 : -1) * (0.15 + 0.3 * clamp(leverage, 0, 1)), -1, 1);
  return s;
}
export const addGame = (s, winner, hold) => { s.games.push({ winner, hold }); return s; };
/** A line for the card when one side is clearly running away with it, else ''. `names`: the two short names. */
export function runText(s, names) {
  let n = 0; for (let i = s.points.length - 1; i >= 0 && s.points[i] === s.points[s.points.length - 1]; i--) n++;
  const last = s.points[s.points.length - 1];
  let g = 0; for (let i = s.games.length - 1; i >= 0 && s.games[i].winner === s.games[s.games.length - 1].winner; i--) g++;
  if (g >= 3) return `${names[s.games[s.games.length - 1].winner]} has won ${g} games in a row`;
  if (n >= 5) return `${names[last]} has won ${n} points in a row`;
  const ten = s.points.slice(-10), a = ten.filter((w) => w === 0).length, b = ten.length - a;
  if (ten.length === 10 && Math.max(a, b) >= 7) return `${names[a > b ? 0 : 1]} has won ${Math.max(a, b)} of the last 10 points`;
  return '';
}
/** How big the next point is, as a word and a 0..1 level: the match's own leverage, with the named big points never below "High". */
export function pressureOf(leverage, flags = {}) {
  const v = clamp(Math.max(leverage, flags.matchPoint ? 1 : flags.setPoint ? 0.8 : flags.breakPoint ? 0.65 : 0), 0, 1);
  return { v, word: v >= 0.6 ? 'High' : v >= 0.3 ? 'Rising' : 'Steady' };
}
/** The chance of winning through the match as an SVG line, side 0 above the middle. `cols`: the two sides' colours. */
export function wpChart(s, cols, W = 320, H = 70) {
  const n = Math.max(1, s.wp.length - 1), x = (i) => (i / n * W).toFixed(1), y = (p) => (H - 4 - p * (H - 8)).toFixed(1), pts = s.wp.map((p, i) => `${x(i)},${y(p)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Win probability through the match"><defs><clipPath id="wcT"><rect width="${W}" height="${H / 2}"/></clipPath><clipPath id="wcB"><rect y="${H / 2}" width="${W}" height="${H / 2}"/></clipPath></defs>`
    + `<polygon points="0,${H / 2} ${pts} ${W},${H / 2}" fill="${cols[0]}" opacity=".5" clip-path="url(#wcT)"/><polygon points="0,${H / 2} ${pts} ${W},${H / 2}" fill="${cols[1]}" opacity=".5" clip-path="url(#wcB)"/>`
    + `<line x1="0" x2="${W}" y1="${H / 2}" y2="${H / 2}" stroke="#fff" stroke-opacity=".35" stroke-dasharray="3 4"/><polyline points="${pts}" fill="none" stroke="#fff" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
