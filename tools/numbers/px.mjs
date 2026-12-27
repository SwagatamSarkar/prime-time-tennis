// Slice 1.4: how big the ball is on screen at the Broadcast camera for a laptop and phone sizes. Usage: node tools/numbers/px.mjs
import { broadcastFrame } from '../../src/broadcastcam.js';
import { COURT } from '../../src/courts.js';
console.log('ball radius in the game (m):', COURT.ball, ' (a real ball is 0.0335)');
for (const [name, W, H] of [['laptop 1920x1080', 1920, 1080], ['phone 844x390', 844, 390], ['phone 667x375', 667, 375], ['portrait 390x844', 390, 844]]) {
  const a = W / H, f = broadcastFrame(a), th = f.pitch * Math.PI / 180, tv = Math.tan(f.hfov * Math.PI / 360) / a, fpx = (H / 2) / tv;
  const fwd = [0, -Math.sin(th), -Math.cos(th)], up = [0, Math.cos(th), -Math.sin(th)];
  const proj = (x, y, z) => { const r = [x - f.pos[0], y - f.pos[1], z - f.pos[2]], zc = r[0] * fwd[0] + r[1] * fwd[1] + r[2] * fwd[2], yc = r[0] * up[0] + r[1] * up[1] + r[2] * up[2]; return { zc, px: W / 2 + r[0] / zc * fpx, py: H * (0.5 + f.shift) - yc / zc * fpx }; };
  const out = [`${name}: hfov ${f.hfov.toFixed(1)} pitch ${f.pitch.toFixed(1)}`];
  for (const [lab, z] of [['near baseline', 11.9], ['net', 0], ['far baseline', -11.9]]) {
    const p = proj(0, 0.3, z), d = 2 * COURT.ball / p.zc * fpx, pxm = fpx / p.zc;      // ball diameter px; px per metre across; down-court px per metre
    const q = proj(0, 0.3, z - 1), perM = Math.abs(q.py - p.py);
    out.push(`  ${lab}: ball ${d.toFixed(1)} px, 1 m across = ${pxm.toFixed(0)} px, 1 m along the court = ${perM.toFixed(0)} px`);
  }
  console.log(out.join('\n'));
}
