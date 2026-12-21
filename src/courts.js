// The court and the four Grand Slam venues. Pure data and geometry, no three.js.
//
// Coordinates: metres, y up, the centre of the net is the origin. The court runs along z (baselines at z = +-11.885) and across x
// (singles sidelines at x = +-4.115). A camera behind the +z baseline looks along -z and sees +x on its right.
// Names are generic on purpose: real cities, invented tournament and arena names, no real brands or logos.

export const COURT = {
  halfL: 11.885,        // half the length: net to baseline (23.77 m in all)
  halfW: 4.115,         // half the singles width (8.23 m)
  halfWD: 5.485,        // half the doubles width (10.97 m): the net posts stand here
  serviceZ: 6.40,       // net to service line
  netH: 0.914,          // net height at the centre strap
  postH: 1.07,          // net height at the posts
  ball: 0.0335,         // ball radius
  runX: 7.0, runZ: 7.0, // clear run-off to the back and side boards
};
export const BALL_R = COURT.ball;
export const NET_HALF = 6.4;        // the net posts stand 0.914 m outside the doubles sidelines

/** Net top height at lateral position x (a shallow sag toward the centre strap). */
export function netHeight(x) {
  const u = Math.min(1, Math.abs(x) / NET_HALF);
  return COURT.netH + (COURT.postH - COURT.netH) * u * u;
}

/** Surfaces. e: how much of the vertical speed survives a bounce; mu: grip (friction) at the bounce; traction: how well a player can change direction; chalk: puff colour on a line. */
export const SURFACES = {
  hard:  { id: 'hard',  name: 'Hard court', e: 0.76, mu: 0.52, traction: 1.0,  pace: 7, speedWord: 'Medium-fast', puff: 0xd8dde8 },
  clay:  { id: 'clay',  name: 'Clay',       e: 0.74, mu: 0.80, traction: 0.82, pace: 3, speedWord: 'Slow, high bounce', puff: 0xd9895a },
  grass: { id: 'grass', name: 'Grass',      e: 0.66, mu: 0.30, traction: 0.9,  pace: 9, speedWord: 'Fast, low skid', puff: 0xcfe0b0 },
};

export const TIMES = ['day', 'dusk', 'night'];
export const WEATHERS = ['clear', 'overcast', 'rain'];
export const TIME_LABEL = { day: 'Day session', dusk: 'Twilight', night: 'Night session' };
export const WEATHER_LABEL = { clear: 'Clear', overcast: 'Overcast', rain: 'Rain' };

/**
 * The four slams. `look` holds the painted colours; `skyline` names the city backdrop in view.js; `stands` shapes the bowl;
 * `climate` is how likely each weather is (the "auto" choice draws from it with the match seed).
 */
export const VENUES = [
  {
    id: 'melbourne', tournament: 'Melbourne Open', short: 'MEL', venue: 'Yarra Park Arena', city: 'Melbourne', country: 'Australia', cc: 'AUS',
    month: 'January', surface: 'hard', time: 'night', roof: true, capacity: 1.0, climate: { clear: 0.7, overcast: 0.2, rain: 0.1 },
    tagline: 'Summer under the lights', skyline: 'melbourne',
    look: { court: 0x2f74c0, surround: 0x1b4f8f, lines: 0xffffff, wall: 0x143a6a, board: 0x0f2c52, boardText: 0xe9f2ff, seat: 0x2a7fb8, seat2: 0x1f5f94, stand: 0x2d3a4e, trim: 0x59b8ff, net: 0x101820 },
    whites: false,
  },
  {
    id: 'paris', tournament: 'Paris Open', short: 'PAR', venue: 'Stade du Bois', city: 'Paris', country: 'France', cc: 'FRA',
    month: 'June', surface: 'clay', time: 'day', roof: false, capacity: 0.85, climate: { clear: 0.55, overcast: 0.35, rain: 0.1 },
    tagline: 'The red clay of the Bois', skyline: 'paris',
    look: { court: 0xc4592f, surround: 0xb34d26, lines: 0xf7f2e8, wall: 0x1e4a34, board: 0x1b4632, boardText: 0xf4efe0, seat: 0x3d6a52, seat2: 0xc9c2ae, stand: 0x8a8c7e, trim: 0xe2b34a, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'london', tournament: 'London Championships', short: 'LON', venue: 'Southfields Centre Court', city: 'London', country: 'United Kingdom', cc: 'GBR',
    month: 'July', surface: 'grass', time: 'day', roof: true, capacity: 0.8, climate: { clear: 0.45, overcast: 0.4, rain: 0.15 },
    tagline: 'Whites on the lawn', skyline: 'london',
    look: { court: 0x4f8f3e, surround: 0x3a7432, lines: 0xffffff, wall: 0x1f3d2a, board: 0x1f3a2c, boardText: 0xf1ecf8, seat: 0x244f3a, seat2: 0x2f6048, stand: 0x4c4a56, trim: 0x8e5ec8, net: 0x101010 },
    whites: true,
  },
  {
    id: 'newyork', tournament: 'New York Open', short: 'NYC', venue: 'Meadows Stadium', city: 'New York', country: 'United States', cc: 'USA',
    month: 'September', surface: 'hard', time: 'night', roof: true, capacity: 1.15, climate: { clear: 0.65, overcast: 0.2, rain: 0.15 },
    tagline: 'Night session in the big bowl', skyline: 'newyork',
    look: { court: 0x2a5aa6, surround: 0x3f7f56, lines: 0xffffff, wall: 0x14305a, board: 0x0f2548, boardText: 0xffe9a8, seat: 0x3a5ea0, seat2: 0x2a4a86, stand: 0x2c3442, trim: 0xffc94a, net: 0x0a0e18 },
    whites: false,
  },
];
export const venueById = (id) => VENUES.find((v) => v.id === id) || VENUES[0];
export const surfaceOf = (venue) => SURFACES[venue.surface];

/** The round names, final first (a seeded draw picks how far into the draw this match is). */
export const ROUNDS = ['Final', 'Semi-final', 'Quarter-final', 'Fourth round', 'Third round', 'Second round', 'First round'];

/** Problems with a venue entry (an empty list means it is fine). Used by the tests. */
export function validateVenue(v) {
  const errs = [], need = (c, m) => { if (!c) errs.push(`${v.id}: ${m}`); };
  need(v.id && v.tournament && v.venue && v.city, 'names');
  need(SURFACES[v.surface], 'surface');
  need(TIMES.includes(v.time), 'time');
  need(v.look && ['court', 'surround', 'lines', 'wall', 'board', 'seat', 'stand'].every((k) => Number.isInteger(v.look[k])), 'look');
  need(v.climate && Math.abs(Object.values(v.climate).reduce((a, b) => a + b, 0) - 1) < 1e-6, 'climate sums to 1');
  need(v.capacity > 0.4 && v.capacity < 1.5, 'capacity');
  need(['melbourne', 'paris', 'london', 'newyork'].includes(v.skyline), 'skyline');
  return errs;
}

/** Weather for a venue: the seeded draw from its climate. `rnd` is a 0..1 function. */
export function weatherFor(venue, rnd) {
  let r = rnd(), acc = 0;
  for (const w of WEATHERS) { acc += venue.climate[w] || 0; if (r < acc) return w; }
  return 'clear';
}
