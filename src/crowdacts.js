// What the crowd does with their bodies (step G): stand on big points, clap after a point, sit still and hush before the serve.
// Pure: no three.js, no random, no clock. view.js's crowd shader reads `v`; crowdaudio.js says when.
const approach = (from, to, up, down, dt) => from + (to - from) * (1 - Math.exp(-dt * (to > from ? up : down)));

export class CrowdActs {
  constructor() { this.clear(); }
  clear() {
    this.t = { a: 0, b: 0, neutral: 0, clap: 0 };                    // seconds left
    this.v = { a: 0, b: 0, neutral: 0, clap: 0, hush: 0 };           // 0..1, eased
  }
  /** `who`: 'A' or 'B' (that side's fans up, most of the neutrals with them) or 'all'. */
  stand(who, sec) {
    const t = this.t, on = (k, s) => { t[k] = Math.max(t[k], s); };
    if (who === 'A' || who === 'all') on('a', sec);
    if (who === 'B' || who === 'all') on('b', sec);
    on('neutral', who === 'all' ? sec : sec * 0.7);
  }
  clap(sec) { this.t.clap = Math.max(this.t.clap, sec); }
  /** `hush`: the server is about to serve, so everyone sits down and stops. */
  step(dt, { hush = false } = {}) {
    for (const k of Object.keys(this.t)) this.t[k] = hush ? 0 : Math.max(0, this.t[k] - dt);
    for (const k of ['a', 'b', 'neutral']) this.v[k] = approach(this.v[k], this.t[k] > 0 ? 1 : 0, 5, 3, dt);
    this.v.clap = approach(this.v.clap, this.t.clap > 0 ? 1 : 0, 10, 6, dt);
    this.v.hush = approach(this.v.hush, hush ? 1 : 0, 4, 8, dt);
    return this.v;
  }
}
