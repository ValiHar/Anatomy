import { readFileSync as read, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { parts, sourceId, groups, type Part } from '../src/model/catalog.ts';
import { materials, type Finish } from '../src/model/materials.ts';
import { bake } from './bake.ts';

const directory = 'BodyParts3D_3.0_obj_99';
const source = 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/';
function fetchData() {
  const zip = '.cache/' + directory + '.zip';
  mkdirSync('.cache', { recursive: true });
  if (!existsSync(zip)) {
    execFileSync('curl', ['-fL', '--retry', '3', source + directory + '.zip', '-o', zip + '.part'], {
      stdio: 'inherit',
    });
    execFileSync('mv', [zip + '.part', zip]);
  }
  execFileSync('unzip', ['-oq', zip, '-d', '.cache']);
}
function finishOf(part: Part, id: string): Finish {
  if (part.id === 'herz' && id !== '7274')
    return ['4706', '4707', '4713', '71567'].includes(id) ? 'vein' : 'coronary';
  if (id === '7337' || id === '7371') return 'lowerLung';
  return part.finish;
}

// BodyParts3D includes one normal per position and triangular faces. Preserve
// the common origin, rotate Z-up into Y-up and place the chest near Z=0.
function parse(source: string, part: Part) {
  const pos: number[] = [],
    norm: number[] = [],
    index: number[] = [];
  for (const line of source.split('\n')) {
    if (line.startsWith('v ')) {
      const [x, y, z] = line.slice(2).trim().split(/\s+/).map(Number);
      pos.push(x, z, -y - 100);
    } else if (line.startsWith('vn ')) {
      const [x, y, z] = line.slice(3).trim().split(/\s+/).map(Number);
      norm.push(x, z, -y);
    } else if (line.startsWith('f ')) {
      const face = line.slice(2).trim().split(/\s+/);
      if (face.length !== 3) throw Error('Non-triangular face in ' + part.id);
      // The right cartilage files contain a few disconnected triangles
      // on the contralateral side. Exclude these from this grouped mesh.
      const indices = face.map((token) => parseInt(token, 10) - 1);
      if (part.id === 'knorpel-r' && indices.every((i) => pos[i * 3] > 0)) continue;
      index.push(...indices);
    }
  }
  if (
    !pos.length ||
    norm.length !== pos.length ||
    !index.length ||
    index.some((i) => !(i >= 0 && 3 * i < pos.length))
  )
    throw Error('Invalid OBJ for ' + part.id);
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
  const target = Math.min(triangles, Math.round(190 + triangles * ratio), part.id === 'herz' ? 28000 : 13000);
  const [k] = MeshoptSimplifier.simplify(new Uint32Array(index), p, 3, target * 3, 0.026, [
    'RegularizeLight',
  ]);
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
function assemble(part: Part) {
  const meshes = part.sources.map((id) => ({
    ...parse(read('.cache/' + directory + '/' + sourceId(id) + '.obj', 'utf8'), part),
    finish: Object.keys(materials).indexOf(finishOf(part, String(id))),
  }));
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
  return { p, n, m, k };
}
const bytes = (a: ArrayBufferView) => Buffer.from(a.buffer, a.byteOffset, a.byteLength);

// Bake contact shadows with neighbouring parts of the same system in place.
// Never let the enclosing skull cast a permanent shadow on the brain, etc.
function occlusion(data: ReturnType<typeof assemble>[]) {
  const batches: Buffer[] = [];
  let at = 0;
  while (at < data.length) {
    const key = (i: number) =>
      groups[parts[i].group][1] === 'organe' ? parts[i].group : groups[parts[i].group][1];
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
  return bake(
    Buffer.concat(batches),
    data.reduce((t, g) => t + g.m.length, 0),
  );
}

export async function encode(preview = false) {
  if (!existsSync('.cache/' + directory)) fetchData();
  await Promise.all([MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  console.time('mesh preparation');
  const data = parts.map(assemble);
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
  const ao = preview ? Buffer.alloc(total, 235) : occlusion(data);
  console.timeEnd('ambient occlusion');
  // Same delta streams as the B48 viewer. Store occlusion in a narrower
  // range because some surfaces are intentionally nested at rest.
  const out: Buffer[] = [];
  let ix = 0;
  for (const { p, n, k, m } of data) {
    out.push(bytes(Uint32Array.of(m.length, k.length)));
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
