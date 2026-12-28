// What stands behind each venue, as plain data (no three.js): the engine city (cricket's `scenery/`), the landmarks drawn in landmarks.js,
// the grounds round the stadium, and where the flyover looks.
// `city.style` is one of the engine's cities (`british`, `glass`, `waterfront`), `haussmann`, or absent; `city.town` names the streets and towers venuescenery.js
// draws. `sea` is open water from `r` metres out between two angles, with a beach. `land` lists engine terrain as [id, angle, distance].
// Angles are the tennis ones: radians, 0 is the far end (-z), positive swings toward +x. Distances in metres from the net.
export const PLANS = {
  melbourne: {
    city: { style: 'waterfront', kind: 'glass-towers', towers: 18, palette: 'clear-blue', trees: 'broadleaf' }, land: [['pine-hills', 0, 330]],
    heroes: [['station-hall', -0.2, 172, 1], ['arts-mast', 0.16, 200, 1], ['gold-tower', 0.4, 228, 1], ['oval-ground', -0.72, 176, 1]],
    river: { r: 138, w: 17, color: 0x3a6a84, night: 0x14283e }, aim: 0.02, aimY: 30,
    ground: 0x4a6a40, path: 0xb8b2a4, facade: 'glass', courts: 'blue',
  },
  paris: {
    city: { style: 'haussmann', kind: 'midrise', towers: 0, palette: 'warm-gold', trees: 'broadleaf' }, land: [['rolling-hills', 0, 330]],
    heroes: [['lattice-tower', -0.12, 205, 1], ['white-basilica', 0.5, 262, 1], ['triumphal-arch', -0.62, 178, 1]],
    river: { r: 140, w: 15, color: 0x5a7a80, night: 0x1c2a3a }, aim: 0.02, aimY: 34,
    ground: 0x56713f, path: 0xd4c4a0, facade: 'slats', courts: 'clay',
  },
  london: {
    city: { style: 'british', kind: 'brick-mills', towers: 14, palette: 'cool-grey', trees: 'broadleaf' }, land: [['tree-line', 0, 330]],
    heroes: [['clock-palace', -0.3, 168, 1], ['big-wheel', 0.1, 192, 1], ['bascule-bridge', 0.56, 178, 1], ['domed-cathedral', -0.84, 190, 1], ['shard', 0.32, 268, 1]],
    river: { r: 138, w: 17, color: 0x52788c, night: 0x182a3c }, aim: -0.02, aimY: 30,
    ground: 0x4c7a3a, path: 0xc9c2b2, facade: 'ivy', courts: 'grass',
  },
  newyork: {
    city: { style: 'glass', kind: 'highrise', towers: 26, palette: 'cool-grey', trees: 'broadleaf' }, land: [],
    heroes: [['deco-spire', -0.16, 214, 1], ['crown-tower', 0.16, 222, 1], ['prism-tower', 0.44, 250, 1], ['cable-bridge', -0.66, 176, 1]],
    river: { r: 138, w: 17, color: 0x3c6480, night: 0x12243a }, aim: 0.02, aimY: 42,
    ground: 0x4a6a44, path: 0xa8a8a4, facade: 'steel', courts: 'blue',
  },
  // ---- the circuit
  palmsprings: {
    city: { town: 'desert', palette: 'desert-sand', trees: 'none' }, land: [['snow-range', -0.22, 330], ['desert-ridge', 0.95, 300], ['desert-ridge', -1.3, 300]],
    heroes: [['resort', -0.42, 176, 1], ['wind-farm', 0.46, 232, 1], ['resort', 0.86, 190, 0.8]], aim: 0, aimY: 34,
    ground: 0xc9ae80, path: 0xe2d2b0, facade: 'slats', courts: 'blue', tree: 'palm', lawns: 0x5a9a48,
  },
  montecarlo: {
    city: { town: 'riviera', palette: 'sea-blue', trees: 'none' }, land: [['jagged-alps', 0.95, 330], ['pine-hills', -1.25, 300]],
    heroes: [['casino', 0.42, 176, 1], ['rock-palace', -0.36, 226, 1], ['lighthouse', -0.02, 262, 0.8]], sea: { a0: -1.0, a1: 0.24, r: 142 }, yachts: 40, aim: 0, aimY: 26,
    ground: 0x9a9a78, path: 0xe6d8bc, facade: 'arches', courts: 'clay', tree: 'umbrella',
  },
  tokyo: {
    city: { style: 'glass', kind: 'highrise', towers: 26, town: 'glass', palette: 'cool-grey', trees: 'broadleaf' }, land: [['volcano-cone', 0.5, 340]],
    heroes: [['red-lattice', -0.18, 206, 1], ['sky-mast', 0.2, 236, 1], ['pagoda', -0.62, 172, 1], ['rainbow-bridge', 0.7, 184, 1]], river: { r: 138, w: 20, color: 0x2f5a78, night: 0x101e36 }, aim: 0, aimY: 42,
    ground: 0x44604a, path: 0x9a9ca0, facade: 'steel', courts: 'blue', tree: 'blossom',
  },
  leipzig: {
    city: { town: 'oldtown', palette: 'crisp-green', trees: 'broadleaf' }, land: [['patchwork-fields', 0, 330], ['tree-line', 0.9, 320]],
    heroes: [['stone-monument', -0.24, 190, 1], ['gothic-church', 0.2, 182, 1], ['round-tower-hall', 0.56, 190, 1]], river: { r: 138, w: 24, color: 0x5a8a9a, night: 0x1a2c3a }, aim: 0, aimY: 28,
    ground: 0x5a8a42, path: 0xd8ccb0, facade: 'ivy', courts: 'grass',
  },
  miami: {
    city: { town: 'miami', palette: 'sunny-blue', trees: 'none' }, land: [],
    heroes: [['deco-row', -0.42, 158, 1], ['twin-slabs', 0.42, 206, 1], ['cruise-ship', -0.02, 236, 1], ['twin-slabs', 0.86, 214, 0.86]], sea: { a0: -0.3, a1: 0.24, r: 146 }, yachts: 26, aim: 0.03, aimY: 32,
    ground: 0x7aa85a, path: 0xeadfc4, facade: 'glass', courts: 'blue', tree: 'palm',
  },
  madrid: {
    city: { town: 'terracotta', palette: 'fort-sand', trees: 'broadleaf' }, land: [['snow-peaks', 0, 335]],
    heroes: [['royal-palace', -0.3, 180, 1], ['leaning-towers', 0.3, 226, 1], ['four-slabs', 0.62, 262, 1], ['triumphal-arch', 0.06, 172, 0.66]], aim: 0, aimY: 32,
    ground: 0xa89a6a, path: 0xdcc8a0, facade: 'slats', courts: 'clay',
  },
  rome: {
    city: { town: 'terracotta', palette: 'warm-gold', trees: 'none' }, land: [['rolling-hills', 0, 330]],
    heroes: [['amphitheatre', -0.3, 178, 1], ['great-dome', 0.26, 206, 1], ['column-monument', 0.72, 190, 1], ['campanile', -0.74, 180, 1]], river: { r: 138, w: 13, color: 0x6a8a6a, night: 0x223038 }, aim: 0, aimY: 30,
    ground: 0x74843e, path: 0xdcc49a, facade: 'arches', courts: 'clay', tree: 'umbrella',
  },
  dubai: {
    city: { town: 'gulf', palette: 'desert-glass', trees: 'none' }, land: [['desert-dunes', -1.1, 310], ['desert-dunes', 1.15, 310]],
    heroes: [['needle', 0.08, 214, 1], ['sail-tower', -0.34, 190, 1], ['frame', 0.5, 184, 1], ['twin-slabs', -0.7, 214, 0.9]], river: { r: 138, w: 26, color: 0x2f8a9a, night: 0x0f2c44 }, aim: 0, aimY: 48,
    ground: 0xb89a68, path: 0xdcc8a0, facade: 'glass', courts: 'blue', tree: 'palm', lawns: 0x5a8a48,
  },
  shanghai: {
    city: { style: 'glass', kind: 'highrise', towers: 26, town: 'glass', palette: 'cool-grey', trees: 'broadleaf' }, land: [],
    heroes: [['pearl-tower', -0.2, 192, 1], ['twist-tower', 0.24, 240, 1], ['opener-tower', 0.08, 250, 1], ['river-bank', 0.62, 172, 1]], river: { r: 136, w: 24, color: 0x4a6a78, night: 0x14223a }, aim: 0, aimY: 44,
    ground: 0x4a6a4c, path: 0xa8a4a4, facade: 'steel', courts: 'blue', tree: 'blossom',
  },
  moscow: {
    city: { town: 'soviet', palette: 'cool-grey', trees: 'pine' }, land: [],
    heroes: [['onion-cathedral', -0.12, 168, 1], ['star-tower', 0.28, 176, 1], ['tiered-tower', -0.5, 220, 1], ['tiered-tower', 0.62, 232, 0.9]], river: { r: 138, w: 15, color: 0x8aa4b8, night: 0x2a3c54 }, aim: 0.04, aimY: 36,
    ground: 0xe2e8f0, path: 0xb4bcc8, facade: 'steel', courts: 'blue', tree: 'snowy', snow: true,
  },
  barcelona: {
    city: { town: 'terracotta', palette: 'warm-gold', trees: 'none' }, land: [['pine-hills', 0.8, 320]],
    heroes: [['many-spires', 0.12, 184, 1], ['bullet-tower', 0.44, 214, 1], ['hill-church', 0.8, 236, 1], ['twin-slabs', -0.3, 176, 0.74]], sea: { a0: -1.3, a1: -0.38, r: 148 }, yachts: 24, aim: 0.02, aimY: 34,
    ground: 0x8a9450, path: 0xdcc8a0, facade: 'arches', courts: 'clay', tree: 'umbrella',
  },
  buenosaires: {
    city: { style: 'waterfront', kind: 'midrise', towers: 18, town: 'waterfront', palette: 'warm-gold', trees: 'broadleaf' }, land: [],
    heroes: [['obelisk', -0.12, 170, 1], ['congress-dome', 0.3, 182, 1], ['needle-bridge', -0.56, 164, 1], ['twin-slabs', 0.7, 222, 0.9]], river: { r: 138, w: 24, color: 0x8a7a5a, night: 0x2c2c34 }, aim: 0, aimY: 34,
    ground: 0x5a7a40, path: 0xccb890, facade: 'slats', courts: 'clay', tree: 'jacaranda',
  },
  montreal: {
    city: { style: 'waterfront', kind: 'glass-towers', towers: 18, town: 'waterfront', palette: 'crisp-green', trees: 'broadleaf' }, land: [],
    heroes: [['leaning-mast', -0.28, 186, 1], ['cross-hill', 0.2, 292, 1], ['geodesic', 0.62, 172, 1], ['green-basilica', 0.1, 176, 0.8]], river: { r: 138, w: 22, color: 0x4a7e98, night: 0x18304a }, aim: 0, aimY: 34,
    ground: 0x4e8440, path: 0xccc4b0, facade: 'glass', courts: 'grass', tree: 'maple',
  },
  beijing: {
    city: { town: 'hutong', palette: 'cool-grey', trees: 'pine' }, land: [['pine-hills', 0, 330]],
    heroes: [['round-temple', -0.18, 170, 1], ['gate-hall', 0.22, 174, 1], ['loop-tower', 0.56, 226, 1], ['pagoda', -0.6, 186, 1]], river: { r: 138, w: 13, color: 0x5a8a86, night: 0x1c3038 }, aim: 0, aimY: 32,
    ground: 0x5a7a4a, path: 0xc4b8a4, facade: 'lattice', courts: 'grass', tree: 'blossom',
  },
  belgrade: {
    city: { town: 'oldtown', palette: 'stone-grey', trees: 'broadleaf' }, land: [['rolling-hills', 0, 330]],
    heroes: [['fortress', -0.3, 170, 1], ['white-temple', 0.22, 188, 1], ['needle-bridge', 0.64, 164, 1.15]], river: { r: 134, w: 30, color: 0x5a86a0, night: 0x1a2e44 }, aim: 0, aimY: 30,
    ground: 0x5c8842, path: 0xd0c4a8, facade: 'arches', courts: 'grass',
  },
  rio: {
    city: { town: 'miami', palette: 'tropical', trees: 'none' }, land: [],
    heroes: [['sugarloaf', -0.12, 262, 1], ['statue-peak', 0.46, 262, 1], ['aqueduct', 0.44, 166, 1], ['green-peak', 0.86, 280, 1], ['green-peak', -0.86, 290, 1.1]], sea: { a0: -0.66, a1: 0.2, r: 150 }, yachts: 30, aim: 0.1, aimY: 38,
    ground: 0x5a9a4c, path: 0xeadcb8, facade: 'glass', courts: 'grass', tree: 'palm',
  },
};
export const venuePlan = (id) => PLANS[id] || null;

/** Angle in the engine's scenery (0 along +x) for a tennis angle. */
export const engineAngle = (a) => a - Math.PI / 2;

/** The plan the engine's `createBackdrop` and `createSkyLife` read. The heroes are listed by an id the engine does not know, so it leaves the space
 *  open in the city and draws nothing there. `low` keeps one range of hills. */
export function enginePlan(id, low = false) {
  const p = venuePlan(id); if (!p) return null;
  const c = p.city, towers = [], n = c.towers || 12;
  for (let i = 0; i < n; i++) { const a = engineAngle((i / n - 0.5) * 2.2); towers.push({ a, r: 200, w: 16, d: 14, h: 24, tone: i % 4 }); }   // the engine draws a styled city from its own layout; these count for aircraft, cars and the glow
  const landmarks = [...p.heroes.map(([hero, a, r]) => ({ id: 'own-' + hero, a: engineAngle(a), r, scale: 1 })), ...(low ? p.land.slice(0, 1) : p.land).map(([l, a, r]) => ({ id: l, a: engineAngle(a), r, scale: 1 }))];
  return { towers, landmarks, ...(['british', 'glass', 'waterfront'].includes(c.style) ? { style: c.style } : {}), palette: c.palette, kind: c.kind || 'midrise', trees: c.trees };
}

/** The outer courts: [x, z] of each centre, clear of a stadium whose outer wall is `A` by `B`. The first few are kept on Low. */
export function outerCourts(A, B, low = false) {
  const x = A + 23, z = B + 25, all = [[-x, -20], [x, -20], [-34, -z], [-11.5, -z], [11.5, -z], [34, -z], [-x, 22], [x, 22], [-x, -62], [x, -62]];
  return low ? all.slice(0, 6) : all;
}
