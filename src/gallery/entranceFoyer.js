import { hallWidth } from './displayLayout.js';
import { wallMesh } from './wallSurface.js';
import { splitNarrative } from './narrative.js';

export const foyerLength = 16;

export function addEntranceFoyer(THREE, arch, scene, startZ, height, materials, curation, interactive, obstacles, occluders) {
  const { wall, floor, ceiling, trim } = materials;
  const backZ = startZ + foyerLength, centerZ = (startZ + backZ) / 2;
  const half = hallWidth / 2, thickness = .3;
  const addWall = (w, h, d, x, y, z) => {
    const mesh = wallMesh(THREE, new THREE.BoxGeometry(w, h, d), wall, x, y, z);
    scene.add(mesh); occluders.push(mesh);
    return mesh;
  };
  const floorMat = floor.clone();
  for (const key of ['map', 'normalMap', 'roughnessMap']) {
    if (!floor[key]) continue;
    floorMat[key] = floor[key].clone();
    floorMat[key].repeat.set(floor[key].repeat.x, floor[key].repeat.y * foyerLength / materials.roomLength);
    floorMat[key].needsUpdate = true;
  }
  const slab = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, foyerLength), floorMat);
  slab.rotation.x = -Math.PI / 2; slab.position.set(0, 0, centerZ); scene.add(slab);
  const roof = new THREE.Mesh(new THREE.PlaneGeometry(hallWidth, foyerLength), ceiling);
  roof.rotation.x = Math.PI / 2; roof.position.set(0, height, centerZ); scene.add(roof);
  for (const side of [-1, 1]) {
    addWall(thickness, height, foyerLength, side * half, height / 2, centerZ);
    const base = new THREE.Mesh(new THREE.BoxGeometry(.54, .12, foyerLength), trim);
    base.position.set(side * half, .06, centerZ); scene.add(base);
  }
  addWall(hallWidth + thickness, height, thickness, 0, height / 2, backZ);
  obstacles.push({ x: 0, z: backZ, hx: half + .3, hz: .5 });
  // The doorway connects the foyer and the first gallery.
  const opening = 4.6, flankWidth = (hallWidth - opening) / 2;
  for (const side of [-1, 1]) {
    const x = side * (opening / 2 + flankWidth / 2);
    addWall(flankWidth, height, .4, x, height / 2, startZ);
    obstacles.push({ x, z: startZ, hx: flankWidth / 2 + .2, hz: .5 });
  }
  addWall(opening, height - 4.3, .4, 0, (height + 4.3) / 2, startZ);
  const parts = splitNarrative(curation.overviewText, 3);
  const specs = [
    { x: half - thickness / 2 - .008, z: centerZ, angle: -Math.PI / 2, width: foyerLength - 2 },
    { x: 0, z: backZ - thickness / 2 - .008, angle: Math.PI, width: hallWidth - 2 },
    { x: -half + thickness / 2 + .008, z: centerZ, angle: Math.PI / 2, width: foyerLength - 2 }
  ];
  specs.forEach((spec, i) => {
    const face = arch.narrativeFace(curation.overviewTitle, parts[i], spec.width, 4.9, i + 1, 3, '宋代的飲食', true);
    face.position.set(spec.x, height / 2, spec.z); face.rotation.y = spec.angle;
    face.userData = { isIntroBoard: true, exhibit: { title: curation.overviewTitle, creator: '',
      year: '', zone: '展覽總說', desc: curation.overviewText, img: '' } };
    scene.add(face); interactive.push(face);
  });
  const glow = new THREE.MeshBasicMaterial({ color: 0xffebce, toneMapped: false });
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x333638, roughness: .45, metalness: .6 });
  for (let z = startZ + 2; z < backZ - 1; z += 3.3) for (const side of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(.115, .115, .035, 16), ringMat);
    ring.position.set(side * 5.6, height - .025, z); scene.add(ring);
    const lamp = new THREE.Mesh(new THREE.CircleGeometry(.084, 16), glow);
    lamp.rotation.x = Math.PI / 2; lamp.position.set(side * 5.6, height - .045, z); scene.add(lamp);
  }
  const light = new THREE.PointLight(0xfff1dc, 1.4, 22);
  light.position.set(0, height - .5, centerZ); scene.add(light);
}

export function addBoundaryLine(THREE, scene, z) {
  const metal = new THREE.MeshStandardMaterial({ color: 0x746b5a, roughness: .58, metalness: .55 });
  const line = new THREE.Mesh(new THREE.BoxGeometry(hallWidth - .3, .012, .09), metal);
  line.position.set(0, .009, z); scene.add(line);
}
