import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { smoothGeometry } from '@prime-time/engine/figure/body.js';
import { sweatband } from '../src/rigfigures.js';

test('the hair does not poke through the sweatband, on either mesh', () => {
  const band = new THREE.Mesh(sweatband(), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), skin = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
  const ray = new THREE.Raycaster(), axis = new THREE.Vector3(), out = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3();
  const P = band.geometry.attributes.position, I = band.geometry.index;
  for (const lite of [false, true]) {
    const hair = new THREE.Mesh(smoothGeometry('hair', lite), skin);
    let through = 0;
    for (let t = 0; t < I.count; t += 3) {   // the middle of every triangle of the band, looking outward from the head
      out.set(0, 0, 0); for (let k = 0; k < 3; k++) out.add(a.fromBufferAttribute(P, I.getX(t + k))); out.divideScalar(3);
      axis.set(0, out.y, -0.01); const dir = c.subVectors(out, axis), r = dir.length(); ray.ray.origin.copy(axis); ray.ray.direction.copy(dir.normalize());
      if (ray.intersectObject(hair).some((h) => h.distance > r)) through++;
    }
    assert.equal(through, 0, `${lite ? 'lite' : 'full'} hair`);
  }
});
