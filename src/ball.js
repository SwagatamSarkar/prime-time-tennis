// The ball, drawn oversized so it can be followed from the stands, with its shadow, a short trail and a ring for close-up spin.
import * as THREE from 'three';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function buildBall() {
  const group = new THREE.Group();
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 32; const g = cv.getContext('2d');
  g.fillStyle = '#d6e83a'; g.fillRect(0, 0, 64, 32); g.strokeStyle = '#ffffff'; g.lineWidth = 2.4;
  g.beginPath(); g.arc(8, 16, 12, -1.15, 1.15); g.stroke(); g.beginPath(); g.arc(56, 16, 12, Math.PI - 1.15, Math.PI + 1.15); g.stroke();
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshLambertMaterial({ map: tex, emissive: 0x4a5210 }));
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.1, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2;
  const N = 14, pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const tg = new THREE.BufferGeometry(); tg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); tg.setAttribute('color', new THREE.BufferAttribute(col, 3)); tg.setDrawRange(0, 0);
  const trail = new THREE.Line(tg, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7, depthWrite: false }));
  trail.frustumCulled = false;
  group.add(ball, shadow, trail);
  const hist = [];
  return {
    group, ball, shadow, trail, N,
    set(x, y, z, shadowY = 0.02, spin = 0) { ball.position.set(x, y, z); ball.rotation.x += spin; shadow.position.set(x, shadowY, z); shadow.scale.setScalar(clamp(1.2 - y * 0.12, 0.5, 1.2)); shadow.material.opacity = clamp(0.5 - y * 0.06, 0.12, 0.5); },
    pushTrail(x, y, z) {
      hist.push(x, y, z); if (hist.length > N * 3) hist.splice(0, 3);
      const n = hist.length / 3; for (let i = 0; i < n; i++) { pos[i * 3] = hist[i * 3]; pos[i * 3 + 1] = hist[i * 3 + 1]; pos[i * 3 + 2] = hist[i * 3 + 2]; const k = (i + 1) / n; col[i * 3] = k * 0.9; col[i * 3 + 1] = k; col[i * 3 + 2] = k * 0.45; }
      tg.attributes.position.needsUpdate = true; tg.attributes.color.needsUpdate = true; tg.setDrawRange(0, n);
    },
    clearTrail() { hist.length = 0; tg.setDrawRange(0, 0); },
  };
}
