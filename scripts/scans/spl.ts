// These readers support only the pinned SPL releases used in the studies.
// Their dimensions, spacing and origin determine the model-to-slice mapping.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { crc32, deflateSync, gunzipSync } from 'node:zlib';

import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all([MeshoptSimplifier.ready, MeshoptEncoder.ready]);

export function copyLicense(dir: string) {
  copyFileSync(new URL('./SPL-LICENSE.txt', import.meta.url), dir + '/LICENSE.txt');
}

export function splArchive(archive: string, download: string, sha256: string) {
  mkdirSync(dirname(archive), { recursive: true });
  const local = existsSync(archive);
  if (!local) execFileSync('curl', ['-fsSL', '--retry', '3', download, '-o', archive + '.part']);
  assert.equal(
    createHash('sha256')
      .update(readFileSync(local ? archive : archive + '.part'))
      .digest('hex'),
    sha256,
    'Unexpected SPL release',
  );
  if (!local) renameSync(archive + '.part', archive);
  const prefix = basename(new URL(download).pathname, '.zip') + '/';
  return (name: string) =>
    execFileSync('unzip', ['-p', archive, prefix + name], { maxBuffer: 60 * 1024 * 1024 });
}

function parseSurface(raw: Buffer, source: string) {
  const match = /^# vtk DataFile Version 4\.0\n[^\n]*\nBINARY\nDATASET POLYDATA\nPOINTS (\d+) float\n/.exec(
    raw.toString('ascii', 0, 120),
  );
  assert(match, source);
  let offset = match[0].length;
  const vertices = Number(match[1]);
  const pos = new Float32Array(3 * vertices);
  for (let i = 0; i < pos.length; i += 3, offset += 12) {
    // Slicer's RAS becomes left, superior, anterior. This preserves orientation.
    pos[i] = -raw.readFloatBE(offset);
    pos[i + 1] = raw.readFloatBE(offset + 8);
    pos[i + 2] = raw.readFloatBE(offset + 4);
  }
  const header = /^\nTRIANGLE_STRIPS (\d+) (\d+)\n/.exec(raw.toString('ascii', offset, offset + 70));
  assert(header, source);
  const count = Number(header[1]),
    size = Number(header[2]);
  offset += header[0].length;
  const end = offset + 4 * size;
  const faces = new Uint32Array(3 * (size - 3 * count));
  let n = 0;
  for (let strip = 0; strip < count; strip++) {
    const len = raw.readUInt32BE(offset);
    offset += 4;
    assert(len >= 3);
    for (let i = 2; i < len; i++) {
      const anchor = offset + (i - 2) * 4;
      faces[n++] = raw.readUInt32BE(anchor + 4 * (i % 2));
      faces[n++] = raw.readUInt32BE(anchor + 4 * (1 - (i % 2)));
      faces[n++] = raw.readUInt32BE(anchor + 8);
    }
    offset += 4 * len;
  }
  assert.equal(offset, end);
  assert.equal(n, faces.length);
  assert(faces.every((x) => x < vertices));
  return { pos, faces };
}

export function pack(raw: Buffer, source: string, fraction = 0.18, min = 800, tolerance = 0.18) {
  const { pos, faces } = parseSurface(raw, source);
  const weld = MeshoptSimplifier.generatePositionRemap(pos, 3);
  const indices = faces.map((i) => weld[i]);
  const budget = Math.floor((faces.length / 3) * fraction) + min;
  const [simplified] = MeshoptSimplifier.simplify(
    indices,
    pos,
    3,
    Math.min(faces.length, budget * 3),
    tolerance,
    ['ErrorAbsolute', 'RegularizeLight'],
  );
  // Quantization can merge positions or collapse thin triangles to lines.
  // Weld on the final 1/32 mm grid and remove zero-area faces before reordering.
  for (let i = 0; i < pos.length; i++) pos[i] = Math.round(pos[i] * 32) || 0;
  const remap = MeshoptSimplifier.generatePositionRemap(pos, 3);
  let used = 0;
  for (let i = 0; i < simplified.length; i += 3) {
    const a = 3 * remap[simplified[i]],
      b = 3 * remap[simplified[i + 1]],
      c = 3 * remap[simplified[i + 2]];
    const x = pos[b] - pos[a],
      y = pos[b + 1] - pos[a + 1],
      z = pos[b + 2] - pos[a + 2];
    const u = pos[c] - pos[a],
      v = pos[c + 1] - pos[a + 1],
      w = pos[c + 2] - pos[a + 2];
    if (y * w === z * v && z * u === x * w && x * v === y * u) continue;
    simplified[used++] = a / 3;
    simplified[used++] = b / 3;
    simplified[used++] = c / 3;
  }
  const k = simplified.subarray(0, used);
  const [map, vertices] = MeshoptEncoder.reorderMesh(k, true, true);
  const packed = Buffer.alloc(vertices * 6 + k.length * 4);
  for (let i = 0; i < map.length; i++)
    if (map[i] !== 0xffffffff) {
      for (let j = 0; j < 3; j++) packed.writeInt16LE(pos[i * 3 + j], map[i] * 6 + j * 2);
    }
  for (let i = 0; i < k.length; i++)
    packed.writeUInt32LE((k[i] - (k[i - 1] ?? 0)) >>> 0, vertices * 6 + i * 4);
  assert(k.length > 0 && k.length % 3 === 0 && k.every((i) => i < vertices));
  return { vertices, triangles: k.length / 3, packed };
}

export function nrrd(
  file: Buffer,
  width: number,
  height: number,
  count: number,
  directions: string,
  origin: string,
) {
  const offset = file.indexOf('\n\n');
  assert(offset > 0);
  const header = file.toString('utf8', 0, offset).split('\n');
  for (const field of [
    'type: short',
    'dimension: 3',
    'space: left-posterior-superior',
    'sizes: ' + width + ' ' + height + ' ' + count,
    'space directions: ' + directions,
    'space origin: ' + origin,
    'endian: little',
    'encoding: gzip',
  ])
    assert(header.includes(field), field);
  const data = gunzipSync(file.subarray(offset + 2));
  assert.equal(data.length, 2 * width * height * count);
  return data;
}

function chunk(type: string, payload: Buffer) {
  const out = Buffer.alloc(payload.length + 12);
  out.writeUInt32BE(payload.length);
  out.write(type, 4);
  payload.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, -4)), out.length - 4);
  return out;
}
// Raw RGB, no color profile or gamma. Red carries the intensity and green the
// unblended, integer segmentation label. Each frame decodes independently.
export function pngSlice(width: number, height: number, rows: Buffer, level = 6) {
  assert.equal(rows.length, height * (1 + width * 3));
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
