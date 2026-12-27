import * as T from 'three';
import { materials } from '../model/materials.ts';
import { catalog, meshIds, sourceId, type Part } from '../model/catalog.ts';

// Binary layout is written by scripts/geometry.ts. Extraction stays independent
// of the DOM so the same decoder runs in the model round-trip tests.
export function decodeGeometry(bytes: DataView, ids = meshIds) {
  let idx = 0;
  const read = (n: number, step: number) => {
    let o = idx;
    idx += n * step;
    return o;
  };

  const geometries: Record<string, T.BufferGeometry> = {};
  const materialCount = Object.keys(materials).length;
  for (const id of ids) {
    let n = 0,
      t = 0;
    const ranges = catalog[id].sources.map((src) => {
      const start = n,
        first = t;
      const vertices = bytes.getUint32(read(1, 4), true);
      const indices = bytes.getUint32(read(1, 4), true);
      if (!vertices || !indices || indices % 3) throw Error('Mesh range ' + src);
      n += vertices;
      t += indices;
      return { id: sourceId(src), start, first, vertices, indices };
    });
    if (n * 17 + t * 4 > bytes.byteLength - idx) throw Error('Incomplete mesh ' + id);
    let pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      ind = new Uint32Array(t);
    for (let j = 0; j < 3; j++) {
      let sum = 0;
      for (let i = 0; i < n; i++) {
        sum += bytes.getInt32(read(1, 4), true);
        pos[i * 3 + j] = sum / 64;
      }
      for (let i = 0; i < n; i++) nor[i * 3 + j] = bytes.getInt8(read(1, 1)) / 127;
    }
    const mt = new Uint8Array(bytes.buffer, bytes.byteOffset + read(n, 1), n),
      ao = new Uint8Array(bytes.buffer, bytes.byteOffset + read(n, 1), n);
    for (let i = 0, last = 0; i < t; i++) {
      last = last + bytes.getInt32(read(1, 4), true);
      ind[i] = last;
    }
    if (!n || !t || t % 3 || ind.some((k) => k >= n)) throw Error('Geometrie ' + id);
    let g = new T.BufferGeometry();
    g.userData.ranges = ranges;
    g.setAttribute('position', new T.BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    g.setAttribute('finish', new T.BufferAttribute(mt, 1));
    g.setAttribute('ao', new T.BufferAttribute(ao, 1, true));
    g.setIndex(new T.BufferAttribute(ind, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();

    if (mt.some((v) => v >= materialCount)) throw Error('Material ' + id);
    geometries[id] = g;
  }
  if (idx !== bytes.byteLength) throw Error('Unexpected mesh data');
  return geometries;
}

// Attribute slices share the packed assembly's memory. Only the local
// indices must change when a part becomes independently selectable.
export interface Range {
  id: string;
  start: number;
  first: number;
  vertices: number;
  indices: number;
}
// A hit on a packed mesh still identifies one source model. The raycaster
// gives us a triangle number, while the decoder stores index offsets.
export function hitPart(id: string, geometry: T.BufferGeometry, face: number) {
  const ranges: Range[] | undefined = geometry.userData.ranges;
  if (!ranges || ranges.length < 2) return id;
  const index = face * 3;
  return ranges.find((r) => index >= r.first && index < r.first + r.indices)?.id ?? id;
}
export function splitGeometry(p: Part, whole: T.BufferGeometry) {
  const ranges: Range[] = whole.userData.ranges;
  if (ranges.length !== p.sources.length) throw Error('Invalid assembly ' + p.id);
  const items: Record<string, T.BufferGeometry> = {};
  for (const { id, start, first, vertices, indices } of ranges) {
    const g = new T.BufferGeometry();
    for (const [key, a] of Object.entries(whole.attributes)) {
      g.setAttribute(
        key,
        new T.BufferAttribute(
          a.array.subarray(start * a.itemSize, (start + vertices) * a.itemSize),
          a.itemSize,
          a.normalized,
        ),
      );
    }
    const local = whole.index!.array.subarray(first, first + indices).map((i) => i - start);
    if (local.some((i) => i >= vertices)) throw Error('Index outside component ' + id);
    g.setIndex(new T.BufferAttribute(local, 1));
    g.computeBoundingBox();
    g.computeBoundingSphere();
    items[id] = g;
  }
  return items;
}
