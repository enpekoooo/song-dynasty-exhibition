export function mountMagnifier() {
  const controller = new AbortController();
  const listen = (target, type, handler) => target.addEventListener(type, handler, { signal: controller.signal });
  const stage = document.getElementById('zoomStage');
  const img = document.getElementById('modalImg');
  const lens = document.getElementById('zoomLens');
  const toggle = document.getElementById('zoomToggle');
  const range = document.getElementById('zoomLevel');
  const label = document.getElementById('zoomValue');
  let enabled = false;
  let point = { x: .5, y: .5 };
  function draw() {
    const zoom = Number(range.value);
    label.textContent = zoom.toFixed(1) + '×';
    const w = img.clientWidth, h = img.clientHeight;
    if (!enabled || !w || !h || !img.complete || !img.naturalWidth) {
      lens.hidden = true;
      return;
    }
    const diameter = Math.min(150, w, h), radius = diameter / 2;
    const x = point.x * w, y = point.y * h;
    lens.style.width = lens.style.height = diameter + 'px';
    lens.style.left = Math.max(radius, Math.min(w - radius, x)) + 'px';
    lens.style.top = Math.max(radius, Math.min(h - radius, y)) + 'px';
    lens.style.backgroundImage = 'url(' + JSON.stringify(img.currentSrc || img.src) + ')';
    lens.style.backgroundSize = (w * zoom) + 'px ' + (h * zoom) + 'px';
    lens.style.backgroundPosition = (radius - x * zoom) + 'px ' + (radius - y * zoom) + 'px';
    lens.hidden = false;
  }
  function setEnabled(value) {
    enabled = value;
    toggle.setAttribute('aria-pressed', String(value));
    toggle.textContent = value ? '關閉放大鏡' : '開啟放大鏡';
    draw();
  }
  function locate(event) {
    const r = img.getBoundingClientRect();
    if (!r.width || !r.height) return;
    point = { x: Math.max(0, Math.min(1, (event.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (event.clientY - r.top) / r.height)) };
    draw();
  }
  listen(toggle, 'click', () => setEnabled(!enabled));
  listen(range, 'input', draw);
  listen(range, 'change', draw);
  listen(stage, 'pointermove', event => { if (enabled) locate(event); });
  listen(stage, 'pointerdown', event => {
    if (!enabled) return;
    stage.setPointerCapture(event.pointerId);
    locate(event);
  });
  listen(stage, 'keydown', event => {
    const directions = { ArrowLeft: [-.05, 0], ArrowRight: [.05, 0], ArrowUp: [0, -.05], ArrowDown: [0, .05] };
    if (!enabled || !directions[event.key]) return;
    event.preventDefault();
    const [dx, dy] = directions[event.key];
    point.x = Math.min(1, Math.max(0, point.x + dx));
    point.y = Math.min(1, Math.max(0, point.y + dy));
    draw();
  });
  listen(img, 'load', draw);
  listen(img, 'error', () => { lens.hidden = true; });
  const observer = new ResizeObserver(draw);
  observer.observe(img);
  listen(window, 'resize', draw);
  listen(document, 'gallery-photo-change', () => { point = { x: .5, y: .5 }; setEnabled(false); });
  listen(document, 'gallery-detail-open', () => { point = { x: .5, y: .5 }; setEnabled(false); });
  draw();
  return () => { controller.abort(); observer.disconnect(); };
}
