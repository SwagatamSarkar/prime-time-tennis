// A tennis skirt that hangs from the hips and drapes over the legs. It is a ring of cloth reshaped each frame from the pose alone (where the thighs
// are), with a little swing from how fast the player moves and turns, so it needs no simulation and a replay can redraw it from the recorded pose.
import * as THREE from 'three';

const SEG = 60, ROWS = 7, TAU = Math.PI * 2, TOP = 0.115, LEN = 0.335;
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _inv = new THREE.Matrix4();
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function buildSkirt() {
  const n = (SEG + 1) * (ROWS + 1), g = new THREE.BufferGeometry(), idx = [];
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  for (let r = 0; r < ROWS; r++) for (let i = 0; i < SEG; i++) { const a = r * (SEG + 1) + i, b = a + SEG + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  g.setIndex(idx); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -0.05, 0), 0.6);
  const mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); mesh.castShadow = true;
  mesh.userData = { pleats: 16, lagX: 0, lagZ: 0, spin: 0 }; return mesh;
}
/** Colour and cut: `pleats` 0 is a plain flared skirt; the hem and the waistband are in the trim colour. */
export function cutSkirt(mesh, { color, trim, pleats = 16, band = true }) {
  mesh.userData.pleats = pleats; const c = mesh.geometry.attributes.color, main = new THREE.Color(color), edge = new THREE.Color(trim), t = new THREE.Color();
  for (let r = 0; r <= ROWS; r++) for (let i = 0; i <= SEG; i++) {
    const fold = pleats ? 0.86 + 0.14 * (0.5 + 0.5 * Math.cos(i / SEG * TAU * pleats)) : 0.95 + 0.05 * Math.cos(i / SEG * TAU * 5);
    t.copy(r === ROWS || (band && r === 0) ? edge : main).multiplyScalar(r < 2 ? 1 : fold); c.setXYZ(r * (SEG + 1) + i, t.r, t.g, t.b);
  }
  c.needsUpdate = true;
}
/** Lay the cloth for this frame. `legs`: the rig's joints ({ legR: {a, b}, legL }) in the world; `hips`: the node the skirt hangs from. */
export function drape(mesh, hips, legs, { vel = null, turn = 0, dt = 0 } = {}) {
  const u = mesh.userData, P = mesh.geometry.attributes.position;
  hips.updateWorldMatrix(true, false); _inv.copy(hips.matrixWorld).invert();
  const caps = ['legR', 'legL'].map((k) => { const a = _a.copy(legs[k].a).applyMatrix4(_inv).toArray(), b = _b.copy(legs[k].b).applyMatrix4(_inv).toArray(); return { a, d: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l2: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2 }; });
  if (dt > 0) {
    const k = 1 - Math.exp(-dt * 9); let vx = 0, vz = 0;
    if (vel) { _a.set(vel[0], 0, vel[1]).transformDirection(_inv); const s = Math.hypot(vel[0], vel[1]); vx = _a.x * s; vz = _a.z * s; }
    u.lagX += (clamp(-vx * 0.02, -0.085, 0.085) - u.lagX) * k; u.lagZ += (clamp(-vz * 0.02, -0.085, 0.085) - u.lagZ) * k; u.spin += (clamp(Math.abs(turn) / 9, 0, 1) - u.spin) * k;
  }
  for (let r = 0; r <= ROWS; r++) {
    const v = r / ROWS, y = TOP - LEN * v + 0.05 * u.spin * v * v, rx = 0.131 + 0.112 * Math.pow(v, 0.8) + 0.06 * u.spin * v * v, rz = 0.101 + 0.112 * Math.pow(v, 0.85) + 0.06 * u.spin * v * v, w = v * v;
    for (let i = 0; i <= SEG; i++) {
      const a = i / SEG * TAU, f = u.pleats ? 1 + 0.055 * w * Math.cos(a * u.pleats) : 1 + 0.05 * w * Math.cos(a * 5);
      let x = Math.cos(a) * rx * f + u.lagX * w, z = Math.sin(a) * rz * f + u.lagZ * w, yy = y;
      if (r > 1) for (const c of caps) {                        // out past a thigh that would come through it
        const t = clamp(((x - c.a[0]) * c.d[0] + (yy - c.a[1]) * c.d[1] + (z - c.a[2]) * c.d[2]) / (c.l2 || 1), 0, 1), qx = c.a[0] + c.d[0] * t, qy = c.a[1] + c.d[1] * t, qz = c.a[2] + c.d[2] * t;
        let nx = x - qx, ny = yy - qy, nz = z - qz; const d = Math.hypot(nx, ny, nz) || 1e-4, R = (0.112 - 0.022 * t) * (0.74 + 0.26 * Math.min(1, v * 1.7));   // close at the hip, clear of the leg lower down
        if (d < R) { nx /= d; ny /= d; nz /= d; const side = nx * Math.cos(a) + nz * Math.sin(a); const s = side < 0 ? -1 : 1; x = qx + nx * R * s; yy = qy + ny * R * s * 0.6 + (yy - qy) * 0.4; z = qz + nz * R * s; }
      }
      P.setXYZ(r * (SEG + 1) + i, x, yy, z);
    }
  }
  P.needsUpdate = true; mesh.geometry.computeVertexNormals();
}
