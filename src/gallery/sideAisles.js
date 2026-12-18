import { hallWidth, wingOuterX, dividerInset, wingInset, dividerThickness, outerWallThickness } from './displayLayout.js';
import { wallMesh } from './wallSurface.js';

export function addSideAisles(THREE, arch, scene, bounds, materials, obstacles, occluders) {
  const { startZ, endZ } = bounds;
  const { wall, floor, concrete, recess, trim } = materials;
  const half = hallWidth / 2, centerZ = (startZ + endZ) / 2;
  const dividerLength = startZ - endZ - 2 * dividerInset;
  const wingLength = startZ - endZ - 2 * wingInset;
  const wingWidth = wingOuterX - half, height = 6.2;
  const floorMat = floor.clone();
  for (const key of ['map', 'normalMap', 'roughnessMap']) {
    if (!floor[key]) continue;
    floorMat[key] = floor[key].clone();
    floorMat[key].repeat.set(floor[key].repeat.x * wingWidth / hallWidth,
      floor[key].repeat.y * wingLength / (startZ - endZ));
    floorMat[key].needsUpdate = true;
  }
  for (const side of [-1, 1]) {
    const x = side * (half + wingWidth / 2);
    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(wingWidth, wingLength), floorMat);
    floorMesh.rotation.x = -Math.PI / 2; floorMesh.position.set(x, 0, centerZ); scene.add(floorMesh);
    const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(wingWidth, wingLength), recess);
    ceiling.rotation.x = Math.PI / 2; ceiling.position.set(x, height + .35, centerZ); scene.add(ceiling);
    const soffit = new THREE.Mesh(arch.rounded(3.8, .2, wingLength, .04), concrete);
    soffit.position.set(x, height + .12, centerZ); scene.add(soffit);
    const wallHeight = height + .35;
    const divider = wallMesh(THREE, arch.rounded(dividerThickness, wallHeight, dividerLength, .035),
      wall, side * half, wallHeight / 2, centerZ);
    scene.add(divider);
    occluders.push(divider);
    obstacles.push({ x: side * half, z: centerZ, hx: .5, hz: dividerLength / 2 + .35 });
    const outer = wallMesh(THREE, new THREE.BoxGeometry(outerWallThickness, height + .35, wingLength + .3),
      wall, side * wingOuterX, (height + .35) / 2, centerZ);
    scene.add(outer);
    occluders.push(outer);
    const base = new THREE.Mesh(new THREE.BoxGeometry(.54, .12, wingLength), trim);
    base.position.set(side * wingOuterX, .06, centerZ); scene.add(base);
    // Close the red-marked returns between galleries and the side-aisle caps.
    const returnLength = wingInset + .15;
    for (const z of [startZ - returnLength / 2, endZ + returnLength / 2]) {
      const wallReturn = wallMesh(THREE, new THREE.BoxGeometry(dividerThickness, wallHeight, returnLength),
        wall, side * half, wallHeight / 2, z);
      scene.add(wallReturn); occluders.push(wallReturn);
      obstacles.push({ x: side * half, z, hx: .5, hz: returnLength / 2 + .3 });
    }
    for (const z of [startZ - wingInset, endZ + wingInset]) {
      // Meet the outer wall at its inside face without overlapping coplanar tops.
      const capStart = half + dividerThickness / 2;
      const capWidth = wingOuterX - outerWallThickness / 2 - capStart;
      const capX = side * (capStart + capWidth / 2);
      const cap = wallMesh(THREE, new THREE.BoxGeometry(capWidth, height + .35, .3),
        wall, capX, (height + .35) / 2, z);
      scene.add(cap);
      occluders.push(cap);
      obstacles.push({ x, z, hx: wingWidth / 2 + .25, hz: .55 });
    }
    const light = new THREE.SpotLight(0xfff1dc, .8, 16, Math.PI / 3, .85);
    light.position.set(x, height - .25, centerZ);
    light.target.position.set(side * wingOuterX, 2.7, centerZ); scene.add(light, light.target);
    const lamp = new THREE.Mesh(new THREE.PlaneGeometry(.18, .18),
      new THREE.MeshBasicMaterial({ color: 0xffebce, toneMapped: false }));
    lamp.rotation.x = Math.PI / 2; lamp.position.set(x, height + .01, centerZ); scene.add(lamp);
  }
}

export function horizontalLimit(z, bounds) {
  const inWing = bounds.some(b => b.index > 0 && z <= b.startZ - wingInset && z >= b.endZ + wingInset);
  return inWing ? wingOuterX - .4 : hallWidth / 2 - .7;
}
