import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { Stage, JUDGES, KIDS } = await import('../src/stage.js');
const { Director, SHOTS, chooseShot, humanEnd, vfovFor } = await import('../src/director.js');
const { Match } = await import('../src/game.js');
const { ALL_VENUES: VENUES } = await import('../src/courts.js');
const { PLAYERS } = await import('../src/roster.js');
const { buildArena } = await import('../src/view.js');
const { Broadcast } = await import('../src/broadcast.js');

const mk = (venue, human = 0) => new Match({ venue, players: [PLAYERS[0], PLAYERS[1]], format: 'quick', difficulty: 'pro', human, firstServer: 0 });

test('every shot gives finite numbers for every phase, both ends and every venue', () => {
  const m = mk(VENUES[0], -1); m.begin();
  const ctxFor = (flip) => ({ ball: { x: 1.2, y: 1, z: -6 }, flip, srv: flip, m, pl: m.pl });
  for (const name of Object.keys(SHOTS)) for (const flip of [1, -1]) for (const t of [0, 1.5, 6]) {
    const s = SHOTS[name](ctxFor(flip), t, { at: [1, 2] });
    for (const v of [...s.pos, ...s.look, s.hfov]) assert.ok(Number.isFinite(v), `${name} ${flip} ${t}`);
    assert.ok(s.hfov > 5 && s.hfov < 90, `${name} fov`);
  }
});

test('the director mirrors the camera when the players swap ends and keeps the lens sane', () => {
  const m = mk(VENUES[1], 0); m.begin(); const d = new Director(); d.cut('tv');
  d.update(0.016, { ball: { x: 0, y: 1, z: 0 }, flip: 1, srv: 1, m, pl: m.pl }); const z1 = d.pos.z;
  d.cut('tv'); d.update(0.016, { ball: { x: 0, y: 1, z: 0 }, flip: -1, srv: -1, m, pl: m.pl });
  assert.ok(Math.abs(d.pos.z + z1) < 1e-6, 'mirrored behind the other baseline');
  m.swapEnds(); assert.equal(humanEnd(m), -1);
  assert.ok(vfovFor(30, 16 / 9) < vfovFor(30, 1) && vfovFor(30, 16 / 9) > 5);
  for (const phase of ['ready', 'toss', 'flight', 'result', 'between']) { m.phase = phase; chooseShot(d, m, { camera: 'broadcast' }); chooseShot(d, m, { camera: 'gameplay' }); }
});

test('the stage places players, officials and the ball for every venue and a changeover', () => {
  for (const v of VENUES) {
    const scene = new THREE.Scene(), m = mk(v, 0), arena = buildArena(v, { tier: 'low', time: 'day', weather: 'clear', aId: PLAYERS[0].id, bId: PLAYERS[1].id, seed: 2 });
    const stage = new Stage(scene, v); stage.dressAll(m); m.begin();
    assert.equal(stage.judges.length, JUDGES.length); assert.equal(stage.kids.length, KIDS.length);
    for (let i = 0; i < 120 * 14; i++) { m.step(); for (const e of m.drain()) stage.onEvent(e, m, arena); if (i % 4 === 0) stage.update(m, 1 / 30, arena); if (m.phase === 'between') break; }
    for (let i = 0; i < 90; i++) stage.update(m, 1 / 30, arena);
    scene.traverse((o) => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(o.position[k]), `${v.id} position`); });
    arena.dispose();
  }
});

test('at a break nobody walks', () => {
  const v = VENUES[0], scene = new THREE.Scene(), m = mk(v, -1), arena = buildArena(v, { tier: 'low', time: 'day', weather: 'clear', aId: PLAYERS[0].id, bId: PLAYERS[1].id, seed: 2 });
  const stage = new Stage(scene, v); stage.dressAll(m); m.begin(); stage.update(m, 1 / 30, arena);
  const where = () => stage.players.slice(0, 2).map((f) => [f.root.position.x, f.root.position.z]);
  m.phase = 'between'; const before = where();
  for (let i = 0; i < 90; i++) stage.update(m, 1 / 30, arena);
  assert.deepEqual(where(), before);
  arena.dispose();
});

test('the broadcast builds the score bug text from a match without a DOM', () => {
  const els = {}; const $ = (id) => (els[id] ||= { innerHTML: '', textContent: '', classList: { add() {}, remove() {}, toggle() {} }, style: {}, className: '' });
  const bc = new Broadcast($), m = mk(VENUES[2], 0); m.begin();
  bc.bug(m, { short: 'LON', round: 'Final' });
  assert.match(els.bug.innerHTML, /FER/); assert.match(els.bug.innerHTML, /HOL/); assert.match(els.wp.innerHTML, /%/);
  assert.match(bc.statCard(m, 'x'), /Aces/);
});

test('after a fault or a point the receiver does not hold a half backswing', () => {
  const v = VENUES[0], scene = new THREE.Scene(), m = mk(v, -1), arena = buildArena(v, { tier: 'low', time: 'day', weather: 'clear', aId: PLAYERS[0].id, bId: PLAYERS[1].id, seed: 2 });
  const stage = new Stage(scene, v); stage.dressAll(m); m.begin();
  for (let i = 0; i < 120 * 30 && m.phase !== 'flight'; i++) { m.step(); for (const e of m.drain()) stage.onEvent(e, m, arena); }
  assert.equal(m.phase, 'flight');
  const r = m.pl.findIndex((p) => p.team !== m.pl[m.server].team);
  m.pl[r].anim = { mode: 'fh', p: 0.13, side: 'fh', kind: '' }; m.pl[r].swing = null; stage.update(m, 1 / 60, arena);
  assert.equal(stage.players[r].lastMode, 'stroke'); // a ball is coming: the prep pose shows
  m.phase = 'result'; stage.update(m, 1 / 60, arena);
  assert.equal(stage.players[r].lastMode, 'ready'); // the point is over: it does not
  arena.dispose();
});

test('every shot the game asks for by name exists', async () => {
  const { readFileSync, readdirSync } = await import('node:fs');
  const dir = new URL('../src/', import.meta.url), names = new Set();
  for (const f of readdirSync(dir)) {
    const src = readFileSync(new URL(f, dir), 'utf8');
    for (const line of src.split('\n')) {
      if (!/director\.cut\(|d\.cut\(|want\(|const want =|shotFor|serveShot|playShot/.test(line)) continue;
      for (const [, n] of line.matchAll(/(?:cut\(|want\(|\? |: |return )'([A-Za-z]+)'/g)) if (!['full', 'off', 'short', 'over', 'game'].includes(n)) names.add(n);
    }
  }
  assert.ok(names.has('broadcast') && names.has('replaySide') && names.has('challengeCam'), [...names].join());
  for (const n of names) assert.ok(SHOTS[n], 'no shot ' + n);
});

test('a replay moves the players: the recorded frame brings back every bone, and the skirt is hung on it again', async () => {
  const { collectNodes, frameSize, capture, apply } = await import('@prime-time/engine/camera/replayrig.js');
  const m = new Match({ venue: VENUES[0], players: [PLAYERS.find((p) => p.id === 'vasquez'), PLAYERS.find((p) => p.id === 'thornton')], format: 'quick', difficulty: 'pro', human: -1, humans: [], firstServer: 0 }), scene = new THREE.Scene(), stage = new Stage(scene, VENUES[0], 'standard');
  stage.dressAll(m); m.begin(); const run = (n) => { for (let i = 0; i < n; i++) { m.step(); m.step(); m.drain(); stage.update(m, 1 / 60, null); } };
  run(30); const nodes = collectNodes(stage.roots), slot = new Float32Array(frameSize(nodes)); capture(nodes, slot);
  const hands = () => { scene.updateMatrixWorld(true); return stage.players.slice(0, 2).map((f) => new THREE.Vector3().setFromMatrixPosition(f.rig.bones[3].matrixWorld)); }, was = hands();
  run(400); assert.ok(hands().some((h, i) => h.distanceTo(was[i]) > 0.3), 'they moved on');
  apply(nodes, slot); stage.redrape(); hands().forEach((h, i) => assert.ok(h.distanceTo(was[i]) < 1e-3));
  for (const f of stage.players.slice(0, 2)) assert.ok([...f.skirt.geometry.attributes.position.array].every(Number.isFinite));
});
