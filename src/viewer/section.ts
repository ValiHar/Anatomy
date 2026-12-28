import { BufferAttribute, BufferGeometry, type Mesh, Vector3 } from 'three';
import type { Dissection } from '../model/organs.ts';

type Point = { x: number; y: number };
type Edge = { low: Point; high: Point };

// Clip the actual triangle mesh so the GPU, CPU renderer, raycaster and
// label pass all see the same surface. Only the listed shells are opened.
export function sectionGeometry(g: BufferGeometry, cut: Dissection) {
  const origin = new Vector3(...cut.origin);
  const normal = new Vector3(...cut.normal).normalize();
  const right = new Vector3(normal.z, 0, -normal.x).normalize();
  const up = normal.clone().cross(right);
  const a = g.attributes,
    indices = g.index!.array;
  const p = a.position.array,
    n = a.normal.array,
    oc = a.ao.array;
  const pos: number[] = [],
    norm: number[] = [],
    shade: number[] = [],
    triangles: number[] = [];
  const dist = new Float64Array(oc.length),
    mapped = new Int32Array(oc.length).fill(-1);
  const point = new Vector3();
  for (let i = 0; i < oc.length; i++)
    dist[i] = point
      .fromArray(p, 3 * i)
      .sub(origin)
      .dot(normal);
  function vertex(i: number) {
    if (mapped[i] < 0) {
      mapped[i] = shade.length;
      pos.push(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]);
      norm.push(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]);
      shade.push(oc[i]);
    }
    return mapped[i];
  }
  const ends = new Map<number, Edge[]>(),
    levels = new Set<number>();
  const cache = new Map<number, number>();
  function intersect(i: number, j: number) {
    if (i > j) [i, j] = [j, i];
    const key = i * oc.length + j;
    const existing = cache.get(key);
    if (existing !== undefined) return existing;
    const k = shade.length,
      t = dist[i] / (dist[i] - dist[j]);
    for (let d = 0; d < 3; d++) {
      pos.push(p[3 * i + d] * (1 - t) + p[3 * j + d] * t);
      norm.push(n[3 * i + d] * (1 - t) + n[3 * j + d] * t);
    }
    shade.push(oc[i] * (1 - t) + oc[j] * t);
    cache.set(key, k);
    return k;
  }
  function project(k: number) {
    point.fromArray(pos, k * 3).sub(origin);
    return { x: point.dot(right), y: point.dot(up) };
  }
  for (let f = 0; f < indices.length; f += 3) {
    const face: number[] = [],
      hits: number[] = [];
    for (let d = 0; d < 3; d++) {
      const i = indices[f + d],
        j = indices[f + ((d + 1) % 3)];
      if (dist[i] <= 0) face.push(vertex(i));
      if (dist[i] <= 0 !== dist[j] <= 0) {
        const k = intersect(i, j);
        face.push(k);
        hits.push(k);
      }
    }
    for (let i = 2; i < face.length; i++) triangles.push(face[0], face[i - 1], face[i]);
    if (hits.length !== 2) continue;
    const [low, high] = hits.map(project).sort((a, b) => a.y - b.y);
    if (high.y - low.y < 1e-8) continue;
    levels.add(low.y);
    levels.add(high.y);
    if (!ends.has(low.y)) ends.set(low.y, []);
    ends.get(low.y)!.push({ low, high });
  }
  if (!triangles.length) throw Error('Empty section');
  // Pair boundary crossings between successive heights. Even-odd fill
  // keeps cavities open. Leave unpaired, open source contours uncapped.
  const xAt = ({ low, high }: Edge, y: number) => low.x + ((high.x - low.x) * (y - low.y)) / (high.y - low.y);
  function cap(edge: Edge, y: number) {
    point.copy(origin).addScaledVector(right, xAt(edge, y)).addScaledVector(up, y);
    pos.push(point.x, point.y, point.z);
    norm.push(normal.x, normal.y, normal.z);
    shade.push(220);
  }
  let active: Edge[] = [];
  const rows = [...levels].sort((a, b) => a - b);
  for (let i = 1; i < rows.length; i++) {
    const y = rows[i - 1],
      next = rows[i],
      mid = (y + next) / 2;
    active = active.filter((e) => e.high.y > y).concat(ends.get(y) ?? []);
    if (active.length % 2 || next - y < 1e-8) continue;
    active.sort((a, b) => xAt(a, mid) - xAt(b, mid));
    for (let k = 0; k < active.length; k += 2) {
      const start = shade.length;
      cap(active[k], y);
      cap(active[k + 1], y);
      cap(active[k + 1], next);
      cap(active[k], next);
      triangles.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
  }
  const result = new BufferGeometry();
  result.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
  result.setAttribute('normal', new BufferAttribute(new Float32Array(norm), 3));
  result.setAttribute('ao', new BufferAttribute(new Uint8Array(shade), 1, true));
  result.setAttribute('finish', new BufferAttribute(new Uint8Array(shade.length).fill(a.finish.array[0]), 1));
  result.setIndex(new BufferAttribute(new Uint32Array(triangles), 1));
  result.computeBoundingBox();
  result.computeBoundingSphere();
  return result;
}
export function setSection(mesh: Mesh, cut?: Dissection) {
  const original: BufferGeometry | undefined = mesh.userData.uncut;
  if (original && mesh.userData.cut !== cut) {
    mesh.geometry.dispose();
    mesh.geometry = original;
    delete mesh.userData.uncut;
    delete mesh.userData.cut;
  }
  if (cut && !mesh.userData.uncut) {
    mesh.userData.uncut = mesh.geometry;
    mesh.userData.cut = cut;
    mesh.geometry = sectionGeometry(mesh.geometry, cut);
  }
}
