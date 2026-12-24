// The replay's overlay in the scene: a dotted trace along the ball's path and a ring where each shot bounced. The path and the marks come
// from the point log; the trace is drawn up to the replay clock, so it grows as the ball flies. One instanced mesh for each (two draw calls).
import * as THREE from 'three';
import { samplesUpTo, beadsAlong } from './pointlog.js';
import { TEAM_COL, OUT_COL } from './replaychart.js';

const MAX_BEADS = 1400, MAX_RINGS = 48;
const col = (hex) => new THREE.Color(hex);

export function createReplayFx(scene) {
  const group = new THREE.Group(); group.visible = false; group.name = 'replayfx'; scene.add(group);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
  const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.03, 8, 6), beadMat, MAX_BEADS);
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const rings = new THREE.InstancedMesh(new THREE.RingGeometry(0.2, 0.34, 28).rotateX(-Math.PI / 2), ringMat, MAX_RINGS);
  const dots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.1, 14).rotateX(-Math.PI / 2), ringMat, MAX_RINGS);
  for (const o of [beads, rings, dots]) { o.frustumCulled = false; o.renderOrder = 8; group.add(o); o.count = 0; }
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3();
  const tint = [col(TEAM_COL[0]), col(TEAM_COL[1])], dim = [col(TEAM_COL[0]).multiplyScalar(0.55), col(TEAM_COL[1]).multiplyScalar(0.55)], red = col(OUT_COL);

  return {
    group,
    /** Draw the trace and the marks up to recording time `t`. `still`: marks appear whole (reduced motion). */
    draw(log, t, { still = false, from = -Infinity } = {}) {
      group.visible = true;
      const beadsAt = beadsAlong(samplesUpTo(log, t).filter((q) => q.t >= from), 0.16, MAX_BEADS);
      const lastBy = beadsAt.length ? beadsAt[beadsAt.length - 1].by : 0;
      beads.count = beadsAt.length;
      for (let i = 0; i < beadsAt.length; i++) {
        const b = beadsAt[i], age = i / Math.max(1, beadsAt.length), r = b.by === lastBy ? 1 : 0.7;   // earlier shots are thinner and dimmer
        P.set(b.x, Math.max(0.05, b.y), b.z); S.setScalar(r * (0.8 + 0.4 * age)); M.compose(P, Q, S); beads.setMatrixAt(i, M);
        beads.setColorAt(i, (b.by === lastBy ? tint : dim)[b.by] || tint[0]);
      }
      beads.instanceMatrix.needsUpdate = true; if (beads.instanceColor) beads.instanceColor.needsUpdate = true;
      let n = 0;
      for (const k of log.marks) {
        if (k.t > t || k.t < from || n >= MAX_RINGS) continue;
        const age = still ? 1 : Math.min(1, (t - k.t) / 0.22), pop = 0.35 + 0.65 * (1 - (1 - age) * (1 - age)) * (still ? 1 : 1 + 0.25 * Math.sin(age * Math.PI));
        P.set(k.x, 0.035, k.z); S.setScalar(pop); M.compose(P, Q, S); rings.setMatrixAt(n, M); dots.setMatrixAt(n, M);
        const c = k.out ? red : tint[k.by] || tint[0]; rings.setColorAt(n, c); dots.setColorAt(n, c); n++;
      }
      rings.count = dots.count = n;
      rings.instanceMatrix.needsUpdate = dots.instanceMatrix.needsUpdate = true;
      if (rings.instanceColor) rings.instanceColor.needsUpdate = dots.instanceColor.needsUpdate = true;
    },
    hide() { group.visible = false; beads.count = rings.count = dots.count = 0; },
    dispose() { scene.remove(group); beads.geometry.dispose(); rings.geometry.dispose(); dots.geometry.dispose(); beadMat.dispose(); ringMat.dispose(); },
  };
}
