// Slice 3.7: the venue list (four slams plus the events), the picker's map and filters, and what is kept apart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VENUES, EVENTS, ALL_VENUES, SKYLINES, venueById, validateVenue, isSlam, matchesFilter, SURFACE_FILTERS, weatherFor, TIMES, WEATHERS } from '../src/courts.js';
import { roofShutFor, lookFor } from '../src/look.js';
import { OUTLINES, REGIONS, regionOf, mapView, pinAt, mapSvg, ASPECT } from '../src/venuemap.js';
import { venueSceneSvg, backdropWords } from '../src/menuscreens.js';
import { dailyGame, gameFromLink, linkFor } from '../src/shareplay.js';

test('the four slams stay the tour; the events are extra, with their own skylines', () => {
  assert.equal(VENUES.length, 4); assert.ok(EVENTS.length === 16); assert.equal(ALL_VENUES.length, VENUES.length + EVENTS.length);
  assert.equal(new Set(ALL_VENUES.map((v) => v.id)).size, ALL_VENUES.length, 'unique ids');
  assert.equal(new Set(ALL_VENUES.map((v) => v.skyline)).size, ALL_VENUES.length, 'each venue has its own backdrop');
  for (const v of ALL_VENUES) assert.deepEqual(validateVenue(v), [], v.id);
  for (const v of EVENTS) { assert.ok(!isSlam(v)); assert.equal(venueById(v.id), v); }
  for (const v of VENUES) assert.ok(isSlam(v));
  assert.ok(SKYLINES.every((s) => ALL_VENUES.some((v) => v.skyline === s)));
});

test('generic names: no real tournament names or brands in the new venues', () => {
  const real = /roland|wimbledon|us open|australian open|indian wells|bnp|rolex|masters 1000|laver|arthur ashe|louis armstrong|garros|atp|wta/i;
  for (const v of ALL_VENUES) for (const k of ['tournament', 'venue', 'tagline']) assert.ok(!real.test(v[k]), `${v.id} ${k}: ${v[k]}`);
});

test('the events cover hard, clay, grass and an indoor venue, in different parts of the world', () => {
  assert.deepEqual([...new Set(ALL_VENUES.map((v) => v.surface))].sort(), ['clay', 'grass', 'hard']);
  assert.ok(EVENTS.some((v) => v.indoor)); assert.ok(new Set(ALL_VENUES.map(regionOf)).size === 5);
  assert.deepEqual(['hard', 'clay', 'grass'].map((s) => ALL_VENUES.filter((v) => v.surface === s).length), [8, 6, 6], 'the mix Sego chose');
  for (const f of SURFACE_FILTERS) assert.ok(ALL_VENUES.some((v) => matchesFilter(v, f)), f);
});

test('an indoor venue: roof always shut, clear weather, no rain; an open one only shuts in rain', () => {
  const tokyo = EVENTS.find((v) => v.indoor), open = ALL_VENUES.find((v) => v.roof && !v.indoor);
  for (const w of WEATHERS) { assert.ok(roofShutFor(tokyo, w)); assert.equal(lookFor('day', w, true).rain, 0); }
  assert.ok(!roofShutFor(open, 'clear') && roofShutFor(open, 'rain'));
  assert.ok(!roofShutFor(EVENTS.find((v) => !v.roof), 'rain'));
  for (let i = 0; i < 20; i++) assert.equal(weatherFor(tokyo, () => i / 20), 'clear');
  for (const v of ALL_VENUES) assert.ok(TIMES.includes(v.time));
});

test('the tour and the daily match keep the four slams (existing seeds do not shift)', () => {
  for (let d = 1; d <= 28; d++) assert.ok(VENUES.some((v) => v.id === dailyGame(`2026-12-${String(d).padStart(2, '0')}`, '0.7.0').venue), 'daily venue is a slam');
});

test('a shared link to a new venue round-trips; an unknown venue is dropped', () => {
  const l = linkFor({ seed: 123, build: '0.7.0', you: 'ferrer', opp: 'holloway', venue: 'tokyo', format: 'set' });
  assert.equal(gameFromLink(l).venue, 'tokyo');
  assert.equal(gameFromLink(linkFor({ seed: 1, build: 'x', venue: 'atlantis' })).venue, null);
});

test('a renamed venue: old ids in links, URLs and saved settings still find it', () => {
  assert.equal(venueById('halle').id, 'leipzig');
  assert.equal(gameFromLink(linkFor({ seed: 7, build: '0.11.0', venue: 'halle' })).venue, 'leipzig');
  assert.ok(!ALL_VENUES.some((v) => v.id === 'halle'));
});

test('the map: every venue has a pin in the world view and in its own region view, regions zoom in, pins are apart', () => {
  for (const aspect of [ASPECT, 1.7]) { const world = mapView('world', ALL_VENUES, aspect); for (const v of ALL_VENUES) { const p = pinAt(v, world); assert.ok(p, v.id); assert.ok(p.left >= 0 && p.left <= 100 && p.top >= 0 && p.top <= 100, v.id); } }
  const world = mapView('world', ALL_VENUES);
  for (const aspect of [ASPECT, 1.7]) for (const [id] of REGIONS.slice(1)) {
    const view = mapView(id, ALL_VENUES, aspect); assert.ok(Math.abs(view.w / view.h - aspect) < 1e-6, id); assert.ok(view.w < 300, `${id} is a zoom`);
    const here = ALL_VENUES.filter((v) => regionOf(v) === id); assert.ok(here.length >= 1, id);
    const pins = here.map((v) => pinAt(v, view)); pins.forEach((p, i) => assert.ok(p, `${here[i].id} in ${id}`));
    for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) assert.ok(Math.hypot((pins[i].left - pins[j].left) * aspect, pins[i].top - pins[j].top) > 8, `${here[i].id} and ${here[j].id} clear of each other in ${id}`);
  }
  assert.equal(pinAt({ lon: 170, lat: 0 }, mapView('europe', ALL_VENUES)), null);
  assert.ok(Object.keys(OUTLINES).length >= 6); assert.match(mapSvg(world), /^<svg viewBox="-135/); assert.ok(!/NaN|undefined/.test(mapSvg(world)));
});

test('venue cards paint what is behind each venue; an indoor card gets a roof', () => {
  const svgs = ALL_VENUES.map((v) => venueSceneSvg(v));
  assert.equal(new Set(svgs).size, svgs.length);
  for (const v of ALL_VENUES) for (const t of TIMES) assert.ok(!/NaN|undefined/.test(venueSceneSvg(v, t)), `${v.id} ${t}`);
  assert.ok(venueSceneSvg(EVENTS.find((v) => v.indoor)).includes('#10141f')); assert.ok(!venueSceneSvg(VENUES[0]).includes('#10141f'));
  for (const v of ALL_VENUES) assert.match(backdropWords(v), /^[A-Z]/);
});
