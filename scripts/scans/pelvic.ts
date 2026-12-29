// Rebuild the isolated PROSTATEx / ProstateZones view with node scripts/scans/pelvic.ts.
// Source pixels only. No acquisition headers, identifiers or other case metadata are published.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync as write } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Piece, Scan, Study } from '../../src/studies/model.ts';
import { pngSlice } from './spl.ts';

const cache = '.cache/pelvic';
const out = 'dist/studies/pelvic';
mkdirSync(cache, { recursive: true });
mkdirSync(out + '/slices', { recursive: true });
const volume =
  'https://huggingface.co/datasets/MedOtter/PROSTATEx-Seg-Zones/resolve/c3b3d7852c53c293e56ab0d99126328ad7b30c07/volumes/ProstateX-0007/image.nii.gz';
const archive = 'https://zenodo.org/records/10718469/files/ProstateZones.zip';
const annotations = 'Singles/Seg-0007.nrrd';
function source(file: string, url: string, hash: string) {
  const path = cache + '/' + file;
  const bytes = existsSync(path)
    ? readFileSync(path)
    : execFileSync('curl', ['-fsSL', '--retry', '3', url], { maxBuffer: 10_000_000 });
  assert.equal(createHash('sha256').update(bytes).digest('hex'), hash, file);
  if (!existsSync(path)) write(path, bytes);
  return path;
}
const img = source(
  '0007-image.nii.gz',
  volume,
  'd6d3fa276371fad9fe967079ef1a4ae1b485f722187ae060a45f5d99a0eeeb8f',
);
const zip = source(
  'ProstateZones.zip',
  archive,
  '5a45816230b4bf94e88527a00754cc0b9329ec2c3459179a3931c11cb574e80a',
);
const width = 384,
  height = 384,
  count = 23,
  pitch = 0.5,
  spacing = 3,
  area = width * height;
const scan: Scan = {
  modality: 'MRT',
  plane: 'Axial',
  width,
  height,
  count,
  initial: 12,
  origin: [(-(width - 1) * pitch) / 2, (-(count - 1) * spacing) / 2, ((height - 1) * pitch) / 2],
  u: [pitch, 0, 0],
  v: [0, 0, -pitch],
  step: [0, spacing, 0],
  labels: ['Rechts', 'Links', 'Vorn', 'Hinten'],
};

// Only parse these two pinned formats. Compare the entire NIfTI RAS affine
// with the LPS axes and origin from the independent NRRD, including tilt.
const nii = gunzipSync(readFileSync(img));
assert.equal(nii.readUInt32LE(0), 348);
assert.equal(nii.toString('ascii', 344, 347), 'n+1');
assert.deepEqual(
  [40, 42, 44, 46, 70, 72, 254].map((i) => nii.readInt16LE(i)),
  [3, width, height, count, 512, 16, 1],
);
assert.deepEqual(
  [80, 84, 88, 108, 112, 116].map((i) => nii.readFloatLE(i)),
  [pitch, pitch, spacing, 352, 1, 0],
);
const grayscale = nii.subarray(352);
assert.equal(grayscale.length, 2 * area * count);
const nrrd = execFileSync('unzip', ['-p', zip, annotations]);
const end = nrrd.indexOf('\n\n');
assert(end > 0);
const header = nrrd.toString('utf8', 0, end).split('\n');
for (const required of [
  'type: int',
  'dimension: 3',
  'space: left-posterior-superior',
  'sizes: 384 384 23',
  'encoding: gzip',
  'endian: little',
])
  assert(header.includes(required), required);
const axes = header
  .filter((line) => /^space (directions|origin):/.test(line))
  .flatMap((line) => Array.from(line.matchAll(/\(([^)]+)\)/g), (m) => m[1].split(',').map(Number)));
assert.equal(axes.length, 4);
for (const [col, axis] of axes.entries()) {
  for (let row = 0; row < 3; row++) {
    const ras = nii.readFloatLE(280 + row * 16 + col * 4);
    assert(Math.abs(axis[row] - (row === 2 ? ras : -ras)) < 1e-5, 'Mask and image occupy different frames');
  }
}
const angle = (6.3 * Math.PI) / 180;
const expected = [
  [pitch, 0, 0],
  [0, pitch * Math.cos(angle), -pitch * Math.sin(angle)],
  [0, spacing * Math.sin(angle), spacing * Math.cos(angle)],
];
for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert(Math.abs(axes[i][j] - expected[i][j]) < 1e-5);
const raw = gunzipSync(nrrd.subarray(end + 2));
assert.equal(raw.length, 4 * area * count);
const mask = new Uint8Array(area * count);
const sizes = Array.from({ length: 6 }, () => new Uint32Array(count));
let imageBytes = 0;
for (let k = 0; k < count; k++) {
  const pixels = Buffer.alloc(height * (1 + 3 * width));
  let offset = 0;
  for (let row = 0; row < height; row++) {
    offset++;
    for (let x = 0; x < width; x++) {
      const i = k * area + row * width + x;
      const id = raw.readUInt32LE(4 * i);
      assert(id <= 5);
      sizes[id][k]++;
      mask[i] = id;
      pixels[offset] = Math.min(255, Math.round((grayscale.readUInt16LE(i * 2) * 255) / 710));
      pixels[offset + 1] = id;
      offset += 3;
    }
  }
  const image = pngSlice(width, height, pixels);
  write(out + '/slices/' + k + '.png', image);
  imageBytes += image.length;
}

const pieces = [
  ['Periphere Zone', 'Zona peripherica prostatae', '#dc8971'],
  ['Zentralzone', 'Zona centralis prostatae', '#ad83cf'],
  ['Übergangszone', 'Zona transitionalis prostatae', '#eeb255'],
  ['Vorderes fibromuskuläres Stroma', 'Stroma fibromusculare prostatae', '#d5595b'],
  ['Harnröhre in der Prostata', 'Pars prostatica urethrae', '#70d7cf'],
];

// Interpolate contours between the 3 mm source planes only for the surface.
// The actual MRI and labels remain at their native spacing. Use a bounded
// signed chamfer distance to avoid inventing far-reaching intermediate shapes.
const x0 = 132,
  y0 = 132,
  nx = 144,
  ny = 128,
  plane = nx * ny;
const ratio = 5,
  depth = (count - 1) * ratio + 1;
function field(id: number) {
  const result = new Float32Array(depth * plane);
  const distance = new Float32Array(plane);
  const border = (i: number, j: number, d: number) =>
    distance[i] * distance[j] < 0 ? d / 2 : Math.abs(distance[j]) + d;
  function pass(i: number, side: number) {
    const y = nx * side;
    const best = Math.min(
      Math.abs(distance[i]),
      border(i, i + side, 1),
      border(i, i + y, 1),
      border(i, i + y + side, Math.SQRT2),
      border(i, i + y - side, Math.SQRT2),
    );
    distance[i] = Math.sign(distance[i]) * best;
  }
  for (let k = 0; k < count; k++) {
    let hits = 0;
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++) {
        const inside = mask[k * area + (y + y0) * width + x + x0] === id;
        distance[nx * y + x] = inside ? 1.3 : -1.3;
        if (inside) hits++;
      }
    assert.equal(hits, sizes[id][k]);
    for (let i = nx + 1; i < plane - nx - 1; i++) pass(i, -1);
    for (let i = plane - nx - 2; i > nx; i--) pass(i, 1);
    const start = k * ratio * plane;
    result.set(distance, start);
    if (!k) continue;
    const prev = start - ratio * plane;
    for (let d = 1; d < ratio; d++)
      for (let i = 0; i < plane; i++) {
        result[prev + d * plane + i] = (result[prev + i] * (ratio - d) + distance[i] * d) / ratio;
      }
  }
  return result;
}

// One surface-net vertex per intersected cell, the mean of its edge crossings.
// Join the four cells around each crossing with an outward-oriented quad.
function surface(id: number) {
  const density = field(id);
  const cells = new Int32Array(density.length).fill(-1);
  const strides = [1, nx, plane];
  // A checkerboard of signs on a cell face would join four triangles at
  // a single edge. Connect the nearer diagonal in the interpolated field
  // before meshing. The source annotation in the image remains untouched.
  let bridges = 0;
  for (;;) {
    const before = bridges;
    for (let z = 1; z < depth - 1; z++)
      for (let y = 1; y < ny - 1; y++)
        for (let x = 1; x < nx - 1; x++) {
          const a = z * plane + y * nx + x;
          for (let k = 0; k < 3; k++) {
            const b = a + strides[k],
              c = a + strides[(k + 1) % 3],
              d = b + c - a;
            if (
              density[a] > 0 === density[b] > 0 ||
              density[a] > 0 === density[c] > 0 ||
              density[a] > 0 !== density[d] > 0
            )
              continue;
            const i = density[a] > 0 ? b : a,
              j = density[a] > 0 ? c : d;
            const nearest = density[i] > density[j] ? i : j;
            density[nearest] = 0.1;
            bridges++;
          }
        }
    if (bridges === before) break;
    assert(bridges < 500);
  }

  const corners = [0, 1, nx, nx + 1, plane, plane + 1, plane + nx, plane + nx + 1];
  const edges = corners.flatMap((delta, corner) =>
    strides.flatMap((stride, axis) =>
      (corner & (1 << axis)) === 0 ? [{ corner, axis, delta, stride }] : [],
    ),
  );
  const coords: number[] = [],
    indices: number[] = [];
  for (let z = 0; z < depth - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const index = plane * z + nx * y + x;
        let code = 0;
        for (let c = 0; c < 8; c++) if (density[index + corners[c]] > 0) code |= 1 << c;
        if (code === 0 || code === 255) continue;
        const center = [0, 0, 0];
        let hits = 0;
        for (const { corner, axis, delta, stride } of edges) {
          const from = density[index + delta],
            to = density[index + delta + stride];
          if (from > 0 === to > 0) continue;
          for (let d = 0; d < 3; d++) center[d] += (corner >> d) & 1;
          center[axis] += Math.min(0.8, Math.max(0.2, from / (from - to)));
          hits++;
        }
        const vertex = coords.length / 3;
        cells[index] = vertex;
        const point = [
          scan.origin[0] + pitch * (x0 + x + center[0] / hits),
          scan.origin[1] + (spacing / ratio) * (z + center[2] / hits),
          scan.origin[2] - pitch * (y0 + y + center[1] / hits),
        ];
        for (const c of point) coords.push(Math.round(c * 32));
        const inside = density[index] > 0;
        for (let d = 0; d < 3; d++) {
          if (density[index + strides[d]] > 0 === inside) continue;
          const a = strides[(d + (inside ? 1 : 2)) % 3],
            b = strides[(d + (inside ? 2 : 1)) % 3];
          assert([cells[index - a], cells[index - a - b], cells[index - b]].every((v) => v >= 0));
          indices.push(
            vertex,
            cells[index - a],
            cells[index - a - b],
            vertex,
            cells[index - a - b],
            cells[index - b],
          );
        }
      }

  // Average one-ring neighbours to soften the steps between acquisition planes.
  // Cap displacement per axis and preserve the original source masks unchanged.
  const start = Float64Array.from(coords);
  const sums = new Float64Array(coords.length);
  const weight = new Uint32Array(coords.length / 3);
  for (const i of indices) weight[i] += 2;
  for (let iteration = 0; iteration < 18; iteration++) {
    sums.fill(0);
    for (let f = 0; f < indices.length; f += 3)
      for (let k = 0; k < 3; k++) {
        const a = 3 * indices[f + k],
          b = 3 * indices[f + ((k + 1) % 3)];
        for (let d = 0; d < 3; d++) {
          sums[a + d] += coords[b + d];
          sums[b + d] += coords[a + d];
        }
      }
    for (let i = 0; i < coords.length; i++) {
      const limit = i % 3 === 1 ? 32 : 16;
      const next =
        coords[i] + (iteration % 2 === 0 ? 0.58 : -0.49) * (sums[i] / weight[Math.floor(i / 3)] - coords[i]);
      coords[i] = Math.max(start[i] - limit, Math.min(start[i] + limit, next));
    }
  }
  for (let i = 0; i < coords.length; i++) coords[i] = Math.round(coords[i]);
  // Validate triangle area, orientation, enclosed volume and proximity to the
  // source label after quantization. One voxel in each direction is allowed.
  const vertices = coords.length / 3,
    triangles = indices.length / 3;
  const bytes = Buffer.alloc(coords.length * 2 + indices.length * 4);
  for (let i = 0; i < coords.length; i++) bytes.writeInt16LE(coords[i], 2 * i);
  for (let i = 0; i < indices.length; i++)
    bytes.writeInt32LE(indices[i] - (indices[i - 1] ?? 0), coords.length * 2 + 4 * i);
  let volume6 = 0;
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i] * 3,
      b = indices[i + 1] * 3,
      c = indices[i + 2] * 3;
    const dx = coords[b] - coords[a],
      dy = coords[b + 1] - coords[a + 1],
      dz = coords[b + 2] - coords[a + 2];
    const ex = coords[c] - coords[a],
      ey = coords[c + 1] - coords[a + 1],
      ez = coords[c + 2] - coords[a + 2];
    const u = dy * ez - dz * ey,
      v = dz * ex - dx * ez,
      w = dx * ey - dy * ex;
    assert(u || v || w);
    volume6 += coords[a] * u + coords[a + 1] * v + coords[a + 2] * w;
  }
  const voxelVolume = sizes[id].reduce((sum, n) => sum + n, 0) * pitch * pitch * spacing;
  const agreement = volume6 / (6 * 32 ** 3 * voxelVolume);
  let misses = 0;
  for (let i = 0; i < coords.length; i += 3) {
    const x = Math.round((coords[i] / 32 - scan.origin[0]) / pitch);
    const z = Math.round((coords[i + 1] / 32 - scan.origin[1]) / spacing);
    const y = Math.round((scan.origin[2] - coords[i + 2] / 32) / pitch);
    let found = false;
    for (let k = z - 1; k <= z + 1 && !found; k++)
      for (let r = y - 1; r <= y + 1 && !found; r++)
        for (let c = x - 1; c <= x + 1 && !found; c++) found = mask[k * area + r * width + c] === id;
    if (!found) misses++;
  }
  console.log(id, vertices, triangles, 'volume ratio', agreement, 'unmatched', misses);
  assert(agreement > 0.9 && agreement < 1.05);
  assert.equal(misses, 0);
  return { vertices, triangles, bytes };
}

const chunks: Buffer[] = [];
const parts: Piece[] = pieces.map(([name, latin, color], i) => {
  const id = i + 1;
  const { vertices, triangles, bytes } = surface(id);
  chunks.push(bytes);
  return {
    id,
    name,
    latin,
    color,
    group: id === 5 ? 'Harnwege' : 'Prostata',
    vertices,
    triangles,
    slice: sizes[id].indexOf(Math.max(...sizes[id])),
    source: 'ProstateZones · ' + id,
  };
});
const geometry = gzipSync(Buffer.concat(chunks), { level: 9 });
const study: Study = {
  title: 'Prostata',
  source: 'PROSTATEx · ProstateZones',
  description:
    'Axiale T2-MRT mit fünf Markierungen. Die Oberflächen wurden aus den markierten Bereichen rekonstruiert. Die Harnröhre ist in der Quelle als Verlauf mit 6 mm Durchmesser eingezeichnet. Ihr tatsächlicher Durchmesser ist daraus nicht ablesbar.',
  credit:
    'MRT von Litjens et al. (TCIA), NIfTI-Fassung von MedOtter. Segmentierung von Holmlund et al. (ProstateZones). Für diesen Atlas bearbeitet.',
  url: 'https://www.cancerimagingarchive.net/collection/prostatex/',
  license: 'CC BY 3.0 · CC BY 4.0',
  scan,
  parts,
  presets: [
    { name: 'Gesamtansicht', ids: [1, 2, 3, 4, 5] },
    { name: 'Drüsenzonen', ids: [1, 2, 3] },
    { name: 'Zentrum und Harnröhre', ids: [2, 3, 5] },
    { name: 'Äußere Bereiche', ids: [1, 4] },
  ],
};
write(out + '/model.bin', geometry);
write(out + '/index.json', JSON.stringify(study, null, 2) + '\n');
console.log(
  'Totals',
  parts.length,
  parts.reduce((n, p) => p.triangles + n, 0),
  geometry.length,
  imageBytes,
);
write(
  out + '/LICENSE.txt',
  [
    study.title + ' · axiale T2-MRT und Zonen der Prostata',
    study.url,
    study.license,
    '',
    'MRT · Creative Commons Attribution 3.0 Unported',
    'https://creativecommons.org/licenses/by/3.0/',
    'Litjens, G., Debats, O., Barentsz, J., Karssemeijer, N., & Huisman, H. (2017). SPIE-AAPM PROSTATEx Challenge Data (Version 2) [dataset]. The Cancer Imaging Archive.',
    'https://doi.org/10.7937/K9TCIA.2017.MURS5CL',
    'NIfTI-Konvertierung von MedOtter · https://huggingface.co/datasets/MedOtter/PROSTATEx-Seg-Zones',
    'Datenarchiv und Nutzungsbedingungen · https://www.cancerimagingarchive.net/data-usage-policies-and-restrictions/',
    'Clark, K., Vendt, B., Smith, K. et al. (2013). The Cancer Imaging Archive (TCIA) · https://doi.org/10.1007/s10278-013-9622-7',
    '',
    'Segmentierung · Creative Commons Attribution 4.0 International',
    'https://creativecommons.org/licenses/by/4.0/',
    'Holmlund, W., Simkó, A., Söderkvist, K., Palásti, P., Tótin, S., Kalmár, K., Domoki, Z., Fejes, Z., Kincses, Z. T., Brynolfsson, P., & Nyholm, T. (2024). ProstateZones – Segmentations of the prostatic zones and urethra for the PROSTATEx dataset. Zenodo.',
    'https://doi.org/10.5281/zenodo.10718469',
    'Publikation · https://doi.org/10.1038/s41597-024-03945-2',
    '',
    'Bearbeitung für Anatomie 3D · Auswahl einer anonymisierten Aufnahme, Graustufenfenster, PNG-Konvertierung, Rekonstruktion und Glättung der Oberflächen aus den Masken, deutsche und lateinische Beschriftung sowie Farben.',
    'Die 3D-Modelle sind aus den ProstateZones-Masken abgeleitet und stehen unter CC BY 4.0. Die Bilder enthalten MRT-Grauwerte unter CC BY 3.0 und Masken unter CC BY 4.0.',
    'Lehrmaterial ohne Gewähr. Keine klinische Anwendung. Die Harnröhre wurde in der Quelle als Kreis mit 6 mm Durchmesser pro Schicht markiert.',
    '',
  ].join('\n'),
);
