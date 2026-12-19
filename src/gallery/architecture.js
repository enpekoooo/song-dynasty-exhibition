import { splitNarrative } from './narrative.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export function createArchitectureTools(THREE) {
  const rounded = (w, h, d, r = .025) => new RoundedBoxGeometry(w, h, d, 2, r);
  const contactCanvas = document.createElement('canvas');
  contactCanvas.width = contactCanvas.height = 128;
  const ctx = contactCanvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 12, 64, 64, 64);
  gradient.addColorStop(0, 'rgba(44,32,20,.32)');
  gradient.addColorStop(.65, 'rgba(44,32,20,.14)');
  gradient.addColorStop(1, 'rgba(44,32,20,0)');
  ctx.fillStyle = gradient; ctx.fillRect(0, 0, 128, 128);
  const contactMap = new THREE.CanvasTexture(contactCanvas);
  const shadowMaterial = new THREE.MeshBasicMaterial({ map: contactMap, transparent: true, depthWrite: false });
  const wallShadowCanvas = document.createElement('canvas');
  wallShadowCanvas.width = wallShadowCanvas.height = 256;
  const ws = wallShadowCanvas.getContext('2d');
  ws.shadowColor = 'rgba(40,32,24,.38)'; ws.shadowBlur = 12;
  ws.shadowOffsetX = 3; ws.shadowOffsetY = 5;
  ws.fillStyle = 'rgba(40,32,24,.24)'; ws.fillRect(17, 17, 222, 222);
  const wallShadowMap = new THREE.CanvasTexture(wallShadowCanvas);
  const wallShadowMat = new THREE.MeshBasicMaterial({ map: wallShadowMap, transparent: true, depthWrite: false });
  function wallShadow() {
    return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), wallShadowMat);
  }
  const washCanvas = document.createElement('canvas'); washCanvas.width = 256; washCanvas.height = 512;
  const wc = washCanvas.getContext('2d');
  const washGradient = wc.createRadialGradient(128, 65, 2, 128, 90, 220);
  washGradient.addColorStop(0, 'rgba(255,247,229,.40)');
  washGradient.addColorStop(.45, 'rgba(255,247,229,.15)');
  washGradient.addColorStop(1, 'rgba(255,247,229,0)');
  wc.fillStyle = washGradient; wc.fillRect(0, 0, 256, 512);
  const washMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(washCanvas),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  function wallWash() { return new THREE.Mesh(new THREE.PlaneGeometry(3.8, 5.6), washMat); }
  function contact(w, d, x, z) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMaterial);
    mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, .018, z);
    return mesh;
  }
  function surfaceMaps(texture, strength = 1) {
    const source = texture.image;
    const w = source.width, h = source.height;
    const pixels = source.getContext('2d').getImageData(0, 0, w, h).data;
    const normal = document.createElement('canvas'), rough = document.createElement('canvas');
    normal.width = rough.width = w; normal.height = rough.height = h;
    const nc = normal.getContext('2d'), rc = rough.getContext('2d');
    const n = nc.createImageData(w, h), r = rc.createImageData(w, h);
    const light = (x, y) => pixels[(((y + h) % h) * w + (x + w) % w) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      const nx = (light(x - 1, y) - light(x + 1, y)) * strength;
      const ny = (light(x, y - 1) - light(x, y + 1)) * strength;
      const length = Math.sqrt(nx * nx + ny * ny + 1);
      n.data[i] = (nx / length * .5 + .5) * 255;
      n.data[i + 1] = (ny / length * .5 + .5) * 255;
      n.data[i + 2] = (1 / length * .5 + .5) * 255; n.data[i + 3] = 255;
      const v = 185 + light(x, y) * 55;
      r.data[i] = r.data[i + 1] = r.data[i + 2] = v; r.data[i + 3] = 255;
    }
    nc.putImageData(n, 0, 0); rc.putImageData(r, 0, 0);
    const make = canvas => {
      const map = new THREE.CanvasTexture(canvas);
      map.wrapS = map.wrapT = THREE.RepeatWrapping;
      map.repeat.copy(texture.repeat);
      return map;
    };
    return { normalMap: make(normal), roughnessMap: make(rough) };
  }
  const metal = new THREE.MeshStandardMaterial({ color: 0x34373a, roughness: .52, metalness: .65 });
  const grain = document.createElement('canvas'); grain.width = 128; grain.height = 512;
  const gc = grain.getContext('2d'); gc.fillStyle = '#ad875e'; gc.fillRect(0, 0, 128, 512);
  for (let i = 0; i < 160; i++) {
    const x = (i * 37) % 128;
    gc.strokeStyle = i % 3 ? 'rgba(76,48,24,.12)' : 'rgba(255,227,174,.16)';
    gc.beginPath(); gc.moveTo(x, 0); gc.bezierCurveTo(x + 4, 160, x - 4, 350, x, 512); gc.stroke();
  }
  const grainMap = new THREE.CanvasTexture(grain); grainMap.encoding = THREE.sRGBEncoding;
  const timber = new THREE.MeshStandardMaterial({ map: grainMap, ...surfaceMaps(grainMap, 2), roughness: .82 });
  const plaster = document.createElement('canvas'); plaster.width = plaster.height = 128;
  const pc = plaster.getContext('2d'); const noise = pc.createImageData(128, 128);
  for (let i = 0; i < noise.data.length; i += 4) {
    const v = 120 + ((i * 73 + (i >> 5) * 19) % 24);
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = v; noise.data[i + 3] = 255;
  }
  pc.putImageData(noise, 0, 0);
  const plasterMaps = surfaceMaps({ image: plaster, repeat: new THREE.Vector2(3, 5) }, 2);
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xe3ded4, ...plasterMaps,
    normalScale: new THREE.Vector2(.18, .18), roughness: .95 });
  function narrativeFace(title, text, width, height, step, total, subtitle = '', large = false) {
    const canvas = document.createElement('canvas');
    const scale = Math.min(2048 / width, 1024 / height);
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    const c = canvas.getContext('2d');
    const w = canvas.width, h = canvas.height;
    const pad = Math.round(Math.min(w, h) * (large ? .055 : .075));
    const usable = w - pad * 2;
    c.fillStyle = '#514b42'; c.font = '500 ' + Math.round(h * (large ? .034 : .029)) + 'px sans-serif';
    c.fillText(subtitle, pad, h * .09, usable * .65);
    c.textAlign = 'right';
    c.fillText(String(step).padStart(2, '0') + ' / ' + String(total).padStart(2, '0'), w - pad, h * .09);
    c.textAlign = 'left';
    c.fillStyle = '#292722'; c.font = 'bold ' + Math.round(h * (large ? .10 : .064)) + 'px "Noto Serif TC", serif';
    c.fillText(title, pad, h * (large ? .21 : .18), usable);
    c.fillStyle = '#817363';
    c.fillRect(pad, h * (large ? .245 : .215), Math.min(usable, h * .13), Math.max(2, h * .003));
    const top = h * (large ? .29 : .28), bottom = h * (large ? .91 : .9);
    const leading = large ? 1.52 : 1.48;
    function wrap(size) {
      c.font = (large ? '500 ' : '') + size + 'px sans-serif';
      const lines = []; let line = '';
      for (const ch of text || '') {
        if (ch === '\n') { lines.push(line); line = ''; continue; }
        if (line && c.measureText(line + ch).width > usable) { lines.push(line); line = ''; }
        line += ch;
      }
      if (line) lines.push(line);
      return lines;
    }
    // Fit the complete passage within the available wall area.
    let low = 3, high = Math.round(h * (large ? .085 : .042)), size = low;
    while (low <= high) {
      const mid = Math.floor((low + high) / 2);
      if (wrap(mid).length * mid * leading <= bottom - top) { size = mid; low = mid + 1; }
      else high = mid - 1;
    }
    const lines = wrap(size);
    c.fillStyle = '#302c26'; c.font = (large ? '500 ' : '') + size + 'px sans-serif'; c.textBaseline = 'top';
    lines.forEach((line, i) => c.fillText(line, pad, top + i * size * leading));
    if (large && step < total) {
      c.fillStyle = '#655b4e'; c.font = '500 ' + Math.round(h * .028) + 'px sans-serif';
      c.textAlign = 'right'; c.fillText('續讀  →', w - pad, h * .95);
    }
    const map = new THREE.CanvasTexture(canvas); map.encoding = THREE.sRGBEncoding;
    map.anisotropy = 4;
    return new THREE.Mesh(new THREE.PlaneGeometry(width, height),
      new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, fog: false }));
  }
  function column(zone, index, z, height) {
    const group = new THREE.Group();
    const body = new THREE.Mesh(rounded(3.4, height - .18, 3.4, .055), pillarMat);
    body.position.set(0, (height + .18) / 2, z); group.add(body);
    const plinth = new THREE.Mesh(rounded(3.46, .16, 3.46, .035), pillarMat);
    plinth.position.set(0, .09, z); group.add(plinth, contact(5.8, 5.8, 0, z));
    const parts = splitNarrative(zone.introText, 4);
    const interactive = [];
    for (let side = 0; side < 4; side++) {
      const angle = side * Math.PI / 2;
      const face = narrativeFace(zone.introTitle, parts[side], 2.92, 3.89, side + 1, 4, zone.name);
      face.position.set(Math.sin(angle) * 1.707, height / 2 + .05, z + Math.cos(angle) * 1.707);
      face.rotation.y = angle;
      face.userData = { isIntroBoard: true, exhibit: { title: zone.introTitle, creator: '策展團隊導言',
        year: '', zone: zone.name, desc: zone.introText, img: '' } };
      group.add(face); interactive.push(face);
    }
    return { group, interactive };
  }
  function bench(x, z) {
    const group = new THREE.Group();
    for (let i = 0; i < 12; i++) {
      const slat = new THREE.Mesh(rounded(.105, .075, 1.9, .018), timber);
      slat.position.set(x + (i - 5.5) * .13, .47, z); group.add(slat);
    }
    for (const dz of [-.67, .67]) {
      const leg = new THREE.Mesh(rounded(1.28, .38, .10, .018), metal);
      leg.position.set(x, .23, z + dz); group.add(leg);
      const foot = new THREE.Mesh(rounded(1.35, .045, .20, .012), metal);
      foot.position.set(x, .035, z + dz); group.add(foot);
    }
    group.add(contact(2.5, 3.1, x, z));
    return group;
  }
  function reservedPanel(height, shadowDepth) {
    const group = new THREE.Group();
    const board = new THREE.Mesh(rounded(2.65, 3.05, .12),
      new THREE.MeshStandardMaterial({ color: 0xf1eee6, roughness: .91 }));
    group.add(board);
    const shadow = wallShadow(); shadow.position.z = -shadowDepth + .006;
    shadow.scale.set(3.23, 3.72, 1); group.add(shadow);
    const canvas = document.createElement('canvas'); canvas.width = 512; canvas.height = 128;
    const c = canvas.getContext('2d'); c.fillStyle = '#716b61'; c.font = '24px sans-serif';
    c.textAlign = 'center'; c.fillText('展位預留', 256, 70);
    const map = new THREE.CanvasTexture(canvas); map.encoding = THREE.sRGBEncoding;
    const label = new THREE.Mesh(new THREE.PlaneGeometry(1.15, .29),
      new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false }));
    label.position.set(0, -1.23, .063); group.add(label);
    const length = height - 1.525;
    const cable = new THREE.CylinderGeometry(.009, .009, length, 8);
    for (const x of [-.9, .9]) {
      const wire = new THREE.Mesh(cable, metal);
      wire.position.set(x, 1.525 + length / 2, 0); group.add(wire);
      const clip = new THREE.Mesh(new THREE.BoxGeometry(.055, .1, .065), metal);
      clip.position.set(x, 1.525, 0); group.add(clip);
    }
    return group;
  }
  return { rounded, surfaceMaps, metal, column, bench, wallShadow, wallWash, reservedPanel, narrativeFace };
}
