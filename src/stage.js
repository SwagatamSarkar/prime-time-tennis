// The people and the ball on court, placed from the match each frame. The match decides everything; the stage only draws it: two players,
// the umpire in the chair, line judges, ball kids and the ball (with its shadow, trail and bounce puffs). Figures and poses come from rigfigures.js (the engine's figure rig).
import * as THREE from 'three';
import { buildBall } from './ball.js';
import { buildFigure, dress, uniform, pose, setCasting } from './rigfigures.js';
import { COURT } from './courts.js';
import { CHAIR } from './view.js';
import { WINNER_SPOT } from './broadcastcam.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const angDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

/** Officials' clothes by venue: the blazer or shirt and trousers. */
const KITS = {
  melbourne: { judge: [0xf0f4fa, 0x14305a], kid: [0x2f6fd8, 0x14305a], ump: [0xf4f6fa, 0x14305a] },
  paris:     { judge: [0xf2efe4, 0x1e4a34], kid: [0x1e4a34, 0x14281e], ump: [0xf4efe0, 0x1e4a34] },
  london:    { judge: [0xe6dcf2, 0x2a1f4a], kid: [0x2a1f4a, 0x1a1428], ump: [0xf2ecf8, 0x2a1f4a] },
  newyork:   { judge: [0xe6f0fa, 0x14305a], kid: [0xffc94a, 0x14305a], ump: [0xf2f6fa, 0x14305a] },
  palmsprings: { judge: [0xfaf0e0, 0x5a3320], kid: [0xe8873a, 0x5a3320], ump: [0xfaf2e6, 0x5a3320] },
  montecarlo:  { judge: [0xf2efe4, 0x16324f], kid: [0x2f5d86, 0x16324f], ump: [0xf6f2e6, 0x16324f] },
  tokyo:       { judge: [0xf4f0f4, 0x1a1f2a], kid: [0xb23a5a, 0x1a1f2a], ump: [0xf6f2f6, 0x1a1f2a] },
  miami:       { judge: [0xfafcfc, 0x164a5e], kid: [0xf0906a, 0x164a5e], ump: [0xfafcfc, 0x164a5e] },
  madrid:      { judge: [0xf6ecd8, 0x2e2038], kid: [0xc0392b, 0x2e2038], ump: [0xf8f0e0, 0x2e2038] },
  rome:        { judge: [0xf2efe4, 0x1c4432], kid: [0x2f5a44, 0x14281e], ump: [0xf6f2e6, 0x1c4432] },
  dubai:       { judge: [0xf6f0e0, 0x1f1b32], kid: [0xc9a45a, 0x1f1b32], ump: [0xf8f2e4, 0x1f1b32] },
  shanghai:    { judge: [0xf4eefa, 0x1a1430], kid: [0x9a4a9a, 0x1a1430], ump: [0xf6f2fa, 0x1a1430] },
  moscow:      { judge: [0xf0f2f6, 0x12141e], kid: [0x8a2a34, 0x12141e], ump: [0xf4f6fa, 0x12141e] },
  barcelona:   { judge: [0xf6eed8, 0x123456], kid: [0x1f5a90, 0x123456], ump: [0xf8f2e0, 0x123456] },
  buenosaires: { judge: [0xf4fafe, 0x1e486e], kid: [0x6aa8d8, 0x1e486e], ump: [0xf6fbff, 0x1e486e] },
  montreal:    { judge: [0xf8efea, 0x481822], kid: [0x8a2a36, 0x481822], ump: [0xfaf2ee, 0x481822] },
  beijing:     { judge: [0xf8ecd4, 0x621712], kid: [0x9a2a22, 0x3a100c], ump: [0xfaf0da, 0x621712] },
  belgrade:    { judge: [0xf0f2f8, 0x182e4c], kid: [0xb83a3a, 0x182e4c], ump: [0xf4f6fa, 0x182e4c] },
  rio:         { judge: [0xfaf6e4, 0x0e4058], kid: [0xf0cc3a, 0x14603a], ump: [0xfcf8e8, 0x0e4058] },
  leipzig:     { judge: [0xf2efe4, 0x20402e], kid: [0x2d5a3e, 0x14281e], ump: [0xf4f2e6, 0x20402e] },
};

/** Where the line judges sit (x, z), facing the middle of the court. */
export const JUDGES = (() => {
  const hL = COURT.halfL, hD = COURT.halfWD, sv = COURT.serviceZ, out = [];
  out.push([3.4, -(hL + 3.9)], [-3.4, hL + 3.9]);                                   // behind each baseline
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) out.push([sx * (hD + 2.0), sz * (hL + 1.1)]);   // the corners
  out.push([-(hD + 2.6), -sv], [hD + 2.6, sv]);                                      // the service line
  return out;
})();
export const KIDS = [[-(COURT.halfW + 1.9), -(COURT.halfL + 3.2)], [COURT.halfW + 1.9, -(COURT.halfL + 3.2)], [-(COURT.halfW + 1.9), COURT.halfL + 3.2], [COURT.halfW + 1.9, COURT.halfL + 3.2], [-(COURT.halfWD + 1.2), -0.2], [COURT.halfWD + 1.0, -0.2]];

function chairMesh(color) {
  const g = new THREE.Group(), m = new THREE.MeshLambertMaterial({ color });
  const s = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), m); s.position.y = 0.42; g.add(s);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.4, 0.05), m); b.position.set(0, 0.64, -0.2); g.add(b);
  for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), m); l.position.set(dx, 0.21, dz); g.add(l); }
  return g;
}

/** The rig's level of detail by role: the four players keep the full figure except on the low tier (lite); officials and ball kids are small and still, so lite everywhere and minimal on the low tier. */
export function figureLods(tier) { const low = tier === 'low'; return { player: low ? 1 : 0, official: low ? 2 : 1 }; }

export class Stage {
  constructor(scene, venue, tier = 'standard') {
    this.venue = venue; this.group = new THREE.Group(); scene.add(this.group);
    const kit = KITS[venue.id] || KITS.melbourne;
    const LOD = figureLods(tier);
    this.players = [0, 1, 2, 3].map(() => { const f = buildFigure({ lod: LOD.player }, this.group); f.shadow = this._shadow(); return f; });
    this.ump = buildFigure({ skin: 1, lod: LOD.official, racket: false }, this.group); uniform(this.ump, { top: kit.ump[0], bottom: kit.ump[1], skin: 1, hair: 0x2a2018 });
    this.ump.root.position.set(CHAIR.x - 0.05, CHAIR.seatY + 0.08, CHAIR.z); this.ump.root.rotation.y = -Math.PI / 2;
    this.judges = JUDGES.map(([x, z], i) => {
      const f = buildFigure({ skin: (i * 2 + 1) % 5, lod: LOD.official, racket: false }, this.group); uniform(f, { top: kit.judge[0], bottom: kit.judge[1], skin: (i * 2 + 1) % 5, hair: i % 3 ? 0x2a2018 : 0x6a5a48, cap: i % 2 ? kit.judge[1] : null });
      f.root.position.set(x, 0, z); f.root.rotation.y = Math.atan2(-x, -z); f.callT = 0; const c = chairMesh(0x1d2430); c.position.set(x, 0, z); c.rotation.y = f.root.rotation.y; this.group.add(c);
      f.root.position.y = -0.03; return f;
    });
    this.kids = KIDS.map(([x, z], i) => {
      const f = buildFigure({ skin: (i + 2) % 5, scale: 0.8, lod: LOD.official, racket: false }, this.group); uniform(f, { top: kit.kid[0], bottom: kit.kid[1], skin: (i + 2) % 5, hair: 0x2a2018, cap: kit.kid[1] });
      f.phase = i * 1.7; f.root.position.set(x, 0, z); f.root.rotation.y = Math.atan2(-x, -z) * 0.5 + (z > 0 ? Math.PI : 0); f.base = f.root.rotation.y; f.mode = i % 3 === 0 ? 'stand' : 'crouch'; f.wait = 2 + i; return f;
    });
    this.marks = [0, 1].map((i) => { const r = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.66, 28), new THREE.MeshBasicMaterial({ color: i ? 0x4cc3ff : 0xffd23a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); r.rotation.x = -Math.PI / 2; r.position.y = 0.02; r.visible = false; this.group.add(r); return r; });
    this.ball = buildBall(); this.group.add(this.ball.group);
    this.sunShadows = false; this.setSunShadows(false);
    this.ballPos = new THREE.Vector3(0, 1, 0); this.t = 0; this.fx = null; this.lastMode = ['', ''];
    this.view = null; this.ballLive = false; this.spin = 0;
    this.cer = null; this.cup = this._cup(); this.cup.visible = false; this.group.add(this.cup);
  }
  /**
   * Slice 2.2: real sun shadows for the four players and the ball only. Officials and ball kids keep no shadow of their own (the roof of draw calls is the
   * reason: a shadow pass draws every mesh that casts), and a part smaller than 4 cm (fingers, face art, catchlights) or see-through does not cast either.
   * The blob under each figure stays, fainter, as the contact shadow. `on` is false on the low tier and with `?shadows=0`.
   */
  setSunShadows(on) {
    this.sunShadows = on;
    for (const f of this.players) { setCasting(f, on, true); f.shadow.material.opacity = on ? 0.2 : 0.32; }
    for (const f of [this.ump, ...this.judges, ...this.kids]) setCasting(f, on, false);
    this.ball.ball.castShadow = on; this.ball.shadow.visible = !on;
  }
  _cup() {
    const g = new THREE.Group(), gold = new THREE.MeshLambertMaterial({ color: 0xf2c640, emissive: 0x5a4208 });
    const pts = [[0.0, 0], [0.11, 0], [0.11, 0.05], [0.05, 0.09], [0.035, 0.2], [0.06, 0.26], [0.14, 0.34], [0.17, 0.46], [0.15, 0.5], [0.12, 0.48], [0.0, 0.3]].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), gold); g.add(body);
    for (const sx of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 6, 12, Math.PI), gold); h.position.set(sx * 0.17, 0.4, 0); h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2; g.add(h); }
    g.scale.setScalar(1.15); return g;
  }
  /** The end of the match: the winner stands at mid-court facing the camera, arms up, then holds the cup. Everyone is placed at once: nobody walks. */
  startCeremony(winner) { this.cer = { winner, t: 0 }; }
  stopCeremony() { this.cer = null; this.cup.visible = false; }
  _ceremony(m, dt) {
    const c = this.cer; c.t += dt; const W = c.winner, lift = c.t >= 1.6, [sx, , sz] = WINNER_SPOT;
    this.players.forEach((f, i) => {
      if (!m.pl[i]) return;
      const won = i % 2 === W, second = i >= 2;
      f.x = won ? sx + (second ? 1.5 : 0) : (second ? 2.8 : -2.8); f.z = won ? sz : -6; f.sitting = false;
      f.root.position.set(f.x, 0, f.z); f.root.rotation.y = 0; f.shadow.position.set(f.x, 0.012, f.z);
      pose(f, !won ? 'dejected' : lift ? (i === W ? 'trophy' : 'wave') : 'celebrate', { dt, t: this.t });
    });
    const w = this.players[W]; this.cup.visible = lift; if (!lift) return;
    const l = w.rig.joints.armL.c, r = w.rig.joints.armR.c;   // the hands the rig reached: the cup sits between them, held by the bowl
    this.cup.position.set((l.x + r.x) / 2, (l.y + r.y) / 2 - 0.44, (l.z + r.z) / 2); this.cup.rotation.y = w.root.rotation.y;
  }
  _shadow() { const m = new THREE.Mesh(new THREE.CircleGeometry(0.5, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.012; m.scale.set(1, 0.8, 1); this.group.add(m); return m; }
  get roots() { return [this.group]; }

  /** Dress the two players for this venue. */
  dressAll(m) {
    this.players.forEach((f, i) => { const on = i < m.pl.length; f.show(on); f.shadow.visible = on; });
    m.pl.forEach((p, i) => { const f = this.players[i], lead = m.pl[i % 2].data.look, look = i >= 2 ? { ...p.data.look, kit: lead.kit, kit2: lead.kit2 } : p.data.look, woman = p.data.draw === 'women'; dress(f, look, { whites: this.venue.whites, woman, left: p.hand < 0 }); f.px = null; });
    this.players.forEach((f, i) => { if (m.pl[i]) { f.x = m.pl[i].x; f.z = m.pl[i].z; } });
  }

  onEvent(e, m, fx) {
    const fxx = fx || this.fx;
    if (e.type === 'bounce' && fxx && e.n >= 1) {
      const surf = this.venue.surface, q = e.close < 0.07, col = surf === 'clay' ? 0xd9895a : surf === 'grass' ? 0xcfe0b0 : 0xe8ecf4;
      const v = this.ballVel || [0, 0, 1];
      fxx.fx.mark(e.x, e.z, v[0], v[2], surf, Math.hypot(v[0], v[2]));
      const dusty = this.venue.signature === 'clay-dust' && !q && !(fxx.look && fxx.look.rain);     // Paris: every bounce throws up the red dust
      if (q || surf === 'clay') fxx.fx.puff(e.x, 0.04, e.z, { color: q ? 0xffffff : col, size: q ? 0.55 : dusty ? 0.7 : 0.4, life: dusty ? 1 : 0.7, up: 0.5, n: q || dusty ? 3 : 1, a: q ? 0.7 : dusty ? 0.45 : 0.35 });
    }
    if (e.type === 'fault' || (e.type === 'point' && (e.reason === 'out' || e.reason === 'net'))) {
      const bx = (m.ball.lastBounce ? m.ball.lastBounce.x : m.ball.x), bz = (m.ball.lastBounce ? m.ball.lastBounce.z : m.ball.z);
      if (e.type === 'fault' || e.reason === 'out') {
        let best = null, bd = 1e9; this.judges.forEach((f, i) => { const d = Math.hypot(JUDGES[i][0] - bx, JUDGES[i][1] - bz); if (d < bd) { bd = d; best = f; } });
        if (best) best.callT = 1.6;
      }
    }
    if (e.type === 'half' || e.type === 'dress') this.dressAll(m);
  }

  /** Place everything for this frame. */
  update(m, dt, fx) {
    this.t += dt; this.fx = fx || this.fx;
    if (this.cer) this._ceremony(m, dt);
    else this.players.forEach((f, i) => { if (m.pl[i]) this._player(f, m.pl[i], m, dt, i); });
    const showMarks = (m.doubles || m.humans.length > 1) && !this.cer && m.phase !== 'between';                       // a ring under each person's player when more than one body is on court
    this.marks.forEach((r, k) => { const hi = m.humans[k]; r.visible = showMarks && hi !== undefined; if (r.visible) r.position.set(m.pl[hi].x, 0.02, m.pl[hi].z); });
    // the umpire follows the ball with his head
    const bz = m.ball.visible ? m.ball.z : 0, ym = -Math.PI / 2 + clamp(bz / 14, -0.9, 0.9) * 0.9;
    this.ump.root.rotation.y = ym; pose(this.ump, 'sit', { dt, t: this.t });
    for (const j of this.judges) { j.callT = Math.max(0, j.callT - dt); pose(j, j.callT > 0 ? 'point' : 'sit', { dt, t: this.t }); if (j.callT > 0) j.root.rotation.y += 0; }
    for (const k of this.kids) {
      k.wait -= dt; if (k.wait < 0) { k.mode = k.mode === 'crouch' ? 'stand' : 'crouch'; k.wait = 3 + Math.random() * 5; }
      pose(k, k.mode, { dt, t: this.t }); k.root.rotation.y = k.base + Math.sin(this.t * 0.7 + k.phase) * 0.12;
    }
    this._ball(m, dt);
  }

  _player(f, p, m, dt, i) {
    f.x = p.x; f.z = p.z; f.root.position.x = p.x; f.root.position.z = p.z; f.root.position.y = 0;
    let yaw = p.yaw; if (p.anim.mode === 'celebrate' && m.phase === 'result') yaw = p.end > 0 ? Math.PI + 0.35 : 0.35;
    f.root.rotation.y = yaw;
    const a = p.anim, spd = Math.hypot(p.vx, p.vz), walkPhase = m.phase === 'result' || m.phase === 'ready' || m.phase === 'intro';
    let mode = a.mode, opts = { dt, t: this.t, side: a.side || 'fh', kind: a.kind || 'topspin', p: a.p || 0, v: spd };
    if (mode === 'fh' || mode === 'bh') { mode = 'stroke'; opts.side = a.side; opts.kind = a.kind || p.lastShot?.kind || 'topspin'; }
    else if (mode === 'run') {
      const lat = p.vx * Math.cos(yaw) - p.vz * Math.sin(yaw), fwd = p.vx * Math.sin(yaw) + p.vz * Math.cos(yaw);
      if (walkPhase && spd < 3.9) { mode = 'walk'; opts.v = 0; }
      else if (Math.abs(lat) > Math.abs(fwd) * 1.15 && spd > 1.6) { mode = 'shuffle'; opts.dir = Math.sign(lat) * (f.lefty ? -1 : 1); }
    } else if (mode === 'ready' && walkPhase) { mode = 'idle'; }
    else if (mode === 'ready' && m.phase === 'flight' && spd > 1.4) { mode = 'run'; }
    // a receiver's backswing prep is only cleared while a ball is coming; after a fault the sim waits in 'result' for over a second, so drop the held half-swing here (view only)
    if (m.phase === 'result' && !p.swing && (mode === 'stroke' || mode === 'volley' || mode === 'smash')) { mode = 'ready'; opts.p = 0; }
    if (mode === 'serve') { opts.p = a.p; opts.kind = a.kind; }
    if (mode === 'smash') opts.p = a.p;
    if (m.phase === 'between') { mode = 'idle'; f.root.rotation.y = p.end > 0 ? Math.PI : 0; }   // the break: stand where the point ended until the wipe
    pose(f, mode, opts); f.lastMode = mode;
    f.shadow.position.set(p.x, 0.012, p.z); f.shadow.scale.set(1, 0.8, 1);
  }

  _ball(m, dt) {
    const b = m.ball, bl = this.ball, live = b.visible && !(m.phase === 'ready');
    if (!live) { bl.group.visible = false; this.ballLive = false; return; }
    bl.group.visible = true;
    const prev = this.ballPos; this.ballVel = [b.vx, b.vy, b.vz];
    this.ballPos.set(b.x, b.y, b.z);
    const moving = m.phase === 'flight' && !b.dead;
    bl.set(b.x, b.y, b.z, 0.015, moving ? clamp(b.wx * 0.0006, -0.6, 0.6) : 0);
    if (moving) { if (!this.ballLive) bl.clearTrail(); bl.pushTrail(b.x, b.y, b.z); } else if (m.phase === 'toss') bl.clearTrail();
    this.ballLive = moving; void prev; void dt;
  }
}
