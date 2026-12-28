import { readFileSync as read, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { parts, sourceId, groups, type Part } from '../src/model/catalog.ts';
import { materials, tissue } from '../src/model/materials.ts';
import { organPieces, organs } from '../src/model/organs.ts';
import { readOrgan } from './hra.ts';
import { bake } from './bake.ts';
import { pathGeometry } from './paths.ts';
import { vesselFiles } from './vessel-files.ts';

const archive = (detail: boolean) => 'BodyParts3D_3.0_obj_' + (detail ? '95' : '99');
const source = 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/';
const vascular = 'isa_BP3D_4.0_obj_99';
function fetchData(directory: string) {
  const zip = '.cache/' + directory + '.zip';
  const v4 = directory === vascular;
  const host = v4 ? 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/' : source;
  mkdirSync('.cache', { recursive: true });
  if (!existsSync(zip)) {
    execFileSync('curl', ['-fL', '--retry', '3', host + directory + '.zip', '-o', zip + '.part'], {
      stdio: 'inherit',
    });
    execFileSync('mv', [zip + '.part', zip]);
  }
  execFileSync('unzip', ['-oq', zip, '-d', v4 ? '.cache/isa4' : '.cache']);
}

// Register the two releases from matching vertebrae, limb bones and toes.
// The v4 feet are lower and turned farther out. Interpolate through the
// ankle, knee and hip to keep adjacent segments in the same frame.
export function register(group: Part['group'], x: number, y: number, z: number) {
  const unit = (t: number) => Math.max(0, Math.min(1, t));
  if (group === 'beingefaesse') {
    const ankle = unit((370 - y) / 380),
      hip = unit((y - 370) / 440);
    const toe = unit((60 - y) / 100);
    return [
      x + Math.sign(x) * (5 - hip * 6 - toe * 0.2 * (z + 36)),
      y + 33 + 33.5 * ankle - 13 * hip,
      z - 13 + 29 * hip + toe * (Math.abs(x) - 85) * 0.18,
    ];
  }
  if (group === 'kopfgefaesse') {
    const head = unit((y - 1380) / 105);
    return [x * (1 - 0.05 * head), y + 12 - unit((y - 1460) / 165) * 9, z + head * (9 - z * 0.04)];
  }
  if (group === 'armgefaesse') return [x, y + 11.5, z - 3.5 * unit((1000 - y) / 240)];
  return [x, y + 17, z + 1];
}
// BodyParts3D includes one normal per position and triangular faces. Preserve
// the common origin, rotate Z-up into Y-up and place the chest near Z=0.
function parse(files: string[], part: Part, detail: boolean, v4: boolean) {
  const pos: number[] = [],
    norm: number[] = [],
    index: number[] = [];
  for (const file of files) {
    const offset = pos.length / 3;
    for (const line of read(file, 'utf8').split('\n')) {
      if (line.startsWith('v ')) {
        const [x, y, z] = line.slice(2).trim().split(/\s+/).map(Number);
        if (v4) pos.push(...register(part.group, x, z, -y - 100));
        else pos.push(x, z, -y - 100);
      } else if (line.startsWith('vn ')) {
        const [x, y, z] = line.slice(3).trim().split(/\s+/).map(Number);
        norm.push(x, z, -y);
      } else if (line.startsWith('f ')) {
        const face = line.slice(2).trim().split(/\s+/);
        if (face.length !== 3) throw Error('Non-triangular face in ' + part.id);
        // The right cartilage files contain a few disconnected triangles
        // on the contralateral side. Exclude these from this grouped mesh.
        const indices = face.map((token) => parseInt(token, 10) - 1 + offset);
        if (part.id === 'knorpel-r' && indices.every((i) => pos[i * 3] > 0)) continue;
        index.push(...indices);
      }
    }
  }
  if (
    !pos.length ||
    norm.length !== pos.length ||
    !index.length ||
    index.some((i) => !(i >= 0 && 3 * i < pos.length))
  )
    throw Error('Invalid OBJ for ' + part.id);
  return simplify(part, detail, v4, { pos, norm, index });
}
function simplify(
  part: Part,
  detail: boolean,
  v4: boolean,
  { pos, norm, index }: ReturnType<typeof readOrgan>,
) {
  const p = new Float32Array(pos);
  // OBJ vertices are often repeated along facet boundaries. Weld these
  // before simplification, then normalize the summed source normals.
  const weld = MeshoptSimplifier.generatePositionRemap(p, 3);
  for (let i = 0; i < index.length; i++) index[i] = weld[index[i]];
  for (let i = 0; i < weld.length; i++) {
    if (i === weld[i]) continue;
    for (let j = 0; j < 3; j++) norm[3 * weld[i] + j] += norm[3 * i + j];
  }
  // Keep tiny structures intact. Cap the largest organs, and retain extra
  // triangles around small bones and vessel forks.
  const triangles = index.length / 3;
  const system = groups[part.group][1];
  const ratio =
    part.finish === 'lung' ? 0.95 : system === 'muskeln' ? 0.08 : part.group === 'gehirn' ? 0.21 : 0.32;
  // Close-ups have their own budget, independent of the full-body model.
  const cap =
    part.id === 'herz'
      ? triangles
      : part.id === 'grosshirn'
        ? 22000
        : part.id === 'schaedel'
          ? 56000
          : part.sources.length > 8
            ? 39000
            : 130000;
  const study = !!organs[part.id];
  const target = study
    ? Math.min(triangles, detail ? 78000 : Math.min(7800, Math.round(170 + triangles * 0.25)))
    : v4
      ? detail
        ? triangles
        : Math.max(4, Math.min(15000, Math.floor(triangles * 0.28)))
      : detail
        ? Math.min(triangles, cap)
        : Math.min(triangles, Math.round(240 + triangles * ratio), part.id === 'herz' ? 28000 : 13000);
  // Error is relative to each mesh's longest axis. Short cerebral
  // branches tolerate a larger fraction while keeping sub-mm detail.
  const error = study ? (detail ? 0.001 : 0.008) : v4 ? (triangles < 100 ? 0.015 : 0.004) : 0.026;
  // Many HRA exports retain unreferenced copies of the welded vertices.
  // Remove these from the simplifier input to avoid treating every edge
  // as a seam. Restore original indices before looking up the normals.
  const source = new Uint32Array(index);
  let coordinates = p;
  const compact: number[] = [];
  if (study && !detail) {
    const map = new Int32Array(weld.length).fill(-1);
    for (let i = 0; i < source.length; i++) {
      const v = source[i];
      if (map[v] === -1) {
        map[v] = compact.length;
        compact.push(v);
      }
      source[i] = map[v];
    }
    coordinates = new Float32Array(compact.length * 3);
    for (const [i, v] of compact.entries()) for (let j = 0; j < 3; j++) coordinates[3 * i + j] = p[3 * v + j];
  }
  // Keep the segment edges shared by the two colonic bends intact while
  // reducing the offline mesh. HD already retains all colon triangles.
  const [k] = MeshoptSimplifier.simplify(
    source,
    coordinates,
    3,
    target * 3,
    error,
    part.id === 'kolon' && !detail ? ['LockBorder', 'RegularizeLight'] : ['RegularizeLight'],
  );
  if (compact.length) for (let i = 0; i < k.length; i++) k[i] = compact[k[i]];
  const [map, count] = MeshoptEncoder.reorderMesh(k, true, true);
  const positions = new Float32Array(3 * count),
    normals = new Float32Array(3 * count);
  for (let i = 0; i < map.length; i++) {
    const dst = map[i];
    if (dst === 0xffffffff) continue;
    const len = Math.hypot(norm[3 * i], norm[3 * i + 1], norm[3 * i + 2]) || 1;
    for (let j = 0; j < 3; j++) {
      positions[3 * dst + j] = pos[3 * i + j];
      normals[3 * dst + j] = norm[3 * i + j] / len;
    }
  }
  if (!count || !positions.every(Number.isFinite) || !normals.every(Number.isFinite))
    throw Error('Invalid simplification for ' + part.id);
  return { positions, normals, k };
}
function assemble(part: Part, detail: boolean) {
  const directory = archive(detail);
  const meshes = part.sources.map((id) => {
    const organ = organPieces[id];
    if (organ)
      return {
        ...simplify(part, detail, false, readOrgan(String(id))),
        finish: Object.keys(materials).indexOf(organ.finish),
      };
    const v4 = vesselFiles[id];
    const files = v4
      ? v4.map((name) => '.cache/isa4/' + vascular + '/' + name + '.obj')
      : ['.cache/' + directory + '/' + sourceId(id) + '.obj'];
    const geometry =
      typeof id === 'string' && /^[NV]-/.test(id)
        ? pathGeometry(id, detail)
        : parse(files, part, detail, !!v4);
    return { ...geometry, finish: Object.keys(materials).indexOf(tissue(id, part.finish)) };
  });
  const count = meshes.reduce((sum, g) => sum + g.positions.length / 3, 0);
  const p = new Float32Array(count * 3),
    n = new Float32Array(count * 3),
    m = new Uint8Array(count);
  const k = new Uint32Array(meshes.reduce((sum, g) => sum + g.k.length, 0));
  let v = 0,
    t = 0;
  for (const g of meshes) {
    p.set(g.positions, 3 * v);
    n.set(g.normals, 3 * v);
    m.fill(g.finish, v, v + g.positions.length / 3);
    for (const i of g.k) k[t++] = v + i;
    v += g.positions.length / 3;
  }
  const ranges = Uint32Array.from(meshes.flatMap((g) => [g.positions.length / 3, g.k.length]));
  return { p, n, m, k, ranges };
}
const bytes = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);

// Bake contact shadows with neighbouring parts of the same system in place.
// Never let the enclosing skull cast a permanent shadow on the brain, etc.
function occlusion(data: ReturnType<typeof assemble>[], models: Part[]) {
  const batches: Buffer[] = [];
  let at = 0;
  while (at < data.length) {
    const key = (i: number) =>
      organs[models[i].id]
        ? models[i].id
        : groups[models[i].group][1] === 'organe'
          ? models[i].group
          : groups[models[i].group][1];
    let end = at + 1;
    while (end < data.length && key(end) === key(at)) end++;
    const batch = data.slice(at, end);
    let offset = 0;
    const faces = batch.map((g) => {
      const indices = g.k.map((i) => i + offset);
      offset += g.m.length;
      return bytes(indices);
    });
    batches.push(
      bytes(
        Uint32Array.of(
          offset,
          batch.reduce((t, g) => t + g.k.length / 3, 0),
        ),
      ),
      ...batch.map((g) => bytes(g.p)),
      ...batch.map((g) => bytes(g.n)),
      ...faces,
    );
    at = end;
  }
  const ao = bake(
    Buffer.concat(batches),
    data.reduce((t, g) => t + g.m.length, 0),
  );
  // Enclosing shells are often removed in studies. Preserve some fill
  // light on those interior surfaces even when the baked model is closed.
  let start = 0;
  for (const [i, g] of data.entries()) {
    if (organs[models[i].id])
      for (let j = start; j < start + g.m.length; j++) ao[j] = Math.round(133 + 0.48 * ao[j]);
    start += g.m.length;
  }
  return ao;
}

export async function prepare(detail: boolean) {
  const directory = archive(detail);
  if (!existsSync('.cache/' + directory)) fetchData(directory);
  if (!existsSync('.cache/isa4/' + vascular)) fetchData(vascular);
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
}
export function encode(preview = false) {
  console.time('mesh preparation');
  const data = parts.map((p) => assemble(p, false));
  console.timeEnd('mesh preparation');
  const total = data.reduce((sum, g) => sum + g.m.length, 0);
  console.log(
    data.length,
    'meshes,',
    total,
    'vertices,',
    data.reduce((s, g) => s + g.k.length / 3, 0),
    'triangles',
  );
  console.time('ambient occlusion');
  const ao = preview ? Buffer.alloc(total, 235) : occlusion(data, parts);
  console.timeEnd('ambient occlusion');
  return pack(data, ao, preview);
}

export function encodeDetail(p: Part) {
  const g = assemble(p, true);
  return { geometry: pack([g], occlusion([g], [p]), false), triangles: g.k.length / 3 };
}

function pack(data: ReturnType<typeof assemble>[], ao: Buffer, preview: boolean) {
  // Same delta streams as the B48 viewer. Store occlusion in a narrower
  // range because some surfaces are intentionally nested at rest.
  const out: Buffer[] = [];
  let ix = 0;
  for (const { p, n, k, m, ranges } of data) {
    out.push(bytes(ranges));
    for (let j = 0; j < 3; j++) {
      const coords = new Int32Array(m.length),
        norm = new Int8Array(m.length);
      let last = 0;
      for (let i = 0; i < m.length; i++) {
        const pos = Math.round(p[3 * i + j] * 64);
        coords[i] = pos - last;
        last = pos;
        norm[i] = Math.round(n[3 * i + j] * 127);
      }
      out.push(bytes(coords), bytes(norm));
    }
    const indices = new Int32Array(k.length);
    for (let i = 0; i < k.length; i++) indices[i] = k[i] - (k[i - 1] ?? 0);
    const shadow = ao.subarray(ix, ix + m.length);
    // Smooth steep gradients at fissures. One pass over triangle
    // neighbours keeps isolated samples from forming dark spikes.
    const sum = new Float32Array(m.length),
      degree = new Uint32Array(m.length);
    for (let i = 0; i < k.length; i += 3) {
      for (let j = 0; j < 3; j++) {
        const a = k[i + j];
        sum[a] += shadow[k[i + ((j + 1) % 3)]] + shadow[k[i + ((j + 2) % 3)]];
        degree[a] += 2;
      }
    }
    for (let i = 0; i < m.length; i++) {
      const avg = sum[i] / (degree[i] || 1);
      shadow[i] = Math.round(60 + 0.76 * (shadow[i] * 0.55 + avg * 0.45));
    }
    out.push(bytes(m), shadow, bytes(indices));
    ix += m.length;
  }
  const geometry = gzipSync(Buffer.concat(out), { level: preview ? 3 : 7 });

  return geometry;
}
