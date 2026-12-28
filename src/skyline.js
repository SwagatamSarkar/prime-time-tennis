// The sky and the rain. All procedural: gradients on canvases, sprites and lines. The cities are in venuescenery.js.
// Coordinates: metres, y up, the net at the origin.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';

const hexs = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
const TAU = Math.PI * 2;
function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

export function buildSky(look) {
  const grp = new THREE.Group();
  const cv = canvas(8, 256), g = cv.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, hexs(look.top)); gr.addColorStop(0.55, hexs(look.mid)); gr.addColorStop(0.92, hexs(look.horizon)); gr.addColorStop(1, hexs(look.fog));
  g.fillStyle = gr; g.fillRect(0, 0, 8, 256);
  const tex = new THREE.CanvasTexture(cv);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 16), new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false, depthWrite: false }));
  dome.scale.y = 0.8; grp.add(dome);
  if (look.bodyR > 0) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(look.bodyR * 1.6, 24), new THREE.MeshBasicMaterial({ color: look.body, fog: false, depthWrite: false }));
    m.position.set(...look.bodyAt); m.lookAt(0, 0, 0); grp.add(m);
    const halo = new THREE.Mesh(new THREE.CircleGeometry(look.bodyR * 4, 24), new THREE.MeshBasicMaterial({ color: look.body, transparent: true, opacity: 0.16, fog: false, depthWrite: false }));
    halo.position.copy(m.position).multiplyScalar(1.001); halo.lookAt(0, 0, 0); grp.add(halo);
  }
  if (look.stars > 0.05) {
    const rnd = forkRng(7, 'stars'), n = 380, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd() * TAU, e = 0.12 + rnd() * 1.2, r = 850; pos[i * 3] = Math.cos(a) * Math.cos(e) * r; pos[i * 3 + 1] = Math.sin(e) * r; pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r; }
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    grp.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 2.4, sizeAttenuation: false, transparent: true, opacity: look.stars, fog: false, depthWrite: false })));
  }
  const rnd = forkRng(11, 'cloud'), cc = canvas(128, 64), cg = cc.getContext('2d'), rg = cg.createRadialGradient(64, 32, 2, 64, 32, 60);
  rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = rg; cg.setTransform(1, 0, 0, 0.5, 0, 16); cg.fillRect(0, -32, 128, 128);   // squashed to fit, or its top and bottom end in a straight edge
  const ct = new THREE.CanvasTexture(cc), clouds = [], n = Math.round(6 + look.cloud * 18);
  const tint = look.cloud > 0.8 ? 0x8d949c : look.lights > 0.6 ? 0x3a4660 : look.lights > 0.1 ? 0xf0b8a0 : 0xffffff;
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(260 + rnd() * 280, 80 + rnd() * 60), new THREE.MeshBasicMaterial({ map: ct, color: tint, transparent: true, opacity: 0.35 + 0.5 * look.cloud, fog: false, depthWrite: false }));
    const a = rnd() * TAU, r = 700; m.position.set(Math.cos(a) * r, 150 + rnd() * 260, Math.sin(a) * r); m.lookAt(0, 0, 0); m.userData.a = a; m.userData.sp = 0.0006 + rnd() * 0.0008; m.userData.y = m.position.y; clouds.push(m); grp.add(m);
  }
  return { group: grp, update(now) { for (const c of clouds) { const a = c.userData.a + now * 0.001 * c.userData.sp * 9; c.position.set(Math.cos(a) * 700, c.userData.y, Math.sin(a) * 700); c.lookAt(0, 0, 0); } } };
}

export function buildRain(tier) {
  const n = tier === 'low' ? 500 : 1300, pos = new Float32Array(n * 6), seed = new Float32Array(n * 3), rnd = forkRng(5, 'rain');
  for (let i = 0; i < n; i++) { seed[i * 3] = (rnd() - 0.5) * 60; seed[i * 3 + 1] = rnd() * 30; seed[i * 3 + 2] = (rnd() - 0.5) * 60; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xc8d4e4, transparent: true, opacity: 0.4, depthWrite: false, fog: false }));
  lines.frustumCulled = false;
  return {
    group: lines,
    update(t, cam) {
      for (let i = 0; i < n; i++) {
        const y = (seed[i * 3 + 1] - t * 22 + 3600) % 30, x = seed[i * 3] + cam.x, z = seed[i * 3 + 2] + cam.z, o = i * 6;
        pos[o] = x; pos[o + 1] = y + cam.y - 9; pos[o + 2] = z; pos[o + 3] = x - 0.1; pos[o + 4] = y + cam.y - 9 + 0.8; pos[o + 5] = z;
      }
      g.attributes.position.needsUpdate = true;
    },
  };
}
