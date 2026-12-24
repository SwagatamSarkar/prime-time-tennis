// Easy hints during play (view only; the sim never reads this). A short coaching line tied to something the sim already knows, one at a time, rarely.
// Pure: main.js feeds it facts each frame (`tick`) and each swing (`onHit`) and shows what `tick` returns. Counts per hint are kept across sessions
// (`tennis-hints`) so a hint stops once it has been shown its share; the "Hints" setting (On or Off) turns the whole thing off.
export const HINT_SETTINGS = ['on', 'off'];
export const normalizeHints = (v) => (v === 'off' ? 'off' : 'on');
/** id -> { max (times ever shown), text(touch) } */
export const HINTS = Object.freeze({
  serve: { max: 3, text: (t) => t ? 'Serve: tap a shot button to toss, then tap again when the ball is at the top.' : 'Serve: press J, K or L to toss, then press again when the ball is at the top.' },
  move: { max: 3, text: () => 'Move to the gold marker: that is where the ball bounces.' },
  lob: { max: 3, text: (t) => t ? 'They are at the net: tap Lob to go over them.' : 'They are at the net: press I to lob over them.' },
  power: { max: 2, text: (t) => t ? 'Hold a shot button a moment before you let go for more power (and more risk).' : 'Hold the shot key a moment before you let go for more power (and more risk).' },
  aim: { max: 2, text: (t) => t ? 'Hold the stick toward a corner as you hit to place the shot.' : 'Hold an arrow key or WASD toward a corner as you hit to place the shot.' },
});
const ORDER = ['serve', 'move', 'lob', 'power', 'aim'];
export const SHOW_S = 4.5, GAP_S = 14, MATCH_CAP = 6;

export class HintCoach {
  /** `store`: { get(): object, set(obj) } for the lifetime counts (a test passes a plain object holder). */
  constructor(store = null) { this.store = store; this.counts = (store && store.get()) || {}; this.newMatch(); }
  newMatch() { this.shown = 0; this.cool = 3; this.cur = null; this.left = 0; this.hits = 0; this.holds = 0; this.aimDone = false; this.movedThisRally = false; this.wasComing = false; this.serveSeen = false; }
  /** A human swing in the sim's `hit` event (a rally shot, not a serve): `hold` is seconds held. */
  onHit(e) { if (e.serve) return; this.hits++; if ((e.hold || 0) > 0.15) this.holds++; }
  count(id) { return this.counts[id] || 0; }
  _show(id) { this.counts[id] = this.count(id) + 1; this.shown++; this.cur = id; this.left = SHOW_S; this.cool = GAP_S; if (this.store) this.store.set(this.counts); return id; }
  /**
   * Call every frame. `c`: { on (Easy, hints On, a human match, no cutscene), serving (the human is about to serve), touch,
   * coming (a ball is on its way to the human), dist (metres from the human to the landing marker, or null), oppNet (an opponent is at the net) }.
   * Returns the hint id to show now (or null). A hint stays up SHOW_S seconds, then the next waits GAP_S.
   */
  tick(c, dt) {
    if (!c.on) { this.cur = null; this.left = 0; return null; }
    if (this.cur) { this.left -= dt; if (this.left <= 0) this.cur = null; else return this.cur; }
    this.cool -= dt;
    if (!c.coming) { if (this.wasComing) this.movedThisRally = false; }
    this.wasComing = !!c.coming;
    if (this.cool > 0 || this.shown >= MATCH_CAP) return null;
    const ok = (id) => this.count(id) < HINTS[id].max;
    for (const id of ORDER) {
      if (!ok(id)) continue;
      if (id === 'serve' && c.serving && !this.serveSeen) { this.serveSeen = true; return this._show(id); }
      if (id === 'move' && c.coming && c.dist !== null && c.dist > 3 && !this.movedThisRally) { this.movedThisRally = true; return this._show(id); }
      if (id === 'lob' && c.coming && c.oppNet && this.hits >= 2) return this._show(id);
      if (id === 'power' && !c.coming && this.hits >= 6 && this.holds === 0) { this.holds = -99; return this._show(id); }
      if (id === 'aim' && !c.coming && this.hits >= 10 && !this.aimDone) { this.aimDone = true; return this._show(id); }
    }
    return null;
  }
}
