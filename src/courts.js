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
  grass: { id: 'grass', name: 'Grass',      e: 0.66, mu: 0.38, traction: 0.9,  pace: 9, speedWord: 'Fast, low skid', puff: 0xcfe0b0 },
};

export const TIMES = ['day', 'dusk', 'night'];
export const WEATHERS = ['clear', 'overcast', 'rain'];
export const TIME_LABEL = { day: 'Day session', dusk: 'Twilight', night: 'Night session' };
export const WEATHER_LABEL = { clear: 'Clear', overcast: 'Overcast', rain: 'Rain' };

/**
 * The four slams. `look` holds the painted colours; `skyline` names the city backdrop in view.js; `stands` shapes the bowl;
 * `signature` is the one thing a slam does that no other venue does (view only);
 * `climate` is how likely each weather is (the "auto" choice draws from it with the match seed).
 */
export const VENUES = [
  {
    id: 'melbourne', lon: 144.96, lat: -37.81, backdrop: ['city', 'water', 'hills'], tournament: 'Melbourne Open', short: 'MEL', venue: 'Yarra Park Arena', city: 'Melbourne', country: 'Australia', cc: 'AUS',
    month: 'January', surface: 'hard', time: 'night', roof: true, capacity: 1.0, climate: { clear: 0.7, overcast: 0.2, rain: 0.1 },
    tagline: 'Summer under the lights', skyline: 'melbourne', signature: 'evening',
    look: { court: 0x2f74c0, surround: 0x1b4f8f, lines: 0xffffff, wall: 0x143a6a, board: 0x0f2c52, boardText: 0xe9f2ff, seat: 0x2a7fb8, seat2: 0x1f5f94, stand: 0x2d3a4e, trim: 0x59b8ff, net: 0x101820 },
    whites: false,
  },
  {
    id: 'paris', lon: 2.35, lat: 48.86, backdrop: ['city', 'tower', 'hills'], tournament: 'Paris Open', short: 'PAR', venue: 'Stade du Bois', city: 'Paris', country: 'France', cc: 'FRA',
    month: 'June', surface: 'clay', time: 'day', roof: false, capacity: 0.85, climate: { clear: 0.55, overcast: 0.35, rain: 0.1 },
    tagline: 'The red clay of the Bois', skyline: 'paris', signature: 'clay-dust',
    look: { court: 0xc4592f, surround: 0xb34d26, lines: 0xf7f2e8, wall: 0x1e4a34, board: 0x1b4632, boardText: 0xf4efe0, seat: 0x3d6a52, seat2: 0xc9c2ae, stand: 0x8a8c7e, trim: 0xe2b34a, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'london', lon: -0.13, lat: 51.51, backdrop: ['city', 'water', 'park'], tournament: 'London Championships', short: 'LON', venue: 'Southfields Centre Court', city: 'London', country: 'United Kingdom', cc: 'GBR',
    month: 'July', surface: 'grass', time: 'day', roof: true, capacity: 0.8, climate: { clear: 0.45, overcast: 0.4, rain: 0.15 },
    tagline: 'Whites on the lawn', skyline: 'london', signature: 'roof',
    look: { court: 0x4f8f3e, surround: 0x3a7432, lines: 0xffffff, wall: 0x1f3d2a, board: 0x1f3a2c, boardText: 0xf1ecf8, seat: 0x244f3a, seat2: 0x2f6048, stand: 0x4c4a56, trim: 0x8e5ec8, net: 0x101010 },
    whites: true,
  },
  {
    id: 'newyork', lon: -74.0, lat: 40.71, backdrop: ['city', 'water', 'bridge'], tournament: 'New York Open', short: 'NYC', venue: 'Meadows Stadium', city: 'New York', country: 'United States', cc: 'USA',
    month: 'September', surface: 'hard', time: 'night', roof: true, capacity: 1.15, climate: { clear: 0.65, overcast: 0.2, rain: 0.15 },
    tagline: 'Night session in the big bowl', skyline: 'newyork', signature: 'floodlights',
    look: { court: 0x2a5aa6, surround: 0x3f7f56, lines: 0xffffff, wall: 0x14305a, board: 0x0f2548, boardText: 0xffe9a8, seat: 0x3a5ea0, seat2: 0x2a4a86, stand: 0x2c3442, trim: 0xffc94a, net: 0x0a0e18 },
    whites: false,
  },
];

/**
 * The other stops of the tour (slice 3.7): ATP-style events on generic names (real cities, invented tournaments and arenas, no logos).
 * They are not in `VENUES`, so the Grand Slam tour (which indexes it) and the daily match keep their four. `indoor` means the roof is always shut and the weather stays outside.
 */
export const EVENTS = [
  {
    id: 'palmsprings', lon: -116.54, lat: 33.83, backdrop: ['desert', 'mountains', 'palms'], tournament: 'Desert Valley Masters', short: 'PSP', venue: 'Sunrise Valley Stadium', city: 'Palm Springs', country: 'United States', cc: 'USA',
    month: 'March', surface: 'hard', time: 'day', roof: false, capacity: 0.9, climate: { clear: 0.86, overcast: 0.12, rain: 0.02 },
    tagline: 'Snow on the peaks, palms on the lawn', skyline: 'palmsprings',
    look: { court: 0x3a86b8, surround: 0x4f9aa8, lines: 0xffffff, wall: 0x7a4a2e, board: 0x5a3320, boardText: 0xfbe9d0, seat: 0xd2a15e, seat2: 0xb87a3c, stand: 0xcdb89a, trim: 0xe8873a, net: 0x1a1a1a },
    whites: false,
  },
  {
    id: 'montecarlo', lon: 7.42, lat: 43.74, backdrop: ['sea', 'hills', 'yachts'], tournament: 'Riviera Open', short: 'MON', venue: 'Corniche Country Club', city: 'Monte Carlo', country: 'Monaco', cc: 'MON',
    month: 'April', surface: 'clay', time: 'day', roof: false, capacity: 0.7, climate: { clear: 0.6, overcast: 0.3, rain: 0.1 },
    tagline: 'Red clay above the harbour', skyline: 'montecarlo',
    look: { court: 0xb8512a, surround: 0xa8472a, lines: 0xf7f2e8, wall: 0x1f3b5c, board: 0x16324f, boardText: 0xf6efdc, seat: 0x2f5d86, seat2: 0xe8e2d0, stand: 0xd9d0bc, trim: 0xe2c36a, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'tokyo', lon: 139.69, lat: 35.69, backdrop: ['city', 'tower', 'bay'], tournament: 'Capital Indoor Cup', short: 'TYO', venue: 'Bayside Dome', city: 'Tokyo', country: 'Japan', cc: 'JPN',
    month: 'October', surface: 'hard', time: 'night', roof: true, indoor: true, capacity: 0.95, climate: { clear: 1, overcast: 0, rain: 0 },
    tagline: 'Indoors, under the lights', skyline: 'tokyo',
    look: { court: 0x2f6b5e, surround: 0x1f4a40, lines: 0xffffff, wall: 0x1a1f2a, board: 0x10151f, boardText: 0xffd9e0, seat: 0xb23a5a, seat2: 0x7a2840, stand: 0x2a2e3a, trim: 0xff6a8a, net: 0x0a0a10 },
    whites: false,
  },
  {
    id: 'leipzig', lon: 12.37, lat: 51.34, backdrop: ['park', 'town', 'water'], tournament: 'Saxony Grass Open', short: 'LEI', venue: 'Parkland Tennis Garden', city: 'Leipzig', country: 'Germany', cc: 'DEU',
    month: 'June', surface: 'grass', time: 'day', roof: false, capacity: 0.6, climate: { clear: 0.5, overcast: 0.35, rain: 0.15 },
    tagline: 'Grass in the park',  skyline: 'leipzig',
    look: { court: 0x5a9a42, surround: 0x3f7a35, lines: 0xffffff, wall: 0x24402c, board: 0x20402e, boardText: 0xf7f3e0, seat: 0x2d5a3e, seat2: 0xd8d2bc, stand: 0x6a6a62, trim: 0xd8b84a, net: 0x101010 },
    whites: false,
  },
  {
    id: 'miami', lon: -80.19, lat: 25.76, backdrop: ['sea', 'city', 'palms'], tournament: 'Biscayne Open', short: 'MIA', venue: 'Palmetto Park Stadium', city: 'Miami', country: 'United States', cc: 'USA',
    month: 'March', surface: 'hard', time: 'day', roof: false, capacity: 0.9, climate: { clear: 0.65, overcast: 0.22, rain: 0.13 },
    tagline: 'Sea breeze and white towers', skyline: 'miami',
    look: { court: 0x3a6fc0, surround: 0x2f9a98, lines: 0xffffff, wall: 0x1c5a70, board: 0x164a5e, boardText: 0xf2fbff, seat: 0x2f9aa8, seat2: 0xf0906a, stand: 0xd8d4cc, trim: 0xff8a6a, net: 0x14181c },
    whites: false,
  },
  {
    id: 'madrid', lon: -3.7, lat: 40.42, backdrop: ['mountains', 'city', 'town'], tournament: 'Meseta Open', short: 'MAD', venue: 'Caja del Sol', city: 'Madrid', country: 'Spain', cc: 'ESP',
    month: 'May', surface: 'clay', time: 'day', roof: true, capacity: 0.95, climate: { clear: 0.7, overcast: 0.22, rain: 0.08 },
    tagline: 'Thin air on the plateau', skyline: 'madrid',
    look: { court: 0xc25a2a, surround: 0xa84a26, lines: 0xf7f2e8, wall: 0x3a2a44, board: 0x2e2038, boardText: 0xffe6c0, seat: 0xc0392b, seat2: 0xe8a63a, stand: 0x6e6a72, trim: 0xf2b23a, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'rome', lon: 12.5, lat: 41.9, backdrop: ['hills', 'domes', 'pines'], tournament: 'Seven Hills Open', short: 'ROM', venue: 'Campo dei Pini', city: 'Rome', country: 'Italy', cc: 'ITA',
    month: 'May', surface: 'clay', time: 'dusk', roof: false, capacity: 0.85, climate: { clear: 0.68, overcast: 0.24, rain: 0.08 },
    tagline: 'Umbrella pines at dusk', skyline: 'rome',
    look: { court: 0xbc5830, surround: 0xa64a2a, lines: 0xf7f2e8, wall: 0x24503c, board: 0x1c4432, boardText: 0xf4efe0, seat: 0xd8d0ba, seat2: 0x2f5a44, stand: 0xc8bca4, trim: 0xd8b060, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'dubai', lon: 55.3, lat: 25.2, backdrop: ['desert', 'spire', 'water', 'city'], tournament: 'Gulf Tennis Championships', short: 'DXB', venue: 'Creekside Stadium', city: 'Dubai', country: 'United Arab Emirates', cc: 'UAE',
    month: 'February', surface: 'hard', time: 'night', roof: false, capacity: 0.85, climate: { clear: 0.92, overcast: 0.07, rain: 0.01 },
    tagline: 'Night on the edge of the desert', skyline: 'dubai',
    look: { court: 0x2e5fa8, surround: 0x1d7a8a, lines: 0xffffff, wall: 0x2a2440, board: 0x1f1b32, boardText: 0xffe9b0, seat: 0x8a6a3a, seat2: 0xc9a45a, stand: 0x8a7a68, trim: 0xf0c45a, net: 0x0c0c14 },
    whites: false,
  },
  {
    id: 'shanghai', lon: 121.47, lat: 31.23, backdrop: ['city', 'water'], tournament: 'Huangpu Masters', short: 'SHA', venue: 'Magnolia Court', city: 'Shanghai', country: 'China', cc: 'CHN',
    month: 'October', surface: 'hard', time: 'night', roof: true, capacity: 1.0, climate: { clear: 0.6, overcast: 0.28, rain: 0.12 },
    tagline: 'The river lit up', skyline: 'shanghai',
    look: { court: 0x3550a8, surround: 0x4a2f78, lines: 0xffffff, wall: 0x221a3c, board: 0x1a1430, boardText: 0xf4ecff, seat: 0x6a3a8a, seat2: 0x9a4a9a, stand: 0x333040, trim: 0xe86ad8, net: 0x0a0a12 },
    whites: false,
  },
  {
    id: 'moscow', lon: 37.62, lat: 55.75, backdrop: ['city', 'onion', 'snow'], tournament: 'Winter Palace Cup', short: 'MOW', venue: 'Sparrow Hills Arena', city: 'Moscow', country: 'Russia', cc: 'RUS',
    month: 'October', surface: 'hard', time: 'night', roof: true, indoor: true, capacity: 0.9, climate: { clear: 1, overcast: 0, rain: 0 },
    tagline: 'Under the roof as the snow comes', skyline: 'moscow',
    look: { court: 0x2a6a9a, surround: 0x6a2430, lines: 0xffffff, wall: 0x1a1c28, board: 0x12141e, boardText: 0xf2f4ff, seat: 0x8a2a34, seat2: 0xd8d4cc, stand: 0x343844, trim: 0xd8b84a, net: 0x0a0a10 },
    whites: false,
  },
  {
    id: 'barcelona', lon: 2.17, lat: 41.39, backdrop: ['sea', 'hills', 'spires'], tournament: 'Catalan Open', short: 'BCN', venue: 'Tibidabo Club', city: 'Barcelona', country: 'Spain', cc: 'ESP',
    month: 'April', surface: 'clay', time: 'day', roof: false, capacity: 0.8, climate: { clear: 0.65, overcast: 0.25, rain: 0.1 },
    tagline: 'Clay between the hills and the sea', skyline: 'barcelona',
    look: { court: 0xc0602e, surround: 0xaa4e28, lines: 0xf7f2e8, wall: 0x17406a, board: 0x123456, boardText: 0xfff2d0, seat: 0x1f5a90, seat2: 0xe0b040, stand: 0xd2c4a8, trim: 0xe8b43a, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'buenosaires', lon: -58.38, lat: -34.6, backdrop: ['city', 'obelisk', 'park'], tournament: 'River Plate Open', short: 'BUE', venue: 'Parque Palermo', city: 'Buenos Aires', country: 'Argentina', cc: 'ARG',
    month: 'February', surface: 'clay', time: 'dusk', roof: false, capacity: 0.9, climate: { clear: 0.62, overcast: 0.24, rain: 0.14 },
    tagline: 'A loud crowd at dusk', skyline: 'buenosaires',
    look: { court: 0xb85628, surround: 0xa04822, lines: 0xf7f2e8, wall: 0x2a5a8a, board: 0x1e486e, boardText: 0xf4fbff, seat: 0x6aa8d8, seat2: 0xeef4fa, stand: 0x8a8c94, trim: 0x8ac8f0, net: 0xf0eee6 },
    whites: false,
  },
  {
    id: 'montreal', lon: -73.57, lat: 45.5, backdrop: ['hills', 'city', 'water'], tournament: 'Laurentian Open', short: 'MTL', venue: 'Mount Royal Stadium', city: 'Montreal', country: 'Canada', cc: 'CAN',
    month: 'August', surface: 'grass', time: 'day', roof: false, capacity: 0.85, climate: { clear: 0.55, overcast: 0.3, rain: 0.15 },
    tagline: 'Summer grass under the hill', skyline: 'montreal',
    look: { court: 0x4c9440, surround: 0x33702e, lines: 0xffffff, wall: 0x5a1f2a, board: 0x481822, boardText: 0xfbeee8, seat: 0x8a2a36, seat2: 0xe4ddd0, stand: 0x585c64, trim: 0xd84a4a, net: 0x101010 },
    whites: false,
  },
  {
    id: 'beijing', lon: 116.41, lat: 39.9, backdrop: ['mountains', 'roofs', 'city'], tournament: 'Northern Capital Open', short: 'PEK', venue: 'Jade Court', city: 'Beijing', country: 'China', cc: 'CHN',
    month: 'October', surface: 'grass', time: 'night', roof: true, capacity: 1.0, climate: { clear: 0.72, overcast: 0.2, rain: 0.08 },
    tagline: 'Jade and vermilion at night', skyline: 'beijing',
    look: { court: 0x3f8a52, surround: 0x2a6440, lines: 0xffffff, wall: 0x7a1f1a, board: 0x621712, boardText: 0xffe8b0, seat: 0x9a2a22, seat2: 0xd8a838, stand: 0x3a3238, trim: 0xe8b840, net: 0x0a0a0a },
    whites: false,
  },
  {
    id: 'belgrade', lon: 20.46, lat: 44.82, backdrop: ['fortress', 'water', 'town'], tournament: 'Danube Open', short: 'BEG', venue: 'Kalemegdan Courts', city: 'Belgrade', country: 'Serbia', cc: 'SRB',
    month: 'April', surface: 'grass', time: 'day', roof: false, capacity: 0.7, climate: { clear: 0.55, overcast: 0.3, rain: 0.15 },
    tagline: 'Grass where two rivers meet', skyline: 'belgrade',
    look: { court: 0x56983e, surround: 0x3b7834, lines: 0xffffff, wall: 0x1e3a5e, board: 0x182e4c, boardText: 0xf2f6ff, seat: 0x2a4a78, seat2: 0xb83a3a, stand: 0x8a887c, trim: 0xd8a840, net: 0x101010 },
    whites: false,
  },
  {
    id: 'rio', lon: -43.17, lat: -22.91, backdrop: ['peak', 'statue', 'bay'], tournament: 'Guanabara Open', short: 'RIO', venue: 'Jardim Atlantico', city: 'Rio de Janeiro', country: 'Brazil', cc: 'BRA',
    month: 'November', surface: 'grass', time: 'day', roof: false, capacity: 0.9, climate: { clear: 0.6, overcast: 0.22, rain: 0.18 },
    tagline: 'Grass between the peaks and the bay', skyline: 'rio',
    look: { court: 0x46963c, surround: 0x2e742e, lines: 0xffffff, wall: 0x14506a, board: 0x0e4058, boardText: 0xfff6c8, seat: 0x1f7a5a, seat2: 0xf0cc3a, stand: 0xc8c0ac, trim: 0xf4cc2a, net: 0x101010 },
    whites: false,
  },
];
/** Every venue the picker, Surprise me and shared links know: the four slams, then the events. */
export const ALL_VENUES = [...VENUES, ...EVENTS];
/** Ids a venue used to have: old share links, URLs and saved settings still find it. */
const RENAMED = { halle: 'leipzig' };
export const venueId = (id) => (Object.hasOwn(RENAMED, id) ? RENAMED[id] : id);
export const venueById = (id) => ALL_VENUES.find((v) => v.id === venueId(id)) || VENUES[0];
export const isSlam = (v) => VENUES.includes(v);
export const surfaceOf = (venue) => SURFACES[venue.surface];

/** The surface filter chips in the picker. */
export const SURFACE_FILTERS = ['all', 'hard', 'clay', 'grass', 'indoor'];
export const matchesFilter = (v, f) => f === 'all' || (f === 'indoor' ? !!v.indoor : v.surface === f);

/** The round names, final first (a seeded draw picks how far into the draw this match is). */
export const ROUNDS = ['Final', 'Semi-final', 'Quarter-final', 'Fourth round', 'Third round', 'Second round', 'First round'];

export const SKYLINES = ['melbourne', 'paris', 'london', 'newyork', 'palmsprings', 'montecarlo', 'tokyo', 'leipzig', 'miami', 'madrid', 'rome', 'dubai', 'shanghai', 'moscow', 'barcelona', 'buenosaires', 'montreal', 'beijing', 'belgrade', 'rio'];

/** Problems with a venue entry (an empty list means it is fine). Used by the tests. */
export function validateVenue(v) {
  const errs = [], need = (c, m) => { if (!c) errs.push(`${v.id}: ${m}`); };
  need(v.id && v.tournament && v.venue && v.city, 'names');
  need(SURFACES[v.surface], 'surface');
  need(TIMES.includes(v.time), 'time');
  need(v.look && ['court', 'surround', 'lines', 'wall', 'board', 'seat', 'stand'].every((k) => Number.isInteger(v.look[k])), 'look');
  need(v.climate && Math.abs(Object.values(v.climate).reduce((a, b) => a + b, 0) - 1) < 1e-6, 'climate sums to 1');
  need(v.capacity > 0.4 && v.capacity < 1.5, 'capacity');
  need(SKYLINES.includes(v.skyline), 'skyline');
  need(Array.isArray(v.backdrop) && v.backdrop.length >= 2, 'backdrop tags');
  need(Number.isFinite(v.lon) && Number.isFinite(v.lat) && Math.abs(v.lon) <= 180 && Math.abs(v.lat) <= 90, 'map position');
  need(!v.indoor || (v.roof && v.climate.clear === 1), 'indoor means a roof and clear weather');
  return errs;
}

/** Weather for a venue: the seeded draw from its climate. `rnd` is a 0..1 function. */
export function weatherFor(venue, rnd) {
  let r = rnd(), acc = 0;
  for (const w of WEATHERS) { acc += venue.climate[w] || 0; if (r < acc) return w; }
  return 'clear';
}
