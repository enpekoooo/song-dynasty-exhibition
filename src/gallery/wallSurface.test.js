import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { wallMesh } from './wallSurface.js';

test('wall UVs use physical coordinates on narrow and wide faces', () => {
  const a = wallMesh(THREE, new THREE.BoxGeometry(.3, 6.2, 8), null, 7, 3.1, -4);
  const b = wallMesh(THREE, new RoundedBoxGeometry(.3, 6.2, 8, 2, .035), null, 7, 3.1, -12);
  for (const mesh of [a, b]) {
    const p = mesh.geometry.getAttribute('position');
    const n = mesh.geometry.getAttribute('normal');
    const uv = mesh.geometry.getAttribute('uv');
    for (let i = 0; i < p.count; i += 3) {
      if (Math.abs(n.getX(i)) > .999 && Math.abs(n.getX(i + 1)) > .999 && Math.abs(n.getX(i + 2)) > .999) {
        for (let j = i; j < i + 3; j++) {
          assert.ok(Math.abs(uv.getX(j) - (p.getZ(j) + mesh.position.z) / 4) < 1e-5);
          assert.ok(Math.abs(uv.getY(j) - (p.getY(j) + mesh.position.y) / 4) < 1e-5);
        }
      }
    }
    mesh.geometry.dispose();
  }
});
