// How a stadium looks at each hour and in each weather, as plain numbers (no three.js, so it can be tested). view.js and main.js read it.
export { TIME_LABEL, WEATHER_LABEL } from './courts.js';

const BASE = {
  day:   { top: 0x3f86d8, mid: 0x7db8f0, horizon: 0xcfe6f6, fog: 0xbcd8ee, hemiSky: 0xcfe4ff, hemiGround: 0x9a9478, hemi: 1.1, sun: 2.7, sunColor: 0xfff1d6, sunDir: [-45, 70, 40], flood: 0, stars: 0, lights: 0, glass: 0, body: 0xfff3c8, bodyR: 14, bodyAt: [-170, 150, -240], fogNear: 260, fogFar: 900, exposure: 1.28 },
  dusk:  { top: 0x27386e, mid: 0xc26a62, horizon: 0xf6a860, fog: 0xd89a78, hemiSky: 0xc0a0c8, hemiGround: 0x5a4a40, hemi: 0.9, sun: 2.1, sunColor: 0xff9c4e, sunDir: [90, 30, -50], flood: 1.0, stars: 0.25, lights: 0.7, glass: 0.55, body: 0xffd49a, bodyR: 22, bodyAt: [150, 34, -260], fogNear: 220, fogFar: 760, exposure: 1.08 },
  night: { top: 0x040812, mid: 0x0b1530, horizon: 0x1c2c4c, fog: 0x0e1a30, hemiSky: 0x9aaede, hemiGround: 0x2c3440, hemi: 0.95, sun: 1.7, sunColor: 0xeaf2ff, sunDir: [0, 120, 30], flood: 0, stars: 1, lights: 1, glass: 1, body: 0xeef2ff, bodyR: 8, bodyAt: [-190, 170, -250], fogNear: 220, fogFar: 700, exposure: 1.18 },
};
const mixc = (a, b, t) => { const f = (s) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t); return (f(16) << 16) | (f(8) << 8) | f(0); };
const grey = (c, amt, lum = 0) => { const l = Math.round(((c >> 16) & 255) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11 + lum); return mixc(c, (l << 16) | (l << 8) | l, amt); };

/** Light, sky and fog for a time of day and a weather. With a closed roof the weather stays outside: `roofShut` keeps the light flat and warm. */
export function lookFor(time = 'day', weather = 'clear', roofShut = false, indoor = false) {
  const b = BASE[time] || BASE.day, o = { ...b, sunDir: [...b.sunDir], rain: 0, cloud: 0.25, haze: 0, roofShut };
  if (weather === 'overcast') { o.top = grey(b.top, 0.75, 10); o.mid = grey(b.mid, 0.8, 10); o.horizon = grey(b.horizon, 0.7); o.fog = grey(b.fog, 0.7); o.sun *= 0.4; o.hemi *= 1.08; o.cloud = 0.95; o.bodyR = 0; o.fogNear *= 0.8; o.fogFar *= 0.75; o.stars *= 0.1; }
  else if (weather === 'rain') { o.top = grey(b.top, 0.85, -25); o.mid = grey(b.mid, 0.85, -20); o.horizon = grey(b.horizon, 0.8, -15); o.fog = grey(b.fog, 0.8, -15); o.sun *= time === 'night' ? 0.8 : 0.3; o.hemi *= 0.95; o.cloud = 1; o.rain = roofShut ? 0 : 1; o.bodyR = 0; o.fogNear *= 0.35; o.fogFar *= 0.42; o.stars = 0; o.exposure = 0.95; }
  if (roofShut) { o.sun = Math.max(o.sun * 0.35, 0.5); o.hemi = Math.max(o.hemi, 0.9); o.lights = Math.max(o.lights, 0.9); }
  if (indoor) { o.sun = 1.1; o.sunColor = 0xfff2dc; o.sunDir = [10, 90, 20]; o.hemi = 1.25; o.hemiSky = 0xe6ecff; o.hemiGround = 0x6a6e78; o.flood = 0; o.rain = 0; }   // a hall lit evenly from above, whatever the hour outside
  return o;
}

/** The hour for a match: the venue's usual hour, unless asked for another. */
export const timeFor = (venue, want) => (want && want !== 'auto' ? want : venue.time);
/** The roof closes when it rains at a venue that has one; an indoor venue keeps it shut. */
export const roofShutFor = (venue, weather) => !!venue.roof && (!!venue.indoor || weather === 'rain');
