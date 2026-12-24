// List the meshes of one figure, biggest first: geometry, triangles, visible, casts shadow (report only).
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : () => ({ addColorStop() {} })), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { buildFigure, dress } = await import('../../src/rigfigures.js');
const { PLAYERS } = await import('../../src/roster.js');
const s = new THREE.Scene(), f = buildFigure({}, s); dress(f, PLAYERS[0].look, {}); s.updateMatrixWorld(true);
const rows = [];
for (const top of [f.rig.root, f.rig.body]) top.traverse((o) => {
  if (!o.isMesh) return; let v = true; for (let p = o; p; p = p.parent) if (!p.visible) v = false;
  const g = o.geometry; rows.push([g.type.replace('Geometry', ''), Math.round((g.index ? g.index.count : g.attributes.position.count) / 3), v ? 'vis' : 'hidden', o.castShadow ? 'shadow' : '-']);
});
rows.sort((a, b) => b[1] - a[1]); for (const r of rows) console.log(r.join('\t'));
