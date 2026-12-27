// The players: sixteen invented professionals, eight a draw. Pure data. Ratings are 0..1 and drive the sim directly (serve pace,
// stroke accuracy, running speed, nerve); `style` drives how the AI chooses shots; `look` drives the figure.
// Names are made up and none is a real player.

export const STYLES = {
  baseliner:  { label: 'Baseline grinder', approach: 0.10, slice: 0.12, lob: 0.07, drop: 0.04, risk: 0.45, cross: 0.7, volley: 0 },
  power:      { label: 'Power baseliner',  approach: 0.18, slice: 0.06, lob: 0.03, drop: 0.03, risk: 0.72, cross: 0.55, volley: 0 },
  server:     { label: 'Big server',       approach: 0.30, slice: 0.14, lob: 0.03, drop: 0.03, risk: 0.62, cross: 0.5, volley: 0.2 },
  allcourt:   { label: 'All-court player', approach: 0.28, slice: 0.18, lob: 0.06, drop: 0.08, risk: 0.55, cross: 0.55, volley: 0.3 },
  counter:    { label: 'Counter-puncher',  approach: 0.06, slice: 0.26, lob: 0.12, drop: 0.05, risk: 0.34, cross: 0.8, volley: 0 },
  attacker:   { label: 'Serve and volley', approach: 0.55, slice: 0.22, lob: 0.03, drop: 0.07, risk: 0.58, cross: 0.4, volley: 0.7 },
};

const P = (o) => o;
export const PLAYERS = [
  // ---- the men's draw
  P({ id: 'ferrer',   draw: 'men', name: 'Mateo Ferrer',     short: 'FER', cc: 'ESP', hand: 'R', style: 'baseliner', age: 27, rank: 2, titles: 14, tag: 'King of the red dirt',
      r: { serve: 0.70, fh: 0.90, bh: 0.84, ret: 0.88, vol: 0.62, spd: 0.90, focus: 0.86 }, surf: { hard: 0.97, clay: 1.08, grass: 0.93 },
      look: { skin: 2, hair: 0x1c1410, hairStyle: 'short', kit: 0xe8512a, kit2: 0x1a1a24, scale: 1.0, alt: { kit: 0x1a1a24, kit2: 0xe8512a } } }),
  P({ id: 'holloway', draw: 'men', name: 'Jack Holloway',    short: 'HOL', cc: 'USA', hand: 'R', style: 'server', age: 29, rank: 4, titles: 9, tag: 'A cannon for an arm',
      r: { serve: 0.96, fh: 0.84, bh: 0.72, ret: 0.66, vol: 0.76, spd: 0.68, focus: 0.76 }, surf: { hard: 1.06, clay: 0.92, grass: 1.05 },
      look: { skin: 1, hair: 0x7a5530, hairStyle: 'short', kit: 0x1f4ea0, kit2: 0xffffff, scale: 1.07, alt: { kit: 0xff7a1a, kit2: 0x10202a } } }),
  P({ id: 'moretti',  draw: 'men', name: 'Luca Moretti',     short: 'MOR', cc: 'ITA', hand: 'R', style: 'allcourt', age: 24, rank: 1, titles: 11, tag: 'Complete player',
      r: { serve: 0.82, fh: 0.88, bh: 0.88, ret: 0.84, vol: 0.80, spd: 0.84, focus: 0.90 }, surf: { hard: 1.02, clay: 1.0, grass: 1.0 },
      look: { skin: 1, hair: 0x2a1c12, hairStyle: 'swept', kit: 0x16a085, kit2: 0x10202a, scale: 1.03, alt: { kit: 0x101a44, kit2: 0x16a085 } } }),
  P({ id: 'delacroix', draw: 'men', name: 'Henri Delacroix', short: 'DEL', cc: 'FRA', hand: 'L', style: 'attacker', age: 31, rank: 8, titles: 6, tag: 'Lefty with the touch',
      r: { serve: 0.84, fh: 0.80, bh: 0.78, ret: 0.72, vol: 0.92, spd: 0.76, focus: 0.70 }, surf: { hard: 0.98, clay: 0.94, grass: 1.08 },
      look: { skin: 0, hair: 0x8a6a3a, hairStyle: 'long', kit: 0xf2f2f2, kit2: 0x1c3a8a, scale: 1.02 } }),
  P({ id: 'nakagawa', draw: 'men', name: 'Kai Nakagawa',     short: 'NAK', cc: 'JPN', hand: 'R', style: 'counter', age: 25, rank: 5, titles: 5, tag: 'Never gives you a point',
      r: { serve: 0.62, fh: 0.80, bh: 0.86, ret: 0.92, vol: 0.64, spd: 0.96, focus: 0.82 }, surf: { hard: 1.02, clay: 1.04, grass: 0.92 },
      look: { skin: 1, hair: 0x0d0d10, hairStyle: 'short', kit: 0xc8102e, kit2: 0xf5f5f5, scale: 0.96, alt: { kit: 0x17171d, kit2: 0xc8102e } } }),
  P({ id: 'lindgren', draw: 'men', name: 'Oskar Lindgren',   short: 'LIN', cc: 'SWE', hand: 'R', style: 'power', age: 23, rank: 3, titles: 7, tag: 'Hits it as hard as anyone',
      r: { serve: 0.86, fh: 0.94, bh: 0.78, ret: 0.74, vol: 0.62, spd: 0.76, focus: 0.68 }, surf: { hard: 1.04, clay: 0.96, grass: 1.0 },
      look: { skin: 0, hair: 0xd9c27a, hairStyle: 'long', kit: 0x0f3d8a, kit2: 0xffd23a, scale: 1.08, alt: { kit: 0x8fd8ff, kit2: 0x0f3d8a } } }),
  P({ id: 'petrovic', draw: 'men', name: 'Dario Petrović',   short: 'PET', cc: 'SRB', hand: 'R', style: 'allcourt', age: 30, rank: 6, titles: 12, tag: 'The best returner on tour',
      r: { serve: 0.78, fh: 0.82, bh: 0.92, ret: 0.96, vol: 0.74, spd: 0.84, focus: 0.88 }, surf: { hard: 1.04, clay: 1.0, grass: 1.0 },
      look: { skin: 1, hair: 0x2b2118, hairStyle: 'swept', kit: 0x2c2c34, kit2: 0x7ad0ff, scale: 1.05, alt: { kit: 0xf6e7bd, kit2: 0x2c2c34 } } }),
  P({ id: 'whitaker', draw: 'men', name: 'Tom Whitaker',     short: 'WHI', cc: 'AUS', hand: 'R', style: 'server', age: 28, rank: 9, titles: 4, tag: 'Grass is his garden',
      r: { serve: 0.90, fh: 0.78, bh: 0.70, ret: 0.64, vol: 0.84, spd: 0.72, focus: 0.74 }, surf: { hard: 1.0, clay: 0.9, grass: 1.1 },
      look: { skin: 0, hair: 0xb0763a, hairStyle: 'short', kit: 0xf4c20d, kit2: 0x0b6b3a, scale: 1.06 } }),
  // ---- the women's draw
  P({ id: 'vasquez',  draw: 'women', name: 'Elena Vasquez',  short: 'VAS', cc: 'ESP', hand: 'R', style: 'baseliner', age: 26, rank: 1, titles: 15, tag: 'Relentless from the back',
      r: { serve: 0.72, fh: 0.90, bh: 0.88, ret: 0.90, vol: 0.64, spd: 0.90, focus: 0.90 }, surf: { hard: 1.0, clay: 1.08, grass: 0.94 },
      look: { skin: 2, hair: 0x20140e, hairStyle: 'ponytail', kit: 0xd62f3a, kit2: 0xffd23a, scale: 0.98, dress: true, alt: { kit: 0x17171d, kit2: 0xffd23a } } }),
  P({ id: 'thornton', draw: 'women', name: 'Maya Thornton',  short: 'THO', cc: 'USA', hand: 'R', style: 'power', age: 24, rank: 3, titles: 8, tag: 'Power from both wings',
      r: { serve: 0.90, fh: 0.92, bh: 0.84, ret: 0.78, vol: 0.62, spd: 0.78, focus: 0.72 }, surf: { hard: 1.06, clay: 0.94, grass: 1.0 },
      look: { skin: 3, hair: 0x1a120e, hairStyle: 'braids', kit: 0x6a2bd0, kit2: 0xf2f2f2, scale: 1.06, dress: true, alt: { kit: 0xff5fa2, kit2: 0x1a1a24 } } }),
  P({ id: 'marchetti', draw: 'women', name: 'Sofia Marchetti', short: 'MAR', cc: 'ITA', hand: 'R', style: 'counter', age: 28, rank: 4, titles: 6, tag: 'Wins the long ones',
      r: { serve: 0.64, fh: 0.82, bh: 0.88, ret: 0.90, vol: 0.66, spd: 0.92, focus: 0.86 }, surf: { hard: 0.98, clay: 1.06, grass: 0.94 },
      look: { skin: 0, hair: 0x4a2e1c, hairStyle: 'bun', kit: 0x1e90a8, kit2: 0xffffff, scale: 0.97, dress: true, alt: { kit: 0xff8370, kit2: 0x17233f } } }),
  P({ id: 'beaumont', draw: 'women', name: 'Chloé Beaumont', short: 'BEA', cc: 'FRA', hand: 'L', style: 'allcourt', age: 25, rank: 2, titles: 10, tag: 'Lefty with a wicked kick serve',
      r: { serve: 0.84, fh: 0.88, bh: 0.80, ret: 0.80, vol: 0.82, spd: 0.84, focus: 0.84 }, surf: { hard: 1.0, clay: 1.02, grass: 1.04 },
      look: { skin: 0, hair: 0xe0b060, hairStyle: 'ponytail', kit: 0x1b3a8a, kit2: 0xf0e6d0, scale: 1.02, dress: true, alt: { kit: 0xf6e7bd, kit2: 0x1b3a8a } } }),
  P({ id: 'tanabe',   draw: 'women', name: 'Aiko Tanabe',    short: 'TAN', cc: 'JPN', hand: 'R', style: 'baseliner', age: 23, rank: 5, titles: 4, tag: 'Flat and fearless',
      r: { serve: 0.70, fh: 0.86, bh: 0.90, ret: 0.88, vol: 0.60, spd: 0.88, focus: 0.80 }, surf: { hard: 1.04, clay: 1.0, grass: 0.96 },
      look: { skin: 1, hair: 0x0b0b10, hairStyle: 'bun', kit: 0xf08aa8, kit2: 0x2a2a3a, scale: 0.96, dress: true } }),
  P({ id: 'lindqvist', draw: 'women', name: 'Freya Lindqvist', short: 'LIQ', cc: 'SWE', hand: 'R', style: 'attacker', age: 29, rank: 7, titles: 5, tag: 'Comes to the net at every chance',
      r: { serve: 0.80, fh: 0.78, bh: 0.74, ret: 0.72, vol: 0.94, spd: 0.80, focus: 0.74 }, surf: { hard: 0.98, clay: 0.92, grass: 1.1 },
      look: { skin: 0, hair: 0xe8d28a, hairStyle: 'ponytail', kit: 0x0e6a4a, kit2: 0xffd23a, scale: 1.05, dress: true, alt: { kit: 0xf4f4f4, kit2: 0x0e6a4a } } }),
  P({ id: 'kovac',    draw: 'women', name: 'Ivana Kovač',    short: 'KOV', cc: 'CRO', hand: 'R', style: 'power', age: 27, rank: 6, titles: 7, tag: 'Wins it in three shots',
      r: { serve: 0.88, fh: 0.90, bh: 0.80, ret: 0.74, vol: 0.64, spd: 0.76, focus: 0.70 }, surf: { hard: 1.04, clay: 0.96, grass: 1.0 },
      look: { skin: 0, hair: 0x2e1c12, hairStyle: 'long', kit: 0xc9242c, kit2: 0xffffff, scale: 1.07, dress: true, alt: { kit: 0x101a44, kit2: 0xf2f2f2 } } }),
  P({ id: 'campbell', draw: 'women', name: 'Zoe Campbell',    short: 'CAM', cc: 'AUS', hand: 'R', style: 'allcourt', age: 22, rank: 8, titles: 2, tag: 'The home favourite',
      r: { serve: 0.78, fh: 0.84, bh: 0.82, ret: 0.80, vol: 0.76, spd: 0.86, focus: 0.76 }, surf: { hard: 1.04, clay: 0.98, grass: 1.04 },
      look: { skin: 1, hair: 0x6a3e20, hairStyle: 'braids', kit: 0xf5c518, kit2: 0x0b6b3a, scale: 1.01, dress: true } }),
];

export const DRAWS = { men: 'Gentlemen\'s singles', women: 'Ladies\' singles' };
export const playerById = (id) => PLAYERS.find((p) => p.id === id) || PLAYERS[0];
export const drawOf = (draw) => PLAYERS.filter((p) => p.draw === draw);
export const SKIN = [0xf3cfb0, 0xe0b48a, 0xc08a5e, 0x8c5a3a, 0x5e3b28];

/** One number for a player on a surface (0..1): used for the head-to-head card and the AI's strength. */
export function overall(p, surface = 'hard') {
  const r = p.r, base = 0.24 * r.serve + 0.2 * r.fh + 0.17 * r.bh + 0.16 * r.ret + 0.07 * r.vol + 0.1 * r.spd + 0.06 * r.focus;
  return Math.max(0, Math.min(1, base * ((p.surf && p.surf[surface]) || 1)));
}

/** The ratings a player brings to a surface (the surface fit nudges every stroke). */
export function ratingsOn(p, surface) {
  const f = (p.surf && p.surf[surface]) || 1, r = p.r, c = (v) => Math.max(0.2, Math.min(1, v));
  return { serve: c(r.serve * (0.6 + 0.4 * f)), fh: c(r.fh * (0.5 + 0.5 * f)), bh: c(r.bh * (0.5 + 0.5 * f)), ret: c(r.ret * (0.5 + 0.5 * f)), vol: c(r.vol * (0.6 + 0.4 * f)), spd: c(r.spd * (0.8 + 0.2 * f)), focus: c(r.focus) };
}

// Slice 1.6: re-tuned with the new balance so the scripted human (good profile) wins about 61 (casual) / 48 / 32% of points on Easy / Standard / Pro (docs/Slice 1.6 numbers.md).
export const DIFFICULTY = {
  rookie:   { label: 'Rookie',   skill: -0.10, speed: -0.06, learn: 0,   note: 'Forgiving. The AI makes more errors.' },
  pro:      { label: 'Pro',      skill: -0.05, speed: -0.03, learn: 1,   note: 'Even match.' },
  champion: { label: 'Champion', skill: 0.05,  speed: -0.03, learn: 1.5, note: 'The AI plays to its full rating and then some.' },
};

/** A believable stat line from ratings (invented, stable for a player). */
export function statLine(p) {
  return `${p.cc} · ${p.hand === 'L' ? 'left-handed' : 'right-handed'} · ${STYLES[p.style].label} · No. ${p.rank} · ${p.titles} titles`;
}
