import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { buildFarSide, FAR, MARKS } = await import('../src/farside.js');
const { buildArena, STAND } = await import('../src/view.js');
const { ALL_VENUES } = await import('../src/courts.js');

test('every venue has its own far end, with a landmark, that draws', () => {
  const seen = new Set();
  for (const v of ALL_VENUES) {
    const spec = FAR[v.id];
    assert.ok(spec && MARKS[spec.mark], v.id); assert.equal(!!spec.indoor, !!v.indoor, `${v.id} indoor`);
    const m = buildFarSide(v, v.look, () => 0.5); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox;
    assert.ok(Number.isFinite(b.max.y) && b.max.y > 3 && b.max.y < 12, `${v.id} height ${b.max.y}`);
    assert.ok(b.max.z <= 0.5, `${v.id} reaches onto the court`);
    seen.add(spec.mark); m.geometry.dispose();
  }
  assert.equal(seen.size, ALL_VENUES.length, 'no two venues share a landmark');
});

test('the end the camera is behind is hidden, and a side view shows both', () => {
  const a = buildArena(ALL_VENUES[0], { tier: 'low', time: 'day', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 1 });
  const ends = []; a.group.traverse((o) => { if (o.name === 'farside') ends.push(o); });
  const shown = (z) => { const cam = new THREE.PerspectiveCamera(); cam.position.set(0, 12, z); a.step(0, { a: 0, b: 0, neutral: 0 }, -9, 0.016, cam); return ends.map((e) => e.visible); };
  assert.deepEqual(shown(40), [true, false]); assert.deepEqual(shown(-40), [false, true]); assert.deepEqual(shown(0), [true, true]);
  assert.ok(ends[0].position.z < -STAND.B0 + 0.1);
  a.dispose();
});
