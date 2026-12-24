// The rally chart: a top-down court (the near end at the bottom, as the human sees it) with the swings and the numbered bounces, as one SVG
// string. Pure. `flip` is humanEnd(m): -1 turns the court round so your end is still at the bottom.
import { COURT } from './courts.js';

export const TEAM_COL = ['#ffd34e', '#5ee0ff'], OUT_COL = '#ff5a5a';
const PAD = 1.1, W = COURT.halfWD * 2 + PAD * 2, H = COURT.halfL * 2 + PAD * 2;
const num = (v) => Math.round(v * 100) / 100;

export function chartSvg(c, { flip = 1 } = {}) {
  const X = (x) => num(W / 2 + x * flip), Y = (z) => num(H / 2 + z * flip);
  const ln = (x1, z1, x2, z2, cls = 'l') => `<line class="${cls}" x1="${X(x1)}" y1="${Y(z1)}" x2="${X(x2)}" y2="${Y(z2)}"/>`;
  const hw = COURT.halfW, dw = COURT.halfWD, hl = COURT.halfL, sz = COURT.serviceZ;
  let s = `<svg viewBox="0 0 ${num(W)} ${num(H)}" role="img" aria-label="${esc(describe(c))}" xmlns="http://www.w3.org/2000/svg">`;
  s += `<rect class="cb" x="${num(PAD / 2)}" y="${num(PAD / 2)}" width="${num(W - PAD)}" height="${num(H - PAD)}" rx="0.5"/>`;
  s += `<rect class="cc" x="${X(-dw) < X(dw) ? X(-dw) : X(dw)}" y="${Math.min(Y(-hl), Y(hl))}" width="${num(dw * 2)}" height="${num(hl * 2)}"/>`;
  s += ln(-dw, -hl, dw, -hl) + ln(-dw, hl, dw, hl) + ln(-dw, -hl, -dw, hl) + ln(dw, -hl, dw, hl) + ln(-hw, -hl, -hw, hl) + ln(hw, -hl, hw, hl);
  s += ln(-hw, -sz, hw, -sz) + ln(-hw, sz, hw, sz) + ln(0, -sz, 0, sz) + ln(-dw - 0.4, 0, dw + 0.4, 0, 'net');
  // the route: swing to bounce to the next swing, in the colour of the player who hit it
  const stops = [...c.hits.map((h) => ({ ...h, k: 'h' })), ...c.marks.map((k) => ({ ...k, k: 'b' }))].sort((a, b) => a.t - b.t);
  for (let i = 1; i < stops.length; i++) { const a = stops[i - 1], b = stops[i]; if (a.k !== b.k) s += `<line class="rt" stroke="${TEAM_COL[a.by] || TEAM_COL[0]}" x1="${X(a.x)}" y1="${Y(a.z)}" x2="${X(b.x)}" y2="${Y(b.z)}"/>`; }
  for (const h of c.hits) s += `<rect class="hs" fill="${TEAM_COL[h.by] || TEAM_COL[0]}" x="${num(X(h.x) - 0.32)}" y="${num(Y(h.z) - 0.32)}" width="0.64" height="0.64"/>`;
  for (const k of c.marks) {
    const col = k.out ? OUT_COL : TEAM_COL[k.by] || TEAM_COL[0];
    s += `<circle class="mk" fill="${col}" cx="${X(k.x)}" cy="${Y(k.z)}" r="0.82"/><text x="${X(k.x)}" y="${num(Y(k.z) + 0.42)}" class="nn">${k.n}</text>`;
  }
  return s + '</svg>';
}
export function describe(c) {
  const bits = [`${c.shots} shot${c.shots === 1 ? '' : 's'}`]; if (c.top) bits.push(`top speed ${c.top} kilometres an hour`); if (c.label) bits.push(c.label);
  return 'Rally chart: ' + bits.join(', ');
}
const esc = (t) => String(t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
/** The line under the chart: shots, top speed, how it ended. */
export function chartLine(c) { return `${c.shots} shot${c.shots === 1 ? '' : 's'}${c.top ? ` · top ${c.top} km/h` : ''}`; }
