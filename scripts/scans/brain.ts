// Run node scripts/scans/brain.ts. Both the surfaces and the pixel labels
// come from the same 1 mm SPL/NAC segmentation, including its fine parcels.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync as write } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import { triTable } from 'three/addons/objects/MarchingCubes.js';
import type { Point, Scan } from '../../src/studies/model.ts';
import { copyLicense, nrrd, pngSlice, splArchive } from './spl.ts';

const dir = 'dist/studies/brain';
const download = 'https://www.openanatomy.org/atlases/nac/brain-2017-01.zip';
const sha256 = '0db330e943c048ffb36aab5c914f699267886af62bac7eb4485267b96c56d234';
const load = splArchive('.cache/brain/source.zip', download, sha256);
const width = 256,
  plane = width * width;
const scan: Scan = {
  modality: 'MRT',
  plane: 'Axial',
  width,
  height: width,
  count: 181,
  initial: 100,
  origin: [-128, -95, 128],
  u: [1, 0, 0],
  v: [0, 0, -1],
  step: [0, 1, 0],
  labels: ['Rechts', 'Links', 'Vorn', 'Hinten'],
};
const labelsFile = 'volumes/labels/hncma-atlas.nrrd';
const t1File = 'volumes/imaging/A1_grayT1-1mm_resample.nrrd';
function volume(file: string, directions: string, origin: string) {
  const buf = nrrd(load(file), width, width, width, directions, origin);
  return new Int16Array(buf.buffer, buf.byteOffset, buf.length / 2);
}
const mask = volume(labelsFile, '(0,1,0) (0,0,-1) (1,0,0)', '(-128,-128,128)');
const mri = volume(
  t1File,
  '(0.000000,1.000000,0.000000) (-0.000000,0.000000,-1.000000) (1.000000,0.000000,0.000000)',
  '(-127.500000,-127.500000,127.500000)',
);
const names = new Map<number, string>();
for (const row of load('colortables/hncma-atlas-lut.ctbl').toString('utf8').split(/\r?\n/)) {
  const [number, name] = row.trim().split(/\s+/);
  if (/^\d+$/.test(number)) names.set(Number(number), name.replaceAll('_', ' '));
}
type Entry = {
  id: number;
  label: number;
  name: string;
  group: string;
  source: string;
  sourceName: string;
  color: string;
  latin?: string;
};
const rows: Entry[] = [];
function add(label: number, name: string, group: string, color: string, latin = '') {
  const sourceName = names.get(label);
  assert(sourceName, 'Missing source label ' + label);
  rows.push({
    id: rows.length + 1,
    label,
    name,
    group,
    color,
    sourceName,
    source: labelsFile + '#' + label,
    ...(latin ? { latin } : {}),
  });
}
// Tie the bilingual catalogue to the numeric HNCMA labels. Colours separate
// neighboring parcels while keeping homologous pairs visually consistent.
type Pair = [number, number, string, string, string];
function pairs(group: string, list: Pair[]) {
  for (const [left, right, name, latin, color] of list) {
    add(left, name + ' · links', group, color, latin);
    add(right, name + ' · rechts', group, color, latin);
  }
}
type Cortex = [number, string, string, string];
function cortex(group: string, list: Cortex[]) {
  pairs(
    group,
    list.map(([id, n, l, c]) => [1000 + id, 2000 + id, n, l, c]),
  );
}
cortex('Stirnlappen', [
  [28, 'Obere Stirnwindung', 'Gyrus frontalis superior', '#d98b80'],
  [3, 'Mittlere Stirnwindung · hinten', 'Gyrus frontalis medius · Pars caudalis', '#cf746c'],
  [27, 'Mittlere Stirnwindung · vorn', 'Gyrus frontalis medius · Pars rostralis', '#e99885'],
  [18, 'Untere Stirnwindung · Deckelteil', 'Gyrus frontalis inferior · Pars opercularis', '#bd736f'],
  [20, 'Untere Stirnwindung · Dreiecksteil', 'Gyrus frontalis inferior · Pars triangularis', '#f0af8c'],
  [19, 'Untere Stirnwindung · Augenhöhlenteil', 'Gyrus frontalis inferior · Pars orbitalis', '#d9876b'],
  [12, 'Seitliche Augenhöhlenwindung', 'Gyrus orbitalis lateralis', '#de9b78'],
  [14, 'Gerade Windung', 'Gyrus rectus', '#f4bd96'],
  [24, 'Vordere Zentralwindung', 'Gyrus precentralis', '#b55b57'],
  [32, 'Stirnpol', 'Polus frontalis', '#efb4a1'],
]);
cortex('Scheitellappen', [
  [22, 'Hintere Zentralwindung', 'Gyrus postcentralis', '#408a96'],
  [29, 'Oberes Scheitelläppchen', 'Lobulus parietalis superior', '#79bdb9'],
  [8, 'Unteres Scheitelläppchen · Teilgebiet', 'Lobulus parietalis inferior', '#5b9c9b'],
  [31, 'Randwindung', 'Gyrus supramarginalis', '#7eb29f'],
  [25, 'Vorzwickel', 'Precuneus', '#7fcfc8'],
]);
cortex('Schläfenlappen', [
  [30, 'Obere Schläfenwindung', 'Gyrus temporalis superior', '#e5b05d'],
  [1, 'Obere Schläfenfurche · Randbereiche', 'Sulcus temporalis superior', '#bd824f'],
  [15, 'Mittlere Schläfenwindung', 'Gyrus temporalis medius', '#efc781'],
  [9, 'Untere Schläfenwindung', 'Gyrus temporalis inferior', '#d19959'],
  [34, 'Quere Schläfenwindung', 'Gyrus temporalis transversus', '#f2d394'],
  [7, 'Spindelwindung', 'Gyrus fusiformis', '#dea46d'],
  [33, 'Schläfenpol', 'Polus temporalis', '#cb864f'],
]);
cortex('Hinterhauptlappen', [
  [11, 'Seitliche Hinterhauptwindung', 'Gyrus occipitalis lateralis', '#a594c0'],
  [5, 'Zwickel', 'Cuneus', '#bfabd2'],
  [13, 'Zungenwindung', 'Gyrus lingualis', '#867da9'],
  [21, 'Sehrinde · Teilgebiet', 'Cortex visualis', '#8e6e9f'],
]);
cortex('Inselrinde', [
  [0, 'Inselrinde · Teilgebiet', 'Insula', '#b7778b'],
  [35, 'Inselschwelle', 'Limen insulae', '#ce90a1'],
]);
cortex('Limbisches System', [
  [2, 'Vordere Gürtelwindung · hinten', 'Gyrus cinguli · Pars anterior caudalis', '#ca8598'],
  [26, 'Vordere Gürtelwindung · vorn', 'Gyrus cinguli · Pars anterior rostralis', '#dc9aaf'],
  [23, 'Hintere Gürtelwindung', 'Gyrus cinguli · Pars posterior', '#b87282'],
  [10, 'Engstelle der Gürtelwindung', 'Isthmus gyri cinguli', '#deafbb'],
  [16, 'Hippocampuswindung', 'Gyrus parahippocampalis', '#d7798a'],
  [6, 'Umgebende Windung', 'Gyrus ambiens', '#e29194'],
]);
// The paracentral lobule spans both sides of the central sulcus.
cortex('Zentralregion', [[17, 'Nebenzentralläppchen', 'Lobulus paracentralis', '#77a3b2']]);
pairs('Limbisches System', [
  [17, 53, 'Hippocampus', 'Hippocampus', '#efae47'],
  [18, 54, 'Mandelkern', 'Amygdala', '#cd5766'],
  [3007, 3005, 'Hirngewölbe', 'Fornix', '#f1cd9b'],
  [3003, 3002, 'Mamillarkörper', 'Corpus mamillare', '#c0765e'],
  [100, 200, 'Mammillothalamische Bahn', 'Tractus mamillothalamicus', '#e5b37a'],
]);
pairs('Faserverbindungen', [[2, 41, 'Weiße Substanz des Großhirns', 'Substantia alba cerebri', '#eadac3']]);
add(3004, 'Balken', 'Faserverbindungen', '#ebd098', 'Corpus callosum');
add(142, 'Vordere Kommissur', 'Faserverbindungen', '#ebbb83', 'Commissura anterior');
pairs('Ventrikelsystem', [
  [4, 43, 'Seitenventrikel', 'Ventriculus lateralis', '#72bddd'],
  [5, 44, 'Unterhorn des Seitenventrikels', 'Cornu temporale ventriculi lateralis', '#408ebf'],
]);
add(15, 'Vierter Ventrikel', 'Ventrikelsystem', '#4e9dc0', 'Ventriculus quartus');
add(19, 'Mittelhirnaquädukt', 'Ventrikelsystem', '#8fd6de', 'Aqueductus mesencephali');
add(24, 'Dritter Ventrikel', 'Ventrikelsystem', '#4a99be', 'Ventriculus tertius');
add(96, 'Durchsichtige Scheidewand', 'Ventrikelsystem', '#dfc8b3', 'Septum pellucidum');
pairs('Tiefe Kerne', [
  [11, 50, 'Schweifkern', 'Nucleus caudatus', '#67b0a7'],
  [12, 51, 'Schalenkern', 'Putamen', '#b36b8d'],
  [13, 52, 'Blasse Kugel · äußerer Teil', 'Globus pallidus externus', '#a581b7'],
  [25, 83, 'Blasse Kugel · innerer Teil', 'Globus pallidus internus', '#8063a1'],
  [26, 58, 'Accumbenskern', 'Nucleus accumbens', '#d8949d'],
  [3001, 3000, 'Vormauer', 'Claustrum', '#8ec2af'],
  [391, 390, 'Subthalamischer Kern', 'Nucleus subthalamicus', '#c37668'],
]);
pairs('Thalamus', [
  [501, 500, 'Innere Marklamelle', 'Lamina medullaris interna thalami', '#e6ceac'],
  [503, 502, 'Innerer Kniehöcker', 'Corpus geniculatum mediale', '#7ea6c8'],
  [505, 504, 'Äußerer Kniehöcker', 'Corpus geniculatum laterale', '#e8bf6f'],
  [507, 506, 'Thalamuspolster', 'Pulvinar thalami', '#c17b70'],
  [509, 508, 'Vorderer Thalamuskern', 'Nucleus anterior thalami', '#ebaa8b'],
  [511, 510, 'Mediodorsaler Thalamuskern', 'Nucleus mediodorsalis thalami', '#c9946f'],
  [513, 512, 'Zentromedianer Thalamuskern', 'Nucleus centromedianus thalami', '#ae737a'],
  [515, 514, 'Ventraler Vorderkern', 'Nucleus ventralis anterior thalami', '#d4a39e'],
  [517, 516, 'Ventraler Seitenkern', 'Nucleus ventralis lateralis thalami', '#da8975'],
  [519, 518, 'Seitlicher Hinterkern', 'Nucleus lateralis posterior thalami', '#b47a61'],
  [521, 520, 'Seitlicher Dorsalkern', 'Nucleus lateralis dorsalis thalami', '#d38f95'],
  [523, 522, 'Ventraler posteromedialer Kern', 'Nucleus ventralis posteromedialis thalami', '#ce6c61'],
  [525, 524, 'Ventraler posterolateraler Kern', 'Nucleus ventralis posterolateralis thalami', '#eeb078'],
]);
pairs('Hypothalamus', [
  [380, 385, 'Hypothalamus · vorn oben', 'Hypothalamus', '#cd906b'],
  [381, 386, 'Hypothalamus · vorn unten', 'Hypothalamus', '#d6857e'],
  [382, 387, 'Hypothalamus · oberer Tuberalbereich', 'Hypothalamus', '#ad7074'],
  [383, 388, 'Hypothalamus · unterer Tuberalbereich', 'Hypothalamus', '#de9781'],
  [384, 389, 'Hypothalamus · hinten oben', 'Hypothalamus', '#bc6c61'],
]);
add(72, 'Zirbeldrüse', 'Drüsen', '#a17298', 'Glandula pinealis');
add(3008, 'Hypophysenstiel', 'Drüsen', '#d79d82', 'Infundibulum');
add(3011, 'Hypophysenvorderlappen', 'Drüsen', '#dc8076', 'Adenohypophysis');
add(3012, 'Hypophysenhinterlappen', 'Drüsen', '#b76c89', 'Neurohypophysis');
add(35, 'Brücke', 'Hirnstamm', '#b4a7c7', 'Pons');
add(40, 'Mittelhirn · Teilgebiet', 'Hirnstamm', '#9b86b7', 'Mesencephalon');
add(61, 'Verlängertes Mark', 'Hirnstamm', '#938aad', 'Medulla oblongata');
pairs('Hirnstamm', [
  [66, 71, 'Schwarze Substanz', 'Substantia nigra', '#72607b'],
  [79, 84, 'Roter Kern', 'Nucleus ruber', '#c96162'],
  [3021, 3020, 'Oberer Hügel', 'Colliculus superior', '#bb9fca'],
  [3023, 3022, 'Unterer Hügel', 'Colliculus inferior', '#ad80a1'],
  [3031, 3030, 'Arm des oberen Hügels', 'Brachium colliculi superioris', '#ba98b2'],
  [3033, 3032, 'Arm des unteren Hügels', 'Brachium colliculi inferioris', '#cd9eaf'],
]);
pairs('Kleinhirn', [
  [7, 46, 'Weiße Substanz des Kleinhirns', 'Substantia alba cerebelli', '#e6cea8'],
  [371, 375, 'Zahnkern', 'Nucleus dentatus', '#ce786b'],
  [373, 377, 'Kleinhirnkerne · FaGE-Gruppe', '', '#dc9a79'],
]);
// Retain the SPL lobule codes including its finer lateral subdivisions.
const cerebellar = [
  'I/II v',
  'III v',
  'IV v',
  'V v',
  'VI v',
  'VIIAf v',
  'VIIAt v',
  'VIIB v',
  'VIIIA v',
  'VIIIB v',
  'IX v',
  'X v',
  'III m',
  'IV m',
  'V m',
  'VI m',
  'VIIA Crus I m',
  'VIIA Crus II m',
  'VIIB m',
  'VIIIA m',
  'VIIIB m',
  'IX m',
  'X m',
  'V l',
  'VI l',
  '',
  '',
  'VIIA Crus I l1',
  'VIIA Crus II l1',
  'VIIB l',
  'VIIIA l',
  'VIIIB l',
  'VIIA Crus I l2',
  'VIIA Crus II l2',
];
for (const [i, code] of cerebellar.entries()) {
  if (!code) continue;
  const color = ['#76afa1', '#639fb3', '#75b8bd', '#a4cdb0', '#649a94', '#8fafbf'][i % 6];
  pairs('Kleinhirn', [[300 + i, 334 + i, 'Kleinhirnläppchen ' + code, 'Lobulus cerebelli ' + code, color]]);
}
add(85, 'Sehnervenkreuzung', 'Sehbahn', '#f8c962', 'Chiasma opticum');
pairs('Sehbahn', [
  [77, 215, 'Sehnerv', 'Nervus opticus', '#eab850'],
  [78, 216, 'Sehstrang', 'Tractus opticus', '#f7da8d'],
]);
pairs('Augenhöhle', [
  [4027, 4028, 'Augapfel', 'Bulbus oculi', '#b2d8d1'],
  [4011, 4012, 'Innerer gerader Augenmuskel', 'M. rectus medialis', '#b96c63'],
  [4013, 4014, 'Oberer gerader Augenmuskel', 'M. rectus superior', '#da9078'],
  [4015, 4016, 'Oberer schräger Augenmuskel', 'M. obliquus superior', '#a86166'],
  [4017, 4018, 'Unterer gerader Augenmuskel', 'M. rectus inferior', '#c47670'],
  [4019, 4020, 'Äußerer gerader Augenmuskel', 'M. rectus lateralis', '#dd9489'],
  [4021, 4022, 'Oberlidheber', 'M. levator palpebrae superioris', '#d6826f'],
]);

const ids = new Map(rows.map((p) => [p.label, p.id]));
assert.equal(ids.size, rows.length);
assert.equal(rows.length, 250);
assert.deepEqual(
  new Set(ids.keys()),
  new Set(
    [...new Set(mask)].filter((label) => label >= 2 && (label < 4000 || (label >= 4011 && label <= 4028))),
  ),
);
console.log(new Set(rows.map((p) => p.group)).size, 'groups');
assert.equal(new Set(rows.map((p) => p.name)).size, rows.length);
// The label file contains isolated specks, including single optic tract
// voxels in the opposite hemisphere. Discard only disconnected components
// smaller than four voxels, identically in the PNG masks and 3D surfaces.
function removeSpecks() {
  const seen = new Uint8Array(mask.length);
  const queue: number[] = [];
  let removed = 0;
  for (let i = 0; i < mask.length; i++) {
    const label = mask[i];
    if (!ids.has(label) || seen[i]) continue;
    queue.length = 0;
    queue.push(i);
    seen[i] = 1;
    for (let n = 0; n < queue.length; n++) {
      const base = queue[n];
      // The selected HNCMA labels fit strictly inside all six volume faces.
      assert(
        (base & 255) !== 0 &&
          (base & 255) !== 255 &&
          ((base >> 8) & 255) !== 0 &&
          ((base >> 8) & 255) !== 255 &&
          base >= plane &&
          base < mask.length - plane,
      );
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++)
          for (let c = -1; c <= 1; c++) {
            const k = base + a * plane + b * width + c;
            if (!seen[k] && mask[k] === label) {
              seen[k] = 1;
              queue.push(k);
            }
          }
    }
    if (queue.length < 4) {
      for (const k of queue) mask[k] = 0;
      removed += queue.length;
    }
  }
  return removed;
}
console.log(removeSpecks(), 'isolated voxels removed');
const regions = rows.map(() => ({
  min: [256, 256, 256] as Point,
  max: [-256, -256, -256] as Point,
  area: new Uint32Array(scan.count),
  voxels: 0,
  sumX: 0,
}));
const grid = new Uint8Array(mask.length);
const key = (x: number, y: number, z: number) => x + 128 + (y + 127) * width + (z + 127) * plane;
let bytes = 0;
mkdirSync(dir + '/slices', { recursive: true });
copyLicense(dir);
// The source indices advance posteriorly, inferiorly, then to patient left.
// Mask centres lie half a millimetre before the T1 centres on ALL three
// source axes. Interpolate the MRI at the mask centres, never blend labels.
for (let slice = 0; slice < scan.count; slice++) {
  const y = scan.origin[1] + slice;
  const pixels = Buffer.alloc(width * (1 + 3 * width));
  let offset = 0,
    peak = 0;
  for (let row = 0; row < width; row++) {
    offset++;
    const z = 128 - row;
    for (let col = 0; col < width; col++) {
      const x = col - 128;
      const i = col * plane + (128 - y) * width + row;
      const id = ids.get(mask[i]) ?? 0;
      if (id) {
        const region = regions[id - 1];
        region.area[slice]++;
        region.voxels++;
        region.sumX += x;
        for (const [d, v] of [x, y, z].entries()) {
          region.min[d] = Math.min(region.min[d], v);
          region.max[d] = Math.max(region.max[d], v);
        }
        grid[key(x, y, z)] = id;
      }
      if (row && col) {
        const j = i - plane;
        const value =
          (mri[i] +
            mri[i - 1] +
            mri[i - width] +
            mri[i - width - 1] +
            mri[j] +
            mri[j - 1] +
            mri[j - width] +
            mri[j - width - 1]) /
          8;
        const gray = Math.min(255, Math.max(0, Math.round((value * 255) / 720)));
        peak = Math.max(peak, gray);
        pixels[offset] = gray;
      }
      pixels[offset + 1] = id;
      offset += 3;
    }
  }
  assert(peak > 0);
  const png = pngSlice(width, width, pixels);
  write(dir + '/slices/' + slice + '.png', png);
  bytes += png.length;
}
let voxels = 0;
for (const value of mask) if (ids.has(value)) voxels++;
assert.equal(
  voxels,
  regions.reduce((sum, r) => sum + r.voxels, 0),
  'Scan clipped a labelled voxel',
);
console.log(rows.length, 'parts,', voxels, 'voxels,', bytes, 'MRI bytes');

// Binarize one parcel at a time inside its bounding box. Every crossing of
// the 0.5 isosurface lies halfway along a voxel edge. Shared edges get a
// single vertex. Use the same axis directions as the viewer throughout.
const lookup = triTable as unknown as Int32Array;
assert(lookup instanceof Int32Array && lookup.length === 4096);
const corners = [0, 1, width + 1, width, plane, plane + 1, plane + width + 1, plane + width];
const edges = [
  [1, 0, 0],
  [2, 1, 0],
  [1, 2, 0],
  [0, 1, 0],
  [1, 0, 2],
  [2, 1, 2],
  [1, 2, 2],
  [0, 1, 2],
  [0, 0, 1],
  [2, 0, 1],
  [2, 2, 1],
  [0, 2, 1],
];
function surface(id: number) {
  const { min, max } = regions[id - 1];
  assert(min[0] > -128 && min[1] > -127 && min[2] > -127 && max[0] < 127 && max[1] < 128 && max[2] < 128);
  const vertices = new Map<number, number>(),
    coords: number[] = [],
    faces: number[] = [];
  function point(x: number, y: number, z: number, edge: number) {
    const [dx, dy, dz] = edges[edge];
    const a = 2 * x + dx,
      b = 2 * y + dy,
      c = 2 * z + dz;
    const k = a + 512 * b + 512 * 512 * c;
    let index = vertices.get(k);
    if (index === undefined) {
      index = vertices.size;
      vertices.set(k, index);
      coords.push(a / 2, b / 2, c / 2);
    }
    return index;
  }
  for (let z = min[2] - 1; z <= max[2]; z++)
    for (let y = min[1] - 1; y <= max[1]; y++)
      for (let x = min[0] - 1; x <= max[0]; x++) {
        const base = key(x, y, z);
        let bits = 0;
        for (let j = 0; j < 8; j++) if (grid[base + corners[j]] === id) bits |= 1 << j;
        if (!bits || bits === 255) continue;
        // Bits mark the inside, so reverse the lookup order for outward normals.
        for (let j = bits * 16; lookup[j] !== -1; j += 3)
          faces.push(point(x, y, z, lookup[j]), point(x, y, z, lookup[j + 2]), point(x, y, z, lookup[j + 1]));
      }
  const pos = new Float32Array(coords),
    indices = new Uint32Array(faces);
  // Alternating smoothing steps soften voxel staircases while limiting shrinkage.
  const sums = new Float32Array(pos.length),
    count = new Uint32Array(vertices.size);
  for (const i of indices) count[i]++;
  const passes = regions[id - 1].voxels < 150 ? [0.45, -0.48] : [0.55, -0.56, 0.55, -0.56, 0.55, -0.56, 0.45];
  for (const weight of passes) {
    sums.fill(0);
    for (let j = 0; j < indices.length; j++) {
      const a = indices[j] * 3,
        b = indices[j % 3 === 2 ? j - 2 : j + 1] * 3;
      for (let p = 0; p < 3; p++) {
        const d = pos[b + p] - pos[a + p];
        sums[a + p] += d;
        sums[b + p] -= d;
      }
    }
    for (let j = 0; j < pos.length; j++) pos[j] += (weight * sums[j]) / (2 * count[Math.floor(j / 3)]);
  }
  return { pos, indices };
}

function encode(p: Entry) {
  const { pos, indices } = surface(p.id);
  const target = Math.min(indices.length, Math.floor((indices.length / 3) * 0.36 + 390) * 3);
  const [out] = MeshoptSimplifier.simplify(indices, pos, 3, target, 0.3, [
    'ErrorAbsolute',
    'RegularizeLight',
  ]);
  for (let i = 0; i < pos.length; i++) pos[i] = Math.round(pos[i] * 32) || 0;
  const weld = MeshoptSimplifier.generatePositionRemap(pos, 3);
  let n = 0,
    volume6 = 0;
  for (let j = 0; j < out.length; j += 3) {
    const a = weld[out[j]] * 3,
      b = weld[out[j + 1]] * 3,
      c = weld[out[j + 2]] * 3;
    const x = pos[b] - pos[a],
      y = pos[b + 1] - pos[a + 1],
      z = pos[b + 2] - pos[a + 2];
    const u = pos[c] - pos[a],
      v = pos[c + 1] - pos[a + 1],
      w = pos[c + 2] - pos[a + 2];
    const nx = y * w - z * v,
      ny = z * u - x * w,
      nz = x * v - y * u;
    if (!nx && !ny && !nz) continue;
    volume6 += pos[a] * nx + pos[a + 1] * ny + pos[a + 2] * nz;
    out[n++] = a / 3;
    out[n++] = b / 3;
    out[n++] = c / 3;
  }
  const faces = out.subarray(0, n);
  const [map, vertices] = MeshoptEncoder.reorderMesh(faces, true, true);
  const packed = Buffer.alloc(vertices * 6 + n * 4);
  for (let i = 0; i < map.length; i++)
    if (map[i] !== 0xffffffff)
      for (let d = 0; d < 3; d++) packed.writeInt16LE(pos[3 * i + d], map[i] * 6 + d * 2);
  for (let j = 0; j < n; j++) packed.writeInt32LE(faces[j] - (faces[j - 1] ?? 0), vertices * 6 + 4 * j);
  const { area, voxels, sumX } = regions[p.id - 1];
  assert(voxels > 0 && n > 0 && faces.every((v) => v < vertices));
  const ratio = volume6 / (6 * 32 ** 3 * voxels);
  assert(ratio > 0.75 && ratio < 1.05, p.source + ' mesh-to-mask volume ratio ' + ratio);
  // Each quantized surface sample must touch its own voxel label within
  // a 3×3×3 neighborhood, including fine tracts and rare small labels.
  const { min, max } = regions[p.id - 1];
  const low = [Infinity, Infinity, Infinity],
    high = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < vertices; i++) {
    const point = (d: number) => packed.readInt16LE(i * 6 + d * 2) / 32;
    const x = Math.round(point(0)),
      y = Math.round(point(1)),
      z = Math.round(point(2));
    let near = false;
    for (let a = x - 1; a <= x + 1 && !near; a++)
      for (let b = y - 1; b <= y + 1 && !near; b++)
        for (let c = z - 1; c <= z + 1; c++)
          if (grid[key(a, b, c)] === p.id) {
            near = true;
            break;
          }
    assert(near, p.source + ' misses mask');
    for (let d = 0; d < 3; d++) {
      low[d] = Math.min(low[d], point(d));
      high[d] = Math.max(high[d], point(d));
    }
  }
  for (let d = 0; d < 3; d++)
    assert(Math.abs(low[d] - min[d]) < 2 && Math.abs(high[d] - max[d]) < 2, p.source + ' bounds mismatch');

  if (p.name.endsWith('links')) assert(sumX > 0 && p.sourceName.includes('left'), p.sourceName);
  if (p.name.endsWith('rechts')) assert(sumX < 0 && p.sourceName.includes('right'), p.sourceName);
  const slice = area.indexOf(Math.max(...area));
  return { packed, part: { ...p, vertices, triangles: n / 3, slice } };
}

const pieces = rows.map(encode);
const parts = pieces.map((p) => p.part);
const model = gzipSync(Buffer.concat(pieces.map((p) => p.packed)), { level: 9 });
console.log(
  parts.reduce((sum, p) => sum + p.triangles, 0),
  'triangles',
  model.length,
  'model bytes',
);
write(dir + '/model.bin', model);

function preset(name: string, groups: string[], labels: number[] = []) {
  for (const label of labels) assert(ids.has(label));
  for (const group of groups)
    assert(
      parts.some((p) => p.group === group),
      group,
    );
  return {
    name,
    ids: parts.filter((p) => groups.includes(p.group) || labels.includes(p.label)).map((p) => p.id),
  };
}
const cortexGroups = [
  'Stirnlappen',
  'Scheitellappen',
  'Schläfenlappen',
  'Hinterhauptlappen',
  'Inselrinde',
  'Zentralregion',
  'Limbisches System',
];
const presets = [
  preset('Gehirn', [
    ...cortexGroups,
    'Faserverbindungen',
    'Ventrikelsystem',
    'Tiefe Kerne',
    'Thalamus',
    'Hypothalamus',
    'Drüsen',
    'Hirnstamm',
    'Kleinhirn',
    'Sehbahn',
  ]),
  preset(
    'Großhirnrinde',
    cortexGroups.slice(0, -1),
    [1002, 1006, 1010, 1016, 1023, 1026, 2002, 2006, 2010, 2016, 2023, 2026],
  ),
  preset(
    'Tiefe Strukturen',
    ['Tiefe Kerne', 'Thalamus', 'Hypothalamus', 'Drüsen', 'Hirnstamm', 'Ventrikelsystem'],
    [17, 53, 18, 54, 3004, 3005, 3007],
  ),
  preset('Ventrikel', ['Ventrikelsystem'], [3004, 35, 40, 61]),
  preset('Zwischenhirn', ['Thalamus', 'Hypothalamus', 'Drüsen'], [85, 78, 216, 3002, 3003, 100, 200]),
  preset('Kleinhirn und Hirnstamm', ['Kleinhirn', 'Hirnstamm'], [15, 19]),
  preset('Sehbahn und Augen', ['Augenhöhle', 'Sehbahn'], [504, 505, 1021, 2021]),
];
assert.equal(new Set(presets.flatMap((p) => p.ids)).size, parts.length);
assert(model.length < 6_000_000 && model.length + bytes < 50_000_000);
const manifest = {
  title: 'Gehirn',
  description:
    'Axiale T1-MRT des Kopfes in 1 mm Abstand. Vergleiche die Großhirnwindungen, die Kerne des Thalamus oder die Abschnitte des Kleinhirns mit der Segmentierung desselben Datensatzes.',
  source: 'SPL/NAC Brain Atlas',
  url: 'https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html',
  credit:
    'Michael Halle, Florin Talos, Marianna Jakab, Nikos Makris, Dominic Meier, Laurence Wald, Bruce Fischl und Ron Kikinis · Brigham and Women’s Hospital und Massachusetts General Hospital. Bearbeitung des SPL/NAC Brain Atlas.',
  license: '3D Slicer License · Teil B',
  download,
  sha256,
  parts,
  scan,
  presets,
};
write(dir + '/index.json', JSON.stringify(manifest, null, 2) + '\n');
