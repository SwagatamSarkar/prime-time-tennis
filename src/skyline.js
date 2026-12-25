// The sky, the rain and the four cities beyond the stands. All procedural: gradients on canvases, boxes, cones and tubes.
// Coordinates: metres, y up, the net at the origin; angle 0 is the -z direction, positive angles swing toward +x. The cities are
// invented versions of real skylines (a clock tower, a lattice tower, a stepped spire) and carry no names or logos.
import * as THREE from 'three';
import { forkRng } from '@prime-time/engine/core/rng.js';
import { makeTerrain, surfacePoints } from '@prime-time/engine/scenery/terrain.js';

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

/** The city for a venue: `style` is the venue's skyline id; `tier` ('low' halves the busy parts and drops the far hills). The group's `userData.step(now)` moves the birds and the aeroplane. */
export function buildSkyline(style, look, rnd, tier = 'standard') {
  const low = tier === 'low', N = (n) => (low ? Math.max(4, Math.round(n * 0.5)) : n);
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

  // --- slice 3.7: land from the engine's terrain maker, many boxes in one draw call, and life in the sky
  const land = (id, ang, r, sc = 1, ys = 1) => {                  // a mountain, hill, desert or sea band `r` m out at angle `ang`; its near edge faces the court
    const t = makeTerrain(id); if (!t) return null;
    const m = new THREE.Mesh(t.geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })), [x, z] = P(ang, r);
    m.position.set(x, -0.6, z); m.rotation.y = -ang; m.scale.set(sc, sc * ys, sc); grp.add(m); return { m, geo: t.geo, ang, sc, ys, x, z };
  };
  const onLand = (L, n, fn) => {                                  // fn(world x, y, z, i) for n points on the land's slopes
    if (!L) return; const c = Math.cos(-L.ang), sn = Math.sin(-L.ang);
    surfacePoints(L.geo, n).forEach(([px, py, pz], i) => { const x = px * L.sc, z = pz * L.sc; fn(L.x + x * c + z * sn, py * L.sc * L.ys - 0.6, L.z - x * sn + z * c, i); });
  };
  const insts = (geo, items, mat = lamb(0xffffff)) => {           // items: { x, y, z, sx, sy, sz, ry, rz, c }
    if (!items.length) return null;
    const im = new THREE.InstancedMesh(geo, mat, items.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), c = new THREE.Color(), v = new THREE.Vector3(), sc = new THREE.Vector3();
    items.forEach((it, i) => { q.setFromEuler(e.set(0, it.ry || 0, it.rz || 0)); M.compose(v.set(it.x, it.y || 0, it.z), q, sc.set(it.sx ?? 1, it.sy ?? 1, it.sz ?? 1)); im.setMatrixAt(i, M); c.setHex(it.c ?? 0xffffff).offsetHSL(0, 0, (rnd() - 0.5) * 0.06); im.setColorAt(i, c); });
    grp.add(im); return im;
  };
  const UBOX = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
  const blocks = (n, a0, a1, r0, r1, hLo, hHi, wLo, wHi, pal, roofs) => {   // low buildings with flat roofs (and gabled roofs when `roofs` is a colour)
    const items = [], tops = [];
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r), h = R(hLo, hHi), w = R(wLo, wHi), d = R(wLo * 0.6, wHi * 0.8); items.push({ x, z, sx: w, sy: h, sz: d, ry: -a, c: pal[(rnd() * pal.length) | 0] }); if (roofs != null) tops.push({ x, y: h, z, sx: w * 1.04, sy: 3 + h * 0.18, sz: d * 1.04, ry: -a + Math.PI / 4 * 0, c: roofs }); }
    insts(UBOX, items); if (tops.length) insts(new THREE.CylinderGeometry(0, 0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), tops);
  };
  const palms = (n, a0, a1, r0, r1) => {
    const tr = [], cr = [];
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r), h = R(10, 17); tr.push({ x, z, sx: 0.5, sy: h, sz: 0.5, c: 0x8a6a48 }); cr.push({ x, y: h - 0.5, z, sx: 4.2, sy: 1.1, sz: 4.2, c: [0x3f7a3a, 0x4f8a3e, 0x34683a][(rnd() * 3) | 0] }); }
    insts(new THREE.CylinderGeometry(0.7, 1, 1, 5).translate(0, 0.5, 0), tr); insts(new THREE.SphereGeometry(1, 6, 4).translate(0, 0.4, 0), cr);
  };
  const turbines = (n, ang0, ang1, r0, r1, h = 62) => {
    const tw = [], bl = [], hubs = [];
    for (let i = 0; i < n; i++) { const a = R(ang0, ang1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r), ph = rnd() * TAU; tw.push({ x, z, sx: 1.8, sy: h, sz: 1.8, c: 0xe8ecef }); hubs.push({ x: x - Math.sin(a) * 1, y: h - 1.3, z: z + Math.cos(a) * 1, sx: 2.6, sy: 2.6, sz: 4, c: 0xdfe4e8 });
      for (let k = 0; k < 3; k++) { const ang = ph + k * TAU / 3, L = 30; bl.push({ x: x - Math.sin(a) * 3, y: h, z: z + Math.cos(a) * 3, sx: 1.2, sy: L, sz: 0.5, ry: -a, rz: ang, c: 0xf2f4f6 }); } }
    insts(new THREE.CylinderGeometry(0.55, 1, 1, 8).translate(0, 0.5, 0), tw); insts(UBOX, hubs); insts(UBOX, bl);
  };
  const boats = (n, a0, a1, r0, r1, y = 0.4) => {               // white yachts: a hull and a mast each
    const hull = [], mast = [];
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r), ry = R(0, 3.14), big = rnd() < 0.3 ? 1.7 : 1; hull.push({ x, y, z, sx: 3.2 * big, sy: 2.4 * big, sz: 11 * big, ry, c: 0xf4f6f8 }); mast.push({ x, y: y + 2.4 * big, z, sx: 0.4, sy: 12 * big, sz: 0.4, ry, c: 0xdddddd }); }
    insts(UBOX, hull); insts(UBOX, mast);
  };
  const lifeBirds = [];
  const makeLife = () => {                                       // flocks by day, an aeroplane with a blinking light at dusk and night
    const day = look.lights < 0.3 && look.cloud < 0.9 && !look.rain, plane = new THREE.Group();
    const bn = low ? 10 : 22, bp = new Float32Array(bn * 3), bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(bp, 3));
    const birds = new THREE.Points(bg, new THREE.PointsMaterial({ color: 0x1c2024, size: 2.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.8 })); birds.frustumCulled = false; birds.visible = day; grp.add(birds);
    for (let i = 0; i < bn; i++) lifeBirds.push({ a: rnd() * TAU, r: R(150, 330), y: R(45, 110), sp: R(0.01, 0.025) * (rnd() < 0.5 ? -1 : 1), ph: rnd() * TAU });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 38, 6).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: look.lights > 0.3 ? 0x2a2f38 : 0xf2f4f6, fog: false }));
    const wing = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 38), body.material); wing.position.x = -2; const tail = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 0.5), body.material); tail.position.set(-17, 3, 0);
    const bl = new THREE.Mesh(new THREE.SphereGeometry(2.2, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff4a3a, fog: false })); bl.position.set(0, 0, 19); const br = bl.clone(); br.material = new THREE.MeshBasicMaterial({ color: 0x66ff88, fog: false }); br.position.z = -19;
    plane.add(body, wing, tail, bl, br); plane.visible = look.cloud < 0.9 && !look.rain; grp.add(plane);
    const pa0 = rnd() * TAU;
    grp.userData.step = (now) => {
      const t = now * 0.001; plane.position.set(Math.cos(pa0 + t * 0.012) * 760, 210 + Math.sin(pa0) * 30, Math.sin(pa0 + t * 0.012) * 760); plane.rotation.y = -(pa0 + t * 0.012) + Math.PI; plane.rotation.z = 0.04;
      const blink = look.lights > 0.1 ? (Math.sin(t * 5) > 0.55 ? 1 : 0.15) : 1; bl.scale.setScalar(blink * (look.lights > 0.1 ? 2.2 : 1)); br.scale.setScalar(blink * (look.lights > 0.1 ? 2.2 : 1));
      if (birds.visible) lifeBirds.forEach((b, i) => { const a = b.a + t * b.sp; bp[i * 3] = Math.sin(a) * b.r; bp[i * 3 + 1] = b.y + Math.sin(t * 1.3 + b.ph) * 2.2; bp[i * 3 + 2] = -Math.cos(a) * b.r; }); if (birds.visible) bg.attributes.position.needsUpdate = true;
    };
    grp.userData.step(0);
  };
  const steel = 0x8a96a4, pale = 0xcfd6dc, dark = 0x3a4452, brick = 0x8a4a3a, tan = 0xb8a890, cream = 0xd8cdb4, slate = 0x4e5a68;
  const glow = look.glass > 0.3;
  const gold = (h, ang, r, c) => { const t = tower(22, h, 22, ang, r, c); return t; };
  const hemi = (x, y, z, r, c, sy = 1) => { const m = add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 8, 0, TAU, 0, Math.PI / 2), lamb(c)), x, y, z); m.scale.y = sy; return m; };
  const onion = (x, y, z, r, c) => add(new THREE.Mesh(new THREE.LatheGeometry([[0.7, 0], [1, 0.45], [0.92, 0.85], [0.55, 1.25], [0.2, 1.6], [0.04, 2.1]].map(([a, b]) => new THREE.Vector2(a * r, b * r)), 12), lamb(c)), x, y, z);
  const pines = (n, a0, a1, r0, r1) => {                         // umbrella pines: a tall bare trunk under a wide flat crown
    const tr = [], cr = [];
    for (let i = 0; i < n; i++) { const a = R(a0, a1) * Math.PI / 180, r = R(r0, r1), [x, z] = P(a, r), h = R(11, 19); tr.push({ x, z, sx: 0.7, sy: h, sz: 0.7, c: 0x6a4a34 }); cr.push({ x, y: h - 1, z, sx: R(6, 9), sy: 2.4, sz: R(6, 9), c: [0x2f5a30, 0x3a662e, 0x284e2a][(rnd() * 3) | 0] }); }
    insts(new THREE.CylinderGeometry(0.7, 1, 1, 5).translate(0, 0.5, 0), tr); insts(new THREE.SphereGeometry(1, 8, 5).translate(0, 0.5, 0), cr);
  };

  switch (style) {
    case 'melbourne': {
      ground(0x3a4638, 900); city(52, 40, 150, -95, 95, 300, 430, [steel, dark, pale, 0x607890, 0x7c8a98]);
      gold(205, -0.22, 380, 0xb89a46);                                                             // a gold-glass tower
      { const [x, z] = P(0.3, 285); cyl(0.4, 2.2, 150, x, 75, z, 0xcfcfd2, 8); cyl(8, 8, 8, x, 140, z, 0xb0b8c0, 10); }  // a tall observation spire
      { const [x, z] = P(-0.55, 270); cyl(9, 11, 28, x, 14, z, 0xcfc8b8, 14); strut([x, 28, z], [x, 66, z], 0.7, 0x8a8a90); cone(4.5, 30, x, z, 0x8a8a90, 6, 40); }   // a domed hall and a lattice spire
      { const [x, z] = P(0.95, 250); cyl(11, 11, 4, x, 2, z, 0x9aa6b4, 20); }                      // a low arena roof
      water(0x2c4a6a, -100, -52, 380, 470); trees(110, -95, 95, 150, 260, 0.9); round(70, -95, 95, 140, 220, 1, [0x3d6a38, 0x2f5a30]);
      if (glow) for (let i = 0; i < 4; i++) { const [x, z] = P(R(-1.4, 1.4), R(260, 330)); cone(1.6, 22, x, z, 0xfff6d8, 4, 90 + i * 25); }
      if (!low) { land('pine-hills', 1.35, 640, 1.1); land('rolling-hills', -1.45, 640, 1.1); }     // the ranges beyond the city
      boats(N(14), -65, -40, 400, 460, 0.5); makeLife(); break;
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
      if (!low) { land('rolling-hills', -1.2, 660, 1.1); land('tree-line', 1.3, 640, 1.1); }
      { const [x, z] = P(0.1, 250), top = 26, bal = new THREE.Mesh(new THREE.SphereGeometry(13, 14, 10), new THREE.MeshLambertMaterial({ color: 0xd8423a })); bal.scale.y = 1.15; bal.position.set(x, top + 10, z); grp.add(bal);   // a tethered balloon
        const stripe = new THREE.Mesh(new THREE.SphereGeometry(13.2, 14, 10, 0, TAU, 1.0, 0.6), new THREE.MeshLambertMaterial({ color: 0xf4e8c8 })); stripe.scale.y = 1.15; stripe.position.copy(bal.position); grp.add(stripe);
        strut([x, 3, z], [x, top - 3, z], 0.15, 0x6a6a6a); box(3, 2, 3, x, 2, z, 0x6a4a2a); }
      makeLife(); break;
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
      if (!low) { land('rolling-hills', -1.35, 650, 1.1); land('rolling-hills', 1.2, 650, 1.1); }
      makeLife(); break;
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
      boats(N(10), -60, 60, 440, 470, 0.5); makeLife(); break;
    }

    case 'palmsprings': {
      ground(0xcdb48a, 900);
      land('snow-range', -0.35, 700, 1.6); land('desert-ridge', 0.95, 540, 1.15); land('desert-ridge', -1.3, 540, 1.15);
      if (!low) land('desert-ridge', 0, 880, 1.7, 0.7);
      blocks(N(90), -100, 100, 200, 430, 4, 9, 14, 30, [0xe8d6b4, 0xd9c29a, 0xf0e4cc, 0xcfa882], 0xb5623a);
      palms(N(170), -100, 100, 120, 330);
      { const gr = [], rr = N(16); for (let i = 0; i < rr; i++) { const a = R(-95, 95) * Math.PI / 180, r = R(170, 360), [x, z] = P(a, r); gr.push({ x, y: 0.05, z, sx: R(24, 60), sy: 1, sz: R(18, 36), ry: R(0, 3), c: 0x4f9a48 }); }
        insts(new THREE.CylinderGeometry(1, 1, 0.1, 14), gr); }                                // lawns and fairways
      turbines(N(10), 20, 62, 520, 640);
      { const [x, z] = P(-0.6, 300), [bx, bz] = [x, z]; box(46, 14, 30, bx, 7, bz, 0xe6d4b0, 0.6); box(50, 2, 34, bx, 14.6, bz, 0x9a5a3a, 0.6); }   // a big resort
      makeLife(); break;
    }
    case 'montecarlo': {
      ground(0xb8ae98, 900);
      const sea = [land('sea-strip', -0.55, 470, 1.25), land('sea-strip', 0.55, 470, 1.25)];
      land('sea-strip', 0, 580, 1.5); void sea;
      const hl = land('pine-hills', -1.25, 540, 1.1), hr = land('pine-hills', 1.25, 540, 1.1);
      if (!low) land('jagged-alps', 0, 900, 1.8);
      const villas = [], roofs = [], add = (x, y, z, i) => { const w = R(9, 20), h = R(7, 16), c = [0xf4e6cc, 0xe8c9a0, 0xf0d6c0, 0xdcb896, 0xf6efe0][i % 5]; villas.push({ x, y, z, sx: w, sy: h, sz: w * 0.8, ry: R(0, 3), c }); roofs.push({ x, y: y + h, z, sx: w * 1.05, sy: 4, sz: w * 0.85, ry: villas[villas.length - 1].ry, c: 0xb5552e }); };
      onLand(hl, N(120), add); onLand(hr, N(120), add);
      insts(UBOX, villas); insts(new THREE.CylinderGeometry(0, 0.72, 1, 4).rotateY(Math.PI / 4).translate(0, 0.5, 0), roofs);
      blocks(N(90), -88, 88, 300, 400, 10, 34, 9, 20, [0xf0e6d2, 0xe6d2b8, 0xfaf4ea, 0xd8c4a8, 0xcfd6dc]);   // the crowded shore
      { const [x, z] = P(0.18, 300); cyl(14, 15, 20, x, 10, z, 0xf2e8d0, 18); const d = new THREE.Mesh(new THREE.SphereGeometry(13, 14, 8, 0, TAU, 0, Math.PI / 2), lamb(0x5a8a78)); d.position.set(x, 20, z); grp.add(d);
        box(9, 38, 9, x - 22, 19, z, 0xf2e8d0); cone(7, 12, x - 22, z, 0x5a8a78, 4, 38); box(9, 38, 9, x + 22, 19, z, 0xf2e8d0); cone(7, 12, x + 22, z, 0x5a8a78, 4, 38); }   // a domed casino hall with two towers
      boats(N(46), -28, 28, 400, 520, 0.4);
      makeLife(); break;
    }
    case 'tokyo': {
      ground(0x2c3036, 900); city(N(92), 50, 200, -100, 100, 300, 520, [steel, dark, pale, 0x607890, 0x2d3a48, 0x7a8896]);
      { const [x, z] = P(-0.42, 420), base = 34, top = 4, c = 0xe85a2a, c2 = 0xf6f0e8, leg = (sx, sz, col) => strut([x + sx * base, 0, z + sz * base], [x + sx * top, 160, z + sz * top], 1.4, col);   // a red and white lattice tower
        for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) leg(sx, sz, c); box(base * 0.9, 2, base * 0.9, x, 56, z, c2); box(top * 7, 2.6, top * 7, x, 118, z, c2); box(top * 3.2, 3, top * 3.2, x, 160, z, c);
        strut([x, 160, z], [x, 222, z], 1, c2); cone(2, 30, x, z, c, 6, 205); }
      { const [x, z] = P(0.36, 470); cyl(3.6, 10, 330, x, 165, z, 0xdfe6ee, 12); for (const y of [250, 305]) { const s = new THREE.Mesh(new THREE.SphereGeometry(y > 300 ? 9 : 13, 12, 8), glass(0xaebccc)); s.position.set(x, y, z); grp.add(s); } cyl(0.5, 2, 70, x, 365, z, 0xdfe6ee, 6); }   // a slender broadcast tower
      water(0x1f3552, -100, 100, 520, 640);
      { const z0 = -560, h0 = 70; for (const x of [-110, 110]) { box(7, h0, 7, x, h0 / 2, z0, 0xdde2e8); } box(520, 3, 12, 0, 12, z0, 0xc9ced6);
        const cb = new THREE.CatmullRomCurve3([new THREE.Vector3(-260, 14, z0), new THREE.Vector3(-110, h0, z0), new THREE.Vector3(0, 24, z0), new THREE.Vector3(110, h0, z0), new THREE.Vector3(260, 14, z0)]); grp.add(new THREE.Mesh(new THREE.TubeGeometry(cb, 40, 1, 4), lamb(0xdde2e8))); }   // a long suspension bridge over the bay
      round(N(60), -100, 100, 220, 300, 0.8, [0x3a6a3a, 0x2f5a30]);
      makeLife(); break;
    }
    case 'leipzig': {
      ground(0x56803f, 900);
      if (!low) { land('patchwork-fields', -1.3, 560, 1.1); land('patchwork-fields', 0.25, 760, 1.5); land('tree-line', 0.95, 620, 1.2); }   // flat country
      water(0x4a6a80, -50, 20, 345, 390);                                                        // a lake beyond the town
      round(N(220), -100, 100, 150, 330, 1.25, [0x3f6e38, 0x4a7a3c, 0x365f30, 0x5a8a3a]); trees(N(70), -100, 100, 190, 330, 1.1, [0x2a5a30, 0x366a38]);
      blocks(N(70), -95, 95, 230, 330, 8, 16, 10, 20, [0xf2ead8, 0xe8dcc0, 0xd8b898, 0xf0e0c8], 0xa8482c);        // the old town: pale walls, red roofs
      { const [x, z] = P(-0.5, 290); box(14, 24, 14, x, 12, z, 0xe6dcc4); box(10, 30, 28, x + 14, 15, z, 0xe6dcc4); cone(7.5, 24, x, z, 0x4e5e52, 4, 24); }   // a church with a spire
      tower(20, 130, 20, 0.14, 420, 0x8a96a4); { const [x, z] = P(0.14, 420); cone(14, 14, x, z, 0x5a6470, 4, 130); }   // a tall tower with a pointed top
      { const [x, z] = P(0.6, 330), stone = 0x8c7e6a; box(62, 8, 44, x, 4, z, stone, -0.6); box(36, 30, 30, x, 23, z, stone, -0.6); cyl(13, 17, 26, x, 51, z, stone, 8); cyl(8, 12, 10, x, 69, z, stone, 8); }   // a massive stone monument
      turbines(N(6), -70, -40, 560, 660, 55);
      makeLife(); break;
    }
    case 'miami': {
      ground(0xd8c8a0, 900);
      water(0x2a8aa8, -100, 100, 440, 900);                                                        // the ocean, out to the horizon
      city(N(56), 45, 160, -90, 90, 300, 420, [0xf4f6f8, 0xe8eef2, 0xfaf4ea, 0xcfe0ea, 0xf2d8d0]);    // white towers along the shore
      blocks(N(60), -100, 100, 190, 290, 5, 12, 12, 26, [0xf6d8c8, 0xc8e8e0, 0xf8ecc8, 0xfaf4ea], null);
      palms(N(190), -100, 100, 130, 330); boats(N(26), -80, 80, 460, 560, 0.4);
      makeLife(); break;
    }
    case 'madrid': {
      ground(0xb89c70, 900);
      land('desert-ridge', -1.1, 520, 1.1, 0.6); land('desert-ridge', 1.2, 540, 1.1, 0.6);          // the dry plateau
      if (!low) { land('jagged-alps', -0.2, 900, 1.5, 0.7); land('snow-range', 0.8, 920, 1.2, 0.8); }  // the far sierra
      for (const [ang, h] of [[0.18, 240], [0.26, 210], [0.34, 250], [0.42, 225]]) tower(26, h, 26, ang, 460, 0x8a9ab0);   // four tall towers
      city(N(30), 30, 80, -80, 0, 330, 420, [cream, tan, 0xd8a878, pale]);
      blocks(N(110), -100, 100, 200, 340, 9, 20, 12, 24, [0xf0e0c0, 0xe8c090, 0xd89a70, 0xf6ead0], 0xa8482c);
      { const [x, z] = P(-0.55, 300); box(46, 24, 30, x, 12, z, 0xe8dcc4, 0.55); cyl(11, 11, 14, x, 31, z, 0xe8dcc4, 14); hemi(x, 38, z, 11, 0x5a6470, 1.3); }   // a domed palace
      round(N(90), -100, 100, 170, 300, 0.8, [0x4a6a30, 0x5a7a38]);
      makeLife(); break;
    }
    case 'rome': {
      ground(0x8a8458, 900);
      if (!low) { land('rolling-hills', -1.0, 620, 1.2, 0.8); land('rolling-hills', 0.9, 620, 1.2, 0.8); land('tree-line', 0, 700, 1.3); }
      blocks(N(120), -100, 100, 210, 370, 9, 20, 12, 24, [0xe8b878, 0xd89460, 0xf0d0a0, 0xc87a50, 0xf4e4c4], 0x9a4a2c);   // ochre walls, terracotta roofs
      { const [x, z] = P(-0.28, 380), stone = 0xe6dac0; box(80, 30, 44, x, 15, z, stone, 0.28); cyl(24, 24, 30, x, 45, z, stone, 18); hemi(x, 60, z, 25, 0x8a9aa4, 1.35); cyl(4, 4, 14, x, 98, z, stone, 8); cone(4, 9, x, z, 0xd8b060, 8, 105); }   // a great domed basilica
      for (const [ang, r, rad] of [[0.34, 330, 13], [0.72, 360, 10], [-0.85, 340, 9]]) { const [x, z] = P(ang, r); cyl(rad, rad, 24, x, 12, z, 0xd8c4a0, 14); hemi(x, 24, z, rad, 0xb8a488, 0.9); }
      for (const [ang, r] of [[0.1, 300], [0.55, 290]]) { const [x, z] = P(ang, r); box(8, 46, 8, x, 23, z, 0xd8a878); cone(6, 8, x, z, 0x9a4a2c, 4, 46); }   // bell towers
      pines(N(95), -100, 100, 140, 300); trees(N(40), -100, 100, 170, 300, 0.8, [0x1f3a24, 0x2a4a2a]);
      makeLife(); break;
    }
    case 'dubai': {
      ground(0xc4a878, 900);
      land('desert-ridge', -1.3, 540, 1.1, 0.7); land('desert-ridge', 1.35, 540, 1.1, 0.7);
      city(N(40), 50, 150, -55, 70, 440, 540, [steel, pale, 0x607890, 0xb8a47c, 0x2d3a48]);
      { const [x, z] = P(-0.12, 375); let y = 0; for (const [r, h] of [[24, 90], [18, 80], [13, 70], [8, 60], [4.5, 50]]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r, h, 9), glass(0xb8ccdc)); s.position.set(x, y + h / 2, z); grp.add(s); y += h; } strut([x, y, z], [x, y + 90, z], 1.4, 0xe4e8ee); }   // a needle of a tower
      { const [x, z] = P(0.55, 330); const sail = new THREE.Mesh(new THREE.ConeGeometry(30, 130, 3), lamb(0xf2f4f6)); sail.scale.z = 0.4; sail.position.set(x, 65, z); sail.rotation.y = -0.55; grp.add(sail); }   // a sail-shaped hotel
      water(0x1c4a68, -100, 100, 300, 350); boats(N(16), -70, 70, 308, 342, 0.3);                        // the creek
      blocks(N(60), -100, 100, 190, 285, 5, 12, 12, 24, [0xe8d6b4, 0xd9c29a, 0xf0e4cc, 0xcfa882], null);
      palms(N(110), -100, 100, 130, 290);
      makeLife(); break;
    }
    case 'shanghai': {
      ground(0x343840, 900);
      city(N(96), 45, 150, -100, 100, 450, 580, [steel, dark, pale, 0x607890, 0x2d3a48, 0x7a8896]);
      water(0x1c2c4c, -100, 100, 320, 385); boats(N(18), -80, 80, 330, 375, 0.3);                        // the river
      { const [x, z] = P(-0.24, 392), pink = 0xc84a8a; for (const [dx, dz] of [[-14, 8], [14, 8], [0, -14]]) strut([x + dx, 0, z + dz], [x, 70, z], 2.4, 0xb8bcc8); cyl(4, 4, 200, x, 100, z, 0xd0d4dc, 10);
        for (const [y, r] of [[74, 20], [178, 14], [222, 6]]) add(new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), lit(pink)), x, y, z); strut([x, 222, z], [x, 268, z], 0.8, 0xd0d4dc); }   // a tower of pink spheres
      { const [x, z] = P(0.18, 420); const t = new THREE.Mesh(new THREE.CylinderGeometry(11, 26, 330, 6), glass(0x9fc0d0)); t.position.set(x, 165, z); grp.add(t); cyl(2, 10, 20, x, 340, z, 0xcfd6dc, 6); }   // the tallest, tapering
      { const [x, z] = P(0.36, 430); for (const dx of [-12, 12]) { const s = new THREE.Mesh(new THREE.BoxGeometry(10, 270, 18), glass(0x8aa0b8)); s.position.set(x + dx, 135, z); grp.add(s); } box(34, 12, 18, x, 276, z, 0x8aa0b8); }   // a tower with a window at the top
      blocks(N(60), -100, 100, 190, 300, 8, 26, 12, 22, [0x5a5e6a, 0x6a6470, 0x4a5262], null);
      round(N(70), -100, 100, 160, 300, 0.8, [0x2f5a34, 0x3a6a3a]);
      makeLife(); break;
    }
    case 'moscow': {
      ground(0xd4dae4, 900);                                                                       // snow on the ground
      city(N(44), 30, 100, -100, 100, 400, 520, [pale, tan, steel, 0x7c8a98]);
      water(0x24344e, -100, 100, 305, 350);                                                        // the river
      { const [x, z] = P(-0.22, 255), red = 0x9a3a30, tops = [0xd8b84a, 0x2f8a5a, 0x3a5ab0, 0xc0392b, 0x2f8a5a]; box(46, 16, 34, x, 8, z, red, 0.22);
        [[0, 0, 7, 46], [-18, 8, 5, 30], [18, 8, 5, 34], [-15, -10, 4.5, 26], [15, -10, 4.5, 28]].forEach(([dx, dz, r, h], i) => { cyl(r * 0.7, r * 0.75, h, x + dx, h / 2, z + dz, i ? red : 0xe8dcc8, 10); onion(x + dx, h, z + dz, r, tops[i]); }); }   // a cathedral of onion domes
      for (const [ang, r, k] of [[0.42, 430, 1], [-0.95, 420, 0.75]]) { const [x, z] = P(ang, r), stone = 0xd8d0c0; let y = 0; for (const [w, h] of [[90, 46], [44, 60], [28, 46], [16, 34]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(w * k, h * k, w * 0.6 * k), glass(stone)); m.position.set(x, y + h * k / 2, z); m.rotation.y = -ang; grp.add(m); y += h * k; } cone(6 * k, 44 * k, x, z, 0xd8b84a, 4, y); }   // tiered towers with spires
      { const [x, z] = P(0.8, 280); box(130, 14, 6, x, 7, z, 0x9a3a30, -0.8); for (const dx of [-48, 0, 48]) { const cx = x + dx * Math.cos(0.8), cz = z + dx * Math.sin(0.8); box(12, 30, 12, cx, 15, cz, 0x9a3a30, -0.8); cone(9, 22, cx, cz, 0x2f6a4a, 4, 30); } }   // a red fortress wall with towers
      blocks(N(80), -100, 100, 190, 300, 9, 20, 14, 28, [0xe8d8b0, 0xd8a890, 0xc8d8d0, 0xe0e4ec], 0xeef2f8);
      trees(N(130), -100, 100, 150, 300, 0.9, [0x9ab0b4, 0x5a7a6a, 0xc8d4dc]);                       // snow-laden firs
      makeLife(); break;
    }
    case 'barcelona': {
      ground(0xa89c78, 900);
      water(0x2a7a9a, 15, 100, 420, 900); boats(N(22), 30, 85, 440, 540, 0.4);                       // the sea to one side
      land('pine-hills', -1.0, 560, 1.3, 1.2); if (!low) land('pine-hills', -0.15, 820, 1.6);       // the hills behind the city
      blocks(N(130), -100, 80, 200, 390, 10, 18, 16, 24, [0xf0dcb8, 0xe0b890, 0xd8a078, 0xf4e8d0], 0xa8542c);
      { const [x, z] = P(-0.16, 310), stone = 0xb8966a; box(48, 26, 30, x, 13, z, stone, 0.16);      // a basilica of tapering spires
        for (const [dx, dz, h] of [[-19, 6, 82], [-7, 9, 100], [7, 9, 100], [19, 6, 82], [0, -8, 130]]) { cyl(2.6, 5, h * 0.7, x + dx, h * 0.35, z + dz, stone, 8); cone(2.6, h * 0.3, x + dx, z + dz, stone, 8, h * 0.7); const tip = new THREE.Mesh(new THREE.SphereGeometry(1.8, 8, 6), lamb(0xd8b060)); tip.position.set(x + dx, h + 1, z + dz); grp.add(tip); } }
      { const [x, z] = P(0.3, 380); const g = new THREE.Mesh(new THREE.SphereGeometry(14, 14, 12), glass(0x7a90b8)); g.scale.set(1, 4.4, 1); g.position.set(x, 61, z); grp.add(g); }   // a rounded tower
      palms(N(50), 0, 100, 150, 340); round(N(80), -100, 40, 150, 300, 0.85, [0x3f6e38, 0x4a7a3c]);
      makeLife(); break;
    }
    case 'buenosaires': {
      ground(0x6a7a50, 900);
      water(0x6a6048, -100, 100, 560, 900);                                                        // the wide brown river
      city(N(62), 45, 130, -100, 100, 390, 520, [pale, cream, tan, 0x8a96a8, 0x607890]);
      { const [x, z] = P(-0.08, 310), white = 0xf2eee4; box(12, 130, 12, x, 65, z, white, 0.08); cone(8.5, 16, x, z, white, 4, 130); }   // the obelisk
      blocks(N(90), -100, 100, 230, 370, 12, 26, 14, 26, [0xe8dcc0, 0xd8c4a8, 0xf0e8d8, 0xc8a890], 0x6a6a74);
      round(N(210), -100, 100, 140, 290, 1.1, [0x3f6e38, 0x4a7a3c, 0x365f30, 0x8a6ab0]);             // parkland, some of it in purple flower
      palms(N(30), -100, 100, 150, 260);
      makeLife(); break;
    }
    case 'montreal': {
      ground(0x4a7038, 900);
      { const [x, z] = P(-0.62, 480); hemi(x, -8, z, 190, 0x35602f, 0.55); const g = []; for (let i = 0; i < N(150); i++) { const a = rnd() * TAU, u = 0.35 + rnd() * 0.62, rr = 190 * u; g.push({ x: x + Math.cos(a) * rr, y: -12 + 104 * Math.sqrt(1 - u * u), z: z + Math.sin(a) * rr, sx: R(5, 9), sy: R(6, 11), sz: R(5, 9), c: [0x2f5a30, 0x3f6e38, 0x5a7a34][(rnd() * 3) | 0] }); } insts(new THREE.SphereGeometry(1, 6, 5), g);
        box(3, 34, 3, x, 112, z, 0xe8ecef); box(16, 3, 3, x, 119, z, 0xe8ecef, 0.62); }             // the wooded hill and its cross
      city(N(48), 55, 170, -30, 60, 380, 500, [steel, dark, pale, 0x607890, 0x7c8a98]);
      water(0x2f5a80, -10, 100, 300, 350); boats(N(12), 10, 80, 308, 342, 0.3);                       // the river
      { const [x, z] = P(0.66, 372); const s = new THREE.Mesh(new THREE.IcosahedronGeometry(34, 2), new THREE.MeshBasicMaterial({ color: 0xc8d0d8, wireframe: true, fog: true })); s.position.set(x, 30, z); grp.add(s); }   // a lattice dome
      blocks(N(80), -100, 100, 200, 290, 8, 18, 12, 22, [0xc89078, 0xa86a54, 0xd8d0c0, 0xb8b4ac], 0x4a5a64);
      round(N(140), -100, 100, 150, 300, 1, [0x3f6e38, 0x4a7a3c, 0x365f30, 0xa8582c]); trees(N(50), -100, 100, 180, 300, 1, [0x2a5a30, 0x366a38]);
      makeLife(); break;
    }
    case 'beijing': {
      ground(0x423c3a, 900);
      if (!low) { land('jagged-alps', -0.7, 900, 1.2, 0.6); land('jagged-alps', 0.8, 900, 1.2, 0.6); }
      city(N(52), 50, 150, -100, 100, 450, 580, [steel, dark, 0x607890, 0x2d3a48, 0x7a8896]);
      { const [x, z] = P(-0.2, 300), blue = 0x2a4a9a, red = 0xb8382a; cyl(34, 38, 7, x, 3.5, z, 0xe8e4da, 24);   // a round temple with three blue roofs
        [[22, 14, 7, 30], [16, 12, 23, 23], [11, 11, 38, 16]].forEach(([r, h, y, roof]) => { cyl(r, r, h, x, y + h / 2, z, red, 20); cone(roof, 9, x, z, blue, 24, y + h - 2); }); cyl(1, 2, 9, x, 58, z, 0xe8c04a, 8); }
      for (const [ang, r, w] of [[0.16, 320, 70], [0.42, 350, 56], [-0.6, 330, 60], [0.85, 300, 44]]) { const [x, z] = P(ang, r); box(w * 1.2, 8, 26, x, 4, z, 0xe0dccf, -ang); box(w, 16, 18, x, 16, z, 0xa8322a, -ang);   // halls under golden tiled roofs
        for (const [y, k] of [[27, 1.15], [38, 0.8]]) { const roofm = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.72, 1, 4).rotateY(Math.PI / 4), lamb(0xd8a030)); roofm.scale.set(w * k, 8, 30 * k); roofm.position.set(x, y, z); roofm.rotation.y = -ang; grp.add(roofm); } box(w * 0.55, 6, 12, x, 32, z, 0xa8322a, -ang); }
      { const [x, z] = P(0.6, 440), c = 0x8aa0b8; for (const dx of [-22, 22]) { const leg = new THREE.Mesh(new THREE.BoxGeometry(18, 170, 20), glass(c)); leg.position.set(x + dx, 85, z); leg.rotation.z = dx > 0 ? 0.1 : -0.1; grp.add(leg); } const top = new THREE.Mesh(new THREE.BoxGeometry(52, 22, 22), glass(c)); top.position.set(x, 172, z); grp.add(top); }   // a leaning, looped tower
      blocks(N(110), -100, 100, 190, 270, 5, 9, 14, 30, [0x8a8a88, 0x9a4a3c, 0x7a7a7c], 0x4a5250);    // low courtyard houses
      round(N(70), -100, 100, 150, 290, 0.8, [0x3a6a3a, 0x8a7a30]);
      makeLife(); break;
    }
    case 'belgrade': {
      ground(0x5a7a42, 900);
      water(0x3a6a8a, -100, 100, 345, 385); water(0x5a7a78, -75, -5, 250, 278); boats(N(10), -60, 60, 352, 378, 0.3);   // the two rivers
      { const [x, z] = P(-0.2, 315), wall = 0xb8a488, roof = 0x8a3a2a; cyl(62, 84, 26, x, 13, z, 0x4a6a34, 16); cyl(58, 62, 12, x, 32, z, wall, 10);   // a fortress on its hill
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3, tx = x + Math.cos(a) * 58, tz = z + Math.sin(a) * 58; cyl(7, 8, 26, tx, 39, tz, wall, 10); cone(9, 12, tx, tz, roof, 10, 52); }
        box(20, 34, 20, x, 55, z, wall, 0.2); cone(15, 14, x, z, roof, 4, 72); }
      { const [x, z] = P(0.36, 430), white = 0xeeebe2; box(70, 40, 70, x, 20, z, white, -0.36); cyl(22, 24, 18, x, 49, z, white, 16); hemi(x, 58, z, 23, 0x5a8a7a, 1); strut([x, 80, z], [x, 92, z], 0.8, 0xd8b060);   // a great white church
        for (const [dx, dz] of [[-28, -28], [28, -28], [-28, 28], [28, 28]]) { cyl(7, 7, 22, x + dx, 51, z + dz, white, 10); hemi(x + dx, 62, z + dz, 8, 0x5a8a7a, 1); } }
      { const [x, z] = P(0.9, 520); for (const dx of [-9, 9]) strut([x + dx, 0, z], [x, 90, z], 1.6, 0xd8dce0); cyl(1.8, 1.8, 130, x, 130, z, 0xd8dce0, 8); cyl(9, 7, 12, x, 140, z, 0xe8ecef, 10); strut([x, 195, z], [x, 225, z], 0.6, 0xc8382a); }   // a broadcast tower
      city(N(20), 30, 80, 40, 100, 440, 520, [pale, tan, steel]);
      blocks(N(100), -100, 100, 200, 250, 6, 12, 12, 22, [0xf2ead8, 0xe8dcc0, 0xd8b898, 0xc8d0d8], 0xa8482c);
      round(N(190), -100, 100, 150, 300, 1.1, [0x3f6e38, 0x4a7a3c, 0x365f30, 0x5a8a3a]);
      makeLife(); break;
    }
    case 'rio': {
      ground(0xd8c494, 900);
      water(0x1f7aa0, -100, 100, 300, 900); boats(N(26), -60, 70, 320, 430, 0.4);                     // the bay
      { const rock = 0x6a5e50, green = 0x2f5a30; const dome = (ang, r, rad, sy) => { const [x, z] = P(ang, r); hemi(x, -4, z, rad * 1.5, green, 0.3); hemi(x, -2, z, rad, rock, sy); }; dome(0.3, 440, 46, 3.1); dome(0.5, 420, 40, 1.5); }   // the rounded granite peaks
      { const [x, z] = P(-0.13, 470), white = 0xeeeae0; cone(110, 96, x, z, 0x2f5a34, 9); cone(38, 36, x, z, 0x5a5248, 7, 66); box(9, 8, 9, x, 105, z, 0xb8b4ac, 0.13); box(7, 30, 6, x, 123, z, white, 0.13); box(32, 5, 5, x, 132, z, white, 0.13); hemi(x, 138, z, 4, white, 1.4); }   // a statue with open arms on the high peak
      if (!low) land('pine-hills', -1.35, 560, 1.3, 1.2);
      blocks(N(150), -100, 100, 185, 290, 8, 34, 10, 22, [0xfaf4ea, 0xf0d6c0, 0xcfe0ea, 0xf6e6b0, 0xe8e8ec], null);
      palms(N(150), -100, 100, 130, 295); round(N(60), -100, -30, 180, 300, 1, [0x2f6a30, 0x3f7a34]);
      makeLife(); break;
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
