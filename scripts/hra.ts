import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, readFileSync as read, renameSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { hraSources, type SourceKey } from '../src/model/hraSources.ts';
import { organPieces } from '../src/model/organs.ts';

type Primitive = { attributes: { POSITION: number; NORMAL: number }; indices: number; mode?: number };
type Glb = {
  nodes: {
    name: string;
    mesh?: number;
    matrix?: number[];
    translation?: number[];
    rotation?: number[];
    scale?: number[];
  }[];
  meshes: { primitives: Primitive[] }[];
  bufferViews: { buffer: number; byteOffset?: number; byteLength: number; byteStride?: number }[];
  accessors: {
    bufferView: number;
    byteOffset?: number;
    componentType: number;
    type: string;
    count: number;
    sparse?: unknown;
  }[];
};
export function sourceURL(key: SourceKey) {
  const { version, file } = hraSources[key];
  return 'https://cdn.humanatlas.io/digital-objects/ref-organ/' + key + '/' + version + '/assets/' + file;
}
// Deliberately limited to the hash-pinned HRA exports. These have one
// embedded buffer, global metre coordinates and no local node transforms.
function load(key: SourceKey) {
  mkdirSync('.cache/hra', { recursive: true });
  const path = '.cache/hra/' + key + '.glb',
    local = existsSync(path);
  if (!local) execFileSync('curl', ['-fsSL', '--retry', '3', sourceURL(key), '-o', path + '.part']);
  const data = read(local ? path : path + '.part');
  if (createHash('sha256').update(data).digest('hex') !== hraSources[key].sha256)
    throw Error('Different HRA release: ' + key);
  if (!local) renameSync(path + '.part', path);
  const u = (i: number) => data.readUInt32LE(i);
  if (u(0) !== 0x46546c67 || u(4) !== 2 || u(8) !== data.length || u(16) !== 0x4e4f534a)
    throw Error('Invalid GLB: ' + key);
  const end = 20 + u(12);
  const glb: Glb = JSON.parse(data.toString('utf8', 20, end));
  if (
    u(end + 4) !== 0x004e4942 ||
    end + 8 + u(end) !== data.length ||
    glb.nodes.some((n) => n.matrix || n.rotation || n.scale || n.translation)
  )
    throw Error('Unexpected reference frame: ' + key);
  function values(id: number, vector: boolean) {
    const a = glb.accessors[id],
      v = glb.bufferViews[a.bufferView];
    const Type = vector ? Float32Array : a.componentType === 5125 ? Uint32Array : Uint16Array;
    const start = a.byteOffset ?? 0,
      count = a.count * (vector ? 3 : 1);
    if (
      v.buffer ||
      (v.byteStride && v.byteStride !== (vector ? 12 : Type.BYTES_PER_ELEMENT)) ||
      a.sparse ||
      start + count * Type.BYTES_PER_ELEMENT > v.byteLength ||
      (vector
        ? a.type !== 'VEC3' || a.componentType !== 5126
        : a.type !== 'SCALAR' || ![5123, 5125].includes(a.componentType))
    )
      throw Error('Unsupported accessor in ' + key);
    return new Type(data.buffer, data.byteOffset + end + 8 + (v.byteOffset ?? 0) + start, count);
  }
  return (name: string) => {
    const matches = glb.nodes.filter((n) => n.name === name && n.mesh !== undefined);
    if (matches.length !== 1) throw Error('Missing or ambiguous surface ' + key + '/' + name);
    const list = glb.meshes[matches[0].mesh!].primitives,
      p = list[0];
    if (list.length !== 1 || (p.mode ?? 4) !== 4) throw Error('Expected triangles ' + name);
    const positions = values(p.attributes.POSITION, true),
      normals = values(p.attributes.NORMAL, true),
      indices = values(p.indices, false);
    if (
      !positions.length ||
      positions.length !== normals.length ||
      !indices.length ||
      indices.length % 3 ||
      indices.some((i) => i * 3 >= positions.length)
    )
      throw Error('Corrupt surface ' + name);
    return { positions, normals, indices };
  };
}
const cache = new Map<SourceKey, ReturnType<typeof load>>();
// HRA also supplies these anatomical regions as subsets of a larger
// surface. Give each triangle a single owner before either mesh is reduced.
export const reservedRegions: Record<string, Record<string, number>> = {
  'HRA-frei': { 'HRA-pforte': 718 },
  'HRA-ascendens': { 'HRA-flexur-r': 1212 },
  'HRA-transversum': { 'HRA-flexur-r': 1120, 'HRA-flexur-l': 1216 },
  'HRA-descendens': { 'HRA-flexur-l': 784 },
};

function original(id: string) {
  const { nodes, source } = organPieces[id];
  if (!cache.has(source)) cache.set(source, load(source));
  const pos: number[] = [],
    norm: number[] = [],
    index: number[] = [];
  for (const name of nodes) {
    const { positions, normals, indices } = cache.get(source)!(name);
    const offset = pos.length / 3;
    for (const k of indices) index.push(k + offset);
    for (const x of positions) pos.push(x * 1000);
    for (const x of normals) norm.push(x);
  }
  return { pos, norm, index };
}

export function readOrgan(id: string) {
  const mesh = original(id);
  for (const [region, count] of Object.entries(reservedRegions[id] ?? {})) {
    const patch = original(region);
    // Winding and starting corners agree in these pinned exports. At the
    // left flexure, the original segment edges differ along X by up to
    // 1.207 mm. Require matching Y and Z at all three vertices as well.
    const delta = region === 'HRA-flexur-l' ? [1.21, 0.00015, 0.00015] : [0, 0, 0];
    const same = (i: number, j: number) => {
      for (let k = 0; k < 3; k++) {
        const a = mesh.index[i + k] * 3,
          b = patch.index[j + k] * 3;
        for (let d = 0; d < 3; d++) if (Math.abs(mesh.pos[a + d] - patch.pos[b + d]) > delta[d]) return false;
      }
      return true;
    };
    const seen = new Set<number>();
    const keep: number[] = [];
    for (let i = 0; i < mesh.index.length; i += 3) {
      let found = false;
      for (let j = 0; j < patch.index.length; j += 3) {
        if (!same(i, j)) continue;
        if (found || seen.has(j)) throw Error('Ambiguous shared face: ' + id);
        seen.add(j);
        found = true;
      }
      if (!found) keep.push(mesh.index[i], mesh.index[i + 1], mesh.index[i + 2]);
    }
    if (seen.size !== count) throw Error('Unexpected shared surface: ' + id + ' / ' + region);
    mesh.index = keep;
  }
  return mesh;
}
