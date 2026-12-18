// Project plaster at a constant physical scale on every wall face, including
// narrow ends and bevels. Adjacent pieces share the same world coordinates.
export function projectWallUV(geometry, origin, tileSize = 4) {
  const result = geometry.index ? geometry.toNonIndexed() : geometry;
  const position = result.getAttribute('position');
  const normal = result.getAttribute('normal');
  const uv = result.getAttribute('uv');
  for (let i = 0; i < position.count; i += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let j = 0; j < 3; j++) {
      nx += normal.getX(i + j); ny += normal.getY(i + j); nz += normal.getZ(i + j);
    }
    const axis = Math.abs(nx) >= Math.abs(ny) && Math.abs(nx) >= Math.abs(nz) ? 'x'
      : Math.abs(ny) >= Math.abs(nz) ? 'y' : 'z';
    for (let j = 0; j < 3; j++) {
      const k = i + j;
      const x = position.getX(k) + origin.x, y = position.getY(k) + origin.y, z = position.getZ(k) + origin.z;
      uv.setXY(k, (axis === 'x' ? z : x) / tileSize, (axis === 'y' ? z : y) / tileSize);
    }
  }
  uv.needsUpdate = true;
  return result;
}

export function wallMesh(THREE, geometry, material, x, y, z) {
  const origin = new THREE.Vector3(x, y, z);
  const mesh = new THREE.Mesh(projectWallUV(geometry, origin), material);
  mesh.position.copy(origin);
  return mesh;
}
