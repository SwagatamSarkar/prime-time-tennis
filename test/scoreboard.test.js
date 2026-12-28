// The big scoreboard behind the far baseline: both players' rows are in plain sight from every match camera, on a laptop and a phone, at every venue.
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { buildArena, BOARD_Y, tierGeom } = await import('../src/view.js');
const { SHOTS } = await import('../src/director.js');
const { ALL_VENUES } = await import('../src/courts.js');

test('nothing stands between a match camera and either row of the scoreboard', () => {
  const z = -(tierGeom(0).B - 0.25), rows = [114, 196].flatMap((y) => [y - 30, y + 30]).map((y) => BOARD_Y + 1.5 - (y / 256) * 3);   // the top and bottom of each row on the 256 px canvas
  const pl = [{ x: 0, z: 12, end: 1 }, { x: 0, z: -12, end: -1 }], ray = new THREE.Raycaster();
  for (const v of ALL_VENUES) {
    const a = buildArena(v, { tier: 'low', time: 'day', weather: 'clear', aId: 'moretti', bId: 'ferrer', seed: 3 }); a.group.updateMatrixWorld(true);
    const solid = []; a.group.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.material.transparent && !a.board.group.children.includes(o) && !(a.scenery && inside(o, a.scenery.group))) solid.push(o); });
    for (const [shot, aspect] of [['broadcast', 16 / 9], ['broadcast', 844 / 390], ['broadcast', 390 / 844], ['gameplay', 16 / 9], ['tv', 16 / 9]]) {
      const c = SHOTS[shot]({ aspect, ball: { x: 0, y: 1, z: 0 }, flip: 1, srv: 1, m: null, pl }, 0, {}), from = new THREE.Vector3(...c.pos);
      for (const y of rows) for (const x of [-5.4, 0, 5.4]) {
        const to = new THREE.Vector3(x, y, z), d = to.clone().sub(from), len = d.length(); ray.set(from, d.normalize()); ray.far = len - 0.1;
        const hit = ray.intersectObjects(solid, false)[0];
        assert.ok(!hit, `${v.id} ${shot} ${aspect.toFixed(2)}: row at ${y.toFixed(2)} m, x ${x} is hidden at z ${hit && hit.point.z.toFixed(1)}, y ${hit && hit.point.y.toFixed(1)}`);
      }
    }
    a.dispose();
  }
});
const inside = (o, g) => { for (let p = o; p; p = p.parent) if (p === g) return true; return false; };
