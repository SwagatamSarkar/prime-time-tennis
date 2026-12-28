// The TV graphics: score bug (sets, games, points, serve marker), win-probability bar, serve-speed tag, point and break banners,
// the line-call graphic, stat cards, bumpers, the replay tag, a caption and the commentary card (caller and analyst). Plain DOM; nothing here touches the sim.
import { esc } from '@prime-time/engine/core/esc.js';
import * as R from './rules.js';
import { pressureOf, wpChart } from './momentum.js';

const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
/** A shirt colour that can be seen on the dark cards: a near-black one gives way to the trim, or is lifted toward white. */
export const onDark = (look) => { const L = (c) => 0.3 * ((c >> 16) & 255) + 0.59 * ((c >> 8) & 255) + 0.11 * (c & 255); return L(look.kit) > 62 ? hex(look.kit) : L(look.kit2) > 62 ? hex(look.kit2) : '#9fb0c8'; };
/** A side as one entry for the graphics: the player, or in doubles the pair ("FER/HOL", "Mateo Ferrer / Jack Holloway"). */
export const teamData = (m, i) => {
  const a = m.pl[i].data; if (!m.doubles) return a; const b = m.pl[i + 2].data;
  return { ...a, short: `${a.short}/${b.short}`, name: `${a.name} / ${b.name}`, partner: b };
};
export const ROUND_TEXT = (r) => r || '';

export class Broadcast {
  constructor($) {
    this.$ = $; this.bannerT = 0; this.capT = 0; this.lowerT = 0; this.speech = false; this.lastCap = ''; this.lineT = 0; this.tagT = 0; this.cardT = 0;
  }
  setSpeech(on) { this.speech = !!on && typeof speechSynthesis !== 'undefined'; }
  speak(text, umpire = false) {
    if (!this.speech || !text) return;
    try {
      const u = new SpeechSynthesisUtterance(text);
      if (umpire) { u.rate = 0.95; u.pitch = 1.15; u.volume = 0.9; }          // the chair umpire: a touch higher and slower, queued behind what is said
      else { speechSynthesis.cancel(); u.rate = 1.05; u.pitch = 0.9; u.volume = 0.8; }
      speechSynthesis.speak(u);
    } catch { /* no speech here */ }
  }
  /** The umpire or a line judge: shown as a caption and spoken in the umpire voice (only when the voice setting is on). */
  umpire(text, ms = 2400) {
    if (!text) return; const was = this.speech; this.speech = false; this.caption(text, ms); this.speech = was; this.speak(text, true);
  }
  /** A line judge's shout: spoken only (the card and the banner already show it). */
  shout(text) { this.speak(text, true); }

  // ------------------------------------------------------------ the score bug
  /** `m` is the match; `ctx` carries the venue and the round. */
  bug(m, ctx = {}) {
    const sc = m.sc, cells = R.pointCells(sc), sv = m.server, names = [0, 1].map((i) => teamData(m, i));
    const sets = sc.sets, cur = sc.games, f = sc.f, nSets = f.setsToWin * 2 - 1, showSets = Math.min(nSets, Math.max(1, sets.length + (m.done ? 0 : 1)));
    const row = (i) => {
      const p = names[i], t = [];
      for (let k = 0; k < showSets; k++) {
        const done = sets[k], v = done ? done[i] : cur[i], won = done && done[i] > done[1 - i];
        t.push(`<s class="${done ? (won ? 'w' : '') : 'cur'}">${v}${done && (done[0] === 7 || done[1] === 7) && done[i] === 6 && sc.tbScores && sc.tbScores[k] ? `<sup>${sc.tbScores[k][i]}</sup>` : ''}</s>`);
      }
      return `<div class="pl ${sv === i ? 'srv' : ''}"><i style="background:${onDark(p.look)}"></i><em>${esc(p.cc)}</em><b>${esc(p.short)}</b><u></u>${t.join('')}<span class="pt">${esc(cells[i])}</span></div>`;
    };
    const flags = R.pressureFlags(sc), tag = flags.matchPoint ? 'MATCH POINT' : flags.setPoint ? 'SET POINT' : flags.breakPoint ? 'BREAK POINT' : sc.tiebreak ? 'TIE-BREAK' : '';
    const dots = (n) => '●'.repeat(Math.max(0, n)) + '○'.repeat(Math.max(0, 3 - n));
    this.$('bug').innerHTML = `<div class="hd"><b>${esc(ctx.short || '')}</b><span>${esc(ctx.round || '')}</span><i>${esc(tag)}</i></div>${row(0)}${row(1)}<div class="chal" title="Line-call challenges left this set"><span>CHALLENGES</span><b>${dots(m.chal[0])}</b><b>${dots(m.chal[1])}</b></div>${ctx.mom ? this.momentum(m, ctx.mom, names, flags) : ''}`;
    const wp = m.winProb(), hw = Math.round(wp * 100), a = names[0], b = names[1];
    this.$('wp').innerHTML = `<small>Win probability</small><div class="wpbar"><i style="width:${hw}%;background:${onDark(a.look)}"></i><i style="width:${100 - hw}%;background:${onDark(b.look)}"></i></div><div class="wpt"><span>${esc(a.short)} ${hw}%</span><span>${esc(b.short)} ${100 - hw}%</span></div>`;
  }
  /** Two thin meters under the score: momentum grows from the middle toward whoever is on top; pressure fills with how much the next point matters. */
  momentum(m, mom, names, flags) {
    const v = mom.value, w = Math.round(Math.abs(v) * 50), who = v >= 0 ? 0 : 1, p = pressureOf(R.leverage(m.sc), flags), on = w >= 6 ? names[who].short : 'Even';
    return `<div class="mom"><span>Momentum</span><div class="mb" role="img" aria-label="Momentum: ${esc(on)}"><i style="width:${w}%;${who ? 'left:50%' : 'right:50%'};background:${onDark(names[who].look)}"></i></div><b>${esc(on)}</b></div>`
      + `<div class="mom pr ${p.word.toLowerCase()}"><span>Pressure</span><div class="mb" role="img" aria-label="Pressure on the next point: ${p.word}"><i style="width:${Math.round(p.v * 100)}%;left:0"></i></div><b>${p.word}</b></div>`;
  }
  /** The set-by-set table both cards use. */
  scoreTable(m) {
    const sc = m.sc, sets = [...sc.sets, ...(m.done || (sc.games[0] + sc.games[1] === 0 && sc.sets.length) ? [] : [sc.games])], names = [0, 1].map((i) => teamData(m, i));
    return `<table class="sct">${[0, 1].map((i) => `<tr><td><i style="background:${onDark(names[i].look)}"></i>${esc(names[i].short)}</td>${sets.map((x, k) => `<td class="${x[i] > x[1 - i] ? 'w' : ''}${k >= sc.sets.length ? ' cur' : ''}">${x[i]}</td>`).join('')}</tr>`).join('')}</table>`;
  }
  /** After a game: who won it and how, the score, and a run worth knowing about. `run` is a line or ''. */
  gameCard(m, e, run) {
    const w = teamData(m, e.winner);
    return `<div class="ncard gcard"><span>${e.hold ? 'Holds serve' : 'Breaks serve'}${run ? ' · ' + esc(run) : ''}</span><div><b><i style="background:${onDark(w.look)}"></i>Game ${esc(w.short)}</b>${this.scoreTable(m)}</div></div>`;
  }
  /** Between sets: the full card. */
  setCard(m, mom, run, ctx) {
    const names = [0, 1].map((i) => teamData(m, i)), last = m.sc.sets.length - 1, x = m.sc.sets[last], w = x[0] > x[1] ? 0 : 1, wp = Math.round(m.winProb() * 100);
    return `<div class="setcard"><small>${esc(ctx.venue)} · ${esc(ctx.round)}</small><h2><i style="background:${onDark(names[w].look)}"></i>${esc(names[w].name)} takes ${['the first', 'the second', 'the third', 'the fourth'][last] || 'the'} set</h2>${this.scoreTable(m)}`
      + `<div class="wc"><span>${esc(names[0].short)} ${wp}%</span>${wpChart(mom, names.map((n) => onDark(n.look)))}<span>${esc(names[1].short)} ${100 - wp}%</span></div>${run ? `<p>${esc(run)}</p>` : ''}${this.statCard(m, 'Match so far')}</div>`;
  }

  // ------------------------------------------------------------ cards
  lower(html, ms = 4600) { const el = this.$('lower'); el.innerHTML = html; el.classList.add('show'); clearTimeout(this.lowerT); this.lowerT = setTimeout(() => el.classList.remove('show'), ms); }
  hideLower() { clearTimeout(this.lowerT); this.$('lower').classList.remove('show'); }
  /** The changeover or set-break card, at the side of the wide view. */
  serveTag(kmh, no, kind) {
    const el = this.$('pinfo'); el.innerHTML = `<b>${kmh}</b><small>KM/H</small><span>${no === 2 ? '2nd' : '1st'} serve · ${esc(kind)}</span>`; el.classList.add('show');
    clearTimeout(this.tagT); this.tagT = setTimeout(() => el.classList.remove('show'), 3200);
  }
  hideServeTag() { this.$('pinfo').classList.remove('show'); }
  banner(text, kind = '', ms = 1700) {
    const el = this.$('banner'); el.className = 'show ' + kind; el.innerHTML = `<span>${esc(text)}</span>`; clearTimeout(this.bannerT); this.bannerT = setTimeout(() => { el.className = ''; }, ms);
  }
  hideBanner() { clearTimeout(this.bannerT); this.$('banner').className = ''; }
  caption(text, ms = 3200) {
    if (!text || (text === this.lastCap && this.capT)) return; this.lastCap = text;
    const el = this.$('cap'); clearTimeout(this._capSwap); this.commentT = 0; el.className = 'hud show'; el.textContent = text; clearTimeout(this.capT); this.capT = setTimeout(() => { el.classList.remove('show'); this.lastCap = ''; this.capT = 0; }, ms);
    this.speak(text);
  }
  /** The commentary card: the caller's line and the analyst's, labelled. On a phone one line at a time (caller, then analyst) so it stays small. */
  comment(line, ms = 3800) {
    if (!line || !line.caller) return; const el = this.$('cap'), phone = document.body.classList.contains('touch'), key = line.caller + '|' + (line.analyst || '');
    this.lastCap = key; clearTimeout(this.capT); clearTimeout(this._capSwap); this.commentT = ms;
    const one = (who, text) => `<small>${who}</small><span>${esc(text)}</span>`;
    const show = (html) => { el.className = 'hud two show'; el.innerHTML = html; };
    if (phone && line.analyst) { show(`<p class="c">${one('CALLER', line.caller)}</p>`); this._capSwap = setTimeout(() => show(`<p class="a">${one('ANALYST', line.analyst)}</p>`), ms * 0.5); }
    else show(`<p class="c">${one('CALLER', line.caller)}</p>${line.analyst ? `<p class="a">${one('ANALYST', line.analyst)}</p>` : ''}`);
    this.capT = setTimeout(() => { el.classList.remove('show'); this.lastCap = ''; this.capT = 0; this.commentT = 0; }, ms);
    this.speak(line.analyst ? `${line.caller} ${line.analyst}` : line.caller);
  }
  /** True while a commentary card is up (the umpire's call waits for it). */
  commenting() { return !!this.commentT; }
  hideComment() { clearTimeout(this.capT); clearTimeout(this._capSwap); this.capT = 0; this.commentT = 0; this.lastCap = ''; const el = this.$('cap'); if (el) el.className = 'hud'; }
  bumper(html, ms = 2600, cls = '') { const el = this.$('bumper'); el.className = 'show ' + cls; el.innerHTML = html; clearTimeout(this._bt); if (ms > 0) this._bt = setTimeout(() => this.hideBumper(), ms); }
  hideBumper() { this.$('bumper').className = ''; }
  replayTag(on, text = 'REPLAY') { const el = this.$('rtag'); el.textContent = text; el.className = on ? 'show' : ''; if (!this.calm) { this.$('wipe').className = 'go'; setTimeout(() => { this.$('wipe').className = ''; }, 520); } }

  // ------------------------------------------------------------ the line-call graphic (a close look at where the ball landed)
  /** Draw the mark on a zoomed court corner. `info` = { x, z, kind: 'out'|'in'|'fault', mm, line } */
  lineCall(info, venue) {
    const el = this.$('lcall'), cv = this.$('lcv'); if (!cv || !cv.getContext) return; const g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const out = info.kind !== 'in', mm = Math.round(Math.abs(info.mm)), col = out ? '#ff5a46' : '#5ee08a';
    g.clearRect(0, 0, W, H); g.fillStyle = hex(venue.look.court); g.fillRect(0, 0, W, H);
    // the line runs across the middle, vertical or horizontal depending on which line was nearest
    const vertical = info.line === 'side', cx = W / 2, cy = H / 2, scale = W / 0.34;          // pixels per metre: the frame is 34 cm wide
    g.fillStyle = hex(venue.look.lines); if (vertical) g.fillRect(cx - 0.025 * scale - info.off * scale * 0, 0, 0.05 * scale, H); else g.fillRect(0, cy - 0.025 * scale, W, 0.05 * scale);
    const off = (info.signed || 0) * scale; const bx = vertical ? cx + off : cx + (info.along || 0) * scale, by = vertical ? cy + (info.along || 0) * scale : cy + off;
    g.fillStyle = 'rgba(90,30,12,0.65)'; g.beginPath(); g.ellipse(bx, by, 0.062 * scale, 0.036 * scale, vertical ? 1.57 : 0, 0, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(bx, by, 0.062 * scale + 4, 0.036 * scale + 4, vertical ? 1.57 : 0, 0, 7); g.stroke();
    el.innerHTML = ''; el.appendChild(cv);
    const tag = document.createElement('div'); tag.className = 'lct'; tag.innerHTML = `<b style="color:${col}">${info.kind === 'in' ? 'IN' : info.kind === 'fault' ? 'FAULT' : 'OUT'}</b><span>${mm} mm</span>`; el.appendChild(tag);
    el.classList.add('show'); clearTimeout(this.lineT); this.lineT = setTimeout(() => { el.classList.remove('show'); }, 3600);
  }
  hideLineCall() { clearTimeout(this.lineT); this.$('lcall').classList.remove('show'); }

  // ------------------------------------------------------------ stat cards
  statCard(m, title = 'Match stats') {
    const a = teamData(m, 0), b = teamData(m, 1), rows = m.statLines();
    return `<div class="stats"><h3>${esc(title)}</h3><div class="hdr"><b style="border-color:${hex(a.look.kit)}">${esc(a.short)}</b><span></span><b style="border-color:${hex(b.look.kit)}">${esc(b.short)}</b></div>${rows.map((r) => `<div class="r"><b>${esc(String(r[1]))}</b><span>${esc(r[0])}</span><b>${esc(String(r[2]))}</b></div>`).join('')}</div>`;
  }
}
