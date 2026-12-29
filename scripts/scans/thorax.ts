// node scripts/scans/thorax.ts — modified MAL Thoracic Atlas.
// See Lizenzen/Thorax.md for license, sampling and overlap handling.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync as read, writeFileSync as write } from 'node:fs';
import { createGunzip, gunzipSync, gzipSync } from 'node:zlib';
import { MeshoptEncoder } from 'meshoptimizer';
import { copyLicense, pngSlice } from './spl.ts';

const dir = '.cache/thorax/',
  out = 'dist/studies/thorax/';
const url = 'https://www.openanatomy.org/atlas-pages/atlas-mauritania-thorax.html';
const download = 'https://www.openanatomy.org/atlases/macbioidi/mauritania/thorax-2020-11-15/';
const sha256 = {
  atlas: 'dab34fb95ffdb9c971078cb75661094638b50a4be0dab6cd566edf5772dd9e1f',
  ct: '0126544a377923f5aa13e440719c7b30ec421a9752a2bd2a3410f6e6210f85c5',
  labels: '54dadbf6c85038223e95231077e9f5ca758b7de10d7d822b2ed3753f030ea731',
  surfaces: '3f3044cfadec3144bdf058e11823cc4dc86456764407277780a758b2298b6440',
};
for (const folder of [dir + 'Data', dir + 'models', out + 'slices']) mkdirSync(folder, { recursive: true });
copyLicense(out);

// Pin the individual files used by the viewer, as the linked ZIP returned 404.
function fetchFiles(files: string[]) {
  const missing = files.filter((f) => !existsSync(dir + f));
  if (missing.length)
    execFileSync('curl', [
      '-fsSL',
      '--retry',
      '3',
      '--remove-on-error',
      '--parallel',
      '--parallel-max',
      '4',
      '--fail-early',
      ...missing.flatMap((f) => ['-o', dir + f, new URL(f, download).href]),
    ]);
}
function checked(file: string, digest: string) {
  const data = read(dir + file);
  assert.equal(createHash('sha256').update(data).digest('hex'), digest, file);
  return data;
}
interface Entry {
  '@id': string;
  '@type': string;
  source?: string;
  sourceSelector?: { dataSource: string; dataKey?: string }[];
}
const ctFile = 'Data/CT-256.nrrd',
  maskFile = 'Data/Segmentation-flattened.seg.nrrd';
fetchFiles(['atlasStructure.json', ctFile, maskFile]);
const atlas: Entry[] = JSON.parse(checked('atlasStructure.json', sha256.atlas).toString());
const files = new Map<number, string>();
for (const entry of atlas.filter((p) => p['@type'] === 'Structure')) {
  const [label, model] = entry.sourceSelector!;
  const source = (id: string) => atlas.find((e) => e['@id'] === id)?.source;
  assert.equal(source(label.dataSource), maskFile);
  const path = source(model.dataSource);
  const id = Number(label.dataKey);
  assert(path && path.startsWith('models/') && path.endsWith('.vtk') && id === files.size + 1);
  files.set(id, path);
}
assert.equal(files.size, 34);
fetchFiles([...files.values()]);
const hash = createHash('sha256');
for (const file of files.values()) {
  const data = read(dir + file);
  hash.update(file + '\0' + data.length + '\0').update(data);
}
assert.equal(hash.digest('hex'), sha256.surfaces);

const width = 256,
  height = 256,
  count = 232,
  pitch = 1.288,
  step = 1.6;
const cells = width * height * count;
const scan = {
  modality: 'CT',
  plane: 'Axial',
  width,
  height,
  count,
  initial: 132,
  origin: [-164.864, -185.6, 164.864],
  u: [pitch, 0, 0],
  v: [0, 0, -pitch],
  step: [0, step, 0],
  labels: ['Rechts', 'Links', 'Vorn', 'Hinten'],
};
function nrrdPayload(buf: Buffer, fields: string[]) {
  const header = buf.indexOf('\n\n');
  assert(header > 0);
  const lines = buf.toString('utf8', 0, header).split('\n');
  for (const field of [
    'dimension: 3',
    'space: left-posterior-superior',
    'endian: little',
    'encoding: gzip',
    ...fields,
  ])
    assert(lines.includes(field), field);
  return buf.subarray(header + 2);
}
const ct = gunzipSync(
  nrrdPayload(checked(ctFile, sha256.ct), [
    'type: int16',
    'sizes: 256 256 232',
    'space directions: (1.2879999876022337,0,0) (0,1.2879999876022337,0) (0,0,1.6000000238418581)',
    'space origin: (-164.86399841308591,-164.86399841308591,-185.60000276565555)',
  ]),
);
assert.equal(ct.length, 2 * cells);

// Independently sample the original flattened segmentation for registration checks.
// Its nearest sample at each CT centre is (2i,2j,2k). Stream the 928 MiB volume.
const reference = new Uint8Array(cells);
const gunzip = createGunzip({ chunkSize: 1024 * 1024 });
gunzip.end(
  nrrdPayload(checked(maskFile, sha256.labels), [
    'type: double',
    'sizes: 512 512 464',
    'space directions: (0.64400000000000002,0,0) (0,0.64400000000000002,0) (0,0,0.80004882812499978)',
    'space origin: (-164.864,-164.864,-185.61132812499994)',
  ]),
);
const referenceCounts = new Uint32Array(35);
let bytes = 0;
for await (const data of gunzip) {
  const chunk: Buffer = data;
  assert.equal(chunk.length % (512 * 8), 0);
  for (let offset = 0; offset < chunk.length; offset += 512 * 8) {
    const row = (bytes + offset) / (512 * 8);
    if (row % 2 || Math.floor(row / 512) % 2) continue;
    const target = (Math.floor(row / 1024) * height + (row % 512) / 2) * width;
    for (let i = 0; i < width; i++) {
      const id = chunk.readDoubleLE(offset + i * 16);
      assert(Number.isInteger(id) && id >= 0 && id <= files.size);
      reference[target + i] = id;
      referenceCounts[id]++;
    }
  }
  bytes += chunk.length;
}
assert.equal(bytes, cells * 8 * 8);

// Labels are applied in this order. A thin branch can occupy the same
// voxel as the surrounding lobe. Keep the more specific structure clickable.
const lung = 'Lungenlappen',
  air = 'Atemwege',
  heart = 'Herz und Herzkranzgefäße',
  artery = 'Arterien',
  vein = 'Venen',
  bone = 'Knochen',
  joint = 'Gelenke und Knorpel',
  gut = 'Verdauung';
const ivory = 'ecdabc',
  red = 'e64d4d',
  blue = '5489d0',
  aqua = '82bcb8',
  gold = 'f99f48';
const structures: [number, string, string, string, string][] = [
  [1, lung, 'Rechter Lungenoberlappen', 'Lobus superior pulmonis dextri', 'df938b'],
  [12, lung, 'Rechter Lungenmittellappen', 'Lobus medius pulmonis dextri', 'f5b38f'],
  [23, lung, 'Rechter Lungenunterlappen', 'Lobus inferior pulmonis dextri', 'b96971'],
  [28, lung, 'Linker Lungenoberlappen', 'Lobus superior pulmonis sinistri', 'df938b'],
  [29, lung, 'Linker Lungenunterlappen', 'Lobus inferior pulmonis sinistri', 'b96971'],
  [26, heart, 'Herz', 'Cor', 'b6434b'],
  [14, gut, 'Speiseröhre', 'Oesophagus', 'edb974'],
  [18, bone, 'Rippen', 'Costae', ivory],
  [15, bone, 'Brustbeingriff', 'Manubrium sterni', ivory],
  [16, bone, 'Brustbeinkörper', 'Corpus sterni', ivory],
  [17, bone, 'Schwertfortsatz', 'Processus xiphoideus', ivory],
  [20, bone, 'Schlüsselbeine', 'Claviculae', ivory],
  [22, bone, 'Schulterblätter', 'Scapulae', ivory],
  [24, bone, 'Wirbel', 'Vertebrae', ivory],
  [19, joint, 'Rippenknorpel', 'Cartilagines costales', aqua],
  [21, joint, 'Brustbein-Schlüsselbein-Gelenke', 'Articulationes sternoclaviculares', aqua],
  [25, joint, 'Bandscheiben', 'Disci intervertebrales', aqua],
  [2, artery, 'Aorta', 'Aorta', red],
  [8, artery, 'Lungenstamm', 'Truncus pulmonalis', '6a79c6'],
  [9, artery, 'Lungenarterien', 'Arteriae pulmonales', '6a79c6'],
  [27, vein, 'Lungenvenen', 'Venae pulmonales', 'f57370'],
  [10, vein, 'Obere Hohlvene', 'Vena cava superior', blue],
  [13, vein, 'Untere Hohlvene', 'Vena cava inferior', blue],
  [11, vein, 'Vena azygos', 'Vena azygos', blue],
  [7, heart, 'Herzvenensinus', 'Sinus coronarius', '568be0'],
  [3, heart, 'Rechte Herzkranzarterie', 'Arteria coronaria dextra', gold],
  [5, heart, 'Linke Herzkranzarterie', 'Arteria coronaria sinistra', gold],
  [4, heart, 'Unterer Zwischenkammerast', 'Arteria interventricularis inferior', 'ffcb64'],
  [6, heart, 'Vorderer Zwischenkammerast', 'Ramus interventricularis anterior', 'ffcb64'],
  [30, air, 'Luftröhre', 'Trachea', '8bd5c5'],
  [31, air, 'Luftröhrensporn', 'Carina tracheae', 'ffdb83'],
  [32, air, 'Hauptbronchien', 'Bronchi principales', '64bec1'],
  [33, air, 'Lappenbronchien', 'Bronchi lobares', '4ab4a2'],
  [34, air, 'Segmentbronchien', 'Bronchi segmentales', 'b0e4b7'],
];
assert.deepEqual(new Set(structures.map((r) => r[0])), new Set(files.keys()));
assert.equal(structures.length, files.size);

// Preserve all nondegenerate faces of these ASCII VTK meshes. Map RAS to
// viewer coordinates (patient left, superior, anterior) in 1/32 mm units.
function surface(file: string) {
  const tokens = read(dir + file, 'ascii')
    .trim()
    .split(/\s+/);
  const points = tokens.indexOf('POINTS');
  assert(points > 0 && tokens[points - 1] === 'POLYDATA' && tokens[points + 2] === 'float', file);
  const n = Number(tokens[points + 1]);
  let cursor = points + 3;
  const positions: number[] = [],
    remap = new Uint32Array(n);
  const weld = new Map<number, number>();
  const next = () => Math.round(32 * Number(tokens[cursor++]));
  for (let i = 0; i < n; i++) {
    const x = -next(),
      z = next(),
      y = next();
    assert(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) < 32768);
    const key = x * 4294967296 + y * 65536 + z;
    if (!weld.has(key)) {
      weld.set(key, positions.length / 3);
      positions.push(x, y, z);
    }
    remap[i] = weld.get(key)!;
  }
  assert.equal(tokens[cursor++], 'POLYGONS');
  const faces = Number(tokens[cursor++]);
  assert.equal(Number(tokens[cursor++]), faces * 4);
  const indices: number[] = [];
  let volume = 0;
  for (let f = 0; f < faces; f++) {
    assert.equal(tokens[cursor++], '3');
    const a = 3 * remap[Number(tokens[cursor++])],
      b = 3 * remap[Number(tokens[cursor++])],
      c = 3 * remap[Number(tokens[cursor++])];
    const x = positions[b] - positions[a],
      y = positions[b + 1] - positions[a + 1],
      z = positions[b + 2] - positions[a + 2];
    const u = positions[c] - positions[a],
      v = positions[c + 1] - positions[a + 1],
      w = positions[c + 2] - positions[a + 2];
    const nx = y * w - z * v,
      ny = z * u - x * w,
      nz = x * v - y * u;
    if (!nx && !ny && !nz) continue;
    volume += positions[a] * nx + positions[a + 1] * ny + positions[a + 2] * nz;
    indices.push(a / 3, b / 3, c / 3);
  }
  assert.equal(tokens.length, cursor);
  assert(volume > 0, file);
  const k = Uint32Array.from(indices);
  const [map, vertices] = MeshoptEncoder.reorderMesh(k, true, true);
  const packed = Buffer.alloc(6 * vertices + 4 * k.length);
  const grid = new Float64Array(3 * vertices);
  for (let i = 0; i < map.length; i++) {
    const dst = map[i];
    if (dst === 0xffffffff) continue;
    for (let j = 0; j < 3; j++) packed.writeInt16LE(positions[3 * i + j], 6 * dst + 2 * j);
    grid[3 * dst] = (positions[3 * i] / 32 - scan.origin[0]) / scan.u[0];
    grid[3 * dst + 1] = (positions[3 * i + 2] / 32 - scan.origin[2]) / scan.v[2];
    grid[3 * dst + 2] = (positions[3 * i + 1] / 32 - scan.origin[1]) / scan.step[1];
  }
  for (let i = 0; i < k.length; i++)
    packed.writeUInt32LE((k[i] - (k[i - 1] ?? 0)) >>> 0, vertices * 6 + i * 4);
  return { vertices, triangles: k.length / 3, packed, k, grid, volume: volume / (6 * 32 ** 3) };
}

// A few source surfaces have open edges. For each voxel take a majority
// of three independent parity tests, ignoring rays with unpaired crossings.
const sizes = [width, height, count],
  strides = [1, width, width * height];
const labels = new Uint8Array(cells),
  votes = new Uint8Array(cells);
function rasterize(id: number, grid: Float64Array, faces: Uint32Array) {
  votes.fill(0);
  let common = 0,
    filled = 0;
  for (let axis = 0; axis < 3; axis++) {
    const u = (axis + 1) % 3,
      v = (axis + 2) % 3;
    const rays = new Map<number, number[]>();
    for (let f = 0; f < faces.length; f += 3) {
      const a = 3 * faces[f],
        b = 3 * faces[f + 1],
        c = 3 * faces[f + 2];
      const au = grid[a + u],
        av = grid[a + v],
        bu = grid[b + u],
        bv = grid[b + v],
        cu = grid[c + u],
        cv = grid[c + v];
      const det = (bu - au) * (cv - av) - (cu - au) * (bv - av);
      if (Math.abs(det) < 1e-12) continue;
      const loU = Math.max(0, Math.ceil(Math.min(au, bu, cu))),
        hiU = Math.min(sizes[u] - 1, Math.floor(Math.max(au, bu, cu)));
      const loV = Math.max(0, Math.ceil(Math.min(av, bv, cv))),
        hiV = Math.min(sizes[v] - 1, Math.floor(Math.max(av, bv, cv)));
      for (let j = loV; j <= hiV; j++)
        for (let i = loU; i <= hiU; i++) {
          // Break ties at shared edges by a negligible, fixed offset.
          const du = i + 1.23e-8 - au,
            dv = j + 2.17e-8 - av;
          const s = (du * (cv - av) - dv * (cu - au)) / det,
            t = (dv * (bu - au) - du * (bv - av)) / det;
          if (s < 0 || t < 0 || s + t > 1) continue;
          const start = i * strides[u] + j * strides[v];
          const hit = grid[a + axis] * (1 - s - t) + s * grid[b + axis] + t * grid[c + axis];
          const row = rays.get(start);
          if (row) row.push(hit);
          else rays.set(start, [hit]);
        }
    }
    for (const [start, hits] of rays) {
      if (hits.length % 2) continue;
      hits.sort((a, b) => a - b);
      for (let i = 0; i < hits.length; i += 2) {
        const first = Math.max(0, Math.ceil(hits[i])),
          last = Math.min(sizes[axis] - 1, Math.floor(hits[i + 1]));
        for (let j = first; j <= last; j++) {
          const idx = start + j * strides[axis];
          if (++votes[idx] !== 2) continue;
          labels[idx] = id;
          filled++;
          if (reference[idx] === id) common++;
        }
      }
    }
  }
  return { filled, dice: (2 * common) / (referenceCounts[id] + filled) };
}

await MeshoptEncoder.ready;
const buffers: Buffer[] = [];
const smallBranches = new Map<number, Float64Array>();
const parts = structures.map(([id, group, name, latin, color]) => {
  const source = files.get(id)!;
  const { vertices, triangles, packed, k, grid, volume } = surface(source);
  buffers.push(packed);
  if ([9, 27, 34].includes(id)) smallBranches.set(id, grid);
  const { filled, dice } = rasterize(id, grid, k);
  const ratio = (filled * pitch * pitch * step) / volume;
  // Compare each volume before resolving overlaps to the independent source mask.
  assert(ratio > 0.95 && ratio < 1.05, source + ' volume ' + ratio);
  assert(dice > (filled < 2000 ? 0.65 : 0.8), source + ' mask overlap ' + dice);
  return { id, name, latin, group, color: '#' + color, source, vertices, triangles, slice: -1 };
});
const geometry = gzipSync(Buffer.concat(buffers), { level: 9 });
write(out + 'model.bin', geometry);

// Preserve subpixel tips of the pulmonary vessels and segmental bronchi.
// Only mark a surface sample when it lacks a nearby interior voxel. Never
// replace another branch, bone or the heart when projecting those tips.
const background = new Set([0, ...parts.filter((p) => p.group === lung).map((p) => p.id)]);
for (const [id, grid] of smallBranches) {
  const tips = new Set<number>();
  for (let a = 0; a < grid.length; a += 3) {
    const x = Math.round(grid[a]),
      y = Math.round(grid[a + 1]),
      z = Math.round(grid[a + 2]);
    assert(x > 0 && x < width - 1 && y > 0 && y < height - 1 && z > 0 && z < count - 1);
    const pos = x + width * (y + height * z);
    if (!background.has(labels[pos])) continue;
    let nearby = false;
    for (let k = -1; k <= 1; k++)
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) if (labels[pos + i + width * (j + height * k)] === id) nearby = true;
    if (!nearby) tips.add(pos);
  }
  for (const pos of tips) labels[pos] = id;
}

const area = Array.from({ length: files.size + 1 }, () => new Uint32Array(count));
let imageBytes = 0;
for (let k = 0; k < count; k++) {
  const pixels = Buffer.alloc(height * (width * 3 + 1));
  let dst = 0;
  for (let y = 0; y < height; y++) {
    dst++;
    for (let x = 0; x < width; x++) {
      const off = (k * height + y) * width + x;
      const sourceValue = ct.readInt16LE(2 * off);
      pixels[dst] = Math.min(255, Math.max(0, Math.round(((sourceValue + 1024) * 255) / 1600)));
      pixels[dst + 1] = labels[off];
      area[labels[off]][k]++;
      dst += 3;
    }
  }
  const image = pngSlice(width, height, pixels);
  imageBytes += image.length;
  write(out + 'slices/' + k + '.png', image);
}
for (const p of parts) {
  const peak = Math.max(...area[p.id]);
  assert(peak > 0, p.name);
  p.slice = area[p.id].indexOf(peak);
}
for (const id of [1, 12, 23, 26, 28, 29, 2, 27]) assert(area[id][scan.initial] > 300);

const presets = [
  {
    name: 'Herz und Lunge',
    ids: [1, 12, 23, 28, 29, 26, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 27, 30, 31, 32, 33, 34],
  },
  { name: 'Lungenlappen', ids: [1, 12, 23, 28, 29] },
  { name: 'Bronchialbaum', ids: [30, 31, 32, 33, 34] },
  { name: 'Lungenkreislauf', ids: [8, 9, 27, 30, 31, 32, 33, 34] },
  { name: 'Herzkranzgefäße', ids: [26, 3, 4, 5, 6, 7] },
  { name: 'Herz und große Gefäße', ids: [26, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 27] },
  { name: 'Speiseröhre und Luftröhre', ids: [14, 30, 31, 32, 2, 24, 25] },
  { name: 'Brustkorb und Schultergürtel', ids: [15, 16, 17, 18, 19, 20, 21, 22, 24, 25] },
];
assert.deepEqual(new Set(presets.flatMap((p) => p.ids)), new Set(files.keys()));
const manifest = {
  title: 'Brustkorb',
  description:
    'Axiale CT-Schichten von unten nach oben. Die Markierungen stammen aus den 3D-Oberflächen des Atlas. Bei Überlagerungen haben feine Gefäße und Bronchien Vorrang. Dünne Äste können einen ganzen Bildpunkt einnehmen.',
  source: 'Mauritanian Anatomy Laboratory Thoracic Atlas',
  url,
  license: '3D Slicer License · Teil B',
  credit:
    'Haythem Guermazi, Ahmedou Moulaye IDRISS und Tfeil Yahya · Universität Nouakchott Al Aasriya und National Cardiovascular Centre, Mauretanien. Bearbeitete Fassung des MAL Thoracic Atlas.',
  download,
  sha256,
  parts,
  scan,
  presets,
};
write(out + 'index.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(
  parts.length,
  'parts,',
  parts.reduce((sum, p) => sum + p.triangles, 0),
  'triangles,',
  geometry.length,
  'model bytes,',
  count,
  'CT slices,',
  imageBytes,
  'image bytes',
);
