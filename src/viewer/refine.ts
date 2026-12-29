import { Box3, BufferAttribute, Matrix4, type BufferGeometry, type OrthographicCamera } from 'three';
import { bodyParts, type Part } from '../model/catalog.ts';
import { lookup } from '../model/components.ts';
import { contextAssemblies } from '../model/study.ts';
import { decodeGeometry } from './decode.ts';
import type { Parts } from './renderer.ts';

// Only replace complete body meshes. The individual viewer owns the split
// assemblies, the section cutter owns its shells, and linked context views
// may share attributes with the original geometry.
export function bodyRefinement(
  parts: Parts,
  base: Record<string, BufferGeometry>,
  camera: OrthographicCamera,
  versions: Record<string, string>,
  busy?: (loading: boolean) => void,
) {
  const candidates = bodyParts.filter(({ id }) => base[id] && versions[id] && !contextAssemblies.has(id));
  const touch = globalThis.matchMedia?.('(pointer: coarse)').matches;
  const limit = touch ? 4 : 6;
  const budget = touch ? 1_000_000 : 2_000_000;
  const cache = new Map<string, BufferGeometry>();
  const costs = new Map<string, number>();
  let pending: AbortController | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let plan = '';

  function eligible(id: string) {
    const mesh = parts[id];
    return (
      mesh?.visible &&
      !mesh.material.uniforms.reference?.value &&
      !mesh.userData.uncut &&
      (mesh.geometry === base[id] || mesh.geometry === cache.get(id))
    );
  }

  function rank(selected: string, coords?: ReadonlyMap<Part, [number, number]>) {
    // When labels are enabled the existing ID pass has already excluded
    // occluded surfaces and sorted the survivors by visible pixel count.
    const visible = new Map<string, number>();
    for (const p of coords?.keys() ?? []) {
      const id = p.parentId ?? p.id;
      if (!visible.has(id)) visible.set(id, visible.size);
    }
    const focus = lookup[selected]?.parentId ?? selected;
    const vp = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const matrix = new Matrix4(),
      box = new Box3();
    const ranked: { id: string; score: number }[] = [];
    for (const { id } of candidates) {
      if (!eligible(id) || (visible.size && !visible.has(id) && id !== focus)) continue;
      box.copy(base[id].boundingBox!).applyMatrix4(matrix.multiplyMatrices(vp, parts[id].matrixWorld));
      const l = Math.max(-1, box.min.x),
        r = Math.min(1, box.max.x);
      const b = Math.max(-1, box.min.y),
        t = Math.min(1, box.max.y);
      if (r <= l || t <= b || box.min.z > 1 || box.max.z < -1) continue;
      const area = (r - l) * (t - b);
      const d2 = ((r + l) ** 2 + (t + b) ** 2) / 4;
      const population = 1 + (visible.get(id) ?? 0) * 0.3;
      // Avoid replacing near-ties when label anchors move a few pixels
      // after a swap, which can otherwise trigger further downloads.
      const score =
        id === focus
          ? Infinity
          : (Math.sqrt(area) * (cache.has(id) ? 1.15 : 1)) / ((1 + 6 * d2) * population);
      ranked.push({ id, score });
    }
    return ranked
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((o) => o.id);
  }

  function restore(id: string, geo: BufferGeometry) {
    if (parts[id]?.geometry === geo) parts[id].geometry = base[id];
  }
  function release(id: string, geo: BufferGeometry) {
    restore(id, geo);
    cache.delete(id);
    geo.dispose();
  }
  function cancel() {
    clearTimeout(timer);
    pending?.abort();
    if (pending) busy?.(false);
    pending = undefined;
    plan = '';
  }
  function clear() {
    cancel();
    for (const [id, geo] of cache) release(id, geo);
  }
  function online() {
    return /^https?:$/.test(globalThis.location?.protocol) && globalThis.navigator?.onLine !== false;
  }

  async function load(ids: string[], signal: AbortSignal, redraw: () => void) {
    let remaining = budget;
    let resident = 0;
    for (const id of cache.keys()) resident += costs.get(id)!;
    // Load in priority order, one at a time. Read triangle counts from the
    // packed range headers before allocating vertex and index arrays.
    for (const id of ids) {
      if (signal.aborted || !online()) return;
      if (!eligible(id) || (costs.get(id) ?? 0) > remaining) continue;
      if (!cache.has(id)) {
        try {
          const res = await fetch('./detail/' + id + '.bin?v=' + versions[id], { signal });
          if (!res.ok || !res.body) continue;
          const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
          if (signal.aborted) return;
          const view = new DataView(raw);
          let triangles = 0;
          for (let i = 0; i < lookup[id].sources.length; i++)
            triangles += view.getUint32(i * 8 + 4, true) / 3;
          if (!Number.isInteger(triangles) || triangles <= base[id].index!.count / 3) continue;
          costs.set(id, triangles);
          if (triangles > remaining || !eligible(id)) continue;
          // A newly focused surface takes precedence over less important
          // cached meshes. Release them before decoding the replacement.
          for (let i = ids.length - 1; i >= 0 && resident + triangles > budget; i--) {
            const key = ids[i],
              geo = cache.get(key);
            if (!geo) continue;
            resident -= costs.get(key)!;
            release(key, geo);
          }
          const geo = decodeGeometry(view, [id])[id];
          // Only the two byte attributes still point into the decompressed
          // network buffer. Copy them so the cache can release that buffer.
          for (const key of ['finish', 'ao']) {
            const attr = geo.attributes[key];
            geo.setAttribute(key, new BufferAttribute(attr.array.slice(), attr.itemSize, attr.normalized));
          }
          cache.set(id, geo);
          resident += triangles;
        } catch {
          // A missing file, old deployment or failed connection leaves the
          // complete base model usable. Don't retry on every hover.
          continue;
        }
      }
      remaining -= costs.get(id)!;
    }
    if (signal.aborted) return;
    let changed = false;
    for (const [id, geo] of cache) {
      if (!eligible(id)) release(id, geo);
      else if (parts[id].geometry === base[id]) {
        parts[id].geometry = geo;
        changed = true;
      }
    }
    if (changed) redraw();
  }
  function update(
    zoom: number,
    moving: boolean,
    selected: string,
    redraw: () => void,
    coords?: ReadonlyMap<Part, [number, number]>,
  ) {
    if (zoom < 1.6 || !online()) return clear();
    if (moving) {
      cancel();
      for (const [id, geo] of cache) restore(id, geo);
      return;
    }
    const ids = rank(selected, coords);
    if (!ids.length) return clear();
    const next = selected + '|' + [...ids].sort().join(' ');
    if (next === plan) return;
    cancel();
    plan = next;
    for (const [id, geo] of cache) if (!ids.includes(id)) release(id, geo);
    pending = new AbortController();
    const { signal } = pending;
    busy?.(true);
    timer = setTimeout(
      async () => {
        try {
          await load(ids, signal, redraw);
        } finally {
          if (!signal.aborted) {
            pending = undefined;
            busy?.(false);
          }
        }
      },
      touch ? 260 : 160,
    );
  }
  return { update, clear };
}
