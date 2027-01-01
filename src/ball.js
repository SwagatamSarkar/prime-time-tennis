// The ball, drawn oversized so it can be followed from the stands, with its shadow, a short trail and a ring for close-up spin.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function buildBall() {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const g = cv.getContext('2d');
  g.fillStyle = '#d6e83a'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#ffffff'; g.lineWidth = 2.4;
  g.beginPath(); g.arc(8, 16, 12, -1.15, 1.15); g.stroke(); g.beginPath(); g.arc(56, 16, 12, Math.PI - 1.15, Math.PI + 1.15); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.062, 14, 10), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x4a5210 }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  // the trail: a short tapered ribbon, drawn flat and upright at once so it shows from every camera (a one-pixel line could not be seen)
  const N = 10, WIDE = 0.05, pos = new Float32Array(N * 4 * 3), col = new Float32Array(N * 4 * 4), idx = [];
  for (let i = 0; i < N - 1; i++) for (const k of [0, 2]) { const a = i * 4 + k, c = a + 4; idx.push(a, a + 1, c, a + 1, c + 1, c); }
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 4)); tg.setIndex(idx); tg.setDrawRange(0, 0);
  const trail = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  trail.frustumCulled = false;
  group.add(ball, shadow, trail);
  const hist = [];
  return {
    group, ball, shadow, trail, N,
    set(x, y, z, shadowY = 0.02, spin = 0) { ball.position.set(x, y, z); ball.rotation.x += spin; shadow.position.set(x, shadowY, z); shadow.scale.setScalar(clamp(1.2 - y * 0.12, 0.5, 1.2)); shadow.material.opacity = clamp(0.5 - y * 0.06, 0.12, 0.5); },
    pushTrail(x, y, z) {
      hist.push(x, y, z); if (hist.length > N * 3) hist.splice(0, 3);
      const n = hist.length / 3;
      for (let i = 0; i < n; i++) {
        const k = (i + 1) / n, w = WIDE * k, px = hist[i * 3], py = hist[i * 3 + 1], pz = hist[i * 3 + 2];
        pos.set([px - w, py, pz, px + w, py, pz, px, py - w, pz, px, py + w, pz], i * 12);
        for (let v = 0; v < 4; v++) col.set([0.75, 0.9, 0.18, 0.6 * k * k], (i * 4 + v) * 4);
      }
      tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.setDrawRange(0, Math.max(0, n - 1) * 12);
    },
    clearTrail() { hist.length = 0; tg.setDrawRange(0, 0); },
  };
}
