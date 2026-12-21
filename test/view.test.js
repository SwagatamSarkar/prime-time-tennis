import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { buildArena, tierGeom, tiersFor, STAND, BX, BZ } = await import('../src/view.js');
const { buildFigure, dress, pose, uniform } = await import('../src/figures.js');
const { VENUES } = await import('../src/courts.js');
const { PLAYERS } = await import('../src/roster.js');

test('every venue builds in every weather and time with a crowd, a net and a skyline', () => {
  for (const v of VENUES) for (const [time, weather] of [[v.time, 'clear'], ['day', 'rain'], ['dusk', 'overcast']]) {
    const a = buildArena(v, { tier: 'low', time, weather, aId: 'moretti', bId: 'ferrer', homeId: null, seed: 3 });
    assert.ok(a.group.children.length > 8, `${v.id} children`); assert.ok(a.crowd.count > 200, `${v.id} crowd`);
    a.step(1000, { a: 0.2, b: -0.1, neutral: 0 }, -9, 0.016, null); a.fx.puff(0, 0, 0, {}); a.fx.mark(1, 2, 1, 0, v.surface);
    assert.equal(!!a.roof, !!v.roof); a.dispose();
  }
});

test('stands clear the sponsor boards and each tier sits above the last', () => {
  assert.ok(STAND.A0 > BX && STAND.B0 > BZ);
  for (const v of VENUES) { const n = tiersFor(v); for (let k = 1; k < n; k++) assert.ok(tierGeom(k).y > tierGeom(k - 1).y1); }
});

test('figures pose every mode with finite rotations', () => {
  const f = buildFigure({ skin: 1 }); dress(f, PLAYERS[0].look, { whites: false }); const w = buildFigure({ skin: 2, woman: true }); dress(w, PLAYERS[8].look, { woman: true, whites: true });
  const modes = ['idle', 'ready', 'run', 'shuffle', 'walk', 'stroke', 'serve', 'smash', 'volley', 'celebrate', 'dejected', 'sit', 'sitTowel', 'point', 'crouch', 'stand', 'throw', 'bow', 'wave', 'trophy'];
  for (const fig of [f, w]) for (const m of modes) for (const p of [0, 0.3, 0.5, 0.8, 1.1]) for (const side of ['fh', 'bh']) {
    pose(fig, m, { p, v: 5, side, kind: 'topspin', t: 1 });
    fig.root.traverse((o) => { for (const k of ['x', 'y', 'z']) assert.ok(Number.isFinite(o.rotation[k]) && Number.isFinite(o.position[k]), `${m} ${p}`); });
  }
  uniform(f, { top: 0xffffff, bottom: 0x203040, cap: 0x203040 });
});
