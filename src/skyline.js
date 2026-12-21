// The sky, the rain and the four cities beyond the stands. All procedural: gradients on canvases, boxes, cones and tubes.
// Coordinates: metres, y up, the net at the origin; angle 0 is the -z direction, positive angles swing toward +x. The cities are
// invented versions of real skylines (a clock tower, a lattice tower, a stepped spire) and carry no names or logos.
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
  rg.addColorStop(0, 'rgba(255,255,255,0.9)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); cg.fillStyle = rg; cg.fillRect(0, 0, 128, 64);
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

function windowTex(lit) {
  const cv = canvas(32, 64), g = cv.getContext('2d'); g.fillStyle = lit ? '#000' : '#7f93aa'; g.fillRect(0, 0, 32, 64);
  const rnd = forkRng(lit ? 3 : 4, 'win');
  for (let y = 3; y < 62; y += 6) for (let x = 3; x < 30; x += 6) { g.fillStyle = lit ? (rnd() < 0.55 ? '#ffe9a8' : '#000') : (rnd() < 0.5 ? '#a8bccf' : '#5e7088'); g.fillRect(x, y, 3, 4); }
  const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** The city for a venue: `style` is the venue's skyline id. */
export function buildSkyline(style, look, rnd) {
  const grp = new THREE.Group(), map = windowTex(false), emi = windowTex(true);
  const lamb = (c) => new THREE.MeshLambertMaterial({ color: c });
  const glass = (c) => new THREE.MeshLambertMaterial({ color: c, map: map.clone(), emissive: 0xffffff, emissiveMap: emi.clone(), emissiveIntensity: look.glass * 0.9 });
  const lit = (c, k = 1) => new THREE.MeshBasicMaterial({ color: c, fog: true });
  const R = (a, b) => a + rnd() * (b - a);
  const P = (ang, r) => [Math.sin(ang) * r, -Math.cos(ang) * r];
  const add = (m, x, y, z) => { m.position.set(x, y, z); grp.add(m); return m; };
  const ground = (c, r = 900) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), lamb(c)); m.rotation.x = -Math.PI / 2; m.position.y = -0.6; grp.add(m); return m; };
  const tower = (w, h, d, ang, r, c, tex = true) => {
    const mat = tex ? glass(c) : lamb(c), m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    if (tex) { const rep = [Math.max(1, Math.round(w / 6)), Math.max(1, Math.round(h / 12))]; mat.map.repeat.set(...rep); mat.emissiveMap.repeat.set(...rep); }
    const [x, z] = P(ang, r); m.position.set(x, h / 2, z); m.rotation.y = -ang; grp.add(m); return m;
  };
  const city = (n, lo, hi, a0, a1, r0, r1, pal) => { for (let i = 0; i < n; i++) tower(R(14, 34), R(lo, hi), R(14, 30), R(a0, a1) * Math.PI / 180, R(r0, r1), pal[(rnd() * pal.length) | 0]); };
  const cone = (rad, h, x, z, c, seg = 6, y0 = 0) => add(new THREE.Mesh(new THREE.ConeGeometry(rad, h, seg), lamb(c)), x, y0 + h / 2, z);
  const cyl = (rt, rb, h, x, y, z, c, seg = 10) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), lamb(c)), x, y, z);
  const box = (w, h, d, x, y, z, c, ry = 0) => { const m = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), lamb(c)), x, y, z); m.rotation.y = ry; return m; };
  const strut = (a, b, r, c) => {                               // a tube between two points
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), len = va.distanceTo(vb), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 5), lamb(c));
    m.position.copy(va).add(vb).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize()); grp.add(m); return m;
  };
  const trees = (n, a0, a1, r0, r1, sz = 1, pal = [0x2a5a30, 0x366a38]) => {
    const im = new THREE.InstancedMesh(new THREE.ConeGeometry(4 * sz, 14 * sz, 6).translate(0, 7 * sz, 0), lamb(0xffffff), n), M = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r); M.makeTranslation(x, 0, z); M.scale(new THREE.Vector3(1, 0.7 + rnd() * 0.8, 1)); im.setMatrixAt(i, M); c.setHex(pal[(rnd() * pal.length) | 0]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); im.setColorAt(i, c); }
    grp.add(im);
  };
  const round = (n, a0, a1, r0, r1, sz, pal) => {              // round-crowned trees
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(5 * sz, 6, 5).translate(0, 8 * sz, 0), lamb(0xffffff), n), M = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r); M.makeTranslation(x, 0, z); M.scale(new THREE.Vector3(1, 0.8 + rnd() * 0.6, 1)); im.setMatrixAt(i, M); c.setHex(pal[(rnd() * pal.length) | 0]).offsetHSL(0, 0, (rnd() - 0.5) * 0.08); im.setColorAt(i, c); }
    grp.add(im);
  };
  const water = (c, a0, a1, r0, r1) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 48, 1, (90 - a1) * Math.PI / 180, (a1 - a0) * Math.PI / 180), new THREE.MeshLambertMaterial({ color: c, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.y = -0.4; m.rotation.z = 0; grp.add(m); return m; };
  const steel = 0x8a96a4, pale = 0xcfd6dc, dark = 0x3a4452, brick = 0x8a4a3a, tan = 0xb8a890, cream = 0xd8cdb4, slate = 0x4e5a68;
  const glow = look.glass > 0.3;
  const gold = (h, ang, r, c) => { const t = tower(22, h, 22, ang, r, c); return t; };

  switch (style) {
    case 'melbourne': {
      ground(0x3a4638, 900); city(52, 40, 150, -95, 95, 300, 430, [steel, dark, pale, 0x607890, 0x7c8a98]);
      gold(205, -0.22, 380, 0xb89a46);                                                             // a gold-glass tower
      { const [x, z] = P(0.3, 285); cyl(0.4, 2.2, 150, x, 75, z, 0xcfcfd2, 8); cyl(8, 8, 8, x, 140, z, 0xb0b8c0, 10); }  // a tall observation spire
      { const [x, z] = P(-0.55, 270); cyl(9, 11, 28, x, 14, z, 0xcfc8b8, 14); strut([x, 28, z], [x, 66, z], 0.7, 0x8a8a90); cone(4.5, 30, x, z, 0x8a8a90, 6, 40); }   // a domed hall and a lattice spire
      { const [x, z] = P(0.95, 250); cyl(11, 11, 4, x, 2, z, 0x9aa6b4, 20); }                      // a low arena roof
      water(0x2c4a6a, -100, -52, 380, 470); trees(110, -95, 95, 150, 260, 0.9); round(70, -95, 95, 140, 220, 1, [0x3d6a38, 0x2f5a30]);
      if (glow) for (let i = 0; i < 4; i++) { const [x, z] = P(R(-1.4, 1.4), R(260, 330)); cone(1.6, 22, x, z, 0xfff6d8, 4, 90 + i * 25); }
      break;
    }
    case 'paris': {
      ground(0x4c5a44, 900);
      for (let i = 0; i < 70; i++) { const a = R(-95, 95) * Math.PI / 180, r = R(215, 330), [x, z] = P(a, r), h = R(18, 30), w = R(22, 40), d = R(14, 22); const b = box(w, h, d, x, h / 2, z, cream, -a); const mt = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 6, d * 1.02), lamb(slate)); mt.position.set(x, h + 2.2, z); mt.rotation.y = -a; grp.add(mt); void b; }
      { const [x, z] = P(-0.34, 420), base = 30, top = 5, leg = (sx, sz) => strut([x + sx * base, 0, z + sz * base], [x + sx * top, 120, z + sz * top], 1.5, 0x5c4a3c);
        leg(1, 1); leg(-1, 1); leg(1, -1); leg(-1, -1);
        box(base * 1.1, 2, base * 1.1, x, 58, z, 0x5c4a3c); box(top * 4.2, 2.4, top * 4.2, x, 120, z, 0x5c4a3c);
        for (const [a, b] of [[[1, 1], [-1, 1]], [[-1, 1], [-1, -1]], [[-1, -1], [1, -1]], [[1, -1], [1, 1]]]) { strut([x + a[0] * 17.5, 58, z + a[1] * 17.5], [x + b[0] * 9, 120, z + b[1] * 9], 0.5, 0x5c4a3c); strut([x + a[0] * 9, 120, z + a[1] * 9], [x + b[0] * 17.5, 58, z + b[1] * 17.5], 0.5, 0x5c4a3c); }
        strut([x, 120, z], [x, 205, z], 1.4, 0x5c4a3c); cone(2.2, 38, x, z, 0x5c4a3c, 6, 190); cyl(3, 6, 20, x, 135, z, 0x5c4a3c, 4); }
      { const [hx, hz] = P(0.78, 470); cone(110, 70, hx, hz, 0x5a6a48, 14); for (const k of [-1, 0, 1]) { const d = new THREE.Mesh(new THREE.SphereGeometry(k ? 7 : 11, 12, 8, 0, TAU, 0, Math.PI / 2), lamb(0xf2efe8)); d.position.set(hx + k * 20, 70 + (k ? 0 : 6), hz); grp.add(d); } cyl(2.4, 3, 20, hx, 88, hz, 0xf2efe8, 8); }
      tower(60, 210, 30, -1.1, 380, 0x2c3238, true); { const [x, z] = P(1.35, 340); cyl(20, 20, 70, x, 35, z, 0xcfc8b8, 16); }
      water(0x4a5a6a, -70, 60, 330, 372); round(130, -100, 100, 190, 330, 1.1, [0x3e6a38, 0x4a7a40, 0x35602f]);
      break;
    }
    case 'london': {
      ground(0x44603c, 900);
      for (let i = 0; i < 70; i++) { const a = R(-95, 95) * Math.PI / 180, r = R(215, 330), [x, z] = P(a, r), h = R(10, 18), w = R(14, 28), d = R(8, 14); box(w, h, d, x, h / 2, z, brick, -a); const ro = new THREE.Mesh(new THREE.ConeGeometry(w * 0.62, 5, 4), lamb(0x4a4a52)); ro.position.set(x, h + 2.5, z); ro.rotation.y = -a + Math.PI / 4; grp.add(ro); }
      { const [x, z] = P(-0.4, 300);                                                              // the clock tower
        box(12, 78, 12, x, 39, z, 0xb8a47c); box(10, 10, 10, x, 83, z, 0xb8a47c); for (const [dx, dz] of [[0, 5.1], [0, -5.1]]) add(new THREE.Mesh(new THREE.CircleGeometry(3.6, 20), new THREE.MeshBasicMaterial({ color: 0xf2eee0, side: THREE.DoubleSide })), x + dx, 83, z + dz);
        cone(7.5, 30, x, z, 0x4e5e52, 4, 88); strut([x, 118, z], [x, 126, z], 0.3, 0xcfa83a); box(44, 18, 14, x + 26, 9, z, 0xb8a47c); box(10, 34, 10, x + 52, 17, z, 0xb8a47c); }
      { const [x, z] = P(0.28, 330), r = 62;                                                      // the big wheel
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.9, 5, 48), lamb(0xe4e8ee)); ring.position.set(x, r + 6, z); ring.rotation.y = -0.28 + Math.PI / 2; grp.add(ring);
        for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; const cx = Math.cos(a) * r, cy = Math.sin(a) * r; const cap = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 3, 7), lamb(0xdce6f2)); cap.position.set(x + Math.cos(0.28) * 0, r + 6 + cy, z); cap.position.x = x + Math.sin(-0.28 - Math.PI / 2) * -cx * 0 + cx * Math.cos(-0.28); cap.position.z = z + cx * Math.sin(-0.28); grp.add(cap); strut([x, r + 6, z], [cap.position.x, cap.position.y, cap.position.z], 0.18, 0xdfe6ee); }
        strut([x - 4, 0, z - 20], [x, r + 6, z], 1.2, 0xe4e8ee); strut([x + 4, 0, z + 20], [x, r + 6, z], 1.2, 0xe4e8ee); }
      { const [x, z] = P(0.95, 360); const g = new THREE.Mesh(new THREE.SphereGeometry(20, 14, 12), glass(0x7e98a8)); g.scale.set(1, 4.6, 1); g.position.set(x, 92, z); grp.add(g); }   // a capsule-shaped tower
      { const [x, z] = P(0.62, 410); const s = new THREE.Mesh(new THREE.ConeGeometry(30, 290, 4), glass(0xaec2d2)); s.position.set(x, 145, z); s.rotation.y = 0.5; grp.add(s); strut([x, 290, z], [x, 310, z], 0.5, 0xdddddd); }   // a glass spire
      { const [x, z] = P(-1.0, 340); cyl(24, 28, 26, x, 13, z, 0xd8d2c4, 20); const d = new THREE.Mesh(new THREE.SphereGeometry(23, 16, 10, 0, TAU, 0, Math.PI / 2), lamb(0x8a98a0)); d.position.set(x, 26, z); grp.add(d); cyl(3, 4, 12, x, 52, z, 0xd8d2c4, 8); }
      water(0x4a6a80, -100, 100, 300, 345); round(150, -100, 100, 180, 320, 1.15, [0x3f6e38, 0x4a7a3c, 0x365f30]);
      break;
    }
    case 'newyork': {
      ground(0x2c3036, 900); city(80, 70, 230, -100, 100, 330, 470, [steel, dark, pale, 0x607890, 0x2d3a48]);
      { const [x, z] = P(-0.18, 430);                                                             // a stepped art-deco spire
        box(34, 140, 34, x, 70, z, 0xb8bcc2); box(26, 60, 26, x, 170, z, 0xb8bcc2); box(18, 40, 18, x, 220, z, 0xb8bcc2); box(10, 30, 10, x, 255, z, 0xc4c8ce); cone(3, 28, x, z, 0xdddddd, 6, 270); strut([x, 296, z], [x, 346, z], 0.5, 0xdddddd); }
      { const [x, z] = P(0.22, 410);                                                              // a crowned tower
        box(28, 200, 28, x, 100, z, 0xcfd2d6); for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(12 - k * 2.5, 12.8 - k * 2.5, 6, 12), lamb(0xdfe3e8)); c.position.set(x, 203 + k * 6, z); grp.add(c); } cone(2, 40, x, z, 0xdfe3e8, 6, 225); }
      { const [x, z] = P(0.6, 450); const t = new THREE.Mesh(new THREE.CylinderGeometry(12, 30, 280, 4), glass(0x9fb6c8)); t.position.set(x, 140, z); t.rotation.y = Math.PI / 4; grp.add(t); strut([x, 280, z], [x, 372, z], 0.7, 0xdddddd); }
      { const [x, z] = P(1.2, 180);                                                               // the globe by the stadium
        const gs = new THREE.Mesh(new THREE.SphereGeometry(14, 14, 10), new THREE.MeshLambertMaterial({ color: 0xaab4bc, wireframe: true })); gs.position.set(x, 24, z); grp.add(gs); cyl(2, 3, 14, x, 7, z, 0x9aa4ac, 8); }
      { const z0 = -420;                                                                          // a suspension bridge across the river
        const h0 = 80; for (const x of [-120, 120]) { box(8, h0, 8, x, h0 / 2, z0, 0x8a8f96); }
        const cb = new THREE.CatmullRomCurve3([new THREE.Vector3(-320, 12, z0), new THREE.Vector3(-120, h0, z0), new THREE.Vector3(0, 22, z0), new THREE.Vector3(120, h0, z0), new THREE.Vector3(320, 12, z0)]); grp.add(new THREE.Mesh(new THREE.TubeGeometry(cb, 40, 1.1, 4), lamb(0x8a8f96)));
        box(660, 3, 14, 0, 11, z0, 0x5a6068); for (let k = -6; k <= 6; k++) strut([k * 40, 11, z0], [k * 40, Math.max(12, 22 + Math.abs(Math.abs(k * 40) - 120) * 0.2), z0], 0.15, 0x7a8088); }
      water(0x2a4262, -100, 100, 420, 480); round(90, -100, 100, 160, 260, 0.9, [0x3a6a3a, 0x2f5a30]);
      break;
    }
    default: ground(0x4a5a40, 700); city(12, 30, 90, -60, 60, 260, 340, [steel, pale]);
  }
  if (look.lights > 0.3) {                                                                         // warm street glow along the horizon at dusk and night
    const n = 120, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = R(-1.7, 1.7), r = R(200, 480), [x, z] = P(a, r); pos[i * 3] = x; pos[i * 3 + 1] = R(2, 14); pos[i * 3 + 2] = z; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    grp.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffd48a, size: 2.6, sizeAttenuation: false, transparent: true, opacity: 0.8, fog: false })));
  }
  void lit; return grp;
}
