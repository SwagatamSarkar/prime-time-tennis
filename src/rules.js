// Tennis scoring and the win-probability model. Pure: points, games, sets, the tie-break, who serves, when the players change ends.
// Players are 0 and 1. A match is "first to `setsToWin` sets", a set is "first to `gamesToWin` games, two clear" with a tie-break
// at `tbAt`-all (6-all in a normal set; a quick set to 4 has its tie-break at 3-all).

export const FORMATS = {
  quick:  { id: 'quick',  label: 'Quick set (first to 4 games)', setsToWin: 1, gamesToWin: 4, tbAt: 3 },
  set:    { id: 'set',    label: 'One set (first to 6 games)',   setsToWin: 1, gamesToWin: 6, tbAt: 6 },
  best3:  { id: 'best3',  label: 'Best of 3 sets',                setsToWin: 2, gamesToWin: 6, tbAt: 6 },
};
export const formatById = (id) => FORMATS[id] || FORMATS.set;
const TB_TARGET = 7;

export function newScore(format = FORMATS.set, firstServer = 0) {
  const f = typeof format === 'string' ? formatById(format) : format;
  return { f, sets: [], games: [0, 0], points: [0, 0], tiebreak: false, server: firstServer, firstServer, setServer: firstServer, tbFirst: 0, winner: null, gameNo: 0, pointsPlayed: 0, tbPoints: 0 };
}
export const cloneScore = (s) => ({ ...s, sets: s.sets.map((x) => [...x]), games: [...s.games], points: [...s.points] });
export const setsWon = (s) => [s.sets.filter((x) => x[0] > x[1]).length, s.sets.filter((x) => x[1] > x[0]).length];
export const other = (i) => 1 - i;

/** Who serves the next point. In a tie-break the first server serves one point, then the players take two each. */
export function serverNow(s) {
  if (!s.tiebreak) return s.server;
  const n = s.points[0] + s.points[1];
  const first = s.tbFirst;
  return n === 0 ? first : (Math.floor((n + 1) / 2) % 2 === 0 ? first : other(first));
}
/** Which court the server stands in: 'deuce' when the points played in the game are even, 'ad' when odd. */
export const courtSide = (s) => ((s.points[0] + s.points[1]) % 2 === 0 ? 'deuce' : 'ad');

/** Apply a point to player `who`. Mutates the score and returns { game, set, match, changeover, tiebreakStart } flags for what it completed. */
export function pointWon(s, who) {
  const out = { game: null, set: null, match: null, changeover: false, tiebreakStart: false, setBreak: false };
  if (s.winner !== null) return out;
  s.points[who]++; s.pointsPlayed++;
  let gameDone = false;
  if (s.tiebreak) {
    const a = s.points[0], b = s.points[1];
    if ((a >= TB_TARGET || b >= TB_TARGET) && Math.abs(a - b) >= 2) gameDone = true;
    else if ((a + b) % 6 === 0) out.changeover = true;       // the players change ends every six points
  } else {
    const a = s.points[0], b = s.points[1];
    if ((a >= 4 || b >= 4) && Math.abs(a - b) >= 2) gameDone = true;
  }
  if (!gameDone) return out;
  const gw = s.points[0] > s.points[1] ? 0 : 1;
  out.game = gw; s.games[gw]++; s.gameNo++;
  const wasTb = s.tiebreak; s.points = [0, 0]; s.tiebreak = false;
  const [ga, gb] = s.games, G = s.f.gamesToWin;
  let setDone = false;
  if (wasTb) setDone = true;
  else if ((ga >= G || gb >= G) && Math.abs(ga - gb) >= 2) setDone = true;
  if (setDone) {
    s.sets.push([...s.games]); out.set = gw; out.setBreak = true;
    const sw = setsWon(s);
    if (sw[gw] >= s.f.setsToWin) { s.winner = gw; out.match = gw; return out; }
    // the next set: the player who did not serve the last game serves first (a tie-break counts as one game)
    s.games = [0, 0]; s.gameNo = 0;
    s.server = wasTb ? other(s.tbFirst) : other(s.server);
    s.setServer = s.server;
    out.changeover = (s.sets[s.sets.length - 1][0] + s.sets[s.sets.length - 1][1]) % 2 === 1;
    return out;
  }
  // the game went on: the other player serves; a tie-break begins at tbAt-all
  s.server = other(s.server);
  if (s.games[0] === s.f.tbAt && s.games[1] === s.f.tbAt && s.f.tbAt >= 3) { s.tiebreak = true; s.tbFirst = s.server; out.tiebreakStart = true; }
  out.changeover = (s.games[0] + s.games[1]) % 2 === 1;   // after the first game and every second game after it
  return out;
}

// ---------------------------------------------------------------- how it reads
const PT = ['0', '15', '30', '40'];
/** The two point cells for the score bug: [textA, textB] ('AD' for advantage, numbers in a tie-break). */
export function pointCells(s) {
  const [a, b] = s.points;
  if (s.tiebreak) return [String(a), String(b)];
  if (a >= 3 && b >= 3) return a === b ? ['40', '40'] : a > b ? ['AD', '40'] : ['40', 'AD'];
  return [PT[Math.min(3, a)], PT[Math.min(3, b)]];
}
/** What the umpire calls, server's score first: "fifteen-love", "deuce", "advantage Ferrer". */
export function umpireCall(s, names) {
  const [a, b] = s.points, sv = serverNow(s);
  if (s.tiebreak) { if (a === b) return `${a === 0 ? 'zero' : a} all`; return sv === 0 ? `${a}-${b}` : `${b}-${a}`; }
  if (a >= 3 && b >= 3) { if (a === b) return 'deuce'; return `advantage ${names[a > b ? 0 : 1]}`; }
  const W = ['love', 'fifteen', 'thirty', 'forty'], ps = sv === 0 ? [a, b] : [b, a];
  return ps[0] === ps[1] ? `${W[ps[0]]} all` : `${W[ps[0]]}-${W[ps[1]]}`;
}
export function setScoreText(s) { return s.sets.map((x) => `${x[0]}-${x[1]}`).join(' '); }
export const ordinal = (n) => `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10 < 4 ? n % 10 : 0]}`;

/** Would the next point for `who` finish the game / the set / the match? */
export function wouldComplete(s, who) {
  const c = cloneScore(s), r = pointWon(c, who);
  return { game: r.game !== null, set: r.set !== null, match: r.match !== null };
}
export function pressureFlags(s) {
  const sv = serverNow(s), rv = other(sv), a = wouldComplete(s, sv), b = wouldComplete(s, rv);
  return {
    breakPoint: b.game && !s.tiebreak,
    gamePoint: a.game && !s.tiebreak,
    setPoint: a.set || b.set,
    matchPoint: a.match || b.match,
    who: b.match ? rv : a.match ? sv : b.set ? rv : a.set ? sv : b.game ? rv : a.game ? sv : null,
  };
}
/** 0..1: how much the next point matters (used for the crowd, the AI's nerve and the lower-third graphics). */
export function leverage(s) {
  const f = pressureFlags(s);
  return f.matchPoint ? 1 : f.setPoint ? 0.8 : f.breakPoint ? 0.65 : f.gamePoint ? 0.35 : s.tiebreak ? 0.5 : 0.15;
}

// ---------------------------------------------------------------- the win-probability model
// pS = the chance a player wins a point on their own serve. These are the classic recursions: point -> game -> set -> match.
function gameWinProb(p, a, b) {
  // chance the server wins the game from point score (a, b) (server's points first)
  const D = (p * p) / (1 - 2 * p * (1 - p));
  if (a >= 3 && b >= 3) { const d = a - b; return d === 0 ? D : d > 0 ? p + (1 - p) * D : p * D; }
  const memo = new Map();
  const f = (x, y) => {
    if (x >= 4) return 1; if (y >= 4) return 0;
    if (x >= 3 && y >= 3) return f2(x - y);
    const k = x * 8 + y; if (memo.has(k)) return memo.get(k);
    const v = p * f(x + 1, y) + (1 - p) * f(x, y + 1); memo.set(k, v); return v;
  };
  const f2 = (d) => (d === 0 ? D : d > 0 ? p + (1 - p) * D : p * D);
  return f(a, b);
}
function tiebreakWinProb(p, a, b) {
  // chance of winning the tie-break for the player on the left, with an average point probability p
  const D = (p * p) / (1 - 2 * p * (1 - p)), memo = new Map();
  const f = (x, y) => {
    if (x >= TB_TARGET && x - y >= 2) return 1; if (y >= TB_TARGET && y - x >= 2) return 0;
    if (x >= TB_TARGET - 1 && y >= TB_TARGET - 1) { const d = x - y; return d === 0 ? D : d > 0 ? p + (1 - p) * D : p * D; }
    const k = x * 16 + y; if (memo.has(k)) return memo.get(k);
    const v = p * f(x + 1, y) + (1 - p) * f(x, y + 1); memo.set(k, v); return v;
  };
  return f(a, b);
}

/**
 * Player 0's chance of winning the match from this score. `pA` = chance player 0 wins a point on their own serve, `pB` = the same for
 * player 1 (so on 1's serve, 0 wins a point with 1 - pB).
 */
export function winProbability(s, pA, pB) {
  if (s.winner !== null) return s.winner === 0 ? 1 : 0;
  const G = s.f.gamesToWin, TB = s.f.tbAt, pAvg = (pA + (1 - pB)) / 2, memoSet = new Map();
  const gameA = (srv) => (srv === 0 ? gameWinProb(pA, 0, 0) : 1 - gameWinProb(pB, 0, 0));       // chance 0 wins a fresh game
  // chance 0 wins the set from games (a, b) at the start of a game, with `srv` serving it
  const setFrom = (a, b, srv) => {
    if ((a >= G || b >= G) && Math.abs(a - b) >= 2) return a > b ? 1 : 0;
    if (a === TB && b === TB && TB >= 3) return tiebreakWinProb(pAvg, 0, 0);
    const k = a * 64 + b * 4 + srv; if (memoSet.has(k)) return memoSet.get(k);
    const g = gameA(srv), v = g * setFrom(a + 1, b, 1 - srv) + (1 - g) * setFrom(a, b + 1, 1 - srv);
    memoSet.set(k, v); return v;
  };
  const freshSet = 0.5 * (setFrom(0, 0, 0) + setFrom(0, 0, 1));
  const sw = setsWon(s), N = s.f.setsToWin;
  const matchFrom = (x, y, curSet) => {                      // x, y sets won; `curSet` is the chance 0 wins the set about to be (or being) played
    if (x >= N) return 1; if (y >= N) return 0;
    const later = (a, b) => { const mm = (xx, yy) => (xx >= N ? 1 : yy >= N ? 0 : freshSet * mm(xx + 1, yy) + (1 - freshSet) * mm(xx, yy + 1)); return mm(a, b); };
    return curSet * later(x + 1, y) + (1 - curSet) * later(x, y + 1);
  };
  // the set in progress, including the game in progress
  const [ga, gb] = s.games, srv = serverNow(s);
  let curSet;
  if (s.tiebreak) {
    curSet = tiebreakWinProb(pAvg, s.points[0], s.points[1]);
  } else {
    const [pa, pb] = s.points, gs = s.server;
    const gw = gs === 0 ? gameWinProb(pA, pa, pb) : 1 - gameWinProb(pB, pb, pa);
    curSet = gw * setFrom(ga + 1, gb, 1 - gs) + (1 - gw) * setFrom(ga, gb + 1, 1 - gs);
    if (ga === TB && gb === TB && TB >= 3) curSet = tiebreakWinProb(pAvg, 0, 0);
  }
  void srv;
  return Math.max(0.001, Math.min(0.999, matchFrom(sw[0], sw[1], curSet)));
}

/** A serve-point probability for a player from ratings: how likely they win a point on their own serve against this opponent. */
export function servePointProb(serve, opponentReturn, base = 0.62) {
  return Math.max(0.4, Math.min(0.85, base + 0.3 * (serve - opponentReturn)));
}
