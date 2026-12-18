// Seamless, layered mineral plaster texture.
export function createConcreteTexture(THREE) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const image = ctx.createImageData(size, size);
  function hash(x, y, period) {
    let n = Math.imul((x + period) % period, 374761393) ^ Math.imul((y + period) % period, 668265263);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
  }
  function noise(x, y, period) {
    const px = x * period / size, py = y * period / size;
    const ix = Math.floor(px), iy = Math.floor(py);
    const smooth = t => t * t * (3 - 2 * t);
    const fx = smooth(px - ix), fy = smooth(py - iy);
    const a = hash(ix, iy, period) * (1 - fx) + hash(ix + 1, iy, period) * fx;
    const b = hash(ix, iy + 1, period) * (1 - fx) + hash(ix + 1, iy + 1, period) * fx;
    return a * (1 - fy) + b * fy;
  }
  const layers = [[4, 19], [8, 15], [16, 11], [32, 7], [64, 5], [128, 4]];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let value = 160;
    for (const [frequency, amplitude] of layers) value += (noise(x, y, frequency) - .5) * amplitude;
    value += (hash(x, y, size) - .5) * 7;
    const i = (y * size + x) * 4;
    image.data[i] = value + 1; image.data[i + 1] = value + 1; image.data[i + 2] = value - 1;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.encoding = THREE.sRGBEncoding;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}
