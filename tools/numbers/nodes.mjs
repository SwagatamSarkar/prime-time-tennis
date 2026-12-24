// Count the nodes and draw calls of the figures on court (report only). Usage: node tools/numbers/nodes.mjs
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { setCharacterDetail } = await import('@prime-time/engine/figure/rig.js');
const { buildFigure, dress, uniform, pose, setCasting } = await import('../../src/rigfigures.js');
const { PLAYERS } = await import('../../src/roster.js');
const { figureLods, JUDGES, KIDS } = await import('../../src/stage.js');

export function count(f, scene) {
  scene.updateMatrixWorld(true);
  let nodes = 0, meshes = 0, vis = 0, shadow = 0, tris = 0; const mats = new Set();
  const visible = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  // the figure's limbs live in rig.body, its trunk under rig.root
  for (const top of [f.rig.root, f.rig.body]) top.traverse((o) => {
    nodes++;
    if (o.isMesh) {
      meshes++;
      if (visible(o)) {
        vis++; if (o.castShadow) shadow++; mats.add(o.material);
        const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      }
    }
  });
  return { nodes, meshes, drawCalls: vis, shadowCalls: shadow, tris: Math.round(tris), materials: mats.size };
}
const mk = (lod, o = {}) => { const s = new THREE.Scene(); return [buildFigure({ skin: 1, lod, ...o }, s), s]; };
const kinds = {
  player: (L) => { const [f, s] = mk(L.player); dress(f, PLAYERS[0].look, { whites: false }); pose(f, 'ready', {}); return [f, s]; },
  woman: (L) => { const [f, s] = mk(L.player, { woman: true }); dress(f, PLAYERS[8].look, { woman: true, whites: true }); pose(f, 'ready', {}); return [f, s]; },
  umpire: (L) => { const [f, s] = mk(L.official, { racket: false }); uniform(f, { top: 0xffffff, bottom: 0x203040 }); pose(f, 'sit', {}); return [f, s]; },
  judge: (L) => { const [f, s] = mk(L.official, { racket: false }); uniform(f, { top: 0xffffff, bottom: 0x203040, cap: 0x203040 }); pose(f, 'crouch', {}); return [f, s]; },
  kid: (L) => { const [f, s] = mk(L.official, { scale: 0.8, racket: false }); uniform(f, { top: 0xffffff, bottom: 0x203040, cap: 0x203040 }); pose(f, 'stand', {}); return [f, s]; },
};
if (process.argv[1].endsWith('nodes.mjs')) {
  const N = { player: 4, woman: 0, umpire: 1, judge: JUDGES.length, kid: KIDS.length }; // the stage: 4 players, an umpire, line judges, ball kids
  const tiers = { 'before 2.1c (every figure full)': { detail: true, L: { player: 0, official: 0 } }, 'standard tier': { detail: true, L: figureLods('standard') }, 'low tier': { detail: false, L: figureLods('low') } };
  for (const [name, { detail, L }] of Object.entries(tiers)) {
    setCharacterDetail(detail);
    console.log(`\n${name} (lod player ${L.player}, official ${L.official})`);
    const tot = { nodes: 0, drawCalls: 0, shadowCalls: 0, tris: 0 };
    for (const [k, make] of Object.entries(kinds)) {
      const [f, s] = make(L); const c = count(f, s); console.log(k.padEnd(7), JSON.stringify(c));
      for (const q of Object.keys(tot)) tot[q] += c[q] * N[k];
    }
    console.log(`on court (4 players, 1 umpire, ${JUDGES.length} judges, ${KIDS.length} kids):`, JSON.stringify(tot));
    // slice 2.2: the shadow pass with sun shadows on (the standard tier only; the low tier keeps its blobs). Only players cast, and not their small parts.
    const [pf, ps] = kinds.player(L); setCasting(pf, true, true);
    console.log(`  with sun shadows: ${4 * count(pf, ps).shadowCalls} shadow-pass draw calls (4 players; the ball adds 1)${name.startsWith('low') ? ', not used on the low tier' : ''}`);
  }
}
