// The timing aids on screen (slice 1.4): the landing marker on the court, the contact ring around the ball, and the early/late word.
// View only: it reads the match (through level.js) and never changes it. The level (easy, standard, pro) decides what is shown.
import * as THREE from 'three';
import { landingPoint, pressIn, timingWord, BRIEF_MARK_S, RING_LEAD_S } from './level.js';
import { LAG } from './game.js';

const GOLD = '#d6e83a';
const TONE = { perfect: '#d6e83a', good: '#ffffff', early: '#7cc8ff', late: '#ffae5a', stretch: '#e6b8ff', miss: '#ff8a78' };

export class Aids {
  /** `overlay`: a full-screen canvas for the ring; `wordEl`: the element the word appears in. */
  constructor(scene, overlay, wordEl) {
    this.scene = scene; this.cv = overlay; this.g = overlay.getContext('2d'); this.wordEl = wordEl;
    this.mark = new THREE.Group();
    const mat = (o) => new THREE.MeshBasicMaterial({ color: 0xd6e83a, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.disc = new THREE.Mesh(new THREE.CircleGeometry(0.3, 40), mat(0.55)); this.ringM = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.62, 48), mat(0.9));
    for (const o of [this.disc, this.ringM]) { o.rotation.x = -Math.PI / 2; o.renderOrder = 20; this.mark.add(o); }
    this.mark.position.y = 0.04; this.mark.visible = false; scene.add(this.mark);
    this.tgt = new THREE.Group();                                       // the serve target (slice 1.5): a dot, and the ellipse a serve scatters in
    const tm = (o) => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    this.tDot = new THREE.Mesh(new THREE.CircleGeometry(0.22, 32), tm(0.85)); this.tEll = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 64), tm(0.7));
    for (const o of [this.tDot, this.tEll]) { o.rotation.x = -Math.PI / 2; o.renderOrder = 21; this.tgt.add(o); }
    this.tgt.position.y = 0.05; this.tgt.visible = false; scene.add(this.tgt);
    this.fade = 0; this.hold = null; this.wordT = 0; this.v = new THREE.Vector3(); this.dpr = 1;
  }
  /** `on`: aids allowed right now (a human match, not a replay or cutscene); `level`: the LEVELS entry. */
  update(m, camera, level, on, dt) {
    const g = this.g, W = innerWidth, H = innerHeight, dpr = Math.min(3, devicePixelRatio || 1);
    if (this.cv.width !== Math.round(W * dpr) || this.cv.height !== Math.round(H * dpr)) { this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    // the landing marker
    let a = 0;
    const lp = on && m && level.marker !== 'none' ? landingPoint(m) : null;
    if (lp && (level.marker === 'full' || m.tFlight < BRIEF_MARK_S + 0.15)) {
      this.hold = { x: lp.x, z: lp.z }; this.fade = 1;
      a = level.marker === 'full' ? 1 : Math.min(1, (BRIEF_MARK_S + 0.15 - m.tFlight) / 0.15);
      const pulse = 1 + 0.12 * Math.sin(performance.now() / 110), close = Math.max(0, Math.min(1, lp.t / 0.6));
      this.ringM.scale.setScalar(pulse * (1 + 0.7 * close));              // the outer ring closes on the spot as the ball arrives
    } else if (this.hold && this.fade > 0) { this.fade = Math.max(0, this.fade - dt / 0.25); a = this.fade; this.ringM.scale.setScalar(1); }   // after the bounce it fades out where it was
    if (this.hold && a > 0.01) { this.mark.position.set(this.hold.x, 0.04, this.hold.z); this.mark.visible = true; this.disc.material.opacity = 0.5 * a; this.ringM.material.opacity = 0.9 * a; } else { this.mark.visible = false; if (!lp) this.hold = null; }
    // the serve target: where the stick aims, and (Standard) the ellipse a serve lands in about seven times in ten (1.6 spreads)
    const tg = on && m && level.serveTarget !== 'none' ? m.serveTarget() : null;
    if (tg) { this.tgt.position.set(tg.x, 0.05, tg.z); this.tDot.scale.setScalar(1); this.tEll.visible = level.serveTarget === 'scatter'; this.tEll.scale.set(tg.sx * 1.6, tg.sz * 1.6, 1); this.tgt.visible = true; } else this.tgt.visible = false;
    // the contact ring: closes on the ball; gold inside the perfect window
    const p = on && m && level.ring ? pressIn(m, LAG) : null;
    if (p !== null && p < RING_LEAD_S && p > -0.1 && m.ball.visible) {
      this.v.set(m.ball.x, m.ball.y, m.ball.z).project(camera);
      if (this.v.z < 1) {
        const x = (this.v.x * 0.5 + 0.5) * W, y = (0.5 - this.v.y * 0.5) * H, r0 = 12, k = Math.max(0, p) / RING_LEAD_S, perfect = Math.abs(p) < 0.025;
        g.lineWidth = 2; g.strokeStyle = perfect ? GOLD : '#ffffffcc'; g.beginPath(); g.arc(x, y, r0 + 46 * k, 0, 6.2832); g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = '#d6e83acc'; g.beginPath(); g.arc(x, y, r0, 0, 6.2832); g.stroke();
      }
    }
    if (this.wordT > 0) { this.wordT -= dt; if (this.wordT <= 0) this.wordEl.className = ''; }
  }
  /** The word for the human's swing (a `hit` or `whiff` event); `where` is the world point to float it from. */
  showWord(e, camera, where, whiff = false) {
    const w = timingWord({ tms: e.tms ?? 0, dlat: e.dlat ?? 0, side: e.side || 'fh', whiff });
    this.v.set(where.x, where.y, where.z).project(camera);
    const x = Math.max(60, Math.min(innerWidth - 60, (this.v.x * 0.5 + 0.5) * innerWidth)), y = Math.max(40, (0.5 - this.v.y * 0.5) * innerHeight);
    const el = this.wordEl; el.textContent = w.text; el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.color = TONE[w.tone];
    el.className = ''; void el.offsetWidth; el.className = 'show'; this.wordT = 1.0; this.last = w;
    return w;
  }
  clear() { this.mark.visible = false; this.tgt.visible = false; this.hold = null; this.fade = 0; this.wordEl.className = ''; this.wordT = 0; this.g.clearRect(0, 0, this.cv.width, this.cv.height); }
}
