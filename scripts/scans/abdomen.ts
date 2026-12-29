// node scripts/scans/abdomen.ts — SPL Abdominal Atlas, modified per the license
// in Lizenzen/Abdomen.md. This study never registers against the body atlas.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync as write } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { copyLicense, nrrd, pack, pngSlice, splArchive } from './spl.ts';

const out = 'dist/studies/abdomen';
const dir = '.cache/abdomen';
const archive = dir + '/original.zip';
const download = 'https://www.openanatomy.org/atlases/nac/abdomen-2016-09.zip';
const sha256 = '1cf85dbc820767b7c3095790ff38ae150a085af713061a2f0e950e355e4dc7c8';
const source = 'SPL Abdominal Atlas';
const url = 'https://www.openanatomy.org/atlas-pages/atlas-spl-abdomen.html';
mkdirSync(out + '/slices', { recursive: true });
copyLicense(out);
const load = splArchive(archive, download, sha256);

interface Data {
  '@id': string;
  source?: string;
  sourceSelector?: { dataSource: string; dataKey?: number }[];
}
const atlas: Data[] = JSON.parse(load('atlasStructure.json').toString());
const models = new Map<number, string>();
for (const item of atlas) {
  const key = item.sourceSelector?.find((s) => s.dataSource === '#_LabelDS')?.dataKey;
  if (key === undefined) continue;
  const path = atlas.find((d) => d['@id'] === item['@id'] + '_ModelDS')?.source;
  assert(path && path.startsWith('Data/Model_' + key + '_') && !models.has(key), item['@id']);
  models.set(key, path);
}

// Dense display IDs (1–94) fit in one channel. Retain the SPL label number
// even for composite source regions, and never split one region by guesswork.
type Row = { id: number; label: number; group: string; name: string; latin: string; color: string };
const catalog: Row[] = [];
function add(label: number, group: string, name: string, latin: string, color: string) {
  catalog.push({ id: catalog.length + 1, label, group, name, latin, color: '#' + color });
}
function pair(right: number, left: number, group: string, name: string, latin: string, color: string) {
  add(right, group, name + ' · rechts', latin, color);
  add(left, group, name + ' · links', latin, color);
}
add(3, 'Organe', 'Leber', 'Hepar', 'bf6152');
add(4, 'Organe', 'Milz', 'Splen', '9b6289');
add(6, 'Organe', 'Bauchspeicheldrüse', 'Pancreas', 'ecac64');
add(10, 'Organe', 'Gallenblase', 'Vesica biliaris', '7ebd8a');
add(13, 'Organe', 'Magen und Zwölffingerdarm', 'Gaster et duodenum', 'e5a292');
add(9, 'Organe', 'Grimmdarm und Krummdarm', 'Colon et ileum', 'd99071');
pair(111, 112, 'Organe', 'Nebenniere', 'Glandula suprarenalis', 'ffce65');
pair(51, 52, 'Harnwege', 'Niere', 'Ren', 'b34846');
pair(145, 146, 'Harnwege', 'Nierenbecken', 'Pelvis renalis', 'f0cb91');
pair(141, 142, 'Harnwege', 'Harnleiter', 'Ureter', 'e9b55b');
const red = 'de404b',
  blue = '4388c9';
for (const [label, name, latin] of [
  [7, 'Bauchaorta', 'Aorta abdominalis'],
  [16, 'Bauchhöhlenstamm', 'Truncus coeliacus'],
  [17, 'Milzarterie', 'A. splenica'],
  [18, 'Linke Magenarterie', 'A. gastrica sinistra'],
  [19, 'Gemeinsame Leberarterie', 'A. hepatica communis'],
  [20, 'Eigentliche Leberarterie', 'A. hepatica propria'],
  [21, 'Magen-Zwölffingerdarm-Arterie', 'A. gastroduodenalis'],
  [22, 'Obere Gekrösearterie', 'A. mesenterica superior'],
  [23, 'Untere Gekrösearterie', 'A. mesenterica inferior'],
  [24, 'Linke Leberarterie', 'A. hepatica sinistra'],
  [25, 'Rechte Leberarterie', 'A. hepatica dextra'],
] as const)
  add(label, 'Arterien', name, latin, red);
pair(126, 29, 'Arterien', 'Nierenarterie', 'A. renalis', red);
pair(127, 227, 'Arterien', 'Untere Bauchwandarterie', 'A. epigastrica inferior', red);
add(8, 'Venen', 'Untere Hohlvene', 'V. cava inferior', blue);
add(12, 'Venen', 'Pfortader und obere Gekrösevene', 'V. portae hepatis et V. mesenterica superior', '5680a6');
add(117, 'Venen', 'Milzvene', 'V. splenica', blue);
pair(151, 153, 'Venen', 'Lebervene', 'V. hepatica', blue);
pair(129, 128, 'Venen', 'Nierenvene', 'V. renalis', blue);
for (const [offset, de, la] of [
  [0, 'Gemeinsame', 'communis'],
  [2, 'Äußere', 'externa'],
  [4, 'Innere', 'interna'],
] as const) {
  pair(71 + offset, 72 + offset, 'Arterien', de + ' Beckenarterie', 'A. iliaca ' + la, red);
  pair(81 + offset, 82 + offset, 'Venen', de + ' Beckenvene', 'V. iliaca ' + la, blue);
}
add(32, 'Muskeln', 'Gerade Bauchmuskeln', 'Mm. recti abdominis', 'cf7a70');
for (const [n, name, latin, color] of [
  [131, 'Großer Lendenmuskel', 'M. psoas major', 'b95750'],
  [133, 'Quadratischer Lendenmuskel', 'M. quadratus lumborum', 'c26752'],
  [135, 'Äußerer schräger Bauchmuskel', 'M. obliquus externus abdominis', 'c66d67'],
  [136, 'Innerer schräger Bauchmuskel', 'M. obliquus internus abdominis', 'b4575a'],
  [137, 'Rückenstrecker', 'M. erector spinae', 'bc5c57'],
  [138, 'Darmbeinmuskel', 'M. iliacus', 'ce7263'],
  [139, 'Kleiner Gesäßmuskel', 'M. gluteus minimus', 'bd6050'],
  [140, 'Mittlerer Gesäßmuskel', 'M. gluteus medius', 'cf6f72'],
  [143, 'Großer Gesäßmuskel', 'M. gluteus maximus', 'b25247'],
] as const)
  pair(n, n === 143 ? 241 : n + 100, 'Muskeln', name, latin, color);
const ivory = 'e9d9b8';
add(299, 'Knochen', 'Beckenknochen', 'Ossa coxae', ivory);
add(600, 'Knochen', 'Kreuzbein', 'Os sacrum', ivory);
for (let n = 6; n <= 12; n++) add(680 + n, 'Knochen', 'Rippen · ' + n, 'Costae ' + n, ivory);
const levels = ['Th9', 'Th10', 'Th11', 'Th12', 'L1', 'L2', 'L3', 'L4', 'L5', 'S1'];
for (let i = 0; i < levels.length - 1; i++) {
  const code = levels[i];
  add(
    i < 4 ? 409 + i : 497 + i,
    'Knochen',
    (i < 4 ? 'Brustwirbel ' : 'Lendenwirbel ') + code,
    i < 4 ? 'Vertebra thoracica' : 'Vertebra lumbalis',
    ivory,
  );
  add(
    559 - i,
    'Bandscheiben',
    'Bandscheibe ' + code + '–' + levels[i + 1],
    'Discus intervertebralis',
    '93b9bd',
  );
}
assert.deepEqual(new Set(catalog.map((p) => p.label)), new Set(models.keys()));
assert.equal(catalog.length, models.size);

// In both NRRDs the rows go from back to front. Flip both in tandem to
// show the patient’s right on the left of the axial image, anterior on top.
const width = 256,
  height = 256,
  count = 113,
  pitch = 0.9375;
const scan = {
  modality: 'CT',
  plane: 'Axial',
  width,
  height,
  count,
  initial: 35,
  origin: [-119.53, 84, 119.5325],
  u: [pitch, 0, 0],
  v: [0, 0, -pitch],
  step: [0, -1.5, 0],
  labels: ['Rechts', 'Links', 'Vorn', 'Hinten'],
};
function volume(filename: string) {
  return nrrd(
    load('Data/' + filename + '.nrrd'),
    width,
    height,
    count,
    '(0.93750000000000022,0,0) (0,-0.93750000000000022,0) (0,0,-1.5000000000000004)',
    '(-119.53000000000002,119.53000000000007,84.000000000000028)',
  );
}
const intensity = volume('I'),
  mask = volume('seg');
const rows = new Map(catalog.map((p) => [p.label, p]));
const areas = catalog.map(() => new Uint32Array(count));
let skipped = 0,
  imagesBytes = 0;
for (let k = 0; k < count; k++) {
  // PNG without profiles or gamma. Red is a fixed display window,
  // green is the strictly lossless part ID in the same source voxel.
  const pixels = Buffer.alloc(height * (1 + width * 3));
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const sourcePos = 2 * ((k * height + height - j - 1) * width + i);
      const targetPos = j * (1 + 3 * width) + 1 + i * 3;
      const label = mask.readInt16LE(sourcePos);
      const value = intensity.readInt16LE(sourcePos);
      pixels[targetPos] = Math.min(255, Math.max(0, Math.round(((value - 816) * 255) / 480)));
      if (!label) continue;
      // 29 voxels have no named structure, color-table entry or matching mesh.
      if (label === 699) {
        skipped++;
        continue;
      }
      const part = rows.get(label);
      assert(part, 'Unknown label ' + label);
      pixels[targetPos + 1] = part.id;
      areas[part.id - 1][k]++;
    }
  const png = pngSlice(width, height, pixels, 9);
  imagesBytes += png.length;
  write(out + '/slices/' + k + '.png', png);
}
assert.equal(skipped, 29);

// The initial slice passes through the liver, pancreas, kidneys, aorta and vena cava.
for (const label of [3, 6, 51, 52, 7, 8]) assert(areas[rows.get(label)!.id - 1][scan.initial] > 100);

const model: Buffer[] = [];
function mesh(part: Row) {
  const file = models.get(part.label)!;
  // Favor small structures. Limit the simplifier's estimated error to 0.1 mm.
  const { vertices, triangles, packed } = pack(load(file), file, 0.4, 1000, 0.1);
  model.push(packed);
  const sizes = areas[part.id - 1];
  const peak = Math.max(...sizes);
  assert(peak > 0, file);
  const slice = sizes.indexOf(peak);
  const voxelCount = sizes.reduce((a, b) => a + b, 0);
  // Positive signed volume catches winding errors. The ratio also guards
  // against errors in units or index delta decoding in the final asset.
  const positions = Float64Array.from({ length: 3 * vertices }, (_, i) => packed.readInt16LE(2 * i) / 32);
  let prev = 0;
  let offset = vertices * 6;
  function next() {
    prev = (prev + packed.readUInt32LE(offset)) >>> 0;
    offset += 4;
    assert(prev < vertices);
    return 3 * prev;
  }
  let volume6 = 0;
  for (let i = 0; i < triangles; i++) {
    const p = next(),
      q = next(),
      r = next();
    const x = positions[q] - positions[p],
      y = positions[q + 1] - positions[p + 1],
      z = positions[q + 2] - positions[p + 2];
    const dx = positions[r] - positions[p],
      dy = positions[r + 1] - positions[p + 1],
      dz = positions[r + 2] - positions[p + 2];
    volume6 +=
      positions[p] * (y * dz - z * dy) +
      positions[p + 1] * (z * dx - x * dz) +
      positions[p + 2] * (x * dy - y * dx);
  }
  assert.equal(offset, packed.length);
  const ratio = volume6 / (6 * voxelCount * pitch * pitch * 1.5);
  assert(ratio > 0.75 && ratio < 1.1, file + ' mesh to mask volume ratio ' + ratio);
  // Check that the actual physical surface coincides with the source
  // segmentation up to its one-voxel discretization and surface smoothing.
  let misses = 0;
  for (let a = 0; a < positions.length; a += 3) {
    const x = Math.round((positions[a] - scan.origin[0]) / scan.u[0]);
    const y = height - 1 - Math.round((positions[a + 2] - scan.origin[2]) / scan.v[2]);
    const k = Math.round((positions[a + 1] - scan.origin[1]) / scan.step[1]);
    let found = false;
    for (let l = k - 1; l <= k + 1 && !found; l++)
      for (let j = y - 1; j <= y + 1 && !found; j++)
        for (let i = x - 1; i <= x + 1 && !found; i++) {
          if (l < 0 || l >= count || j < 0 || j >= height || i < 0 || i >= width) continue;
          found = mask.readInt16LE(((l * height + j) * width + i) * 2) === part.label;
        }
    if (!found) misses++;
  }
  assert(misses < vertices * 0.005, file + ' unmatched surface points ' + misses + '/' + vertices);
  return { ...part, source: file.slice(5), vertices, triangles, slice };
}
const parts = catalog.map(mesh);
const geometry = gzipSync(Buffer.concat(model), { level: 9 });
write(out + '/model.bin', geometry);

// Keep presets tied to the source labels, even if display IDs are reordered.
function preset(name: string, groups: string[], labels: number[] = []) {
  for (const label of labels) assert(rows.has(label));
  for (const group of groups) assert(parts.some((p) => p.group === group));
  const ids = parts.filter((p) => groups.includes(p.group) || labels.includes(p.label)).map((p) => p.id);
  return { name, ids };
}
const presets = [
  preset('Organe und Gefäße', ['Organe', 'Harnwege', 'Arterien', 'Venen']),
  preset('Verdauungsorgane', [], [3, 6, 9, 10, 13]),
  preset('Leber und Gefäße', [], [3, 4, 7, 8, 12, 16, 17, 19, 20, 21, 24, 25, 117, 151, 153]),
  preset('Nieren und Harnwege', ['Harnwege'], [7, 8, 29, 126, 128, 129]),
  preset('Arterien und Venen', ['Arterien', 'Venen']),
  preset('Wirbelsäule', ['Bandscheiben'], [409, 410, 411, 412, 501, 502, 503, 504, 505, 600]),
  preset('Muskeln und Skelett', ['Muskeln', 'Knochen', 'Bandscheiben']),
];
assert.equal(new Set(presets.flatMap((p) => p.ids)).size, parts.length);
const manifest = {
  title: 'Bauchraum',
  description:
    'Axiale CT-Schichten von oben nach unten. Verfolge die Nierenarterien von der Bauchaorta zu den Nieren oder vergleiche die Lage der Organe im Schnitt und im 3D-Modell.',
  source,
  url,
  license: '3D Slicer License · Teil B',
  credit:
    'Florin Talos, Marianna Jakab und Ron Kikinis · Surgical Planning Laboratory, Brigham and Women’s Hospital, Harvard Medical School. Bearbeitete Fassung des SPL Abdominal Atlas.',
  download,
  sha256,
  parts,
  scan,
  presets,
};
write(out + '/index.json', JSON.stringify(manifest, null, 2) + '\n');
console.log(
  parts.length,
  'parts,',
  parts.reduce((s, p) => s + p.triangles, 0),
  'triangles,',
  geometry.length,
  'model bytes,',
  count,
  'CT slices,',
  imagesBytes,
  'image bytes',
);
