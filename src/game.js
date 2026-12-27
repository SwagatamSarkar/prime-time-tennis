// The match: serve, rally, scoring and the AI opponent, as a pure fixed-step simulation (120 steps a second). No three.js and no DOM.
// The browser layer (main.js) reads the keys, calls `press`, `serveKey` and sets `input`, then draws what this says: `pl[i]` (where each
// player is and what pose they are in), `ball`, `phase`, `sc` (the score) and the events from `drain()`.
// Every random draw comes from the engine's seeded generator, so a seed and the same inputs always play the same match.
import { rand } from '@prime-time/engine/core/rng.js';
import { Habits, leanKind, HOME_K, HOME_MAX, TELL_M, TELL_EVERY } from './learn.js';
import { COURT, BALL_R, surfaceOf, SURFACES } from './courts.js';
import { STEP, G, newBall, stepBall, solveShot, predictPath, pathAt, inSingles, inServiceBox, lineDistance } from './physics.js';
import * as R from './rules.js';
import { STYLES, ratingsOn, DIFFICULTY } from './roster.js';

export const LAG = 0.11;            // seconds from pressing a shot to the racket meeting the ball
export const SWING_T = 0.44;        // a whole swing, to recovery
export const TOSS_V = 6.08;         // the toss: up at this speed from 1.2 m, so the apex is about 3.1 m, 0.62 s later
export const TOSS_Y0 = 1.2;
export const TOSS_APEX_T = TOSS_V / G;
export const SERVE_LAG = 0.10;
// Slice 1.5: hold to add power. A shot key or button is held and the swing starts on RELEASE; the hold (up to HOLD_MAX seconds) adds power, and more power
// costs accuracy for the human only. Numbers: docs/Slice 1.5 numbers.md (the in-between curve between its A and D).
export const HOLD_MAX = 0.30;
export const HOLD_POWER = 0.45;          // power added by a full hold, on top of the stick's 0.55 + 0.25 * up/down
export const POWER_TAP = 0.55;           // the power of a tap with the stick at rest
// Shot balance (outside review, Dec 2026): holding, flat shots and aiming are choices, not defaults. `risk` steepens the error with power, `holdErr` adds
// error for the time a shot was held, `flat` is the flat shot's extra error, and `aiMove` is how much the AI's contact suffers when it is on the run.
export const riskErr = (p) => (0.9 + TUNE.risk * p * p) / (0.9 + TUNE.risk * POWER_TAP * POWER_TAP);   // 1 for a plain tap, about 1.8 at full power
/** The AI is worse against pace: its error grows by up to PACE_ERR as the ball it meets goes from 24 to 54 m/s. */
export const PACE_ERR = 0.4;
export const paceErr = (speed) => 1 + PACE_ERR * clamp(((speed || 25) - 24) / 30, 0, 1);
/** Slice 1.6: pressure counts for more in the error model (break point 0.65 -> 3.9). Display (crowd, graphics) still reads the plain leverage. */
export const PRESSURE_GAIN = 6;
/** Lob defence (outside review, Dec 24): the AI meets a bounced ball up to this height, smashes it only from inside this distance, and never plans to stand deeper than it can. */
export const AI_HIGH = 2.5, AI_SMASH_Z = 10, DEEPEST = 16;
const READY_MIN = 1.1, RESULT_T = 1.9, CHALLENGE_T = 3.4;
/** Tuning numbers in one place (the balance tool changes them to see what a match looks like). */
export const TUNE = { err: 2.2, serveErr: 4.9, aiAgg: 5, run: 0.85, slack: 0.5, vb: 3.1, vs: 2.5, react: 0.15, second: 3.2, easyReach: 0.3, easyHelp: 0.5, wide: 0.85, pace: 0.2, risk: 1.6, holdErr: 0.35, flat: 1.65, aiMove: 0.6 };   // 1.6; before: err 3.0, serveErr 5.6, aiAgg 2.2, vb 3.0, vs 2.4. Easy aids (follow-up): reach +0.3 and help 0.5; before 0.45 and 0.7, plus a Q x1.12 + 0.06 boost (removed: it did nothing against Champion)

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const gauss = () => { let u = 0; for (let i = 0; i < 4; i++) u += rand(); return (u - 2) * 1.732; };   // ~N(0, 1), four seeded draws

/** The shots. `top`: topspin rpm (negative is backspin); `margin`: how far over the net the arc must pass; `depth`: how far from the net the ball is aimed to land. */
export const KINDS = {
  topspin: { top: 2500, margin: 0.95, depth: 10.0, err: 0.8, label: 'Topspin' },
  flat:    { top: 450,  margin: 0.30, depth: 10.5, err: 1.0, label: 'Flat' },
  slice:   { top: -2100, margin: 0.55, depth: 9.3, err: 0.8, label: 'Slice' },
  lob:     { top: 1300, margin: 3.4, depth: 10.6, err: 0.9, thetaMin: 38, thetaMax: 72, label: 'Lob' },
  drop:    { top: -2900, margin: 0.38, depth: 3.2, err: 1.1, sMax: 20, label: 'Drop shot' },
  volley:  { top: -500, margin: 0.18, depth: 7.8, err: 0.9, label: 'Volley' },
  smash:   { top: 300, margin: 0.05, depth: 9.0, err: 0.8, thetaMin: -48, thetaMax: 4, sMax: 64, label: 'Smash' },
};
export const SERVES = {
  flat:  { top: 250,  side: 0,    margin: 0.10, power: 1.0,  err: 1.0,  label: 'Flat serve' },
  slice: { top: -700, side: 1400, margin: 0.20, power: 0.92, err: 0.85, label: 'Slice serve' },
  kick:  { top: 2700, side: -500, margin: 0.75, power: 0.80, err: 0.62, label: 'Kick serve' },
};

function makePlayer(idx, data, surface, human, diff, end, team = idx) {
  const r = ratingsOn(data, surface.id), adj = human ? 0 : diff.skill;
  const rr = Object.fromEntries(Object.entries(r).map(([k, v]) => [k, clamp(v + (k === 'spd' ? 0 : adj * 0.8), 0.2, 1)]));
  const style = STYLES[data.style];
  return {
    idx, team, data, r: rr, style, human, end, hand: data.hand === 'L' ? -1 : 1,
    x: 0, z: end * 15, vx: 0, vz: 0, yaw: end > 0 ? Math.PI : 0,
    vmax: ((TUNE.vb ?? 3.6) + (TUNE.vs ?? 2.6) * rr.spd) * (human ? 1 : 1 + diff.speed) * (0.94 + 0.06 * surface.traction), accel: 32 * surface.traction,
    anim: { mode: 'idle', p: 0, side: 'fh', kind: '' }, swing: null, plan: null, react: 0, netMode: false, home: [0, end * 12.4], target: null,
    celebrate: 0, prep: 0, prepSide: 'fh', lastShot: null,
  };
}
const newStats = () => ({ aces: 0, df: 0, winners: 0, ue: 0, forced: 0, firstIn: 0, firstTotal: 0, ptsWon: 0, srvPts: 0, srvWon: 0, retPts: 0, retWon: 0, bpOpp: 0, bpWon: 0, netPts: 0, fastest: 0, shots: 0 });

export class Match {
  /** `opts`: { venue, players: [rosterEntryA, rosterEntryB], format, human: 0 | 1 | -1 (nobody: watch), difficulty, assist: 'easy'|'standard'|'pro', firstServer } */
  constructor(opts) {
    this.opts = opts; this.venue = opts.venue; this.surf = surfaceOf(opts.venue);
    this.diff = DIFFICULTY[opts.difficulty] || DIFFICULTY.pro; this.assist = opts.assist || 'standard';
    this.doubles = !!(opts.doubles && opts.partners && opts.partners.length === 2);
    this.humans = opts.humans ? [...opts.humans] : ((opts.human ?? 0) >= 0 ? [opts.human ?? 0] : []);
    this.learn = this.humans.length === 1 && !this.doubles ? (opts.learn ?? this.diff.learn) : 0;   // slice 4.2: singles against the computer only
    this.habits = new Habits(); this.toldAt = -TELL_EVERY;
    if (this.doubles) this.humans = this.humans.filter((i) => i === 0).slice(0, 1);      // doubles: one human at most (body 0); the other three are AI
    this.human = this.humans.length ? this.humans[0] : -1;
    this.halfX = this.doubles ? COURT.halfWD : COURT.halfW;
    this.format = typeof opts.format === 'string' ? R.formatById(opts.format) : (opts.format || R.FORMATS.set);
    const first = opts.firstServer ?? (rand() < 0.5 ? 0 : 1);
    this.sc = R.newScore(this.format, first);
    this.endOf = [1, -1];
    // bodies: 0 and 1 are the two sides' first players; in doubles 2 and 3 are their partners (body i belongs to team i % 2)
    const roster = this.doubles ? [...opts.players, ...opts.partners] : [...opts.players];
    this.pl = roster.map((d, i) => makePlayer(i, d, this.surf, this.humans.includes(i), this.diff, this.endOf[i % 2], i % 2));
    this.inputs = this.pl.map(() => ({ x: 0, y: 0, aimX: 0, aimY: 0 })); this.input = this.inputs[Math.max(0, this.human)];
    this.svCount = [0, 0]; this.sBody = 0; this.rBody = 1; this.rcvMen = this.doubles ? [[0, 2], [1, 3]] : [[0, 0], [1, 1]];
    this.chal = [3, 3]; this.review = null; this.hitter = [null, null];
    this.stats = [newStats(), newStats()];
    this.ball = { ...newBall(0, 1, 0), visible: false, serve: false, lastHitter: -1, bounces: 0, hitNet: false, cord: false, dead: false, shots: 0, q: 1, speed: 0, kind: '' };
    this.path = null; this.events = []; this.t = 0; this.tFlight = 0;
    this.phase = 'intro'; this.timer = 0; this.result = null;
    this.serveNo = 1; this.toss = null; this.pendingSwap = false; this.lastResult = null; this.rally = 0; this.cur = null;
    this.setupPositions(true);
    this.tmp = [];
  }

  // ------------------------------------------------------------ small helpers
  emit(type, o = {}) { this.events.push({ type, t: this.t, ...o }); }
  drain() { const e = this.events; this.events = []; return e; }
  get server() { return R.serverNow(this.sc); }
  get receiver() { return 1 - this.server; }
  get court() { return R.courtSide(this.sc); }
  get names() { return this.pl.map((p) => p.data.name); }
  get done() { return this.sc.winner !== null; }
  get pressure() { return R.leverage(this.sc) * PRESSURE_GAIN; }
  /** A player is human, in the sense of the keys. */
  isHuman(i) { return this.humans.includes(i); }
  /** Which end the camera looks from (the first human's end): screen-terms keys are turned into court terms with this. */
  get view() { return this.endOf[this.human >= 0 ? this.pl[this.human].team : 0]; }
  teamBodies(t) { return this.doubles ? [this.pl[t], this.pl[t + 2]] : [this.pl[t]]; }
  get serverBody() { return this.pl[this.sBody]; }
  get receiverBody() { return this.pl[this.rBody]; }
  /** Is this ball position inside the court that is in play (the doubles alleys count in doubles)? */
  inCourt(x, z) { return Math.abs(x) <= this.halfX + BALL_R && Math.abs(z) <= COURT.halfL + BALL_R; }
  /** Which body serves this game: in doubles each side's two players alternate service games and keep the order through the match. */
  serverBodyIdx() {
    const t = this.server;
    if (!this.doubles) return t;
    const sc = this.sc; let k = this.svCount[t];
    if (sc.tiebreak) { const n = sc.points[0] + sc.points[1]; k += Math.floor((n === 0 ? 0 : Math.ceil(n / 2)) / 2); }
    return k % 2 === 0 ? t : t + 2;
  }
  /** The mean ratings of a side (the win-probability bar uses it). */
  rAvg(t) { const bs = this.teamBodies(t), o = {}; for (const k of Object.keys(bs[0].r)) o[k] = bs.reduce((a, p) => a + p.r[k], 0) / bs.length; return o; }

  /** Where the server stands (x, z) and where the receiver waits. */
  serveSpot(i) {
    const p = this.pl[i], dx = (this.court === 'deuce' ? 1 : -1) * (this.doubles ? 3.1 : 1.4);
    return [p.end * dx, p.end * (COURT.halfL + 0.7)];
  }
  returnSpot(i) {
    const p = this.pl[i], sv = this.pl[this.sBody], sxs = sv.end * (this.court === 'deuce' ? 1 : -1);   // which way the server stands
    const z = p.end * (COURT.halfL + (p.r.ret > 0.82 ? 0.5 : 1.2) + (p.style === STYLES.counter ? 0.8 : 0));
    return [-sxs * (this.doubles ? 2.4 : 1.5), z];
  }
  setupPositions(snap = false) {
    this.sBody = this.serverBodyIdx(); this.rBody = this.rcvMen[1 - this.server][this.court === 'deuce' ? 0 : 1];
    const sB = this.pl[this.sBody], rB = this.pl[this.rBody];
    const [sx, sz] = this.serveSpot(this.sBody), [rx, rz] = this.returnSpot(this.rBody);
    sB.home = [sx, sz]; rB.home = [rx, rz];
    if (this.doubles) {                                                        // the server's partner waits at the net on the far half, the receiver's in front of the receiver
      const sp = this.pl[this.sBody < 2 ? this.sBody + 2 : this.sBody - 2], rp = this.pl[this.rBody < 2 ? this.rBody + 2 : this.rBody - 2];
      sp.home = [-Math.sign(sx || 1) * 2.3, sp.end * 3.3]; rp.home = [rx * 0.8, rp.end * (COURT.serviceZ - 0.6)];
    }
    if (snap) for (const p of this.pl) { p.x = p.home[0]; p.z = p.home[1]; }
    for (const p of this.pl) { p.netMode = false; p.plan = null; p.swing = null; p.prep = 0; p.anim = { mode: 'ready', p: 0, side: 'fh', kind: '' }; }
  }

  /** The two players change ends (called when the cutscene for a changeover is over). */
  swapEnds() {
    this.endOf = [this.endOf[1], this.endOf[0]];
    this.pl.forEach((p) => { p.end = this.endOf[p.team]; p.x = -p.x; p.z = -p.z; p.yaw += Math.PI; });
    this.setupPositions(true);
  }

  // ------------------------------------------------------------ flow
  /** The cutscenes are over: the first point begins. */
  begin() { if (this.phase === 'intro' || this.phase === 'between') this.toReady(); }
  toReady() {
    this.phase = 'ready'; this.timer = 0; this.ball.visible = false; this.ball.dead = false; this.serveNo = 1; this.result = null;
    this.setupPositions(false); this.cur = null;
    this.emit('ready', { server: this.server, court: this.court, flags: R.pressureFlags(this.sc) });
  }

  // human inputs --------------------------------------------------
  /** A stroke button (topspin, flat, slice, lob, drop). During the toss it does nothing: use `serveKey`. */
  press(kind, who = this.human) {
    const pl = this.takeBall(kind, who); if (!pl) return false;
    return this.startSwing(pl, kind, true);
  }
  /** Hold a shot key: charge power; the swing starts at `release`. Same conditions as `press`. */
  hold(kind, who = this.human) {
    const pl = this.takeBall(kind, who); if (!pl || pl.charge) return false;
    pl.charge = { kind, t: 0 }; return true;
  }
  /** The key or button came up: swing now with the power held so far. */
  release(who = this.human) {
    const pl = this.pl[who]; if (!pl || !pl.charge) return false;
    const c = pl.charge; pl.charge = null;
    if (this.phase !== 'flight' || pl.swing) return false;
    return this.startSwing(pl, c.kind, true, null, Math.min(1, c.t / HOLD_MAX));
  }
  /** The finger slid off the button, or the window lost focus: no shot. */
  cancelHold(who = this.human) { const pl = this.pl[who]; if (!pl || !pl.charge) return false; pl.charge = null; return true; }
  /** The human body that may take the incoming ball now (doubles: the partner gives it up if close), or null. */
  takeBall(kind, who) {
    if (!KINDS[kind] || !this.isHuman(who)) return null;
    const pl = this.pl[who]; if (!pl || this.phase !== 'flight' || pl.swing) return null;
    const h = this.hitter[pl.team];
    if (this.doubles && this.ball.lastHitter !== pl.team && h !== null && h !== pl.idx) {      // the ball was given to the partner: take it only if it is close and the partner has not started
      const o = this.pl[h];
      if (o.swing || !o.plan || Math.hypot(o.plan.dest[0] - pl.x, o.plan.dest[1] - pl.z) > 2.6) return null;
      o.plan = null; this.hitter[pl.team] = pl.idx; this.planFor(pl);
    }
    return pl;
  }
  /** The serve button: starts the toss, and then hits the ball. `type` is 'flat' | 'slice' | 'kick'. */
  serveKey(type, who = this.human) {
    if (!this.isHuman(who)) return false;
    const sv = this.pl[this.sBody]; if (sv.idx !== who) return false;
    if (this.phase === 'ready' && this.timer >= 0.5) { this.startToss(sv, type || 'flat'); return true; }
    if (this.phase === 'toss' && this.toss && !this.toss.swing) { this.toss.swing = { t: 0, hit: false }; this.toss.type = type || this.toss.type; return true; }
    return false;
  }

  startToss(sv, type) {
    this.phase = 'toss'; this.toss = { t: 0, swing: null, type, aimX: 0, human: this.isHuman(sv.idx) }; sv.anim = { mode: 'serve', p: 0, side: 'fh', kind: type };
    this.ball.visible = true; this.ball.dead = false; this.ball.rest = false; this.ball.hitNet = false; this.ball.cord = false; this.ball.serve = true;
    this.ball.vx = this.ball.vy = this.ball.vz = 0; this.ball.wx = this.ball.wy = this.ball.wz = 0; this.ball.bounces = 0; this.ball.shots = 0;
    this.tossBall(sv, 0);
    this.emit('toss', { player: sv.idx, team: sv.team, no: this.serveNo });
  }
  tossBall(sv, t) {
    const b = this.ball; b.x = sv.x + sv.end * -0.08 * sv.hand; b.z = sv.z - sv.end * 0.25; b.y = TOSS_Y0 + TOSS_V * t - 0.5 * G * t * t;
  }

  // ------------------------------------------------------------ the step
  step() {
    const dt = STEP; this.t += dt;
    for (const p of this.pl) { this.movePlayer(p, dt); if (p.charge) { if (this.phase !== 'flight' || this.ball.dead || p.swing) p.charge = null; else p.charge.t += dt; } }
    if (this.doubles) this.separate();
    switch (this.phase) {
      case 'ready': this.stepReady(dt); break;
      case 'toss': this.stepToss(dt); break;
      case 'flight': this.stepFlight(dt); break;
      case 'result': this.stepResult(dt); break;
      case 'review': this.timer += dt; if (this.timer > 9) this.resolveReview(); break;
      default: break;
    }
  }

  stepReady(dt) {
    this.timer += dt;
    const s = this.serverBody, r = this.receiverBody;
    s.target = s.home; r.target = r.home;
    if (this.doubles) for (const p of this.pl) if (p !== s && p !== r) p.target = p.home;
    const there = Math.hypot(s.x - s.home[0], s.z - s.home[1]) < 0.35 && Math.hypot(r.x - r.home[0], r.z - r.home[1]) < 0.9;
    if (!this.isHuman(s.idx) && there && this.timer >= READY_MIN + 0.5 + rand() * 0.4) this.startToss(s, this.aiServeType(s));
    if (this.isHuman(s.idx) && this.timer > 22) this.startToss(s, 'flat');
    if (this.timer > 9 && !there) { s.x = s.home[0]; s.z = s.home[1]; r.x = r.home[0]; r.z = r.home[1]; }
  }

  stepToss(dt) {
    const tg = this.toss, sv = this.serverBody; tg.t += dt; sv.target = null; sv.vx *= 0.9; sv.vz *= 0.9;
    const b = this.ball;
    if (!tg.swing) {
      this.tossBall(sv, tg.t);
      sv.anim.p = Math.min(0.55, (tg.t / TOSS_APEX_T) * 0.55);
      if (!this.isHuman(sv.idx)) {                                        // the AI hits at the top of the toss, a little early or late by its nerve
        const sloppy = (1 - sv.r.serve) * 0.07 + (1 - sv.r.focus) * this.pressure * 0.08;
        if (!tg.aiAt) tg.aiAt = TOSS_APEX_T - SERVE_LAG + gauss() * (0.012 + sloppy);
        if (tg.t >= tg.aiAt) tg.swing = { t: 0, hit: false };
      } else if (tg.t > 1.12) tg.swing = { t: 0, hit: false };           // the toss was left too long: swing at it anyway
    }
    if (tg.swing) {
      tg.swing.t += dt; sv.anim.p = 0.55 + 0.45 * clamp(tg.swing.t / 0.40, 0, 1);
      if (!tg.swing.hit && tg.swing.t >= SERVE_LAG) { tg.swing.hit = true; this.tossBall(sv, tg.t); this.serveContact(sv); }
      else if (!tg.swing.hit) this.tossBall(sv, tg.t);
    }
    void b;
  }

  aiServeType(s) {
    const st = s.style; const r = rand();
    if (this.serveNo === 2) return r < 0.7 ? 'kick' : 'slice';
    return r < (st === STYLES.server ? 0.65 : 0.5) ? 'flat' : r < 0.85 ? 'slice' : 'kick';
  }

  /** The racket meets the tossed ball: work out where it goes and launch it. */
  serveContact(sv) {
    const tg = this.toss, b = this.ball, type = SERVES[tg.type] ? tg.type : 'flat', S = SERVES[type], second = this.serveNo === 2;
    const dy = Math.abs(b.y - 3.0), q = clamp(1.2 - 1.2 * dy, 0, 1) * (tg.t > 1.1 ? 0.5 : 1);
    const rcv = this.receiverBody;
    // where to aim: the diagonal service box, wide / body / T for the AI; the aim key for the human
    const sxs = sv.end * (this.court === 'deuce' ? 1 : -1), boxCx = -sxs * COURT.halfW / 2;
    let aim;
    if (this.isHuman(sv.idx)) aim = this.humanServeAim(sv);
    else { const r = rand(); aim = r < 0.38 ? -sxs * 1 : r < 0.74 ? sxs * 1 : 0.1 * (rand() - 0.5); aim *= 0.92; if (rcv.r.ret > 0.85 && rand() < 0.3) aim = clamp(aim * -1, -1, 1); }
    // aim: -1/+1 are the two edges of the box (x)
    const tx0 = boxCx + aim * (COURT.halfW / 2 - 0.35);
    const depth = this.isHuman(sv.idx) ? this.humanServeDepth(sv, second) : (second ? 0.9 : 0.55) + 0.15 * rand();
    const tz = -sv.end * (COURT.serviceZ - depth);
    const skill = sv.r.serve, focus = Math.max(0.05, 1 - (1 - sv.r.focus) * this.pressure * 0.5);
    const sig = this.serveSig(sv, S, q, second);
    const tx = tx0 + gauss() * sig * 0.9, tzz = tz + gauss() * sig * 1.1;
    const marginN = S.margin * (second ? 1.0 : 1) + gauss() * 0.09 * (0.5 + (1 - skill)) * (second ? 0.5 : 1) - (this.isHuman(sv.idx) ? 0 : 0);
    const cap = (35 + 31 * skill) * S.power * (0.82 + 0.18 * q) * (second ? 0.84 : 1);
    const spinSide = type === 'slice' ? (sv.hand * sxs >= 0 ? 1 : -1) * S.side : S.side * (sv.hand);
    const from = { x: b.x, y: b.y, z: b.z };
    const shot = solveShot(from, { x: tx, z: tzz }, { topRpm: S.top, sideRpm: spinSide * 0.4, margin: marginN, thetaMin: -14, thetaMax: 22, sMax: cap, sMin: 16 });
    if (!shot) return this.launchFail(sv, 'serve');
    this.launch(sv, shot, { kind: type, serve: true, q, from });
    this.stats[sv.team].shots++;
    const kmh = Math.round(shot.speed * 3.6); this.ball.kmh = kmh;
    if (!second) { this.stats[sv.team].firstTotal++; } this.stats[sv.team].fastest = Math.max(this.stats[sv.team].fastest, kmh);
    this.emit('serve', { player: sv.idx, team: sv.team, no: this.serveNo, kind: type, kmh, mph: Math.round(shot.speed * 2.237), q, court: this.court });
    this.emit('hit', { player: sv.idx, team: sv.team, kind: type, serve: true, q, speed: shot.speed, x: b.x, y: b.y, z: b.z });
    this.phase = 'flight'; this.tFlight = 0; this.rally = 1; this.cur = { hitter: sv.team, stretch: 0 };
    sv.swing = { t: SERVE_LAG, done: true, serve: true, kind: type, side: 'fh', human: sv.human }; sv.anim = { mode: 'serve', p: 0.66, side: 'fh', kind: type };
    // after the serve: the serve-and-volley players come in, everyone else stays back
    if (!sv.human) { const net = sv.style.volley >= 0.5 && this.serveNo === 1 && rand() < 0.55; sv.netMode = net; sv.home = [sv.x * 0.4, sv.end * (net ? 3.8 : COURT.halfL + 0.8)]; }
    this.assignIncoming(rcv.team, rcv.idx);
    if (this.doubles) this.formation(sv, true);
  }
  /** The stick's aim for a human serve: -1 to +1 across the service box (input is in screen terms; `view` converts to world x). */
  humanServeAim(sv) { return clamp(this.inputs[sv.idx].aimX * this.view * 1.0, -1, 1); }
  /** Metres short of the service line for a human serve (the depth stick: up is deeper). */
  humanServeDepth(sv, second) { return (second ? 0.9 : 0.55) + 0.25 * (1 - clamp(this.inputs[sv.idx].aimY, -1, 1)); }
  /** The spread (m) of a serve's landing before the 0.9 and 1.1 factors for across and depth. */
  serveSig(sv, S, q, second) {
    const skill = sv.r.serve, focus = Math.max(0.05, 1 - (1 - sv.r.focus) * this.pressure * 0.5);
    return (0.20 + 0.85 * (1 - q)) * (1.18 - 0.62 * skill * focus) * S.err * (second ? (TUNE.second ?? 0.7) : TUNE.serveErr) * (1 + (this.diff && !sv.human ? -this.diff.skill * 0.9 : 0));
  }
  /** Display only (no random draw): where the human server's stick is aiming and how far a serve scatters around it: { x, z, sx, sz } in metres, or null. */
  serveTarget(who = this.human) {
    if (who < 0 || !this.isHuman(who) || this.sBody !== who || (this.phase !== 'ready' && this.phase !== 'toss')) return null;
    const sv = this.pl[who], second = this.serveNo === 2, S = SERVES[(this.toss && SERVES[this.toss.type] ? this.toss.type : 'flat')] || SERVES.flat;
    const sxs = sv.end * (this.court === 'deuce' ? 1 : -1), boxCx = -sxs * COURT.halfW / 2;
    const x = boxCx + this.humanServeAim(sv) * (COURT.halfW / 2 - 0.35), z = -sv.end * (COURT.serviceZ - this.humanServeDepth(sv, second));
    const sig = this.serveSig(sv, S, 1, second);
    return { x, z, sx: sig * 0.9, sz: sig * 1.1 };
  }
  launchFail(pl, why) { void why; const b = this.ball; b.vx = 0; b.vy = 2; b.vz = -pl.end * 6; b.serve = false; this.phase = 'flight'; this.tFlight = 0; }

  /** Common: put the shot's velocity on the ball and bookkeeping for the new flight. */
  launch(pl, shot, { kind, serve = false, q = 1, from }) {
    const b = this.ball;
    b.vx = shot.vx; b.vy = shot.vy; b.vz = shot.vz; b.wx = shot.wx; b.wy = shot.wy; b.wz = shot.wz;
    b.lastHitter = pl.team; b.lastBody = pl.idx; b.near = null; b.bounces = 0; b.hitNet = false; b.cord = false; b.serve = serve; b.rest = false; b.dead = false; b.q = q; b.speed = shot.speed; b.kind = kind; b.shots++; b.visible = true;
    this.tFlight = 0; b.landed = false; b.lastBounce = null;
    this.path = predictPath(b, this.surf, { tMax: 5 });
    pl.lastShot = { kind, q, speed: shot.speed };
    void from;
  }

  // ------------------------------------------------------------ the rally
  stepFlight(dt) {
    const b = this.ball; this.tFlight += dt;
    // the AI and the helpers: each player who has a ball coming works out where to be and when to swing
    for (const pl of this.pl) this.thinkPlayer(pl, dt);
    if (!b.dead || b.visible) { const ev = stepBall(b, this.surf, dt, this.tmp); if (!b.dead) for (const e of ev) this.onBallEvent(e); }
    if (this.phase !== 'flight') return;
    // contact: any swing whose racket time has come
    for (const pl of this.pl) {
      if (!pl.swing) continue;
      pl.swing.t += dt;
      if (!pl.swing.done && pl.swing.t >= LAG) { pl.swing.done = true; this.contact(pl); }
      pl.anim.p = this.swingP(pl);
      if (pl.swing.t >= (pl.swing.serve ? 0.45 : SWING_T)) { pl.swing = null; pl.anim = { mode: 'ready', p: 0, side: pl.anim.side, kind: '' }; }
    }
    if (this.phase !== 'flight') return;
    // the ball has gone past everyone without a second bounce on court
    if (!b.dead && (Math.abs(b.z) > 19 || Math.abs(b.x) > 14) && b.bounces >= 1) this.winnerOrAce('passed');
    if (this.tFlight > 22 && !b.dead) this.endPoint(this.pl[b.lastHitter] ? 1 - b.lastHitter : 0, 'timeout');
  }

  swingP(pl) {
    const sw = pl.swing, t = sw.t;
    if (sw.serve) return 0.55 + 0.45 * clamp(t / 0.4, 0, 1);
    const p0 = 0.25, pc = 0.42;
    return t < LAG ? lerp(p0, pc, t / LAG) : lerp(pc, 1, clamp((t - LAG) / (SWING_T - LAG), 0, 1));
  }

  /** The player starts a swing now (the AI or a key). Decides the stroke side from where the ball will be. */
  startSwing(pl, kind, human = false, forced = null, hold = 0) {
    if (pl.swing) return false;
    const [bx, bz] = this.ballAhead(LAG), lat = (bx - pl.x) * pl.end * pl.hand;
    const side = forced || (lat >= -0.05 ? 'fh' : 'bh');
    const inp = this.inputs[pl.idx]; pl.swing = { t: 0, kind, side, done: false, human, aim: { x: inp.aimX, y: inp.aimY }, serve: false, bz, auto: forced !== null, hold };
    pl.anim = { mode: side, p: 0.25, side, kind };
    return true;
  }
  ballAhead(dt) {
    if (!this.path) return [this.ball.x, this.ball.z];
    const p = pathAt(this.path, this.tFlight + dt); return [p[0], p[2]];
  }

  /** The racket is on the ball (or not): how good was the contact? Hit it, or swing and miss. */
  contact(pl) {
    const b = this.ball, sw = pl.swing, st = this.stats[pl.team];
    const mine = b.z * pl.end > -0.15 && b.lastHitter !== pl.team && !b.dead && b.visible;
    const bouncesMine = b.bounces;
    const rel = (b.x - pl.x) * pl.end * pl.hand;                               // + = racket side
    const fr = (b.z - pl.z) * -pl.end;                                          // + = in front
    const side = rel >= -0.05 ? 'fh' : 'bh';
    const ideal = side === 'fh' ? 0.85 : -0.68;
    const dLat = rel - ideal, dFr = fr - 0.3, dist = Math.hypot(dLat, dFr * 0.8);
    // for the timing readout (display only, no randomness): + = the ball was still short of the ideal contact point (early), - = it had gone past (late)
    sw.tm = { tms: Math.round(dFr / Math.max(4, Math.abs(b.vz)) * 1000), dlat: Math.round(dLat * 100) / 100 };
    const bonus = pl.human ? (this.assist === 'easy' ? TUNE.easyReach : this.assist === 'standard' ? 0.2 : 0) : 0;
    const reachMax = 1.45 + bonus + (side === 'fh' ? 0.15 : -0.05);
    const y = b.y;
    const volley = b.bounces === 0 && !b.serve;
    const high = y > 2.0 && (pl.human || volley || Math.abs(b.z) < AI_SMASH_Z);   // a deep, high bounced ball is a groundstroke for the AI: no smash from behind the baseline
    let kind = sw.kind;
    if (high && (kind === 'flat' || kind === 'topspin' || kind === 'smash')) kind = 'smash';
    else if (volley && (kind === 'topspin' || kind === 'flat' || kind === 'slice')) kind = pl.style.volley > 0 || Math.abs(pl.z) < 6 ? 'volley' : kind;
    const reachable = mine && bouncesMine <= 1 && dist <= reachMax && y > 0.1 && y < (kind === 'smash' ? 3.2 : pl.human ? 2.3 : AI_HIGH + 0.35) && !(b.serve && b.bounces === 0);
    sw.hitKind = kind; pl.anim.side = side; pl.anim.mode = kind === 'smash' ? 'smash' : kind === 'volley' ? 'volley' : side;
    if (!reachable) { this.emit('whiff', { player: pl.idx, dist, mine, tms: sw.tm.tms, dlat: sw.tm.dlat }); return; }
    // quality: spacing, height, running, and how hard the ball came
    const qSpace = clamp(1 - dist / (reachMax + 0.15), 0, 1), qH = clamp(1 - Math.max(0, Math.abs(y - 0.95) - 0.28) / 1.05, 0.1, 1);
    const moveFrac = clamp(Math.hypot(pl.vx, pl.vz) / pl.vmax, 0, 1), inSp = b.speed || 25;
    let Q = Math.pow(qSpace, 0.7) * (0.5 + 0.5 * qH) * (1 - (pl.human ? 0.18 : TUNE.aiMove) * moveFrac) * (1 - clamp((inSp - 24) / 70, 0, 0.32));
    Q = clamp(Q, 0.05, 1);
    // the shot: the AI chooses, the human has chosen
    let plan;
    if (pl.human) plan = this.humanShot(pl, kind, Q, side, sw);
    else plan = this.aiShot(pl, kind, Q, side, y, volley);
    this.strike(pl, plan, Q, side, dist);
  }

  humanShot(pl, kind, Q, side, sw) {
    const ax = clamp(sw.aim.x * this.view, -1, 1) * 1, ay = clamp(sw.aim.y, -1, 1);   // aim keys are in screen terms; pl.end maps them to world x
    const K = KINDS[kind] || KINDS.topspin;
    const baseX = ax === 0 ? -0.22 * this.ball.x : ax * 3.35 * (this.halfX / COURT.halfW);
    const depth = kind === 'drop' ? K.depth : K.depth * (1 + 0.12 * ay) - (kind === 'volley' ? 0.4 : 0);
    return { kind, x: baseX, depth, power: clamp(POWER_TAP + 0.25 * ay + HOLD_POWER * (sw.hold || 0), 0.2, 1), risk: 0.5, hold: sw.hold || 0, aim: ax };
  }

  /** The strike itself: error from quality, skill and nerve, then the launch. */
  strike(pl, plan, Q, side, dist) {
    const b = this.ball, K = KINDS[plan.kind] || KINDS.topspin, opp = this.pl[1 - pl.team];
    const rating = side === 'fh' ? pl.r.fh : pl.r.bh, skill = plan.kind === 'volley' || plan.kind === 'smash' ? pl.r.vol * 0.55 + rating * 0.45 : rating;
    const nerve = 1 + (1 - pl.r.focus) * this.pressure * 0.35;
    const sig = (0.22 + 0.62 * (1 - Q) + 0.2 * clamp(dist / 1.5, 0, 1)) * (1.22 - 0.72 * skill) * K.err * (pl.human && plan.kind === 'flat' ? TUNE.flat : 1) * nerve * TUNE.err * (pl.human ? riskErr(clamp(plan.power ?? 0.6, 0.15, 1)) * (1 + TUNE.holdErr * (plan.hold || 0)) : paceErr(b.speed));
    const power = clamp(plan.power ?? 0.6, 0.15, 1);
    const tx = clamp(plan.x, -this.halfX + 0.3, this.halfX - 0.3) + gauss() * sig * 1.05;
    const dep = clamp(plan.depth * (0.9 + 0.1 * Q), 1.5, COURT.halfL - 0.35) + gauss() * sig * 1.35 - (1 - Q) * 0.9;
    const tz = -pl.end * dep;
    const margin = K.margin * (1.55 - 0.95 * power) + gauss() * 0.075 * (0.6 + sig * 1.1);
    const sMax = (K.sMax ?? (26 + 26 * pl.r.fh * 0.5 + 26 * rating * 0.5)) * (0.78 + 0.22 * Q) * (0.7 + 0.3 * power + 0.1);
    const from = { x: b.x, y: Math.max(b.y, 0.12), z: b.z };
    const shot = solveShot(from, { x: tx, z: tz }, { topRpm: K.top * (0.8 + 0.2 * Q), sideRpm: 0, margin, thetaMin: K.thetaMin ?? -10, thetaMax: K.thetaMax ?? 56, sMax, sMin: 6 });
    if (!shot) { this.emit('whiff', { player: pl.idx, dist, mine: true, tms: pl.swing.tm.tms, dlat: pl.swing.tm.dlat }); return; }
    const stretch = clamp(dist / 1.4, 0, 1);
    if (pl.human) this.habits.add(from.x * pl.end >= 0 ? 'r' : 'l', (plan.aim || 0) * pl.end);
    this.launch(pl, shot, { kind: plan.kind, q: Q, from });
    this.cur = { hitter: pl.team, stretch, q: Q, kind: plan.kind };
    this.stats[pl.team].shots++; this.rally++;
    this.emit('hit', { player: pl.idx, team: pl.team, kind: plan.kind, serve: false, q: Q, speed: shot.speed, x: from.x, y: from.y, z: from.z, side, tms: pl.swing.tm.tms, dlat: pl.swing.tm.dlat, auto: pl.swing.auto, ...(pl.human ? { hold: plan.hold || 0, power: Math.round(plan.power * 100) / 100 } : {}) });
    // the other player gets the ball coming
    this.assignIncoming(1 - pl.team);
    // the hitter recovers (or comes in)
    this.recoverPlan(pl, plan, tx);
    if (this.doubles) this.formation(pl);
    void opp;
  }

  // ------------------------------------------------------------ the AI's choices
  aiShot(pl, kind, Q, side, y, volley) {
    const st = pl.style, opp = this.oppView(pl.team), K = KINDS;
    const b = this.ball, myZ = Math.abs(pl.z), oppDeep = Math.abs(opp.z) > 9.2, oppNet = Math.abs(opp.z) < 5.5;
    const inCourtShort = (b.shots <= 1 && b.serve) ? false : Math.abs(b.z) < 5.2;          // ball hit from near the net
    let k = kind, depthBias = 0, risk = st.risk, power = 0.45 + 0.4 * st.risk;
    const stretched = Q < 0.42;
    if (kind === 'smash') { k = 'smash'; power = 0.9; }
    else if (kind === 'volley' || volley) {
      k = Math.abs(pl.z) < 7.5 ? 'volley' : kind; if (k === 'volley' && myZ < 3.2 && rand() < 0.12) { k = 'drop'; }
      power = 0.55;
    } else if (stretched) {
      k = oppNet && rand() < 0.7 ? 'lob' : rand() < 0.55 ? 'slice' : 'topspin'; power = 0.28; risk = 0.2;
    } else {
      const r = rand();
      if (oppNet && r < 0.55) k = 'lob';
      else if (inCourtShort && oppDeep && r < st.drop * 2.5) k = 'drop';
      else if (r < st.slice * (side === 'bh' ? 1.5 : 0.8)) k = 'slice';
      else if (r < 0.55 + 0.25 * st.risk) k = rand() < 0.62 ? 'topspin' : 'flat';
      else k = 'topspin';
      if (inCourtShort && k === 'topspin' && st.risk > 0.5) { k = 'flat'; power = 0.85; }
    }
    // where: away from the opponent, in from the lines by the player's caution
    const open = opp.x > 0.8 ? -1 : opp.x < -0.8 ? 1 : (rand() < 0.5 ? -1 : 1);
    const cross = rand() < st.cross ? 1 : -1, towards = k === 'drop' || k === 'volley' ? open : (open * (cross > 0 ? 0.9 : 1.0));
    const ag = clamp(rand() * (0.6 + risk * 0.8) * (stretched ? 0.35 : 1) * TUNE.aiAgg, 0, 1);
    let x = towards * (this.halfX - 0.3) * (0.45 + 0.55 * ag);
    if (k === 'lob') x = -Math.sign(opp.x || 1) * 2.2 * 0.8;
    // With the other player on the diagonal the open court is straight ahead, and a straight ball does not run away from them: hit it wider and harder.
    // Without this a crosscourt player was only ever sent the reply they could reach (docs/Crosscourt numbers.md).
    if (!this.doubles && !stretched && (k === 'topspin' || k === 'flat' || k === 'slice') && opp.x * b.x < 0 && Math.abs(b.x) > 2.2) {
      x = towards * (this.halfX - 0.3) * (TUNE.wide + (1 - TUNE.wide) * ag); power = Math.min(1, power + TUNE.pace);
    }
    // an approach when the ball is short and the style likes the net
    const approach = (k === 'flat' || k === 'slice' || k === 'topspin') && inCourtShort && myZ > 5 && rand() < st.approach * 1.8 && !stretched;
    pl.pendingApproach = approach;
    const depth = (K[k] ? K[k].depth : 9) * (0.86 + 0.14 * ag) + depthBias;
    return { kind: k, x, depth, power: clamp(power + (approach ? 0.1 : 0), 0.2, 1), risk };
  }

  /** The other side as one target for the AI's choices: the one player, or in doubles the middle of the pair and the deeper man's depth. */
  oppView(team) {
    const bs = this.teamBodies(1 - team); if (bs.length === 1) return bs[0];
    const deep = bs[0].z * bs[0].end > bs[1].z * bs[1].end ? bs[0] : bs[1];
    return { x: (bs[0].x + bs[1].x) / 2, z: deep.z, end: deep.end };
  }
  /** A ball is coming to `team`: the body that should hit it (the one with the best chance, a little favour to a human) gets the plan; the rest cover. */
  assignIncoming(team, only = null) {
    const bodies = this.teamBodies(team); for (const p of bodies) p.plan = null;
    let best = null;
    for (const p of (only !== null ? [this.pl[only]] : bodies)) { this.planFor(p); const c = p.plan.cost - (p.human ? 0.35 : 0); if (!best || c < best.c) best = { p, c }; }
    for (const p of bodies) if (p !== best.p) p.plan = null;
    this.hitter[team] = best.p.idx;
  }
  /** Doubles: after `h` has hit, the partner takes the other half at the net and an AI hitter stays on its own half. */
  formation(h, serve = false) {
    const q = this.pl[h.idx < 2 ? h.idx + 2 : h.idx - 2], sgn = h.x >= 0 ? -1 : 1;
    if (!serve) { q.netMode = true; q.home = [sgn * 2.4, q.end * 3.2]; }
    if (!h.human) { const net = h.netMode || Math.abs(h.z) < 6; h.home = [-sgn * 2.3, h.end * (net ? 3.2 : Math.abs(h.home[1]))]; }
  }
  /** Teammates keep a body's width apart; the AI one gives way. */
  separate() {
    for (const t of [0, 1]) {
      const [a, b] = this.teamBodies(t), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      if (d >= 1.1) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0, push = 1.1 - d, wa = a.human ? 0 : 1, wb = b.human ? 0 : 1, w = wa + wb || 1;
      a.x -= nx * push * wa / w; a.z -= nz * push * wa / w; b.x += nx * push * wb / w; b.z += nz * push * wb / w;
    }
  }

  /** After a hit: where the hitter goes. */
  recoverPlan(pl, plan, tx) {
    const st = pl.style;
    if (pl.human) { pl.pendingApproach = false; return; }
    const net = pl.pendingApproach || ((plan.kind === 'volley' || plan.kind === 'smash') && Math.abs(pl.z) < 7);
    pl.pendingApproach = false; pl.netMode = net;
    const baseZ = COURT.halfL + 0.8 + (st === STYLES.counter ? 0.9 : 0) - (plan.kind === 'drop' ? 0.4 : 0);
    pl.home = [clamp(0.12 * tx, -1.2, 1.2), pl.end * (net ? 3.0 : baseZ)];
    if (this.learn && !net) this.leanHome(pl, tx);
  }

  /** The opponent that has learned you stands toward where you usually put it from the side your next shot comes from. */
  leanHome(pl, tx) {
    const foe = this.pl[1 - pl.team]; if (!foe.human) return;
    const side = tx * foe.end >= 0 ? 'r' : 'l', lean = this.habits.lean(side);
    const shift = lean * foe.end * 3.35 * (this.halfX / COURT.halfW) * HOME_K * this.learn;    // 3.35: where a full aim lands (humanShot)
    pl.home[0] = clamp(pl.home[0] + shift, -HOME_MAX, HOME_MAX);
    const played = this.stats[0].ptsWon + this.stats[1].ptsWon;
    if (Math.abs(shift) >= TELL_M && played - this.toldAt >= TELL_EVERY) { this.toldAt = played; this.emit('read', { team: pl.team, player: pl.idx, kind: leanKind(side, lean) }); }
  }

  /** A ball is coming to `pl`: where and when will they meet it? */
  planFor(pl) {
    const path = this.path, end = pl.end, dt = path.dt;
    const tb = path.bounces.find((b) => b.z * end > 0), tb2 = tb && path.bounces.find((b) => b.t > tb.t);
    let best = null, prevY = path.ys[0];
    const react = pl.human ? 0.12 : (TUNE.react ?? 0) + clamp(0.30 - 0.15 * pl.r.ret, 0.1, 0.35) * (1 + (this.diff.skill < 0 ? 0.3 : 0));
    pl.react = react;
    const canVolley = pl.netMode || Math.abs(pl.z) < 6.5;
    for (let i = 2; i < path.xs.length; i++) {
      const t = i * dt, x = path.xs[i], y = path.ys[i], z = path.zs[i], asc = y > prevY; prevY = y;
      if (z * end < 0.4) continue;
      const bounced = tb && t >= tb.t;
      if (!bounced) { if (!canVolley || this.ball.serve) continue; if (y < 0.45 || y > 2.6) continue; }
      else if (y > (pl.human ? 1.75 : AI_HIGH) || y < 0.22) continue;
      if (!pl.human && tb2 && t >= tb2.t) break;                                  // gone: it has bounced twice
      const need = Math.hypot(x - pl.x, z - pl.z), can = pl.vmax * (TUNE.run ?? 0.85) * Math.max(0, t - react) + (TUNE.slack ?? 0.5);
      const ideal = (y > 2.0 && (pl.human || !bounced || Math.abs(z) < AI_SMASH_Z) ? 2.3 : 0.95);
      const past = pl.human ? 0 : Math.max(0, Math.abs(z + end * 0.3) - DEEPEST);   // the AI cannot stand behind the fence
      let cost = Math.abs(y - ideal) * 0.9 + t * 0.12 + (bounced && asc && y > 0.9 ? 0.0 : 0) + (need > can ? 3 + (need - can) : 0) + (past > 0 ? 3 + past * 2 : 0);
      if (bounced && asc && tb && this.apexAfter(path, tb.t) > 1.35) cost += 0.45;
      if (!best || cost < best.cost) best = { t, x, y, z, cost, volley: !bounced, asc };
    }
    if (!best) {
      const t = (path.bounces.length ? path.bounces[0].t : 0.6) + 0.3, p = pathAt(path, t);
      best = { t, x: p[0], y: p[1], z: p[2], cost: 9, volley: false };
    }
    // stand so the ball is at the right distance from the racket
    const rel = (best.x - pl.x) * pl.end * pl.hand, side = rel >= -0.05 ? 'fh' : 'bh';
    const off = side === 'fh' ? 0.85 : -0.68;
    const dx = best.x - pl.end * pl.hand * off, dz = best.z + pl.end * 0.3;
    pl.plan = { ...best, dest: [clamp(dx, -9, 9), clamp(dz, pl.end > 0 ? 0.8 : -16, pl.end > 0 ? 16 : -0.8)], side, started: false };
  }
  apexAfter(path, tb) { let m = 0; for (let i = 0; i < path.xs.length; i++) { const t = i * path.dt; if (t > tb && t < tb + 0.9) m = Math.max(m, path.ys[i]); } return m; }

  /** Per tick, for a player with a ball coming: the plan's destination, and the swing when the time comes. */
  thinkPlayer(pl, dt) {
    const b = this.ball, incoming = pl.plan && b.lastHitter !== pl.team && !b.dead;
    // the pose before the swing: racket back as the ball comes
    if (incoming && !pl.swing) {
      const until = pl.plan.t - this.tFlight;
      if (until < 0.5 && until > -0.2) { pl.prep = clamp(1 - until / 0.5, 0, 1); pl.anim = { mode: pl.plan.volley ? 'volley' : pl.plan.y > 2 ? 'smash' : pl.plan.side, p: 0.25 * pl.prep + (pl.charge ? 0.12 * Math.min(1, pl.charge.t / HOLD_MAX) : 0), side: pl.plan.side, kind: '' }; pl.prepActive = true; }
      else if (pl.prepActive) { pl.prepActive = false; pl.prep = 0; pl.anim = { mode: 'ready', p: 0, side: 'fh', kind: '' }; }
    } else if (pl.prepActive && !pl.swing) { pl.prepActive = false; pl.prep = 0; pl.anim = { mode: 'ready', p: 0, side: 'fh', kind: '' }; }
    if (pl.human && !(this.assist === 'easy' && incoming)) { this.humanMove(pl, incoming); return; }
    if (incoming) {
      pl.react -= dt;
      if (pl.react <= 0) pl.target = pl.plan.dest;
      else pl.target = null;
      if (pl.react <= 0 && !pl.swing && this.tFlight >= pl.plan.t - LAG && this.tFlight < pl.plan.t + 0.25 && !b.dead) {
        const c = pl.human ? pl.charge : null;                                           // Easy: the sim swings at the best moment with the power charged so far
        const k = c ? c.kind : pl.human ? 'topspin' : (pl.plan.y > 2.0 ? 'smash' : pl.plan.volley ? 'volley' : 'topspin');
        if (c) pl.charge = null;
        this.startSwing(pl, k, pl.human, pl.plan.side, c ? Math.min(1, c.t / HOLD_MAX) : 0);
      }
    } else if (!pl.human) pl.target = pl.home;
    if (pl.human) this.humanMove(pl, incoming);
  }
  humanMove(pl, incoming) {
    if (!incoming) { pl.target = null; return; }
    pl.target = null;
  }

  // ------------------------------------------------------------ movement
  movePlayer(pl, dt) {
    let dvx = 0, dvz = 0, sp = pl.vmax;
    const walking = this.phase === 'ready' || this.phase === 'result' || this.phase === 'intro' || this.phase === 'between' || this.phase === 'review';
    if (walking) sp = Math.min(sp, this.phase === 'ready' ? 5.2 : 3.2);
    if (pl.swing && pl.swing.t < 0.3) sp *= 0.55;
    if (this.phase === 'toss' && pl.idx === this.sBody) sp = 0;
    const humanDriving = pl.human && (this.phase === 'flight' || (this.phase === 'toss' && pl.idx !== this.sBody));
    if (humanDriving) {
      const inp = this.inputs[pl.idx], ix = inp.x, iy = inp.y;           // screen terms: right and up (as seen from the camera's end)
      dvx = ix * this.view * sp; dvz = -iy * this.view * sp;
      const l = Math.hypot(dvx, dvz); if (l > sp) { dvx *= sp / l; dvz *= sp / l; }
      // a little help toward the ball when one is coming
      if (this.assist !== 'pro' && pl.plan && this.ball.lastHitter !== pl.team && !this.ball.dead && this.phase === 'flight') {
        const k = this.assist === 'easy' ? TUNE.easyHelp : 0.3, tx = pl.plan.dest[0] - pl.x, tz = pl.plan.dest[1] - pl.z, d = Math.hypot(tx, tz) || 1, s2 = Math.min(sp, d * 6);
        const noInput = Math.hypot(ix, iy) < 0.1, kk = noInput ? k : k * 0.35;
        dvx = dvx * (1 - kk) + (tx / d) * s2 * kk; dvz = dvz * (1 - kk) + (tz / d) * s2 * kk;
      }
    } else if (pl.target) {
      const tx = pl.target[0] - pl.x, tz = pl.target[1] - pl.z, d = Math.hypot(tx, tz);
      if (d > 0.04) { const s2 = Math.min(sp, d * 6); dvx = tx / d * s2; dvz = tz / d * s2; }
    }
    const ax = dvx - pl.vx, az = dvz - pl.vz, al = Math.hypot(ax, az), maxd = pl.accel * dt;
    if (al > maxd) { pl.vx += ax / al * maxd; pl.vz += az / al * maxd; } else { pl.vx = dvx; pl.vz = dvz; }
    pl.x += pl.vx * dt; pl.z += pl.vz * dt;
    pl.x = clamp(pl.x, -9.2, 9.2);
    pl.z = pl.end > 0 ? clamp(pl.z, 0.7, 16.5) : clamp(pl.z, -16.5, -0.7);
    // facing: toward the net, turning toward the run when it is fast
    const spd = Math.hypot(pl.vx, pl.vz);
    let want = pl.end > 0 ? Math.PI : 0;
    if (spd > 1.2 && (this.phase === 'ready' || this.phase === 'result' || this.phase === 'between' || this.phase === 'intro')) want = Math.atan2(pl.vx, pl.vz);
    else if (spd > 4.2 && Math.abs(pl.vx) > Math.abs(pl.vz) * 1.3) want = lerpAngle(want, Math.atan2(pl.vx, pl.vz), 0.45);
    pl.yaw = lerpAngle(pl.yaw, want, Math.min(1, dt * 10));
    // the pose that goes with the motion, when nothing more specific is going on
    if (!pl.swing && !pl.prepActive && this.phase !== 'toss' && pl.anim.mode !== 'celebrate' && pl.anim.mode !== 'dejected') {
      const fast = spd > 1.4;
      pl.anim = { mode: fast ? 'run' : this.phase === 'ready' || this.phase === 'flight' ? 'ready' : 'idle', p: 0, side: pl.anim.side, kind: '', v: spd };
    }
  }

  // ------------------------------------------------------------ what the ball does
  onBallEvent(e) {
    const b = this.ball;
    if (e.type === 'cord') { b.cord = true; this.emit('cord', { x: e.x, y: e.y }); return; }
    if (e.type === 'net') { b.hitNet = true; this.emit('net', { x: e.x, y: e.y }); this.afterNet(); return; }
    if (e.type !== 'bounce') return;
    b.bounces++; const side = e.z > 0 ? 1 : -1, hitter = b.lastHitter, hEnd = this.pl[hitter].end;
    b.lastBounce = { x: e.x, z: e.z };
    const close = lineDistance(e.x, e.z, b.serve ? COURT.halfW : this.halfX);
    this.emit('bounce', { x: e.x, z: e.z, n: b.bounces, vy: e.vyIn, serve: b.serve, close, side });
    if (b.serve) {
      if (b.bounces === 1) {
        const truth = !b.hitNet && side !== hEnd && inServiceBox(e.x, e.z, this.pl[this.sBody].end, this.court), errable = !b.hitNet && side !== hEnd;
        const called = errable ? this.callOf(truth, close) : truth;
        if (called) {
          if (close < 0.3 && errable) b.near = { x: e.x, z: e.z, close, truthIn: truth };
          if (b.cord) { this.emit('let'); this.serveLet(); return; }
          if (this.serveNo === 1) this.stats[this.server].firstIn++;
          this.emit('serve-in', { x: e.x, z: e.z });
        } else {
          const why = b.hitNet || side === hEnd ? 'net' : Math.abs(Math.abs(e.x) - COURT.halfW) < Math.abs(Math.abs(e.z) - COURT.serviceZ) ? 'wide' : 'long';
          this.fault(why, e, close < 0.3 && errable ? { team: this.server, calledIn: false, truthIn: truth, x: e.x, z: e.z, close, kind: 'fault', serveNo: this.serveNo } : null);
        }
      } else if (b.bounces === 2) this.winnerOrAce('ace');
      return;
    }
    if (b.bounces === 1) {
      if (side === hEnd) { this.endPoint(1 - hitter, 'net', { error: true }); return; }               // landed on the hitter's own side
      const truth = this.inCourt(e.x, e.z), called = this.callOf(truth, close);
      if (!called) { this.endPoint(1 - hitter, 'out', { error: true, x: e.x, z: e.z, call: close < 0.3 ? { team: hitter, calledIn: false, truthIn: truth, x: e.x, z: e.z, close, kind: 'out' } : null }); return; }
      if (close < 0.3) b.near = { x: e.x, z: e.z, close, truthIn: truth };
    } else if (b.bounces === 2) this.winnerOrAce('winner');
  }
  /** What the line judge calls: right nearly always, but on a ball a few centimetres from a line the call is wrong now and then. */
  callOf(truthIn, close) { return close < 0.06 && rand() < 0.22 * (1 - close / 0.06) ? !truthIn : truthIn; }
  afterNet() {
    const b = this.ball, h = b.lastHitter;
    b.dead = b.serve ? false : true;
    if (b.serve) { this.fault('net', { x: b.x, z: b.z }); return; }
    this.endPoint(1 - h, 'net', { error: true });
  }

  fault(why, e, call = null) {
    const sv = this.serverBody, st = this.stats[sv.team];
    this.ball.dead = true; if (call) { call.snap = JSON.stringify(this.stats); this.prepCall(call); }
    if (this.serveNo === 1) {
      this.emit('fault', { player: sv.idx, team: sv.team, no: 1, why, x: e && e.x, z: e && e.z, close: e && e.x != null ? lineDistance(e.x, e.z, COURT.halfW) : 1 });
      this.serveNo = 2; this.phase = 'result'; this.timer = 0; this.result = { fault: true, why, text: 'Fault', call }; this.lastResult = this.result;
    } else {
      st.df++; this.emit('fault', { player: sv.idx, team: sv.team, no: 2, why, double: true, x: e && e.x, z: e && e.z, close: e && e.x != null ? lineDistance(e.x, e.z, COURT.halfW) : 1 });
      this.endPoint(this.receiver, 'double', { call });
    }
    sv.anim = { mode: 'idle', p: 0, side: 'fh', kind: '' };
  }
  serveLet() {
    this.ball.dead = true; this.phase = 'result'; this.timer = 0; this.result = { let: true, text: 'Let' }; this.lastResult = this.result;
  }
  winnerOrAce(kind) {
    const b = this.ball; if (b.dead) return; const h = b.lastHitter, n = b.near;
    const ace = b.serve && b.shots <= 1;
    const call = n ? { team: 1 - h, calledIn: true, truthIn: n.truthIn, x: n.x, z: n.z, close: n.close, kind: ace ? 'ace' : 'winner', serveNo: this.serveNo } : null;
    void kind;
    if (ace) { this.stats[h].aces++; this.endPoint(h, 'ace', { winner: true, call }); return; }
    this.endPoint(h, 'winner', { winner: true, call });
  }

  /** The point is decided. */
  endPoint(winner, reason, info = {}) {
    if (this.phase === 'result' && this.result && this.result.winner !== undefined) return;
    const b = this.ball, loser = 1 - winner, sv = this.server;
    if (info.call && !info.call.snap) { info.call.snap = JSON.stringify(this.stats); this.prepCall(info.call); }
    const ss = this.stats;
    // classify an error: forced if the player was stretched or the ball was quick
    let label = reason;
    if (info.error) {
      const hitter = loser, c = this.cur && this.cur.hitter === hitter ? this.cur : null, forced = c ? (c.stretch > 0.45 || c.q < 0.5) : false;   // 1.6: was stretch > 0.62 or Q < 0.34
      if (forced) { ss[hitter].forced++; label = reason + '-forced'; } else { ss[hitter].ue++; label = reason + '-ue'; }
    } else if (reason === 'winner') ss[winner].winners++;
    ss[winner].ptsWon++;
    // serve bookkeeping
    ss[sv].srvPts++; ss[1 - sv].retPts++;
    if (winner === sv) ss[sv].srvWon++; else ss[1 - sv].retWon++;
    const flags = R.pressureFlags(this.sc);
    if (flags.breakPoint) { ss[1 - sv].bpOpp++; if (winner !== sv) ss[1 - sv].bpWon++; }
    const rally = b.shots + (reason === 'double' ? 0 : 0);
    this.longest = Math.max(this.longest || 0, rally);
    this.result = { winner, reason, label, shots: this.rally, text: RESULT_TEXT[reason] || 'Point', info, flags, rally: this.rally, server: sv, call: info.call || null };
    this.lastResult = this.result; this.phase = 'result'; this.timer = 0;
    b.dead = true;
    for (const p of this.pl) { p.swing = p.swing && p.swing.t < LAG ? null : p.swing; p.plan = null; p.prepActive = false; }
    this.emit('point', { winner, reason, label, shots: this.rally, server: sv, flags, kmh: b.kmh });
    // poses for the end of the point
    const big = flags.breakPoint || flags.setPoint || flags.matchPoint || this.rally >= 12 || reason === 'ace';
    for (const p of this.teamBodies(winner)) { p.anim = { mode: big ? 'celebrate' : 'idle', p: 0, side: 'fh', kind: '' }; p.celebrate = big ? 1 : 0; }
    for (const p of this.teamBodies(loser)) p.anim = { mode: reason === 'double' || info.error ? 'dejected' : 'idle', p: 0, side: 'fh', kind: '' };
  }

  stepResult(dt) {
    this.timer += dt;
    const b = this.ball; if (b.visible && !b.rest) stepBall(b, this.surf, dt, this.tmp);
    for (const p of this.pl) { p.target = null; }
    const c = this.result && this.result.call, open = !!(c && !c.used && this.chal[c.team] > 0);
    if (open && c.aiAt !== undefined && this.timer >= c.aiAt) { this.startReview(c.team); return; }
    if (this.result && this.result.fault) { if (this.timer > (open ? CHALLENGE_T : 1.3)) this.nextServe(); return; }
    if (this.result && this.result.let) { if (this.timer > 1.2) this.nextServe(); return; }
    if (this.timer < (open ? CHALLENGE_T : RESULT_T)) return;
    this.finishPoint();
  }

  // ------------------------------------------------------------ line-call challenges
  /** An AI side decides now whether it will challenge this call, and when. */
  prepCall(c) {
    if (this.teamBodies(c.team).some((p) => p.human) || this.chal[c.team] <= 0) return;
    const wrong = c.calledIn !== c.truthIn, p = wrong ? 0.92 : c.close < 0.05 ? 0.1 : 0;
    if (rand() < p) c.aiAt = 0.6 + rand() * 0.7;
  }
  /** A human presses the challenge key (only the side the call went against may, and only while the call is fresh). */
  challenge(who = this.human) {
    if (!this.isHuman(who) || this.phase !== 'result' || !this.result || !this.result.call) return false;
    const c = this.result.call, t = this.pl[who].team;
    if (c.used || t !== c.team || this.chal[t] <= 0) return false;
    return this.startReview(t);
  }
  startReview(t) {
    const res = this.result, c = res && res.call; if (!c || c.used || this.chal[t] <= 0 || t !== c.team) return false;
    c.used = true; this.phase = 'review'; this.timer = 0; this.review = { team: t, call: c };
    for (const p of this.pl) p.target = null;
    this.emit('challenge', { team: t, kind: c.kind, x: c.x, z: c.z, close: c.close, calledIn: c.calledIn, truthIn: c.truthIn, left: this.chal[t] });
    return true;
  }
  /** The review is over (the cutscene calls this; with no cutscene it resolves itself a few seconds on). A wrong challenge costs one. */
  resolveReview() {
    const rv = this.review; if (!rv || this.phase !== 'review') return false; this.review = null;
    const c = rv.call, overturn = c.calledIn !== c.truthIn;
    if (!overturn) this.chal[rv.team]--;
    this.emit('verdict', { team: rv.team, overturn, truthIn: c.truthIn, x: c.x, z: c.z, close: c.close, kind: c.kind, left: this.chal[rv.team] });
    this.phase = 'result'; this.timer = 99;
    if (overturn) this.applyOverturn(c);
    return true;
  }
  applyOverturn(c) {
    this.stats = JSON.parse(c.snap); this.result = null; this.ball.dead = true;
    if (c.kind === 'fault') {                                                  // the serve was good: play it again
      if (c.serveNo === 1) this.stats[c.team].firstIn++;
      this.serveNo = c.serveNo; this.nextServe(); return;
    }
    if (c.kind === 'out') {                                                    // the ball was in: the point is awarded if the other side could never have reached it, else it is played again
      const d = Math.min(...this.teamBodies(1 - c.team).map((p) => Math.hypot(p.x - c.x, p.z - c.z)));
      if (d > 4.2) this.endPoint(c.team, 'winner', { winner: true }); else this.nextServe();
      return;
    }
    if (c.kind === 'ace') { this.fault(Math.abs(Math.abs(c.x) - COURT.halfW) < Math.abs(Math.abs(c.z) - COURT.serviceZ) ? 'wide' : 'long', { x: c.x, z: c.z }); return; }   // the serve was out
    this.endPoint(c.team, 'out', { error: true, x: c.x, z: c.z });             // 'winner': the ball was out, so the side that challenged has the point
  }
  nextServe() { this.phase = 'ready'; this.timer = READY_MIN * 0.45; this.ball.visible = false; this.ball.dead = false; this.result = null; this.pl.forEach((p) => { p.swing = null; p.plan = null; p.anim = { mode: 'ready', p: 0, side: 'fh', kind: '' }; }); this.emit('ready', { server: this.server, court: this.court, retry: true, no: this.serveNo }); }

  /** The result stays up for a moment; then the score moves and the next point (or a break) begins. */
  finishPoint() {
    const res = this.result, w = res.winner, flags = R.pressureFlags(this.sc);
    const before = null, sv0 = this.server;
    const out = R.pointWon(this.sc, w);
    if (out.game !== null) this.svCount[sv0]++;
    if (out.set !== null) this.chal = [3, 3];
    this.emit('score', { winner: w, out, games: [...this.sc.games], points: [...this.sc.points] });
    if (out.game !== null) {
      this.emit('game', { winner: out.game, games: [...this.sc.games], sets: this.sc.sets.map((x) => [...x]), hold: out.game === sv0, tiebreak: false });
    }
    if (out.set !== null) this.emit('set', { winner: out.set, sets: this.sc.sets.map((x) => [...x]), setNo: this.sc.sets.length });
    if (out.match !== null) { this.emit('match', { winner: out.match, sets: this.sc.sets.map((x) => [...x]) }); this.phase = 'over'; return; }
    void before; void flags;
    if (out.setBreak) { this.phase = 'between'; this.pendingSwap = out.changeover; this.emit('break', { kind: 'set', changeover: out.changeover }); return; }
    if (out.changeover) { this.phase = 'between'; this.pendingSwap = true; this.emit('break', { kind: 'changeover' }); return; }
    this.toReady();
  }

  /** The cutscene after a changeover or a set is over. */
  resume() {
    if (this.phase !== 'between') return;
    if (this.pendingSwap) { this.swapEnds(); this.pendingSwap = false; }
    this.toReady();
  }

  /** The chance (0..1) player 0 wins from here, from the two players' ratings. */
  winProb() {
    const a = this.rAvg(0), b = this.rAvg(1), pA = R.servePointProb(a.serve * 0.6 + a.fh * 0.4, b.ret * 0.7 + b.spd * 0.3), pB = R.servePointProb(b.serve * 0.6 + b.fh * 0.4, a.ret * 0.7 + a.spd * 0.3);
    return R.winProbability(this.sc, pA, pB);
  }
  /** A summary line for stats cards. */
  statLines() {
    const s = this.stats, pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
    return [
      ['Aces', s[0].aces, s[1].aces], ['Double faults', s[0].df, s[1].df], ['1st serve in %', pct(s[0].firstIn, s[0].firstTotal), pct(s[1].firstIn, s[1].firstTotal)],
      ['Winners', s[0].winners, s[1].winners], ['Unforced errors', s[0].ue, s[1].ue], ['Points won', s[0].ptsWon, s[1].ptsWon],
      ['Break points won', `${s[0].bpWon}/${s[0].bpOpp}`, `${s[1].bpWon}/${s[1].bpOpp}`], ['Fastest serve km/h', s[0].fastest, s[1].fastest],
    ];
  }
}

const RESULT_TEXT = { ace: 'ACE', winner: 'Winner', out: 'Out', net: 'Net', double: 'Double fault', timeout: 'Point', passed: 'Winner' };
function lerpAngle(a, b, t) { let d = b - a; d = Math.atan2(Math.sin(d), Math.cos(d)); return a + d * t; }

/** Play a whole match with no one watching (the tests and the balance tool use this). Returns the finished match. */
export function simulate(opts, maxSteps = 120 * 3600 * 2) {
  const m = new Match({ ...opts, human: -1, humans: [] });
  m.begin();
  for (let i = 0; i < maxSteps && !m.done; i++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); m.drain(); }
  return m;
}
export { SURFACES };
