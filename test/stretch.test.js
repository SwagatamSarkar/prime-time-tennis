// A ball struck wide, low or high is reached for: the body lunges and the racket goes to it (view only).
import test from 'node:test';
import assert from 'node:assert/strict';
const ctx2d = new Proxy({}, { get: (t, k) => (k in t ? t[k] : k === 'createLinearGradient' || k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: (t, k, v) => { t[k] = v; return true; } });
globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx2d }) };
const THREE = await import('three');
const { buildFigure, pose, stretchFor } = await import('../src/rigfigures.js');

test('a comfortable ball needs no stretch; a wide, low or high one does', () => {
  assert.equal(stretchFor('fh', [-0.7, 1, 0.8]).w, 0); assert.equal(stretchFor('bh', [0.6, 1, 0.8]).w, 0);
  for (const [side, hit] of [['fh', [-1.8, 1, 0.8]], ['bh', [1.7, 1, 0.8]], ['fh', [-0.7, 0.15, 0.8]], ['fh', [-0.7, 2.1, 0.8]]]) assert.ok(stretchFor(side, hit).w > 0.5, `${side} ${hit}`);
});

test('on a wide ball the racket gets close to it, on both sides', () => {
  for (const [side, hit] of [['fh', [-1.7, 1, 0.8]], ['bh', [1.6, 1, 0.8]]]) {
    const at = new THREE.Vector3(...hit), miss = (with_) => {
      const f = buildFigure(); f.root.updateMatrixWorld(true);
      for (let i = 0; i < 30; i++) pose(f, 'stroke', { side, p: 0.42, dt: 1 / 60, hit: with_ ? hit : null });
      f.root.updateMatrixWorld(true);
      return f.racket.localToWorld(new THREE.Vector3(0, 0.47, 0)).distanceTo(at);
    };
    const before = miss(false), after = miss(true);
    assert.ok(after < 0.4 && after < before - 0.4, `${side}: ${before.toFixed(2)} -> ${after.toFixed(2)} m`);
  }
});
