import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { addSideAisles } from './sideAisles.js';

test('wall returns close the gallery joins while leaving side-aisle entrances open', () => {
  const scene = new THREE.Scene(), obstacles = [], occluders = [];
  const material = new THREE.MeshStandardMaterial();
  const arch = { rounded: (w, h, d) => new THREE.BoxGeometry(w, h, d) };
  addSideAisles(THREE, arch, scene, { startZ: 0, endZ: -26.5 },
    { wall: material, floor: material, concrete: material, recess: material, trim: material }, obstacles, occluders);
  scene.updateMatrixWorld(true);
  function crossesReturn(side, z) {
    const ray = new THREE.Raycaster(new THREE.Vector3(side * 6, 3, z),
      new THREE.Vector3(side, 0, 0), 0, 2);
    return ray.intersectObjects(occluders).length > 0;
  }
  for (const side of [-1, 1]) {
    assert.ok(crossesReturn(side, -.75));
    assert.ok(crossesReturn(side, -25.75));
    assert.equal(crossesReturn(side, -2.8), false);
    assert.equal(crossesReturn(side, -23.7), false);
  }
  scene.traverse(object => object.geometry?.dispose());
  material.dispose();
});
