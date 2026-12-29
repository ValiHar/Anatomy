import * as T from 'three';
import type { Pose } from '../viewer/navigation.ts';
import { spread } from '../viewer/explode.ts';
import { placeColumn } from '../viewer/placement.ts';
import { decode, type Study, type Piece, type Surface } from './model.ts';
import type { Key } from './catalog.ts';
import { finishMaterial } from './material.ts';
import { el, toggle, status } from './ui.ts';
async function read(path: string, entries: Surface[], signal?: AbortSignal) {
  const response = await fetch(path, { signal: signal ?? null });
  if (!response.ok || !response.body) throw Error(path);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  return decode(new DataView(data), entries);
}

export interface SharedView {
  renderer: T.WebGLRenderer | undefined;
  resize: (width: number, height: number) => void;
}
export function createScene(
  key: Key,
  study: Study,
  view: SharedView,
  pose: Pose,
  signal: AbortSignal,
  render: () => void,
  pick: (item?: Piece) => void,
) {
  const dir = 'studies/' + key + '/';
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12000);
  const loader = new T.TextureLoader();
  const textures = new Map<string, T.Texture>();
  const meshes = new Map<number, T.Mesh<T.BufferGeometry, T.MeshStandardMaterial>>();
  const all = new Map(study.parts.map((p) => [p.id, p]));
  const switchTextures = el<HTMLInputElement>('textures');
  const texturesOn = { value: switchTextures.checked };
  let ready = false,
    selected: Piece | undefined,
    isolated = false;
  let visible = new Set<number>();
  let offsets: Record<string, T.Vector3> | undefined;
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
    if (!file || !texturesOn.value) return null;
    let image = textures.get(file);
    if (!image) {
      image = loader.load(
        dir + file,
        () => {
          if (!signal.aborted) update();
        },
        undefined,
        () => {
          if (!signal.aborted) status('Textur nicht verfügbar · Grundfarben aktiv');
        },
      );
      image.flipY = false;
      image.wrapS = image.wrapT = T.RepeatWrapping;
      if (diffuse) image.colorSpace = T.SRGBColorSpace;
      textures.set(file, image);
    }
    return image.image ? image : null;
  }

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
  let scanning = !!study.scan;
  const clipping = () => scanning && cut && !isolated && !separated;
  function update() {
    const show = scanning && loaded && showPlane && !isolated && !separated;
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
      mat.clippingPlanes = clipping() ? [section] : null;
    }
    render();
  }
  let width = 1,
    height = 1,
    separated = false;
  const meshById: Record<string, T.Mesh> = {};
  function draw(w: number, h: number, moving: boolean, panel: boolean) {
    if (!view.renderer || !w || !h || signal.aborted) return;
    const ratio = Math.min(2, Math.max(1.35, devicePixelRatio));
    view.resize(Math.floor(w * ratio), Math.floor(h * ratio));
    if (!ready) {
      view.renderer.clear();
      return;
    }
    width = w;
    height = h;
    const progress = isolated || visible.size < 2 ? 0 : pose.progress;
    const showScan = !!study.scan && !el('scan').hidden;
    const apart = progress > 0;
    if (separated !== apart || texturesOn.value !== switchTextures.checked || scanning !== showScan) {
      scanning = showScan;
      texturesOn.value = switchTextures.checked;
      separated = apart;
      update();
    }
    const { pitch, yaw, zoom, panX, panY } = pose;
    const direction = new T.Vector3(
      Math.sin(yaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(yaw) * Math.cos(pitch),
    );
    camera.position.copy(direction).multiplyScalar(4500);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    // Cache the exploded layout for the visible subset. Markers and hit tests
    // use the actual mesh translations. At zero every offset is exactly zero.
    if (progress && !offsets)
      offsets = spread(
        study.parts.filter((p) => visible.has(p.id)),
        meshById,
        w / h,
        camera.quaternion,
      );
    const bounds = new T.Box3();
    const box = new T.Box3();
    for (const [id, m] of meshes) {
      if (!m.visible) continue;
      if (progress && offsets?.[id]) m.position.copy(offsets[id]).multiplyScalar(progress);
      else m.position.set(0, 0, 0);
      bounds.union(
        box.copy(m.geometry.boundingBox!).translate(m.position).applyMatrix4(camera.matrixWorldInverse),
      );
    }
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new T.Vector3()),
      size = bounds.getSize(new T.Vector3());
    const labels = pose.labels && !isolated && !selected && w >= 350 && h > 280 && !panel;
    const margin = labels ? Math.min(480, w * 0.41) : Math.min(108, w * 0.13);
    const scale = Math.max(size.x / (w - margin), size.y / (h * 0.91), 0.0001) / zoom;
    camera.left = center.x - (w / 2 + panX) * scale;
    camera.right = camera.left + w * scale;
    camera.top = center.y + (h / 2 + panY) * scale;
    camera.bottom = camera.top - h * scale;
    camera.updateProjectionMatrix();
    view.renderer.localClippingEnabled = clipping();
    view.renderer.render(scene, camera);
    view.renderer.localClippingEnabled = false;
    label(panel);
    if (labels && !moving && !clipping()) captions(size.x / scale);
    else clearCaptions();
  }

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
      const [geometry] = await read(dir + 'detail/' + p.id + '.bin', [p.detail], job.signal);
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
  function display(ids: Set<number>, part: Piece | undefined, solo: boolean) {
    const changed = part !== selected || isolated !== solo;
    if (ids !== visible || isolated !== solo) offsets = undefined;
    visible = ids;
    selected = part;
    isolated = solo;
    if (changed) void upgrade(part);
    update();
  }
  // Pick a real vertex close to the projected centre. The bounding-box centre
  // itself can fall into empty space, particularly on a ring or meniscus.
  const pin = el('pin');
  const leader = document.querySelector<SVGSVGElement>('#leader')!;
  const line = leader.querySelector('line')!,
    circle = leader.querySelector('circle')!;
  function label(panel: boolean) {
    pin.hidden = true;
    leader.style.display = 'none';
    if (panel || !pose.labels || !selected || !ready || isolated) return;
    const mesh = meshes.get(selected.id)!;
    const positions = mesh.geometry.attributes.position;
    const center = mesh.geometry.boundingBox!.getCenter(new T.Vector3()).add(mesh.position).project(camera);
    const pos = new T.Vector3();
    let score = Infinity,
      x = 0,
      y = 0;
    for (let i = 0; i < positions.count; i += Math.max(1, Math.floor(positions.count / 450))) {
      pos.fromBufferAttribute(positions, i);
      pos.add(mesh.position);
      if (clipping() && section.distanceToPoint(pos) < 0) continue;
      pos.project(camera);
      if (Math.abs(pos.x) > 0.98 || Math.abs(pos.y) > 0.98) continue;
      const d = (pos.x - center.x) ** 2 + (pos.y - center.y) ** 2 + 0.02 * pos.z;
      if (d < score) {
        score = d;
        x = ((pos.x + 1) * width) / 2;
        y = ((1 - pos.y) * height) / 2;
      }
    }
    if (clipping() && showPlane && pixelAnchor) {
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
  function hit(x: number, y: number) {
    if (!ready) return;
    ray.setFromCamera(new T.Vector2(x * 2 - 1, 1 - y * 2), camera);
    const box = new T.Box3();
    let closest = Infinity,
      item: Piece | undefined;
    for (const [id, m] of meshes) {
      if (!m.visible || !ray.ray.intersectsBox(box.copy(m.geometry.boundingBox!).translate(m.position)))
        continue;
      const hits = ray.intersectObject(m, false);
      const first = hits.find((h) => !clipping() || section.distanceToPoint(h.point) >= 0);
      if (first && first.distance < closest) {
        closest = first.distance;
        item = all.get(id);
      }
    }
    return item;
  }
  const layer = el('studyLabels');
  function clearCaptions() {
    if (layer.childElementCount) layer.replaceChildren();
  }
  function captions(span: number) {
    // Test visibility before labelling. A probe that lands on an occluding
    // structure labels the foreground hit, never the hidden target.
    const candidates = [...meshes.values()]
      .filter((m) => m.visible)
      .sort((a, b) => b.geometry.boundingSphere!.radius - a.geometry.boundingSphere!.radius);
    const compact = width < 550;
    const count =
      pose.labelMode === 'compact'
        ? 4
        : pose.labelMode === 'parts'
          ? 14
          : compact
            ? 4
            : pose.zoom > 1.3
              ? 11
              : 7;
    const used = new Set<number>();
    const positions: {
      x: number;
      y: number;
      w: number;
      h: number;
      tx: number;
      ty: number;
      button: HTMLButtonElement;
    }[] = [];
    const latin = el<HTMLInputElement>('latin').checked;
    const labelWidth = Math.floor(Math.min(245, width * (compact ? 0.29 : 0.232)));
    const tools = el('tools').getBoundingClientRect();
    const viewport = el('view').getBoundingClientRect();
    const safeRight = tools.top >= viewport.bottom ? 8 : Math.max(8, viewport.right - tools.left + 5);
    const gap = Math.min(width * 0.29, span / 2 + 20);
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    const nodes = document.createDocumentFragment();
    nodes.append(svg);
    layer.classList.toggle('compact', compact);
    for (const m of candidates.slice(0, 42)) {
      if (used.size >= count) break;
      const c = m.geometry.boundingBox!.getCenter(new T.Vector3()).add(m.position).project(camera);
      const x = (width * (1 + c.x)) / 2,
        y = (height * (1 - c.y)) / 2;
      if (
        x < 40 ||
        x > width - 50 ||
        y < 8 ||
        y > height - 8 ||
        positions.some((q) => Math.hypot(q.x - x, q.y - y) < 34)
      )
        continue;
      const p = hit(x / width, y / height);
      if (!p || used.has(p.id)) continue;
      used.add(p.id);
      const left = x <= width / 2;
      const b = document.createElement('button');
      b.className = left ? 'left' : 'right';
      b.style.width = labelWidth + 'px';
      b.title = p.name;
      b.dataset.piece = String(p.id);
      const name = document.createElement('span');
      name.textContent = p.name;
      b.append(name);
      if (latin && p.latin) {
        const small = document.createElement('small');
        small.lang = 'la';
        small.textContent = p.latin;
        b.append(small);
      }
      b.onclick = () => pick(p);
      nodes.append(b);
      positions.push({
        x,
        y,
        w: labelWidth,
        h: 0,
        tx: left
          ? Math.max(6, width / 2 - gap - labelWidth)
          : Math.min(width - labelWidth - safeRight, width / 2 + gap),
        ty: 0,
        button: b,
      });
    }
    // Measure both names in the actual font before resolving overlaps.
    layer.replaceChildren(nodes);
    for (const entry of positions) entry.h = entry.button.offsetHeight;
    const ordered = document.createDocumentFragment();
    for (const side of [true, false]) {
      const column = positions.filter((p) => p.x <= width / 2 === side);
      while (column.length && !placeColumn(column, 8, height - 8, 7)) column.pop()!.button.remove();
      for (const { x, y, w, h, tx, ty, button } of column) {
        ordered.append(button);
        button.style.left = tx + 'px';
        button.style.top = ty + 'px';
        const line = document.createElementNS(svgNS, 'path'),
          dot = document.createElementNS(svgNS, 'circle');
        const cy = ty + h / 2,
          end = side ? tx + w : tx;
        const bend = x + Math.sign(end - x) * Math.min(Math.abs(cy - y), Math.abs(end - x) * 0.75);
        line.setAttribute('d', 'M' + x + ' ' + y + ' L' + bend + ' ' + cy + ' H' + end);
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
        dot.setAttribute('r', '3.5');
        svg.append(line, dot);
      }
    }
    layer.append(ordered);
  }
  signal.addEventListener(
    'abort',
    () => {
      pending?.abort();
      for (const m of meshes.values()) {
        m.geometry.dispose();
        m.material.dispose();
      }
      detail?.base.dispose();
      for (const image of textures.values()) image.dispose();
      sheet.material.map?.dispose();
      for (const m of [sheet, border]) {
        m.geometry.dispose();
        m.material.dispose();
      }
    },
    { once: true },
  );
  async function load() {
    if (!view.renderer) {
      status('3D benötigt WebGL 2. Bitte Hardwarebeschleunigung aktivieren.');
      return;
    }
    const data = await read(dir + 'model.bin', study.parts, signal);
    if (signal.aborted) {
      for (const g of data) g.dispose();
      return;
    }
    study.parts.forEach((p, i) => {
      const material = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.72 });
      finishMaterial(key, p, data[i], material, texturesOn);
      const mesh = new T.Mesh(data[i], material);
      scene.add(mesh);
      meshes.set(p.id, mesh);
      meshById[p.id] = mesh;
    });
    ready = true;
    update();
    void upgrade(selected);
    status();
  }
  return { load, display, setSlice, draw, hit };
}
