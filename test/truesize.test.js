// Players are drawn true to life against the court (view only; the sim's reach is unchanged), and the server jumps to meet the toss.
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const { buildFigure, dress } = await import('../src/rigfigures.js');
const { serveHop, SERVE_HOP } = await import('../src/stage.js');
const { PLAYERS } = await import('../src/roster.js');

test('every player is between 1.65 and 2.0 units (metres) of figure scale', () => {
  const f = buildFigure();
  for (const p of PLAYERS) {
    dress(f, p.look, { woman: p.draw === 'women', id: p.id });
    const height = 1.82 * Math.abs(f.root.scale.y);   // the rig stands 1.82 tall at scale 1
    assert.ok(height > 1.65 && height < 2.0, `${p.id}: ${height.toFixed(2)} m`);
  }
});

test('the serve jump is on the ground outside the hit and highest at contact', () => {
  assert.equal(serveHop(0), 0); assert.equal(serveHop(0.4), 0); assert.equal(serveHop(0.9), 0);
  assert.ok(Math.abs(serveHop(0.66) - SERVE_HOP) < 1e-9);
});
