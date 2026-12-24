// What the replay draws on top of the recorded frames: the ball's path, where each shot bounced, who hit it. Pure data; nothing here reads or
// changes the sim (main.js feeds it from the same events and frames the replay recorder sees). Times are the recorder's clock (ring.time).
// A log belongs to one recorded ball (a serve and the rally after it); `reset` starts it again at the toss.

const nice = (t) => { const s = String(t || '').replace(/[-_]\s*ue$/, ', unforced').replace(/[-_]\s*forced$/, ', forced').replace(/[-_]/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : ''; };
const CAP = 1400;   // path samples kept (the ring holds 900 frames; this is more than it can ever replay)

export class PointLog {
  constructor() { this.reset(); }
  reset() { this.samples = []; this.hits = []; this.marks = []; this.by = 0; this.live = false; this.end = null; return this; }
  /** A swing or serve left a racket at recording time `t`. */
  hit(t, e) {
    this.by = e.player; this.live = true;
    this.hits.push({ t, by: e.player, kmh: Math.round((e.speed || 0) * 3.6), serve: !!e.serve, kind: e.kind || '', x: e.x, y: e.y, z: e.z });
  }
  /** The ball bounced (in, until the point says otherwise). */
  bounce(t, e) { this.marks.push({ t, x: e.x, z: e.z, by: this.by, out: false, kind: e.serve ? 'serve' : 'bounce' }); }
  /** A serve landed outside the box. */
  fault(t, e) { if (e.x != null && e.z != null) this.marks.push({ t, x: e.x, z: e.z, by: this.by, out: true, kind: 'fault' }); }
  /** One frame of the ball (only while it is in play). */
  sample(t, b) {
    if (!this.live || !b || b.visible === false) return;
    this.samples.push({ t, x: b.x, y: b.y, z: b.z, by: this.by });
    if (this.samples.length > CAP) this.samples.splice(0, CAP >> 2);
  }
  /** The point ended: an out ball marks its last bounce red. */
  finish(t, e) {
    this.live = false; this.end = { t, reason: e.reason, label: nice(e.label), shots: e.shots || 0, winner: e.winner, kmh: e.kmh || 0 };
    if (e.reason === 'out') { for (let i = this.marks.length - 1; i >= 0; i--) if (!this.marks[i].out) { this.marks[i].out = true; break; } }
  }
  /** The last swing of the point: { kind, kmh, by } (what the commentary names the winning shot from), or null. */
  get lastHit() { return this.hits.length ? this.hits[this.hits.length - 1] : null; }
  /** The fastest swing of the point, km/h. */
  get topKmh() { return this.hits.reduce((q, h) => Math.max(q, h.kmh), 0); }
  get lastMarkT() { return this.marks.length ? this.marks[this.marks.length - 1].t : -1; }
}

/** The samples up to recording time `t` (they are in time order). */
export function samplesUpTo(log, t) {
  const s = log.samples; let lo = 0, hi = s.length;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (s[mid].t <= t) lo = mid + 1; else hi = mid; }
  return s.slice(0, lo);
}

/** Points along the path spaced `step` metres apart: [{ x, y, z, by }]. The trace is drawn as beads at these. */
export function beadsAlong(samples, step = 0.16, max = 1400) {
  const out = []; let carry = 0;
  for (let i = 1; i < samples.length && out.length < max; i++) {
    const a = samples[i - 1], b = samples[i], dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.hypot(dx, dy, dz);
    if (L > 6) continue;    // a jump (the ball was put back at the server), not a flight
    let d = step - carry;
    while (d <= L && out.length < max) { const u = d / L; out.push({ x: a.x + dx * u, y: a.y + dy * u, z: a.z + dz * u, by: b.by }); d += step; }
    carry = L - (d - step);
  }
  return out;
}

/** What the chart card shows: the numbered bounces, the swings, the shot count, the top speed. */
export function chartOf(log) {
  const marks = log.marks.map((k, i) => ({ n: i + 1, x: k.x, z: k.z, by: k.by, out: k.out, kind: k.kind, t: k.t }));
  const hits = log.hits.map((h) => ({ x: h.x, z: h.z, by: h.by, t: h.t, serve: h.serve }));
  const top = log.hits.reduce((q, h) => Math.max(q, h.kmh), 0);
  const end = log.end;
  return { marks, hits, top, shots: end ? end.shots : log.hits.length, label: end ? end.label : '', reason: end ? end.reason : '', winner: end ? end.winner : -1 };
}
