// The venue picker's world map (slice 3.7), pure: continent outlines from the engine's worldmap (hand-simplified, for looks), the region views
// (World, North America, South America, Europe, Asia, Oceania: a region zooms to its own venues so pins that sit close together stay tappable) and pin positions.
// Points are [lon, lat]; the map is drawn with x = lon and y = -lat, so a view is a plain viewBox.
import { CONTINENTS } from '@prime-time/engine/menu/worldmap.js';

/** A few islands the engine's table does not have (Britain, Japan, New Zealand), as rough as the rest. */
const ISLANDS = {
  britain: [[-5.7, 50.1], [1.4, 51.2], [1.7, 52.7], [0.2, 53.5], [-1.6, 55], [-2.5, 56.5], [-1.8, 57.6], [-3, 58.6], [-5, 58.6], [-6, 56.5], [-5, 55], [-3, 53.4], [-4.6, 53.3], [-4.2, 52.3], [-5.2, 51.8], [-3.2, 51.4], [-4.5, 51.1]],
  ireland: [[-10, 51.8], [-6, 52.2], [-6, 53.5], [-5.5, 54.5], [-6.2, 55.2], [-8, 55.2], [-10, 54], [-10, 53]],
  japan: [[130.2, 31.2], [131.8, 33.8], [135, 34.6], [136.8, 34.4], [140.2, 35.2], [141, 38.4], [141.8, 41], [140.2, 40.8], [139.6, 38], [137, 36.8], [135.5, 35.6], [132.5, 35.3], [130.9, 33.9]],
  hokkaido: [[140, 41.6], [141.6, 42.6], [145.4, 43.2], [144, 44.4], [141.8, 45.4], [140.2, 43.2]],
  nz: [[172.7, -34.4], [175.5, -37], [178.5, -37.7], [176.8, -40.5], [174.7, -41.2], [173.9, -39.2], [174.6, -37.5], [172.7, -40.5], [174.3, -41.7], [171, -44.5], [168, -46.6], [166.5, -46], [168, -44], [171.5, -41.8]],
  tasmania: [[144.7, -40.7], [148.3, -40.9], [147.9, -43.2], [146, -43.5]],
};
export const OUTLINES = { ...CONTINENTS, ...ISLANDS };

export const REGIONS = [['world', 'World'], ['namerica', 'N. America'], ['samerica', 'S. America'], ['europe', 'Europe'], ['asia', 'Asia'], ['oceania', 'Oceania']];
export const regionOf = (v) => (v.lon < -30 ? (v.lat < 12 ? 'samerica' : 'namerica') : v.lon < 45 ? 'europe' : v.lat < 0 ? 'oceania' : 'asia');
export const ASPECT = 3;                 // the wide map (laptop); a phone's is nearer square so the pins stay tappable: pass its aspect to `mapView`

/** The visible box `{ x, y, w, h }` (lon, -lat) of a region: the world, or the bounding box of its venues with room round them, at the map's shape. */
export function mapView(region, venues, aspect = ASPECT) {
  if (region === 'world' || !region) { const h = 316 / aspect; return { x: -135, y: -9 - h / 2, w: 316, h }; }   // the venues run from 56 N to 38 S: centred on 9 N
  const vs = venues.filter((v) => regionOf(v) === region); if (!vs.length) return mapView('world', venues, aspect);
  const lo = (f) => Math.min(...vs.map(f)), hi = (f) => Math.max(...vs.map(f)), cx = (lo((v) => v.lon) + hi((v) => v.lon)) / 2, cy = (lo((v) => -v.lat) + hi((v) => -v.lat)) / 2;
  let w = Math.max(hi((v) => v.lon) - lo((v) => v.lon), (hi((v) => -v.lat) - lo((v) => -v.lat)) * aspect) * 1.5, h = w / aspect;
  if (w < 40) { w = 40; h = w / aspect; }
  return { x: cx - w / 2, y: cy - h / 2, w, h };
}

/** Where a venue's pin sits in a view, as percentages of the map box (null when it is outside). */
export function pinAt(v, view) {
  const left = (v.lon - view.x) / view.w * 100, top = (-v.lat - view.y) / view.h * 100;
  return left < -1 || left > 101 || top < -1 || top > 101 ? null : { left: +left.toFixed(2), top: +top.toFixed(2) };
}

/** The map's picture: the land in one SVG string, in the given view, filling a box of the map's shape. */
export function mapSvg(view) {
  const path = (ring) => 'M' + ring.map(([lo, la]) => `${lo},${-la}`).join('L') + 'Z';
  const d = Object.values(OUTLINES).map(path).join('');
  const grid = []; for (let lo = -180; lo <= 180; lo += 30) grid.push(`M${lo},-90L${lo},90`); for (let la = -60; la <= 75; la += 30) grid.push(`M-180,${-la}L180,${-la}`);
  return `<svg viewBox="${view.x.toFixed(2)} ${view.y.toFixed(2)} ${view.w.toFixed(2)} ${view.h.toFixed(2)}" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="-180" y="-90" width="360" height="180" fill="#0b1c33"/><path d="${grid.join('')}" fill="none" stroke="#ffffff" stroke-opacity="0.07" stroke-width="1" vector-effect="non-scaling-stroke"/><path d="${d}" fill="#27405f" stroke="#4a6a90" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}
