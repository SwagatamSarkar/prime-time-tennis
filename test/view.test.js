import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { buildArena, tierGeom, tiersFor, STAND, BX, BZ } = await import('../src/view.js');
const THREE = await import('three');
const { buildFigure, dress, pose, uniform } = await import('../src/rigfigures.js');
const { ALL_VENUES: VENUES } = await import('../src/courts.js');
const { PLAYERS } = await import('../src/roster.js');

test('every venue builds in every weather and time with a crowd, a net and a skyline', () => {
  for (const v of VENUES) for (const [time, weather] of [[v.time, 'clear'], ['day', 'rain'], ['dusk', 'overcast']]) {
    const a = buildArena(v, { tier: 'low', time, weather, aId: 'moretti', bId: 'ferrer', homeId: null, seed: 3 });
    assert.ok(a.group.children.length > 8, `${v.id} children`); assert.ok(a.crowd.count > 200, `${v.id} crowd`);
    a.step(1000, { a: 0.2, b: -0.1, neutral: 0 }, -9, 0.016, null); a.fx.puff(0, 0, 0, {}); a.fx.mark(1, 2, 1, 0, v.surface);
    assert.equal(!!a.roof, !!v.roof); a.dispose();
  }
});

test('an indoor venue keeps its roof shut in every weather, with a drum wall; the sky life steps', () => {
  const tokyo = VENUES.find((v) => v.indoor), open = VENUES.find((v) => v.roof && !v.indoor);
  for (const weather of ['clear', 'rain']) { const a = buildArena(tokyo, { tier: 'low', time: 'day', weather, aId: 'moretti', bId: 'ferrer', seed: 3 }); assert.ok(a.look.roofShut, 'shut'); assert.equal(a.roof.state.to, 1); assert.equal(a.look.rain, 0); a.dispose(); }
  const a = buildArena(open, { tier: 'low', time: 'day', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 3 }); assert.equal(a.roof.state.to, 0); a.dispose();
});

test('the backdrops: each skyline builds on both tiers (the low tier is lighter) and its step moves the sky life', () => {
  for (const v of VENUES) {
    const lo = buildArena(v, { tier: 'low', time: 'dusk', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 5 }), hi = buildArena(v, { tier: 'standard', time: 'dusk', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 5 });
    const count = (a) => { let n = 0; a.group.traverse((o) => { if (o.isMesh || o.isInstancedMesh) n++; }); return n; };
    assert.ok(count(lo) <= count(hi), `${v.id} low is no heavier`); lo.step(5000, { a: 0, b: 0, neutral: 0 }, -9, 0.016, null); hi.dispose(); lo.dispose();
  }
});

test('stands clear the sponsor boards and each tier sits above the last', () => {
  assert.ok(STAND.A0 > BX && STAND.B0 > BZ);
  for (const v of VENUES) { const n = tiersFor(v); for (let k = 1; k < n; k++) assert.ok(tierGeom(k).y > tierGeom(k - 1).y1); }
});

test('figures pose every mode with finite rotations', () => {
  const sc = new THREE.Scene(); const f = buildFigure({ skin: 1 }, sc); dress(f, PLAYERS[0].look, { whites: false }); const w = buildFigure({ skin: 2, woman: true }, sc); dress(w, PLAYERS[8].look, { woman: true, whites: true });
  const modes = ['idle', 'ready', 'run', 'shuffle', 'walk', 'stroke', 'serve', 'smash', 'volley', 'celebrate', 'dejected', 'sit', 'sitTowel', 'point', 'crouch', 'stand', 'throw', 'bow', 'wave', 'trophy'];
  for (const fig of [f, w]) for (const m of modes) for (const p of [0, 0.3, 0.5, 0.8, 1.1]) for (const side of ['fh', 'bh']) {
    pose(fig, m, { p, v: 5, side, kind: 'topspin', t: 1 });
    sc.updateMatrixWorld(true); sc.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), `${m} ${p}`));
  }
  uniform(f, { top: 0xffffff, bottom: 0x203040, cap: 0x203040 });
});

test('low-node tier: figures drop parts by role and tier, still pose, and the stage picks the levels', async () => {
  const { figureLods } = await import('../src/stage.js');
  assert.deepEqual(figureLods('standard'), { player: 0, official: 1 }); assert.deepEqual(figureLods('high'), { player: 0, official: 1 }); assert.deepEqual(figureLods('low'), { player: 1, official: 2 });
  const count = (lod, make, opts = {}) => { const sc = new THREE.Scene(), f = buildFigure({ skin: 1, lod, ...opts }, sc); make(f); pose(f, 'ready', {}); let n = 0; sc.traverse(() => n++); return { n, f, sc }; };
  const player = (f) => dress(f, PLAYERS[0].look, {}), judge = (f) => uniform(f, { top: 0xffffff, bottom: 0x203040, cap: 0x203040 });
  const full = count(0, player).n, lite = count(1, player).n, min = count(2, judge, { racket: false }).n;
  assert.ok(lite <= full - 20 && min <= lite - 8, `nodes ${full} ${lite} ${min}`);
  assert.ok(min <= 56, `a minimal figure is ${min} nodes`); // the on-court total is about 865 on the low tier (tools/numbers/nodes.mjs); ten are the smooth body's bones, which are not drawn
  // a lite player and a minimal official still reach: pose a stroke and check the racket hand and that nothing is NaN
  const { f, sc } = count(1, player);
  for (let i = 0; i < 40; i++) pose(f, 'serve', { p: 0.62, dt: 1 / 60 });
  sc.updateMatrixWorld(true); assert.ok(f.reach < 0.08); sc.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
  // an official that never holds a racket does not carry its meshes; a skirt is on the hips only while worn
  const o = count(1, judge, { racket: false }); assert.equal(o.f.racket.children.length, 0); assert.equal(o.f.skirt.parent, null);
  const w = count(0, (g) => dress(g, PLAYERS[8].look, { woman: true })); assert.equal(w.f.skirt.parent, w.f.rig.hips);
});

test('rig figures: the racket hand reaches serve and forehand contact; a figure is a bounded number of nodes', () => {
  const sc = new THREE.Scene(), f = buildFigure({ skin: 1 }, sc); dress(f, PLAYERS[0].look, { whites: false });
  let nodes = 0; sc.traverse(() => nodes++);
  assert.ok(nodes < 140, `nodes ${nodes}`);
  for (const [mode, p, side] of [['serve', 0.62, 'fh'], ['stroke', 0.42, 'fh'], ['stroke', 0.42, 'bh']]) {
    for (let i = 0; i < 40; i++) pose(f, mode, { p, side, dt: 1 / 60 });
    sc.updateMatrixWorld(true);
    assert.ok(f.reach < 0.08, `${mode} ${side} hand short of target by ${f.reach}`);
  }
});

test('a lower tier in the middle of a match: every figure on the stage takes its level of detail', async () => {
  const { Stage, figureLods } = await import('../src/stage.js');
  const { VENUES } = await import('../src/courts.js');
  const stage = new Stage(new THREE.Scene(), VENUES[0], 'standard');
  stage.setTier('low'); stage.setSunShadows(false);
  const LOD = figureLods('low');
  for (const f of stage.players) assert.equal(f.rig.lod, LOD.player);
  for (const f of [stage.ump, ...stage.judges, ...stage.kids]) assert.equal(f.rig.lod, LOD.official);
});
