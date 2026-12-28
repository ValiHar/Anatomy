import { readFileSync as read } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Vector3, type BufferGeometry } from 'three';
import { catalog, type Vector } from '../src/model/catalog.ts';
import { lookup } from '../src/model/components.ts';
import { decodeGeometry, splitGeometry } from '../src/viewer/decode.ts';
import { register } from './geometry.ts';
export function meshes(hd = false) {
  const decode = (file: string, ids?: string[]) => {
    const b = gunzipSync(read(file));
    return decodeGeometry(new DataView(b.buffer, b.byteOffset, b.byteLength), ids);
  };
  const cache: Record<string, BufferGeometry> = hd ? {} : decode('assets/geometry.gz');
  return (id: string) => {
    const parent = lookup[id].parentId ?? id;
    if (!cache[parent]) cache[parent] = decode('dist/detail/' + parent + '.bin', [parent])[parent];
    if (!cache[id]) Object.assign(cache, splitGeometry(catalog[parent], cache[parent]));
    return cache[id];
  };
}
export function points(g: BufferGeometry) {
  const a = g.attributes.position.array;
  const out: Vector[] = [];
  for (let i = 0; i < a.length; i += 3) out.push([a[i], a[i + 1], a[i + 2]]);
  return out;
}
export function obj(
  id: string,
  tree: 'isa' | 'partof' | '3',
  group: 'rumpfgefaesse' | 'kopfgefaesse' = 'rumpfgefaesse',
  hd = false,
) {
  const dir =
    tree === '3'
      ? '.cache/BodyParts3D_3.0_obj_' + (hd ? '95' : '99')
      : '.cache/' + tree + '4/' + tree + '_BP3D_4.0_obj_99';
  const out: Vector[] = [];
  for (const l of read(dir + '/' + id + '.obj', 'utf8').split('\n'))
    if (l.startsWith('v ')) {
      const [x, y, z] = l.slice(2).trim().split(/\s+/).map(Number);
      out.push(tree === '3' ? [x, z, -y - 100] : (register(group, x, z, -y - 100) as Vector));
    }
  return out;
}
export const round = (n: number) => Math.round(n * 100) / 100;
export function bounds(g: BufferGeometry) {
  const b = g.boundingBox!;
  return {
    min: b.min.toArray().map(round),
    max: b.max.toArray().map(round),
    center: b.getCenter(new Vector3()).toArray().map(round),
  };
}
export function dist(a: Vector, b: Vector) {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}
export function nearest(a: Vector[], b: Vector[]) {
  let best = Infinity,
    i0 = a[0],
    j0 = b[0];
  if (!a.length || !b.length) throw Error('empty region');
  // Sort on the largest dimension and prune by the current upper bound.
  const extent = [0, 1, 2].map((k) => {
    let lo = Infinity,
      hi = -Infinity;
    for (const p of b) {
      lo = Math.min(lo, p[k]);
      hi = Math.max(hi, p[k]);
    }
    return hi - lo;
  });
  const k = extent.indexOf(Math.max(...extent)),
    axis = b.slice().sort((x, y) => x[k] - y[k]);
  for (const x of a) {
    let l = 0,
      r = axis.length;
    while (l < r) {
      const m = (l + r) >> 1;
      if (axis[m][k] < x[k]) l = m + 1;
      else r = m;
    }
    for (const s of [-1, 1])
      for (let i = s < 0 ? l - 1 : l; i >= 0 && i < axis.length; i += s) {
        const y = axis[i];
        if ((x[k] - y[k]) ** 2 >= best) break;
        const d = dist(x, y);
        if (d < best) {
          best = d;
          i0 = x;
          j0 = y;
        }
      }
  }
  return { distance: round(Math.sqrt(best)), a: i0.map(round), b: j0.map(round) };
}
// Intersections of a line through (x,y) with actual mesh faces in the z direction.
export function section(g: BufferGeometry, x: number, y: number) {
  const a = g.attributes.position.array,
    k = g.index!.array;
  const out: number[] = [];
  for (let f = 0; f < k.length; f += 3) {
    const i = 3 * k[f],
      j = 3 * k[f + 1],
      h = 3 * k[f + 2],
      dx = a[j] - a[i],
      dy = a[j + 1] - a[i + 1],
      ex = a[h] - a[i],
      ey = a[h + 1] - a[i + 1],
      det = dx * ey - dy * ex;
    if (!det) continue;
    const u = ((x - a[i]) * ey - (y - a[i + 1]) * ex) / det,
      v = ((y - a[i + 1]) * dx - (x - a[i]) * dy) / det;
    if (u >= 0 && v >= 0 && u + v <= 1) out.push(a[i + 2] * (1 - u - v) + a[j + 2] * u + a[h + 2] * v);
  }
  return out.sort((a, b) => a - b);
}
