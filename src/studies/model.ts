import { BufferAttribute, BufferGeometry } from 'three';

export type Point = [number, number, number];
export interface Surface {
  vertices: number;
  triangles: number;
  normals?: boolean;
  uv?: boolean;
  uvRange?: [number, number, number, number];
}
export interface Piece extends Surface {
  id: number;
  name: string;
  latin?: string;
  group: string;
  color: string;
  slice?: number;
  diffuse?: string;
  normal?: string;
  textureColor?: string;
  source?: string;
  sourceName?: string;
  opacity?: number;
  detail?: Surface;
}
export interface Scan {
  modality: string;
  plane: string;
  width: number;
  height: number;
  count: number;
  initial: number;
  origin: Point;
  u: Point;
  v: Point;
  step: Point;
  labels: [string, string, string, string];
}
export type Preset = { name: string; ids: number[] };
export interface Study {
  title: string;
  description: string;
  source: string;
  credit: string;
  url: string;
  license: string;
  parts: Piece[];
  scan?: Scan;
  presets?: Preset[];
}

// Millimetres in a right-handed frame (+X patient left, +Y superior, +Z anterior).
// Each independent part may start at an unaligned byte. Indices reset per part.
export function decode(data: DataView, entries: Surface[]) {
  let offset = 0;
  const models = entries.map((p) => {
    const { vertices: n, triangles: t } = p;
    const bytes = n * (6 + (p.uv ? 4 : 0) + (p.normals ? 3 : 0)) + t * 12;
    if (!Number.isSafeInteger(bytes) || n < 3 || t < 1 || offset + bytes > data.byteLength)
      throw Error('Ungültige Modellgröße');
    const g = new BufferGeometry();
    const pos = new Float32Array(3 * n);
    for (let i = 0; i < pos.length; i++, offset += 2) pos[i] = data.getInt16(offset, true) / 32;
    g.setAttribute('position', new BufferAttribute(pos, 3));
    if (p.uv) {
      const uv = new Float32Array(2 * n),
        range = p.uvRange ?? [0, 0, 1, 1];
      for (let i = 0; i < uv.length; i++, offset += 2)
        uv[i] = range[i % 2] + (range[2 + (i % 2)] * data.getUint16(offset, true)) / 65535;
      g.setAttribute('uv', new BufferAttribute(uv, 2));
    }
    if (p.normals) {
      const normal = new Int8Array(data.buffer, data.byteOffset + offset, n * 3);
      g.setAttribute('normal', new BufferAttribute(normal, 3, true));
      offset += 3 * n;
    }
    const indices = new Uint32Array(3 * t);
    let last = 0;
    for (let i = 0; i < indices.length; i++, offset += 4) {
      last += data.getInt32(offset, true);
      if (last < 0 || last >= n) throw Error('Ungültiger Flächenindex');
      indices[i] = last;
    }
    g.setIndex(new BufferAttribute(indices, 1));
    if (!p.normals) g.computeVertexNormals();
    g.computeBoundingBox();
    g.computeBoundingSphere();
    return g;
  });
  if (offset !== data.byteLength) throw Error('Falsche Modellversion');
  return models;
}
