// The menu's screens and navigation as pure functions (no DOM, no globals), tested in test/menuscreens.test.js.
// Screens: home (cards), setup (a match), settings, help. The tour and the pause panel are their own panels.
export const SCREENS = ['home', 'setup', 'settings', 'help'];

/** The screen after an action: 'setup', 'settings' and 'help' open from home; 'back' and 'home' return to it. Unknown actions change nothing. */
export function nextScreen(screen, action) {
  const cur = SCREENS.includes(screen) ? screen : 'home';
  switch (action) {
    case 'setup': case 'settings': case 'help': return cur === 'home' ? action : cur;
    case 'back': case 'home': return 'home';
    default: return cur;
  }
}

/** What a key does on a menu screen: `{ type: 'back' }` (Escape, or Backspace off a field), `{ type: 'move', dir }` (an arrow), or null. */
export function menuKeyAction(screen, key, { field = false } = {}) {
  const k = String(key || '').toLowerCase();
  if (k === 'escape' || (k === 'backspace' && !field)) return screen === 'home' ? null : { type: 'back' };
  const dir = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' }[k];
  return dir ? { type: 'move', dir } : null;
}

/**
 * Which control an arrow moves focus to: of the boxes `{l,t,r,b}`, the nearest one in that direction from box `i`
 * (distance along the arrow plus 2.5 times the sideways drift, so a column stays a column). Stays on `i` when nothing lies that way.
 */
export function pickNext(rects, i, dir) {
  const a = rects[i]; if (!a) return i;
  const cx = (a.l + a.r) / 2, cy = (a.t + a.b) / 2; let best = i, bestScore = Infinity;
  rects.forEach((r, j) => {
    if (j === i) return;
    const dx = (r.l + r.r) / 2 - cx, dy = (r.t + r.b) / 2 - cy;
    const along = dir === 'down' ? dy : dir === 'up' ? -dy : dir === 'right' ? dx : -dx, side = dir === 'down' || dir === 'up' ? Math.abs(dx) : Math.abs(dy);
    if (along <= 2) return;
    const s = along + side * 2.5; if (s < bestScore - 0.5) { bestScore = s; best = j; }   // a tie (within half a pixel) goes to the earlier control in the page
  });
  return best;
}

const SKY = { day: ['#5f9de0', '#cfe6f7'], dusk: ['#5b4b8a', '#f4a261'], night: ['#08122a', '#1f3568'] };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');

/** A 160 x 90 painted scene for a venue card: sky for the time of day, a skyline, the stands and the court in the venue's own colours. */
export function venueSceneSvg(venue, time = venue.time || 'day') {
  const r = rng(hash(venue.id)), W = 160, H = 90, hz = 46, night = time === 'night', L = venue.look || {};
  const [top, bot] = SKY[time] || SKY.day, gid = `v${hash(venue.id).toString(36)}`;
  const p = [`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs>`, `<rect width="${W}" height="${H}" fill="url(#${gid})"/>`];
  if (night) for (let i = 0; i < 12; i++) p.push(`<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 22).toFixed(0)}" r="0.7" fill="#fff" opacity="0.8"/>`);
  const n = 11 + (hash(venue.skyline || venue.id) % 4);
  for (let i = 0; i < n; i++) {
    const h = 10 + r() * 26, w = W / n, x = i * w;
    p.push(`<rect x="${x.toFixed(1)}" y="${(hz - h).toFixed(1)}" width="${(w - 1.5).toFixed(1)}" height="${h.toFixed(1)}" fill="${night ? '#1b2748' : time === 'dusk' ? '#6b5a78' : '#8d98a8'}"/>`);
    if (night || time === 'dusk') for (let k = 0; k < 3; k++) p.push(`<rect x="${(x + 1.5).toFixed(1)}" y="${(hz - h + 3 + k * 5).toFixed(1)}" width="1.5" height="1.5" fill="#ffd98a"/>`);
  }
  p.push(`<rect y="${hz - 4}" width="${W}" height="30" fill="${hex(L.stand ?? 0x2d3a4e)}"/>`);
  for (let i = 0; i < 70; i++) p.push(`<rect x="${(r() * W).toFixed(1)}" y="${(hz - 2 + r() * 20).toFixed(1)}" width="1.6" height="1.6" fill="${['#e8b84a', '#c9473a', '#e9eef5', '#3a6fb0'][(r() * 4) | 0]}" opacity="0.85"/>`);
  p.push(`<rect y="${hz + 22}" width="${W}" height="${H - hz - 22}" fill="${hex(L.surround ?? 0x1b4f8f)}"/>`);
  p.push(`<polygon points="38,${H} 122,${H} 106,${hz + 20} 54,${hz + 20}" fill="${hex(L.court ?? 0x2f74c0)}"/>`);
  p.push(`<polyline points="40,${H - 2} 53,${hz + 22} 107,${hz + 22} 120,${H - 2}" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.9"/><line x1="80" y1="${hz + 22}" x2="80" y2="${H - 2}" stroke="#fff" stroke-width="0.6" opacity="0.7"/>`);
  p.push(`<rect x="53" y="${hz + 19}" width="54" height="3" fill="#0b1018" opacity="0.7"/>`);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${venue.city}">${p.join('')}</svg>`;
}
