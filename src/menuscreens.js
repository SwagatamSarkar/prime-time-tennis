// The menu's screens and navigation as pure functions (no DOM, no globals), tested in test/menuscreens.test.js.
// Screens: home (cards), setup (a match), challenges, records, settings, help. The career and the pause panel are their own panels.
export const SCREENS = ['home', 'setup', 'challenges', 'records', 'settings', 'help'];

/** The screen after an action: every other screen opens from home; 'back' and 'home' return to it. Unknown actions change nothing. */
export function nextScreen(screen, action) {
  const cur = SCREENS.includes(screen) ? screen : 'home';
  switch (action) {
    case 'setup': case 'challenges': case 'records': case 'settings': case 'help': return cur === 'home' ? action : cur;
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

/**
 * A 160 x 90 painted scene for a venue card: sky for the time of day, then what the venue has behind the stands (its `backdrop` tags: mountains,
 * desert, hills, sea, palms, a tower, a town, a city), the stands in the venue's colours and the court. An indoor venue gets a roof and a dark drum instead of sky.
 */
export function venueSceneSvg(venue, time = venue.time || 'day') {
  const r = rng(hash(venue.id)), W = 160, H = 90, hz = 46, night = time === 'night', dusk = time === 'dusk', L = venue.look || {}, tags = new Set(venue.backdrop || ['city']), indoor = !!venue.indoor;
  const [top, bot] = SKY[time] || SKY.day, gid = `v${hash(venue.id).toString(36)}`, shade = (day, du, ni) => (night ? ni : dusk ? du : day);
  const p = [`<defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient></defs>`, `<rect width="${W}" height="${H}" fill="url(#${gid})"/>`];
  if (night) for (let i = 0; i < 12; i++) p.push(`<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * 22).toFixed(0)}" r="0.7" fill="#fff" opacity="0.8"/>`);
  const peaks = (n, hMin, hMax, rock, cap, wide) => { for (let i = 0; i < n; i++) { const cx = (i + 0.5) * (W / n) + (r() - 0.5) * 10, h = hMin + r() * (hMax - hMin), w = wide * (0.8 + r() * 0.5); p.push(`<polygon points="${(cx - w).toFixed(1)},${hz} ${cx.toFixed(1)},${(hz - h).toFixed(1)} ${(cx + w).toFixed(1)},${hz}" fill="${rock}"/>`); if (cap) p.push(`<polygon points="${(cx - w * 0.36).toFixed(1)},${(hz - h * 0.64).toFixed(1)} ${cx.toFixed(1)},${(hz - h).toFixed(1)} ${(cx + w * 0.36).toFixed(1)},${(hz - h * 0.64).toFixed(1)}" fill="${cap}"/>`); } };
  if (tags.has('mountains')) peaks(5, 22, 40, shade('#7a8696', '#6a5a78', '#26304a'), night ? '#9fb0cc' : '#f4f8fc', 22);
  if (tags.has('desert')) peaks(5, 10, 22, shade('#b48d5e', '#a8704a', '#3a3040'), null, 28);
  if (tags.has('hills')) for (let i = 0; i < 4; i++) p.push(`<ellipse cx="${((i + 0.5) * 40 + (r() - 0.5) * 12).toFixed(1)}" cy="${hz + 2}" rx="${(30 + r() * 12).toFixed(1)}" ry="${(12 + r() * 9).toFixed(1)}" fill="${shade('#4d7f4a', '#3b5a52', '#15301f')}"/>`);
  if (tags.has('sea') || tags.has('bay') || tags.has('water')) p.push(`<rect y="${hz - 7}" width="${W}" height="9" fill="${shade('#3d8fa0', '#3a6a88', '#16305a')}" opacity="0.92"/>`);
  if (tags.has('yachts')) for (let i = 0; i < 9; i++) { const x = 6 + r() * 148; p.push(`<polygon points="${x.toFixed(1)},${hz - 1} ${(x + 3).toFixed(1)},${hz - 1} ${(x + 1.2).toFixed(1)},${hz - 6}" fill="#f4f6f8"/>`); }
  if (tags.has('city') || tags.has('town')) {
    const n = tags.has('town') ? 16 : 11 + (hash(venue.skyline || venue.id) % 4), tall = tags.has('city');
    for (let i = 0; i < n; i++) {
      const h = tall ? 10 + r() * 26 : 5 + r() * 9, w = W / n, x = i * w;
      p.push(`<rect x="${x.toFixed(1)}" y="${(hz - h).toFixed(1)}" width="${(w - 1.5).toFixed(1)}" height="${h.toFixed(1)}" fill="${tall ? shade('#8d98a8', '#6b5a78', '#1b2748') : shade('#e8dcc0', '#a8888a', '#2a3050')}"/>`);
      if (!tall) p.push(`<polygon points="${x.toFixed(1)},${(hz - h).toFixed(1)} ${(x + (w - 1.5) / 2).toFixed(1)},${(hz - h - 3).toFixed(1)} ${(x + w - 1.5).toFixed(1)},${(hz - h).toFixed(1)}" fill="#a8482c"/>`);
      if (tall && (night || dusk)) for (let k = 0; k < 3; k++) p.push(`<rect x="${(x + 1.5).toFixed(1)}" y="${(hz - h + 3 + k * 5).toFixed(1)}" width="1.5" height="1.5" fill="#ffd98a"/>`);
    }
  }
  if (tags.has('domes')) for (const [x, rad] of [[38, 11], [92, 6], [128, 8]]) p.push(`<rect x="${x - rad}" y="${hz - 12}" width="${rad * 2}" height="12" fill="${shade('#e6dac0', '#c89a80', '#3a3450')}"/><path d="M${x - rad} ${hz - 12}a${rad} ${rad * 1.2} 0 0 1 ${rad * 2} 0z" fill="${shade('#8a9aa4', '#7a6a80', '#4a5478')}"/><rect x="${x - 0.7}" y="${(hz - 16 - rad * 1.2).toFixed(1)}" width="1.4" height="5" fill="#d8b060"/>`);
  if (tags.has('onion')) [[24, 24, '#d8b84a'], [34, 32, '#c0392b'], [44, 22, '#2f8a5a'], [122, 20, '#3a5ab0']].forEach(([x, h, c]) => p.push(`<rect x="${x - 2.5}" y="${hz - h}" width="5" height="${h}" fill="#9a3a30"/><path d="M${x - 3} ${hz - h}C${x - 7} ${hz - h - 5} ${x - 1} ${hz - h - 7} ${x} ${hz - h - 11}C${x + 1} ${hz - h - 7} ${x + 7} ${hz - h - 5} ${x + 3} ${hz - h}z" fill="${c}"/>`));
  if (tags.has('spire')) p.push(`<polygon points="96,${hz} 100,${hz - 26} 101,${hz - 45} 102,${hz - 26} 106,${hz}" fill="${shade('#b8ccdc', '#a890a8', '#8aa0c8')}"/>`);
  if (tags.has('pines')) for (let i = 0; i < 7; i++) { const x = 8 + i * 23 + r() * 8, h = 12 + r() * 7; p.push(`<rect x="${x.toFixed(1)}" y="${(hz - h).toFixed(1)}" width="1.2" height="${h.toFixed(1)}" fill="#5a3a2a"/><ellipse cx="${(x + 0.6).toFixed(1)}" cy="${(hz - h).toFixed(1)}" rx="7" ry="2.8" fill="${shade('#2f5a30', '#2a4a34', '#132c1c')}"/>`); }
  if (tags.has('snow')) { p.push(`<rect y="${hz - 6}" width="${W}" height="3" fill="#eef2f8"/>`); for (let i = 0; i < 40; i++) p.push(`<circle cx="${(r() * W).toFixed(0)}" cy="${(r() * hz).toFixed(0)}" r="0.6" fill="#fff" opacity="0.7"/>`); }
  if (tags.has('spires')) [[64, 22], [72, 32], [80, 38], [88, 32], [96, 22]].forEach(([x, h]) => p.push(`<polygon points="${x - 3},${hz} ${x},${hz - h} ${x + 3},${hz}" fill="${shade('#b8966a', '#a0705a', '#4a3c48')}"/><circle cx="${x}" cy="${hz - h}" r="1.2" fill="#e8c060"/>`));
  if (tags.has('obelisk')) p.push(`<polygon points="77,${hz} 78,${hz - 36} 80,${hz - 40} 82,${hz - 36} 83,${hz}" fill="${shade('#f2eee4', '#e8c8c0', '#aab4d0')}"/>`);
  if (tags.has('roofs')) [[34, 30], [78, 22], [126, 34]].forEach(([x, w]) => p.push(`<rect x="${x - w / 2}" y="${hz - 12}" width="${w}" height="12" fill="#a8322a"/><polygon points="${x - w / 2 - 6},${hz - 11} ${x - w / 4},${hz - 19} ${x + w / 4},${hz - 19} ${x + w / 2 + 6},${hz - 11}" fill="${shade('#d8a030', '#c08838', '#8a6a30')}"/>`));
  if (tags.has('fortress')) { const stone = shade('#b8a488', '#a07c74', '#3c3848'); p.push(`<ellipse cx="62" cy="${hz + 1}" rx="42" ry="13" fill="${shade('#4d7f4a', '#3b5a52', '#15301f')}"/><rect x="36" y="${hz - 20}" width="52" height="10" fill="${stone}"/>`); for (const x of [34, 56, 84]) p.push(`<rect x="${x}" y="${hz - 27}" width="8" height="17" fill="${stone}"/><polygon points="${x - 1},${hz - 27} ${x + 4},${hz - 33} ${x + 9},${hz - 27}" fill="#8a3a2a"/>`); }
  if (tags.has('peak')) for (const [x, w, h] of [[112, 11, 30], [132, 14, 17]]) p.push(`<path d="M${x - w} ${hz}C${x - w * 0.8} ${hz - h * 1.3} ${x + w * 0.8} ${hz - h * 1.3} ${x + w} ${hz}z" fill="${shade('#6a6a5a', '#5a4a58', '#1c2438')}"/>`);
  if (tags.has('statue')) { const c = shade('#f4f0e6', '#f0d8c8', '#e8ecf8'); p.push(`<polygon points="14,${hz} 40,${hz - 28} 68,${hz}" fill="${shade('#3f6e42', '#35524a', '#142a22')}"/><polygon points="37,${hz - 27} 39,${hz - 40} 41,${hz - 40} 43,${hz - 27}" fill="${c}"/><polygon points="33,${hz - 37} 40,${hz - 39.5} 47,${hz - 37} 47,${hz - 35.5} 40,${hz - 36.5} 33,${hz - 35.5}" fill="${c}"/><circle cx="40" cy="${hz - 41.5}" r="1.6" fill="${c}"/>`); }
  if (tags.has('tower')) p.push(`<polygon points="104,${hz} 108,${hz - 44} 112,${hz}" fill="${shade('#b84a2a', '#8a3a32', '#3a2030')}"/><rect x="106" y="${hz - 24}" width="4" height="2" fill="#f4eee4"/>`);
  if (tags.has('palms') || tags.has('park')) for (let i = 0; i < 9; i++) { const x = 5 + r() * 150, palm = tags.has('palms'); p.push(palm ? `<rect x="${x.toFixed(1)}" y="${hz - 9}" width="1" height="10" fill="#7a5a3a"/><ellipse cx="${(x + 0.5).toFixed(1)}" cy="${hz - 9}" rx="4" ry="1.6" fill="${shade('#3f7a3a', '#35603a', '#173a22')}"/>` : `<ellipse cx="${x.toFixed(1)}" cy="${hz - 3}" rx="5" ry="6" fill="${shade('#3f7a3a', '#35603a', '#173a22')}"/>`); }
  p.push(`<rect y="${hz - 4}" width="${W}" height="30" fill="${hex(L.stand ?? 0x2d3a4e)}"/>`);
  for (let i = 0; i < 70; i++) p.push(`<rect x="${(r() * W).toFixed(1)}" y="${(hz - 2 + r() * 20).toFixed(1)}" width="1.6" height="1.6" fill="${['#e8b84a', '#c9473a', '#e9eef5', '#3a6fb0'][(r() * 4) | 0]}" opacity="0.85"/>`);
  p.push(`<rect y="${hz + 22}" width="${W}" height="${H - hz - 22}" fill="${hex(L.surround ?? 0x1b4f8f)}"/>`);
  p.push(`<polygon points="38,${H} 122,${H} 106,${hz + 20} 54,${hz + 20}" fill="${hex(L.court ?? 0x2f74c0)}"/>`);
  p.push(`<polyline points="40,${H - 2} 53,${hz + 22} 107,${hz + 22} 120,${H - 2}" fill="none" stroke="#fff" stroke-width="0.9" opacity="0.9"/><line x1="80" y1="${hz + 22}" x2="80" y2="${H - 2}" stroke="#fff" stroke-width="0.6" opacity="0.7"/>`);
  p.push(`<rect x="53" y="${hz + 19}" width="54" height="3" fill="#0b1018" opacity="0.7"/>`);
  if (indoor) p.push(`<rect width="${W}" height="${hz - 14}" fill="#10141f"/><rect y="${hz - 14}" width="${W}" height="3" fill="${hex(L.trim ?? 0xff6a8a)}" opacity="0.9"/><rect y="${hz - 22}" width="${W}" height="2" fill="#ffe9c0" opacity="0.55"/><rect y="${hz - 11}" width="${W}" height="9" fill="#161b28" opacity="0.92"/>`);
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${venue.city}">${p.join('')}</svg>`;
}

/** Short words for a card: the backdrop tags as a sentence fragment ("Desert, mountains, palms"). */
export const backdropWords = (venue) => { const t = (venue.backdrop || []).map((x) => ({ yachts: 'harbour', onion: 'onion domes', pines: 'umbrella pines', roofs: 'tiled roofs', peak: 'rounded peak' }[x] || x)); return t.length ? t[0][0].toUpperCase() + t.join(', ').slice(1) : ''; };
