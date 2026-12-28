// The flyover's path and the venue plans, pure. The path is walked at every venue and screen shape past the solid parts of the stadium.
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { flyoverCamera, cityCamera, flySeconds, wantsFlyover, FLY_SECONDS } = await import('../src/flyover.js');
const { broadcastFrame } = await import('../src/broadcastcam.js');
const { PLANS, outerCourts } = await import('../src/venueplan.js');
const { heroIds } = await import('../src/landmarks.js');
const { ALL_VENUES } = await import('../src/courts.js');
const { buildArena } = await import('../src/view.js');
const SHAPES = [16 / 9, 844 / 390, 4 / 3, 390 / 844];

test('every venue has a plan, and every landmark in it exists', () => {
  for (const v of ALL_VENUES) { const p = PLANS[v.id]; assert.ok(p, v.id); assert.ok(p.heroes.length >= 3); for (const [id] of p.heroes) assert.ok(heroIds().includes(id), id); assert.ok(p.river || p.sea || p.city.town, v.id); }
  assert.equal(new Set(ALL_VENUES.map((v) => PLANS[v.id].heroes[0][0] + PLANS[v.id].heroes[1][0])).size, ALL_VENUES.length, 'no two venues share a skyline');
  for (const [x, z] of outerCourts(41, 50)) assert.ok(Math.hypot(x, z) < 125);
});

test('the flyover ends exactly on the Broadcast view, moves smoothly and stays under a sane speed', () => {
  for (const aspect of SHAPES) {
    const end = broadcastFrame(aspect), at = flyoverCamera(FLY_SECONDS, { venueId: 'paris', aspect }); assert.deepEqual(at.pos, end.pos); assert.deepEqual(at.look, end.look); assert.equal(at.shift, end.shift);
    let last = null, lastV = null;
    for (let t = 0; t <= FLY_SECONDS; t += 1 / 60) {
      const c = flyoverCamera(t, { venueId: 'paris', aspect }); assert.ok([...c.pos, ...c.look, c.hfov].every(Number.isFinite));
      if (last) { const v = Math.hypot(...c.pos.map((x, i) => x - last[i])) * 60; assert.ok(v < 75, `${v.toFixed(0)} m/s at ${t.toFixed(2)}`); if (lastV !== null) assert.ok(Math.abs(v - lastV) < 4, `a jolt at ${t.toFixed(2)}`); lastV = v; } last = c.pos;
    }
  }
});

test('the drone never passes within 2 m of the stands, the roof, the lamps or a landmark', () => {
  const ray = new THREE.Raycaster(), dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.6, -0.6, 0.5], [-0.6, -0.6, 0.5]].map((d) => new THREE.Vector3(...d).normalize());
  for (const v of ALL_VENUES) {
    const a = buildArena(v, { tier: 'low', time: 'day', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 3 }); a.group.updateMatrixWorld(true);
    const solid = []; a.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && o.geometry.attributes.position.count < 60000 && o.geometry.boundingSphere?.radius !== 900) solid.push(o); });
    const shut = !!a.look.roofShut;
    for (let t = 0; t < flySeconds(shut) - 0.5; t += 0.12) { const p = new THREE.Vector3(...flyoverCamera(t, { venueId: v.id, aspect: 16 / 9, shut }).pos); for (const d of dirs) { ray.set(p, d); ray.far = 2; const h = ray.intersectObjects(solid, false)[0]; assert.ok(!h, `${v.id} at ${t.toFixed(2)} s, ${p.toArray().map((x) => x.toFixed(0))}`); } }
    a.dispose();
  }
});

test('who sees the flyover, and the picture behind the menus', () => {
  assert.equal(wantsFlyover({ venueId: 'rio' }), true);
  for (const o of [{ setting: 'off' }, { reduced: true }, { splash: true }, { cuts: false }]) assert.equal(wantsFlyover({ venueId: 'rio', ...o }), false);
  for (const v of ALL_VENUES) for (const aspect of SHAPES) for (const t of [0, 20, 60]) { const c = cityCamera(t, { venueId: v.id, aspect }); assert.ok(c.pos[1] > 50 && Math.hypot(c.pos[0], c.pos[2]) > 140); }
  assert.deepEqual(cityCamera(0, { venueId: 'rio', still: true }), cityCamera(99, { venueId: 'rio', still: true }));
});
