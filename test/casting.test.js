// Slice 2.2: which meshes cast a sun shadow (the shadow pass draws each one, so the count is a cost on a phone).
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { buildFigure, dress, setCasting } = await import('../src/rigfigures.js');
const { PLAYERS } = await import('../src/roster.js');

const casters = (f) => { let n = 0; for (const top of [f.rig.root, f.rig.body]) top.traverse((o) => { if (o.isMesh && o.castShadow) n++; }); return n; };
const make = () => { const f = buildFigure({ skin: 1, lod: 0 }, new THREE.Scene()); dress(f, PLAYERS[0].look, { whites: false }); return f; };

test('a player casts from its big parts only, an official casts nothing, off is off', () => {
  const f = make(), plain = casters(f);
  setCasting(f, true, true); const on = casters(f);
  assert.ok(on > 8 && on <= plain, `players cast ${on} of ${plain} meshes`);
  assert.ok(on <= 30, 'a player stays near 23 shadow draw calls (4 players about 92)');
  setCasting(f, true, false); assert.equal(casters(f), 0, 'officials and ball kids do not cast');
  setCasting(f, false, true); assert.equal(casters(f), 0, 'sun shadows off: nothing casts');
  setCasting(f, true, true); assert.equal(casters(f), on, 'on again gives the same set');
});
