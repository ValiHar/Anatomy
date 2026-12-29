import * as T from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { decode, type Study, type Piece, type Surface } from './model.ts';
import type { Key } from './catalog.ts';
import { el, button, toggle, tooltip, status } from './ui.ts';

async function read(path: string, entries: Surface[], signal?: AbortSignal) {
  const response = await fetch(path, { signal: signal ?? null });
  if (!response.ok || !response.body) throw Error(path);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return decode(new DataView(data), entries);
}

export function createScene(key: Key, study: Study, pick: (item?: Piece) => void) {
  const canvas = el<HTMLCanvasElement>('body');
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12000);
  const controls = new OrbitControls(camera, canvas);
  controls.minZoom = 0.24;
  controls.maxZoom = 40;
  controls.zoomToCursor = true;
  const loader = new T.TextureLoader();
  const textures = new Map<string, T.Texture>();
  const meshes = new Map<number, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
  const all = new Map(study.parts.map((p) => [p.id, p]));
  let scheduled = false,
    ready = false,
    textured = true,
    selected: Piece | undefined,
    isolated = false;
  let visible = new Set<number>();
  function render() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      renderer.render(scene, camera);
      label();
    });
  }
  controls.addEventListener('change', render);
  scene.add(camera, new T.HemisphereLight(0xfff9f2, 0xb0c3dc, 1.42));
  function light(color: number, power: number, x: number, y: number, z: number) {
    const lamp = new T.DirectionalLight(color, power);
    lamp.position.set(x, y, z);
    camera.add(lamp, lamp.target);
  }
  light(0xfff5e9, 1.85, -3, 6, 5);
  light(0xe4f7ff, 0.65, 5, -2, 3);
  light(0xccfff5, 2.1, 2, 3, -4);

  // Only load the image maps used in this preset. Share materials' texture data.
  function map(file: string | undefined, diffuse = false) {
    if (!file || !textured) return null;
    let image = textures.get(file);
    if (!image) {
      image = loader.load(
        key + '/' + file,
        () => {
          update();
          render();
        },
        undefined,
        () => status('Textur nicht verfügbar · Grundfarben aktiv'),
      );
      image.flipY = false;
      image.wrapS = image.wrapT = T.RepeatWrapping;
      if (diffuse) image.colorSpace = T.SRGBColorSpace;
      textures.set(file, image);
    }
    return image.image ? image : null;
  }
  if (study.parts.some((p) => p.diffuse || p.normal))
    toggle('maps', (on) => {
      textured = on;
      update();
    });

  const section = new T.Plane(new T.Vector3(0, -1, 0), 0);
  const sheet = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.46, side: T.DoubleSide, depthWrite: false }),
  );
  const border = new T.LineLoop(new T.BufferGeometry(), new T.LineBasicMaterial({ color: 0x9fffe3 }));
  let loaded = false,
    showPlane = true,
    cut = false;
  if (study.scan) {
    sheet.visible = border.visible = false;
    sheet.geometry.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
    sheet.geometry.setIndex([0, 1, 2, 0, 2, 3]);
    sheet.renderOrder = 2;
    scene.add(sheet, border);
    toggle('plane', (on) => {
      showPlane = on;
      update();
    });
    toggle('clip', (on) => {
      cut = on;
      sheet.material.opacity = cut ? 0.85 : 0.46;
      update();
    });
  }
  let pixelAnchor: T.Vector3 | undefined;
  function setSlice(image: HTMLCanvasElement | null, index: number, pixel?: number) {
    pixelAnchor = undefined;
    const s = study.scan;
    if (!s) return;
    loaded = !!image;
    if (!image) {
      section.constant = s.origin[1] + index * s.step[1];
      update();
      return;
    }
    if (!sheet.material.map) {
      const texture = new T.CanvasTexture(image);
      texture.flipY = false;
      texture.colorSpace = T.SRGBColorSpace;
      texture.generateMipmaps = false;
      texture.minFilter = T.LinearFilter;
      sheet.material.map = texture;
    }
    sheet.material.map.needsUpdate = true;
    const u = new T.Vector3(...s.u),
      v = new T.Vector3(...s.v);
    // The DICOM-derived origin is the centre of pixel zero. Extend to its edges.
    const a = new T.Vector3(...s.origin)
      .addScaledVector(new T.Vector3(...s.step), index)
      .addScaledVector(u, -0.5)
      .addScaledVector(v, -0.5);
    const b = a.clone().addScaledVector(u, s.width),
      c = b.clone().addScaledVector(v, s.height),
      d = a.clone().addScaledVector(v, s.height);
    section.constant = a.y;
    if (pixel !== undefined)
      pixelAnchor = a
        .clone()
        .addScaledVector(u, (pixel % s.width) + 0.5)
        .addScaledVector(v, Math.floor(pixel / s.width) + 0.5);
    for (const g of [sheet.geometry, border.geometry]) {
      if (!g.attributes.position)
        g.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(12), 3));
      [a, b, c, d].forEach((p, i) => g.attributes.position.setXYZ(i, p.x, p.y, p.z));
      g.attributes.position.needsUpdate = true;
      g.computeBoundingSphere();
    }
    update();
  }
  function update() {
    const show = loaded && showPlane && !isolated;
    sheet.visible = border.visible = show;
    for (const p of study.parts) {
      const mesh = meshes.get(p.id);
      if (!mesh) continue;
      const focused = p === selected;
      mesh.visible = focused || (!isolated && visible.has(p.id));
      if (!mesh.visible) continue;
      const mat = mesh.material;
      const faded = selected && !focused;
      const color = map(p.diffuse, true),
        normal = map(p.normal);
      if (color !== mat.map || normal !== mat.normalMap) {
        mat.map = color;
        mat.normalMap = normal;
        mat.needsUpdate = true;
      }
      mat.color.set(color ? (p.textureColor ?? '#ffffff') : p.color);
      mat.emissive.setHex(focused && !isolated ? 0x193b32 : 0);
      mat.opacity = faded ? 0.105 : focused ? 1 : (p.opacity ?? 1);
      mat.transparent = mat.opacity < 1;
      mat.depthWrite = !mat.transparent;
      mat.clippingPlanes = cut && !isolated ? [section] : null;
    }
    render();
  }
  let width = 1,
    height = 1,
    span = 1;
  function resize() {
    width = canvas.clientWidth || 1;
    height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    const unit = span / Math.min(width, height);
    camera.right = (unit * width) / 2;
    camera.left = -camera.right;
    camera.top = (unit * height) / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    render();
  }
  new ResizeObserver(resize).observe(canvas);
  function fit() {
    if (!ready) return;
    const bounds = new T.Box3();
    for (const m of meshes.values()) if (m.visible) bounds.union(m.geometry.boundingBox!);
    if (bounds.isEmpty()) return;
    const size = bounds.getSize(new T.Vector3());
    const initial = study.scan
      ? [0.39, 0.38, 1]
      : key === 'shoulder'
        ? [-0.4, 0.15, 1]
        : key === 'hand'
          ? [0.05, 0.05, 1]
          : [0.12, 0.08, 1];
    const direction = [
      initial,
      [0, 0, 1],
      [0, 0, -1],
      [-1, 0, 0],
      [1, 0, 0],
      [0, 1, 0.0001],
      [0, -1, 0.0001],
    ][angle.selectedIndex];
    bounds.getCenter(controls.target);
    camera.position.copy(controls.target).addScaledVector(new T.Vector3(...direction).normalize(), 4000);
    camera.zoom = 1;
    camera.up.set(0, 1, 0);
    controls.update();
    // Fit the projected bounds with a small margin under any viewport aspect.
    camera.updateMatrixWorld();
    const extent = new T.Box3();
    for (const m of meshes.values())
      if (m.visible) extent.union(m.geometry.boundingBox!.clone().applyMatrix4(camera.matrixWorldInverse));
    const projected = extent.getSize(size);
    span = Math.max(projected.x / width, projected.y / height) * Math.min(width, height) * 1.1;
    resize();
  }
  function zoom(factor: number) {
    camera.zoom = T.MathUtils.clamp(camera.zoom * factor, controls.minZoom, controls.maxZoom);
    camera.updateProjectionMatrix();
    render();
  }
  const angle = el<HTMLSelectElement>('angle');
  angle.onchange = fit;
  function reset() {
    angle.selectedIndex = 0;
    fit();
  }
  button('fit').onclick = reset;
  button('plus').onclick = () => zoom(1.3);
  button('minus').onclick = () => zoom(1 / 1.3);
  canvas.onkeydown = (e) => {
    if (e.key === '+' || e.key === '=') zoom(1.3);
    if (e.key === '-') zoom(1 / 1.3);
    if (e.key.toLowerCase() === 'r') reset();
  };

  // Keep at most one high-resolution specimen mesh and discard stale responses.
  let pending: AbortController | undefined;
  let detail: { mesh: T.Mesh; base: T.BufferGeometry } | undefined;
  async function upgrade(p?: Piece) {
    pending?.abort();
    if (detail) {
      detail.mesh.geometry.dispose();
      detail.mesh.geometry = detail.base;
      detail = undefined;
    }
    const badge = el('quality');
    badge.hidden = true;
    if (!p?.detail || !ready || !isolated) return;
    const job = new AbortController();
    pending = job;
    badge.hidden = false;
    badge.textContent = 'Lade HD …';
    try {
      const [geometry] = await read(key + '/detail/' + p.id + '.bin', [p.detail], job.signal);
      if (job.signal.aborted) {
        geometry.dispose();
        return;
      }
      const mesh = meshes.get(p.id)!;
      detail = { mesh, base: mesh.geometry };
      mesh.geometry = geometry;
      badge.textContent = 'CT · HD · ' + p.detail.triangles.toLocaleString('de-DE') + ' Dreiecke';
      render();
    } catch {
      if (!job.signal.aborted) badge.textContent = 'HD nicht verfügbar';
    }
  }
  function display(ids: Set<number>, part: Piece | undefined, solo: boolean, reset: boolean) {
    const changed = part !== selected || isolated !== solo;
    visible = ids;
    selected = part;
    isolated = solo;
    if (changed) void upgrade(part);
    update();
    if (reset) fit();
  }
  // Pick a real vertex close to the projected centre. The bounding-box centre
  // itself can fall into empty space, particularly on a ring or meniscus.
  const pin = el('pin');
  const leader = document.querySelector<SVGSVGElement>('#leader')!;
  const line = leader.querySelector('line')!,
    circle = leader.querySelector('circle')!;
  function label() {
    pin.hidden = true;
    leader.style.display = 'none';
    if (!selected || !ready || isolated) return;
    const mesh = meshes.get(selected.id)!;
    const positions = mesh.geometry.attributes.position;
    const center = mesh.geometry.boundingBox!.getCenter(new T.Vector3()).project(camera);
    const pos = new T.Vector3();
    let score = Infinity,
      x = 0,
      y = 0;
    for (let i = 0; i < positions.count; i += Math.max(1, Math.floor(positions.count / 450))) {
      pos.fromBufferAttribute(positions, i);
      if (cut && section.distanceToPoint(pos) < 0) continue;
      pos.project(camera);
      if (Math.abs(pos.x) > 0.98 || Math.abs(pos.y) > 0.98) continue;
      const d = (pos.x - center.x) ** 2 + (pos.y - center.y) ** 2 + 0.02 * pos.z;
      if (d < score) {
        score = d;
        x = ((pos.x + 1) * width) / 2;
        y = ((1 - pos.y) * height) / 2;
      }
    }
    if (cut && showPlane && pixelAnchor) {
      const projected = pixelAnchor.clone().project(camera);
      if (Math.abs(projected.x) < 0.98 && Math.abs(projected.y) < 0.98) {
        score = 0;
        x = ((projected.x + 1) * width) / 2;
        y = ((1 - projected.y) * height) / 2;
      }
    }
    if (!Number.isFinite(score)) return;
    if (pin.textContent !== selected.name) pin.textContent = selected.name;
    pin.hidden = false;
    const dx = Math.min(
      width - pin.offsetWidth - 7,
      Math.max(7, x + (x > width / 2 ? -pin.offsetWidth - 50 : 50)),
    );
    const dy = Math.max(
      6,
      Math.min(height - pin.offsetHeight - 6, y + (y > height / 2 ? -52 - pin.offsetHeight : 52)),
    );
    pin.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    leader.style.display = 'block';
    line.setAttribute('x1', String(x));
    line.setAttribute('y1', String(y));
    line.setAttribute('x2', String(dx + pin.offsetWidth / 2));
    line.setAttribute('y2', String(dy + pin.offsetHeight / 2));
    circle.setAttribute('cx', String(x));
    circle.setAttribute('cy', String(y));
  }
  const ray = new T.Raycaster();
  function hit(e: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.left) * 2) / r.width - 1, 1 - ((e.clientY - r.top) * 2) / r.height),
      camera,
    );
    let closest = Infinity,
      item: Piece | undefined;
    for (const [id, m] of meshes) {
      if (!m.visible) continue;
      const hits = ray.intersectObject(m, false);
      const first = hits.find((h) => !cut || isolated || section.distanceToPoint(h.point) >= 0);
      if (first && first.distance < closest) {
        closest = first.distance;
        item = all.get(id);
      }
    }
    return item;
  }
  let down: PointerEvent | undefined,
    hover = 0;
  canvas.onpointerdown = (e) => {
    tooltip();
    down = e.isPrimary && e.button === 0 ? e : undefined;
  };
  canvas.onpointerup = (e) => {
    if (down && Math.hypot(e.clientX - down.clientX, e.clientY - down.clientY) < 5) pick(hit(e));
    down = undefined;
  };
  canvas.onpointermove = (e) => {
    cancelAnimationFrame(hover);
    if (e.buttons || e.pointerType !== 'mouse') return;
    hover = requestAnimationFrame(() => tooltip(e, hit(e)));
  };
  canvas.onpointerleave = () => {
    cancelAnimationFrame(hover);
    tooltip();
  };
  async function load() {
    const data = await read(key + '/model.bin', study.parts);
    study.parts.forEach((p, i) => {
      const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.72 });
      const mesh = new T.Mesh(data[i], material);
      scene.add(mesh);
      meshes.set(p.id, mesh);
    });
    ready = true;
    resize();
    update();
    fit();
    void upgrade(selected);
    status();
  }
  return { load, display, setSlice };
}
