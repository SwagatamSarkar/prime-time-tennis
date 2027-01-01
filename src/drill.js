// The tutorial and ball-machine practice (slice 4.1). Pure and seeded like the match it extends: no three.js, no DOM.
// A Drill is a Match with its own feed and point flow: nothing is scored, one "rep" follows another, and the coach across the net only ever
// feeds the ball or sends it back softly. game.js is not edited, so match play and its fingerprints are what they were.
// The idea is borrowed from cricket's modes/tutorial.js (short steps, skippable) and modes/practice.js (a machine with settings, each can be Random).
import { rand } from '@prime-time/engine/core/rng.js';
import { Match, LAG, HOLD_MAX } from './game.js';
import { COURT } from './courts.js';
import { solveShot, stepBall } from './physics.js';
import { GOOD_MS } from './level.js';

export const TUTORIAL_KEY = 'tennis-tutorial';
export const MACHINE_KEY = 'tennis-machine';
export const RALLY_GOAL = 5;                 // shots in the last step, the serve included
export const FEED_S = 1.5;                   // the wait before the next ball
export const REST_S = 1.4;                   // the result of a rep stays up this long
export const POWER_HOLD = 0.5 * HOLD_MAX;    // a hold this long counts for the power step
export const AIM_X = 1.2;                    // metres from the centre line that count as "to one side"
const SPOT_R = 0.8;                          // how close to the ring counts as there
const SPOTS = [[-2.8, 11.6], [2.8, 12.4], [0, 8.6]];   // x (screen terms), distance from the net

/** One lesson at a time. `kind`: 'move' (no ball), 'feed' (the coach feeds), 'serve' (you serve), 'return' (the coach serves), 'net' (you start at
 *  the net), 'rally' (you serve and keep it going), 'quiz' (no ball: answer on the card). `tip` is shown after two tries in a row that did not count. */
export const STEPS = Object.freeze([
  { id: 'move', kind: 'move', goal: 3, title: 'Move', touch: 'Put your left thumb down on the lower left and drag. Walk to the gold ring.', keys: 'Move with the arrow keys or WASD. Walk to the gold ring.', tip: 'Drag a little way in the direction you want and hold it there.' },
  { id: 'hit', kind: 'feed', goal: 3, title: 'Hit it back', touch: 'Tap Topspin when the small ring closes on the ball. Land 3 in.', keys: 'Press J when the small ring closes on the ball. Land 3 in.', tip: 'Wait for the ring to close: most early misses are too eager.' },
  { id: 'shots', kind: 'feed', goal: 2, title: 'Other shots', touch: 'Each button is a different shot. Land a Slice, then a Lob.', keys: 'Each key is a different shot. Land a slice (L), then a lob (I).', want: ['slice', 'lob'], tip: 'Get to the ball first, then choose the button as it arrives.' },
  { id: 'timing', kind: 'feed', goal: 2, title: 'Timing', touch: 'The word after a swing says Early or Late. Time 2 swings Good or Perfect.', keys: 'The word after a swing says Early or Late. Time 2 swings Good or Perfect.', tip: 'Watch the ring, not the ball: press as it closes.' },
  { id: 'power', kind: 'feed', goal: 2, title: 'Hold for power', touch: 'Hold the button a moment, let go as the ball arrives. More power, more risk. Land 2.', keys: 'Hold the key a moment, let go as the ball arrives. More power, more risk. Land 2.', tip: 'Start holding early, when the ball leaves the coach.' },
  { id: 'aim', kind: 'feed', goal: 2, title: 'Aim', touch: 'Hold the stick left or right as you hit. Land one on each side.', keys: 'Hold left or right as you hit. Land one on each side.', tip: 'Push the stick sideways and keep it there as you press.' },
  { id: 'serve', kind: 'serve', goal: 2, title: 'Serve', touch: 'Tap a button to toss, tap again when the ball is at the top. Land 2 serves.', keys: 'Press J to toss, press again when the ball is at the top. Land 2 serves.', tip: 'Toss, count "one", then press again.' },
  { id: 'return', kind: 'return', goal: 2, title: 'Return serve', touch: 'Now the coach serves. Let it bounce, then send it back in. Land 2.', keys: 'Now the coach serves. Let it bounce, then send it back in. Land 2.', tip: 'Start moving as soon as the serve is struck, and take a short swing.' },
  { id: 'net', kind: 'net', goal: 2, title: 'At the net', touch: 'You start near the net. Hit the ball before it bounces (a volley). Land 2.', keys: 'You start near the net. Hit the ball before it bounces (a volley). Land 2.', tip: 'Do not back away: step toward the ball and tap early.' },
  { id: 'rally', kind: 'rally', goal: 1, title: 'Rally', touch: `Serve, then keep the rally going to ${RALLY_GOAL} shots.`, keys: `Serve, then keep the rally going to ${RALLY_GOAL} shots.`, tip: 'Aim for the middle and do not hold the button: safe beats hard.' },
  { id: 'score', kind: 'quiz', goal: 3, title: 'Keeping score', touch: 'Points go 15, 30, 40, then game. Six games win a set. Answer below.', keys: 'Points go 15, 30, 40, then game. Six games win a set. Answer below (or press 1, 2, 3).', tip: 'At 40-40 (deuce) you must win two points in a row: one for advantage, one for the game.' },
]);

/** The control each lesson teaches, for the screen to ring: shot buttons (by id) and the thumb stick. */
export function teaches(m) {
  if (!m || m.drill !== 'tutorial' || m.finished || m.passed) return { shots: [], stick: false };
  const L = m.lesson, serving = m.sBody === 0 && (m.phase === 'ready' || m.phase === 'toss');
  const shots = serving ? ['flat'] : L.id === 'shots' ? L.want.filter((k) => !m.got.has(k)) : ['hit', 'timing', 'power', 'aim', 'return', 'net'].includes(L.id) ? ['topspin'] : [];
  return { shots, stick: L.id === 'move' || L.id === 'aim' };
}

/** The lessons passed so far, from what was stored (anything unreadable counts as none). */
export const normalizeProgress = (v) => (v && Array.isArray(v.passed) ? STEPS.map((s) => s.id).filter((id) => v.passed.includes(id)) : []);

/** The scoring lesson's questions: one right answer each. */
export const QUIZ = Object.freeze([
  { q: 'You win the first point of a game. Your score is', a: ['1', '15', '10'], right: 1, why: 'The first point is called 15.' },
  { q: 'You are at 40, your opponent at 30, and you win the point.', a: ['Game to you', 'Deuce', 'You have 50'], right: 0, why: 'A point won at 40, two clear, takes the game.' },
  { q: 'It is deuce (40-40). To win the game you need', a: ['one more point', 'two points in a row', 'three points'], right: 1, why: 'After deuce you need two in a row: advantage, then game.' },
]);

/** The ball machine's settings; every one but `drill` can be Random. */
export const MACHINE_OPTIONS = Object.freeze({
  drill: ['machine', 'serve'],
  pace: ['slow', 'medium', 'fast', 'random'],
  side: ['forehand', 'backhand', 'middle', 'random'],
  ball: ['topspin', 'flat', 'slice', 'lob', 'random'],
});
export const MACHINE_LABELS = Object.freeze({
  drill: { machine: 'Ball machine', serve: 'Serves' },
  pace: { slow: 'Slow', medium: 'Medium', fast: 'Fast', random: 'Random' },
  side: { forehand: 'Forehand', backhand: 'Backhand', middle: 'Middle', random: 'Random' },
  ball: { topspin: 'Topspin', flat: 'Flat', slice: 'Slice', lob: 'Lob', random: 'Random' },
});
export const DEFAULT_MACHINE = Object.freeze({ drill: 'machine', pace: 'slow', side: 'forehand', ball: 'topspin' });
/** Anything missing or unknown (corrupt storage too) falls back to the default for that field. */
export function normalizeMachine(m) {
  const out = {};
  for (const k of Object.keys(DEFAULT_MACHINE)) out[k] = m && MACHINE_OPTIONS[k].includes(m[k]) ? m[k] : DEFAULT_MACHINE[k];
  return out;
}

// Slow is a soft, loopy ball; fast is a flat drive. The landing spots are short enough that you meet the ball near the baseline, on screen on a phone.
const PACE = { slow: { margin: 1.3, sMax: 18, spin: 0.35, depth: 6.8 }, medium: { margin: 0.9, sMax: 23, spin: 0.7, depth: 7.4 }, fast: { margin: 0.55, sMax: 30, spin: 0.9, depth: 7.8 } };
const LOB_DEPTH = 4.6;
const SPIN = { topspin: 1500, flat: 300, slice: -1400, lob: 900 };
const pick = (v, key) => { if (v !== 'random') return v; const list = MACHINE_OPTIONS[key].filter((x) => x !== 'random'); return list[Math.min(list.length - 1, Math.floor(rand() * list.length))]; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Drill extends Match {
  /** `opts`: { venue, you, coach (roster entries), kind: 'tutorial' | 'practice', difficulty, assist, machine } */
  constructor(opts) {
    super({ venue: opts.venue, players: [opts.you, opts.coach], format: 'set', human: 0, difficulty: opts.difficulty, assist: opts.assist, firstServer: 0 });
    this.drill = opts.kind === 'practice' ? 'practice' : 'tutorial';
    this.learn = 0;                                   // the coach does not read you
    this.machine = normalizeMachine(opts.machine);
    this.stepNo = 0; this.count = 0; this.got = new Set(); this.passed = false; this.finished = false; this.swung = null;
    this.tally = { balls: 0, in: 0, timed: 0 };
    this.single = !!opts.single; this.misses = 0; this.say = ''; this.whiffed = null; this.spotIn = null; this.atBounces = 0; this.before = 0;
    const at = STEPS.findIndex((s) => s.id === opts.start); if (at > 0) this.stepNo = at;
  }
  /** The lesson (tutorial) or the machine's kind of rep (practice). */
  get lesson() {
    if (this.drill === 'practice') return { id: 'practice', kind: this.machine.drill === 'serve' ? 'serve' : 'feed', goal: Infinity };
    return STEPS[this.stepNo];
  }
  /** Where the player should walk to in the move step: [x, z] in court terms, or null. */
  get spot() {
    if (this.finished || this.lesson.kind !== 'move' || this.count >= SPOTS.length) return null;
    const p = this.pl[0]; return [SPOTS[this.count][0] * this.view, SPOTS[this.count][1] * p.end];
  }
  begin() { if (this.phase === 'intro') this.startStep(); }
  startStep() {
    this.count = 0; this.got.clear(); this.passed = false; this.serveNo = 1; this.misses = 0; this.say = '';
    this.emit('step', { n: this.stepNo, id: this.lesson.id });
    this.startRep();
  }
  /** Skip this lesson, or go on after passing it. */
  nextStep() {
    if (this.drill !== 'tutorial' || this.finished) return;
    if (this.single || this.stepNo >= STEPS.length - 1) return this.finish();
    this.stepNo++; this.startStep();
  }
  finish() { this.finished = true; this.phase = 'intro'; this.ball.visible = false; this.ball.dead = true; for (const p of this.pl) { p.swing = null; p.plan = null; p.charge = null; } this.emit('finished', {}); }
  /** Change the machine's settings: the next rep uses them. */
  setMachine(m) { this.machine = normalizeMachine(m); if (this.drill === 'practice') { this.serveNo = 1; this.startRep(); } }

  startRep() {
    const L = this.lesson, you = this.pl[0], coach = this.pl[1], serving = L.kind === 'serve' || L.kind === 'rally';
    this.timer = 0; this.result = null; this.toss = null; this.rally = 0; this.cur = null; this.swung = null; this.whiffed = null; this.spotIn = null; this.before = this.count;
    const b = this.ball; b.visible = false; b.dead = L.kind === 'move' || L.kind === 'quiz'; b.shots = 0; b.bounces = 0; b.serve = false; b.lastHitter = -1; this.path = null;
    for (const p of this.pl) { p.swing = null; p.plan = null; p.charge = null; p.netMode = false; p.prep = 0; p.prepActive = false; p.anim = { mode: 'ready', p: 0, side: 'fh', kind: '' }; }
    this.sBody = serving ? 0 : 1; this.rBody = serving ? 1 : 0;
    if (serving) { you.home = this.serveSpot(0); coach.home = this.returnSpot(1); }
    else if (L.kind === 'return') { you.home = this.returnSpot(0); coach.home = this.serveSpot(1); }
    else { you.home = [0, you.end * (L.kind === 'net' ? 4.6 : COURT.halfL - 0.6)]; coach.home = [0, coach.end * 10.6]; }
    this.phase = L.kind === 'move' || L.kind === 'quiz' ? 'flight' : 'ready'; this.tFlight = 0;
    this.emit('ready', { server: 0, court: this.court, serving });
  }

  stepReady(dt) {
    this.timer += dt;
    const serving = this.sBody === 0;
    this.pl[0].target = this.pl[0].home; this.pl[1].target = this.pl[1].home;
    if (!serving && this.timer >= FEED_S) this.feed();      // a serve waits for the player, however long
  }

  /** The coach (or the machine) sends the next ball. */
  feed() {
    const you = this.pl[0], coach = this.pl[1], practice = this.drill === 'practice';
    const M = practice ? this.machine : DEFAULT_MACHINE;
    const pace = PACE[pick(M.pace, 'pace')], side = pick(M.side, 'side'), ball = pick(M.ball, 'ball');
    const racket = you.end * you.hand;                                    // +x of the player's forehand
    const tx = racket * (side === 'forehand' ? 1.1 : side === 'backhand' ? -1.0 : 0.15) + (rand() - 0.5) * 0.5;
    const tz = you.end * (ball === 'lob' ? LOB_DEPTH : pace.depth) + (rand() - 0.5) * 0.6;
    const serve = this.lesson.kind === 'return', net = this.lesson.kind === 'net';
    const from = { x: coach.x + 0.3, y: serve ? 2.6 : 1.05, z: coach.z - coach.end * 0.4 };
    // a lesson's serve is a gentle one into the box across from the coach; at the net the ball floats so that it can be met before it lands
    const shot = serve ? solveShot(from, { x: you.x * 0.55 + (rand() - 0.5) * 0.5, z: you.end * 5.6 }, { topRpm: 900, margin: 0.55, thetaMin: -12, thetaMax: 30, sMax: 24, sMin: 8 })
      : net ? solveShot(from, { x: racket * 0.6 + (rand() - 0.5) * 0.5, z: you.end * 8.6 }, { topRpm: 500, margin: 0.9, thetaMin: -6, thetaMax: 40, sMax: 17, sMin: 8 })
      : solveShot(from, { x: tx, z: tz }, ball === 'lob' ? { topRpm: SPIN.lob, margin: 2.0, thetaMin: 28, thetaMax: 55, sMax: 22, sMin: 6 } : { topRpm: SPIN[ball] * pace.spin, margin: pace.margin, thetaMin: -8, thetaMax: 52, sMax: pace.sMax, sMin: 6 });
    if (!shot) return;
    Object.assign(this.ball, { x: from.x, y: from.y, z: from.z, shots: 0, bounces: 0, serve: false });
    this.launch(coach, shot, { kind: ball, from });
    this.phase = 'flight'; this.rally = 1; this.cur = { hitter: 1, stretch: 0 };
    coach.swing = { t: LAG, done: true, serve, kind: serve ? 'flat' : 'topspin', side: 'fh', human: false }; coach.anim = { mode: serve ? 'serve' : 'fh', p: serve ? 0.66 : 0.42, side: 'fh', kind: serve ? 'flat' : 'topspin' };
    this.tally.balls++;
    this.emit('feed', { player: 1, team: 1, kind: ball, x: from.x, y: from.y, z: from.z, speed: shot.speed });
    this.assignIncoming(0);
  }

  emit(type, o = {}) {
    super.emit(type, o);
    if (type === 'whiff' && o.player === 0 && this.drill) this.whiffed = o;
    if (type !== 'hit' || o.player !== 0 || o.serve || !this.drill) return;
    this.swung = o;
    const wellTimed = !o.auto && Math.abs(o.tms ?? 999) <= GOOD_MS;      // on Easy the game may swing for you: that is not your timing
    if (wellTimed) this.tally.timed++;
    if (this.lesson.id === 'timing' && wellTimed) this.score();
  }

  /** Only the coach is told to play a ball when the lesson wants it back. */
  assignIncoming(team, only = null) {
    if (team === 1 && this.lesson.kind !== 'rally') { this.pl[1].plan = null; this.hitter[1] = 1; return; }
    super.assignIncoming(team, only);
  }

  /** The player's own swing is the match's. The coach's is a soft, central ball that never tries to win anything. */
  contact(pl) {
    if (pl.human) { this.atBounces = this.ball.bounces; return super.contact(pl); }
    const b = this.ball, sw = pl.swing;
    if (b.dead || !b.visible || b.lastHitter === pl.team || b.z * pl.end < 0 || b.bounces > 1 || (b.serve && !b.bounces)) return;
    if (Math.hypot(b.x - pl.x, b.z - pl.z) > 3.2 || b.y > 3.2) return;
    const you = this.pl[0], from = { x: b.x, y: Math.max(b.y, 0.4), z: b.z };
    const to = { x: clamp(you.x * 0.35 + (rand() - 0.5) * 1.6, -2.2, 2.2), z: you.end * (8.0 + rand() * 0.8) };
    const shot = solveShot(from, to, { topRpm: 1500, margin: 1.5, thetaMin: -6, thetaMax: 48, sMax: 20, sMin: 6 });
    if (!shot) return;
    sw.tm = { tms: 0, dlat: 0 }; pl.anim.side = sw.side; pl.anim.mode = sw.side;
    this.launch(pl, shot, { kind: 'topspin', from });
    this.cur = { hitter: 1, stretch: 0 }; this.rally++;
    this.emit('hit', { player: 1, team: 1, kind: 'topspin', serve: false, q: 1, speed: shot.speed, x: from.x, y: from.y, z: from.z, side: sw.side, tms: 0, dlat: 0 });
    pl.home = [0, pl.end * (COURT.halfL + 0.3)];
    this.assignIncoming(0);
  }

  stepFlight(dt) {
    super.stepFlight(dt);
    const s = this.spot, you = this.pl[0];
    if (s && this.phase === 'flight' && Math.hypot(you.x - s[0], you.z - s[1]) < SPOT_R) {
      this.score(); this.emit('spot', {});
      if (this.passed) this.endRep('there');
    }
  }

  callOf(truthIn) { return truthIn; }      // no line judge to argue with in practice
  takeBall(kind, who) { return this.ball.dead ? null : super.takeBall(kind, who); }      // no ball, no swing (the move step)

  onBallEvent(e) {
    const b = this.ball, mine = b.lastHitter === 0, serve = b.serve;
    if (e.type === 'bounce' && mine && b.bounces === 1) this.spotIn = { x: e.x, z: e.z };
    super.onBallEvent(e);
    if (e.type !== 'bounce' || this.phase !== 'flight' || !mine || b.bounces !== 1) return;   // out, net and fault have ended the rep already
    const L = this.lesson;
    if (L.kind === 'rally') {
      if (this.rally >= RALLY_GOAL) { this.score(); this.endRep('rally'); }
      return;
    }
    this.tally.in++;
    if (serve) { this.score(); this.serveNo = 1; this.endRep('serve-in'); return; }
    const s = this.swung || {};
    if (L.id === 'hit') this.score();
    else if (L.id === 'shots') { if (L.want.includes(s.kind) && !this.got.has(s.kind)) { this.got.add(s.kind); this.score(); } }
    else if (L.id === 'power') { if ((s.hold || 0) >= POWER_HOLD) this.score(); }
    else if (L.id === 'return') { if (this.atBounces > 0) this.score(); }
    else if (L.id === 'net') { if (this.atBounces === 0) this.score(); }
    else if (L.id === 'aim') { const sx = e.x * this.view; if (Math.abs(sx) >= AIM_X && !this.got.has(Math.sign(sx))) { this.got.add(Math.sign(sx)); this.score(); } }
    this.endRep('in');
  }

  score() {
    if (this.passed || this.drill !== 'tutorial') return;
    this.count++; this.emit('progress', { count: this.count, goal: this.lesson.goal });
    if (this.count >= this.lesson.goal) this.passed = true;
  }

  /** The rep is over: nothing is scored as tennis. */
  endRep(reason) {
    if (this.phase === 'result') return;
    this.phase = 'result'; this.timer = 0; this.result = { drill: true, reason }; this.lastResult = this.result;
    this.ball.dead = true;
    for (const p of this.pl) { p.swing = p.swing && p.swing.t < LAG ? null : p.swing; p.plan = null; p.prepActive = false; p.charge = null; }
    if (this.drill === 'tutorial') {
      if (this.count > this.before || this.passed) { this.misses = 0; this.say = 'Good'; } else { this.misses++; this.say = this.why(reason); }
    }
    this.emit('rep', { reason, shots: this.rally, passed: this.passed, say: this.say });
  }

  /** Why a try did not count, in a few words. */
  why(reason) {
    const L = this.lesson, s = this.swung || {}, late = (t) => (t > GOOD_MS ? 'Early: wait a little longer.' : t < -GOOD_MS ? 'Late: press a little sooner.' : '');
    if (reason.startsWith('fault')) return 'Fault: toss again and hit at the top.';
    if (reason === 'net') return 'Into the net: meet the ball a touch later, or lift it with topspin.';
    if (reason === 'out') return this.spotIn && Math.abs(this.spotIn.x) > COURT.halfW ? 'Wide: aim less to the side.' : 'Long: less power.';
    if (reason === 'missed') return (this.whiffed && late(this.whiffed.tms ?? 0)) || (this.rally > 2 && L.kind === 'rally' ? `${this.rally} shots. Once more.` : 'Missed: get to the ball, then swing.');
    if (L.id === 'rally') return `${this.rally} shots. Once more.`;
    if (L.id === 'shots') return `In, but that was a ${s.kind}. Try the ${L.want.filter((k) => !this.got.has(k)).join(' or the ')}.`;
    if (L.id === 'timing') return s.auto ? 'Swing yourself: press as the ring closes.' : late(s.tms ?? 0) || 'Nearly: a little closer to the ring.';
    if (L.id === 'power') return 'In, but hold the button longer before you let go.';
    if (L.id === 'aim') return this.got.size ? 'In. Now put one on the other side.' : 'In, but too central: hold the stick to one side.';
    if (L.id === 'return') return 'Let the serve bounce first.';
    if (L.id === 'net') return 'In, but it bounced first: step in and take it in the air.';
    return 'Again.';
  }

  /** The scoring lesson: answer the question that is up. Returns true, false, or null when there is none. */
  get question() { return !this.finished && this.lesson.kind === 'quiz' && !this.passed ? QUIZ[this.count] : null; }
  answer(i) {
    const q = this.question; if (!q) return null;
    if (i !== q.right) { this.misses++; this.say = 'Not quite. Try again.'; this.emit('answer', { ok: false }); return false; }
    this.misses = 0; this.say = q.why; this.score(); this.emit('answer', { ok: true });
    if (this.passed) { this.phase = 'result'; this.timer = 0; this.emit('rep', { reason: 'answered', shots: 0, passed: true, say: this.say }); }
    return true;
  }
  endPoint(winner, reason) { this.endRep(winner === 0 && reason !== 'double' ? 'in' : reason === 'winner' || reason === 'passed' || reason === 'ace' ? 'missed' : reason); }
  fault(why) {
    const second = this.serveNo === 2;
    this.ball.dead = true; this.serveNo = second ? 1 : 2;
    this.serverBody.anim = { mode: 'idle', p: 0, side: 'fh', kind: '' };
    this.endRep('fault-' + why);
  }

  stepResult(dt) {
    this.timer += dt;
    const b = this.ball; if (b.visible && !b.rest) stepBall(b, this.surf, dt, this.tmp);
    for (const p of this.pl) p.target = null;
    if (this.timer < (this.passed ? REST_S + 0.4 : REST_S)) return;
    if (this.passed) this.nextStep(); else this.startRep();
  }
}
