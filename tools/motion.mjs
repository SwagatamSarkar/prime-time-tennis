// How smooth the players move, in numbers: a match is played headless with the real stage and figures at 60 frames a second, and the joints are read
// back. Reports sudden jumps (a joint whose speed changes by more than a body could, frame to frame), and how far a planted foot slides.
// View only: it never changes the sim. Usage: node tools/motion.mjs [seconds] [--check]   (--check: exit code 1 when any is past its limit)
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : /Gradient$/.test(String(k)) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(256) }) : k === 'measureText' ? () => ({ width: 10 }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three'), { Stage } = await import('../src/stage.js'), { Match } = await import('../src/game.js'), { venueById } = await import('../src/courts.js'), { playerById } = await import('../src/roster.js'), { seedRandom } = await import('@prime-time/engine/core/rng.js').then((m) => ({ seedRandom: m.seedRandom || m.seedRng || (() => {}) }));
const secs = Number(process.argv.find((a) => /^\d+$/.test(a))) || 150, FPS = 60, out = { frames: 0, hand: [], foot: [], hips: [], slide: [], turn: [] };
for (const [a, b, venue, seed] of [['ferrer', 'holloway', 'miami', 11], ['vasquez', 'thornton', 'paris', 12]]) {
  seedRandom(seed);
  const v = venueById(venue), m = new Match({ venue: v, players: [playerById(a), playerById(b)], format: 'set', difficulty: 'pro', human: -1, humans: [] }), scene = new THREE.Scene(), stage = new Stage(scene, v, 'standard');
  stage.dressAll(m); m.begin(); let prev = null;
  for (let i = 0; i < secs * FPS && !m.done; i++) {
    for (let k = 0; k < 120 / FPS; k++) { m.step(); if (m.phase === 'between') m.resume(); if (m.phase === 'review') m.resolveReview(); for (const e of m.drain()) stage.onEvent(e, m, null); }
    stage.update(m, 1 / FPS, null); scene.updateMatrixWorld(true);
    const now = [0, 1].map((n) => { const f = stage.players[n], j = f.rig.joints; return { hand: j.armR.c.clone(), hand2: j.armL.c.clone(), foot: j.legR.c.clone(), foot2: j.legL.c.clone(), hips: new THREE.Vector3().setFromMatrixPosition(f.rig.hips.matrixWorld), yaw: f.root.rotation.y, px: m.pl[n].x, pz: m.pl[n].z }; });
    if (prev && prev.v) now.forEach((q, n) => {
      const o = prev[n]; if (Math.hypot(q.px - o.px, q.pz - o.pz) > 0.3) { q.v = null; return; }           // the sim moved the player to a new spot
      const vel = (k) => q[k].clone().sub(o[k]).multiplyScalar(FPS); q.v = { hand: vel('hand'), hand2: vel('hand2'), foot: vel('foot'), foot2: vel('foot2'), hips: vel('hips') };
      if (o.v) { out.frames++; for (const k of ['hand', 'hand2']) out.hand.push(q.v[k].distanceTo(o.v[k])); for (const k of ['foot', 'foot2']) out.foot.push(q.v[k].distanceTo(o.v[k])); out.hips.push(q.v.hips.distanceTo(o.v.hips)); }
      out.turn.push(Math.abs(Math.atan2(Math.sin(q.yaw - o.yaw), Math.cos(q.yaw - o.yaw))) * FPS);
      for (const k of ['foot', 'foot2']) if (q[k].y < 0.075 && o[k].y < 0.075) out.slide.push(Math.hypot(q[k].x - o[k].x, q[k].z - o[k].z) * FPS);
    }); else now.forEach((q) => { q.v = null; });
    prev = now; prev.v = true;
  }
}
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))] || 0; }, over = (a, t) => a.filter((x) => x > t).length / (out.frames / FPS) * 60;
const R = { 'hand jumps a minute (over 9 m/s in a frame)': over(out.hand, 9), 'foot jumps a minute (over 7 m/s)': over(out.foot, 7), 'hip jumps a minute (over 1.5 m/s)': over(out.hips, 1.5), 'turn, fastest 1% (rad/s)': pct(out.turn, 0.99), 'planted foot slide, 95% (m/s)': pct(out.slide, 0.95), 'planted foot sliding over 0.5 m/s (% of frames)': 100 * out.slide.filter((x) => x > 0.5).length / Math.max(1, out.slide.length) };
for (const [k, v] of Object.entries(R)) console.log(k.padEnd(52), v.toFixed(2));
if (process.argv.includes('--check')) {
  const bad = [out.slide.filter((x) => x > 0.5).length / Math.max(1, out.slide.length) > 0.015 && 'planted feet slide', over(out.hips, 1.5) > 45 && 'the hips jolt', pct(out.turn, 0.99) > 8 && 'turns snap'].filter(Boolean);
  console.log(bad.length ? 'Motion check failed: ' + bad.join(', ') : 'Motion check clean.'); if (bad.length) process.exitCode = 1;
}
