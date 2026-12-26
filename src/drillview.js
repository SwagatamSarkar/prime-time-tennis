// The two things a drill adds to the court: the gold ring to walk to in the first lesson, and the ball machine. View only.
import * as THREE from 'three';

export function createDrillView(scene) {
  const gold = (o) => new THREE.MeshBasicMaterial({ color: 0xd6e83a, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  const spot = new THREE.Group();
  for (const [geo, o] of [[new THREE.CircleGeometry(0.5, 40), 0.35], [new THREE.RingGeometry(0.66, 0.86, 48), 0.95]]) { const m = new THREE.Mesh(geo, gold(o)); m.rotation.x = -Math.PI / 2; m.renderOrder = 19; spot.add(m); }
  spot.position.y = 0.045; spot.visible = false; scene.add(spot);

  const machine = new THREE.Group(), mat = (c) => new THREE.MeshLambertMaterial({ color: c });
  const part = (geo, c, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); machine.add(m); };
  part(new THREE.BoxGeometry(0.66, 0.62, 0.56), 0x1f6fb0, 0, 0.45, 0);                              // the body
  part(new THREE.BoxGeometry(0.68, 0.12, 0.58), 0xe9eef5, 0, 0.62, 0);
  part(new THREE.CylinderGeometry(0.34, 0.24, 0.3, 20), 0x2b3242, 0, 0.91, -0.02);                  // the hopper
  part(new THREE.SphereGeometry(0.29, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0xd6e83a, 0, 1.02, -0.02);
  part(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 14), 0x10141c, 0, 0.7, 0.34, Math.PI / 2);      // the mouth
  for (const x of [-0.36, 0.36]) part(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 18), 0x10141c, x, 0.16, -0.14, 0, Math.PI / 2);
  machine.visible = false; scene.add(machine);

  return {
    /** `m` is the match or null; `stage` hides the coach when the machine stands in for them. */
    update(m, stage, t) {
      const s = m && m.drill ? m.spot : null;
      spot.visible = !!s;
      if (s) { spot.position.x = s[0]; spot.position.z = s[1]; spot.scale.setScalar(1 + 0.08 * Math.sin(t * 6)); }
      const on = !!(m && m.drill === 'practice' && m.lesson.kind === 'feed');
      machine.visible = on;
      if (on) { const c = m.pl[1]; machine.position.set(c.x + 0.3, 0, c.z - c.end * 0.1); machine.rotation.y = c.end > 0 ? Math.PI : 0; }
      if (m && m.drill && stage) { const f = stage.players[1]; f.show(!on); f.shadow.visible = !on; }
    },
    hide() { spot.visible = false; machine.visible = false; },
  };
}
