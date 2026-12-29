// Rebuild the SPL study with node scripts/scans/knee.ts from the repository root.
// The ZIP is hash pinned. These parsers support just its NRRD and legacy VTK layouts.
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { copyLicense, nrrd, pack, pngSlice, splArchive } from './spl.ts';

const dir = 'dist/studies/knee';
const cache = '.cache/knee';
const archive = cache + '/knee.zip';
const download = 'https://www.openanatomy.org/atlases/nac/knee-2016-09.zip';
const sha256 = '2f61002f42843910eada3877adf4229ef845bf87cc1e422b719c930dfadc5f6a';

const groups: Record<string, [number, string, string, string][]> = {
  Knochen: [
    [95, 'Oberschenkelknochen', 'Femur', '#eddbbd'],
    [96, 'Schienbein', 'Tibia', '#e8cda4'],
    [97, 'Wadenbein', 'Fibula', '#debd94'],
    [98, 'Kniescheibe', 'Patella', '#f0dab2'],
  ],
  Menisken: [
    [81, 'Außenmeniskus', 'Meniscus lateralis', '#34c7b5'],
    [82, 'Innenmeniskus', 'Meniscus medialis', '#69d9a8'],
  ],
  Bänder: [
    [31, 'Vorderes Kreuzband', 'Ligamentum cruciatum anterius', '#ee9961'],
    [32, 'Hinteres Kreuzband', 'Ligamentum cruciatum posterius', '#f4be69'],
    [33, 'Äußeres Seitenband', 'Ligamentum collaterale fibulare', '#efbf8d'],
    [34, 'Inneres Seitenband', 'Ligamentum collaterale tibiale', '#f4d293'],
    [35, 'Kniescheibenband', 'Ligamentum patellae', '#dfa97c'],
  ],
  Knorpel: [
    [83, 'Gelenkknorpel des Oberschenkelknochens', 'Cartilago articularis femoris', '#88b5dc'],
    [84, 'Äußerer Schienbeinknorpel', 'Cartilago articularis tibiae · lateralis', '#70c1d9'],
    [85, 'Innerer Schienbeinknorpel', 'Cartilago articularis tibiae · medialis', '#7eabcc'],
    [86, 'Kniescheibenknorpel', 'Cartilago articularis patellae', '#b1caee'],
  ],
  'Sehnen und Faszien': [
    [41, 'Sehne des großen Adduktors', 'Tendo musculi adductoris magni', '#e4cdb5'],
    [42, 'Sehne des zweiköpfigen Oberschenkelmuskels', 'Tendo musculi bicipitis femoris', '#d9c2bd'],
    [43, 'Darmbein-Schienbein-Zug', 'Tractus iliotibialis', '#ebdbca'],
    [44, 'Sehne des Kniekehlenmuskels', 'Tendo musculi poplitei', '#dabca6'],
    [46, 'Sehne des Schollenmuskels', 'Tendo musculi solei', '#ebcab9'],
    [47, 'Sehne des Halbsehnenmuskels', 'Tendo musculi semitendinosi', '#e0b598'],
    [48, 'Sehne des schlanken Muskels', 'Tendo musculi gracilis', '#e3c9b0'],
  ],
  Muskeln: [
    [12, 'Äußerer breiter Oberschenkelmuskel', 'Musculus vastus lateralis', '#cb665d'],
    [13, 'Innerer breiter Oberschenkelmuskel', 'Musculus vastus medialis', '#c85c54'],
    [15, 'Zweiköpfiger Oberschenkelmuskel', 'Musculus biceps femoris', '#b34447'],
    [16, 'Halbmembranöser Muskel', 'Musculus semimembranosus', '#b55250'],
    [17, 'Halbsehnenmuskel', 'Musculus semitendinosus', '#d46958'],
    [18, 'Schlanker Muskel', 'Musculus gracilis', '#bf5d4c'],
    [19, 'Schneidermuskel', 'Musculus sartorius', '#bf5052'],
    [20, 'Wadenmuskel · innerer Kopf', 'Musculus gastrocnemius · Caput mediale', '#ba544b'],
    [21, 'Wadenmuskel · äußerer Kopf', 'Musculus gastrocnemius · Caput laterale', '#ca6559'],
    [22, 'Kniekehlenmuskel', 'Musculus popliteus', '#c47660'],
    [23, 'Schollenmuskel', 'Musculus soleus', '#a94d48'],
    [24, 'Vorderer Schienbeinmuskel', 'Musculus tibialis anterior', '#c95b4f'],
    [25, 'Langer Zehenstrecker', 'Musculus extensor digitorum longus', '#b04b40'],
    [26, 'Langer Wadenbeinmuskel', 'Musculus fibularis longus', '#d07665'],
  ],
  Nerven: [
    [61, 'Wadenbeinnerv', 'Nervus fibularis', '#fbd66b'],
    [62, 'Schienbeinnerv', 'Nervus tibialis', '#edc84c'],
    [63, 'Muskeläste des Schienbeinnervs', 'Rami musculares nervi tibialis', '#f6cc4a'],
    [64, 'Innerer Wadenhautnerv', 'Nervus cutaneus surae medialis', '#ffdf77'],
  ],
  Gefäße: [
    [71, 'Kniekehlenarterie', 'Arteria poplitea', '#ea4c43'],
    [72, 'Kniekehlenvene', 'Vena poplitea', '#538ad2'],
    [73, 'Obere innere Kniearterie', 'Arteria superior medialis genus', '#e05853'],
    [74, 'Obere äußere Kniearterie', 'Arteria superior lateralis genus', '#e45f52'],
    [75, 'Mittlere Kniearterie', 'Arteria media genus', '#e85147'],
    [77, 'Große Rosenvene', 'Vena saphena magna', '#578fd1'],
    [78, 'Kleine Rosenvene', 'Vena saphena parva', '#638cc4'],
  ],
  Fettkörper: [[9, 'Hoffa-Fettkörper', 'Corpus adiposum infrapatellare', '#e6b958']],
};
const items = Object.entries(groups).flatMap(([group, entries]) =>
  entries.map(([id, name, latin, color]) => ({ id, name, latin, color, group })),
);
mkdirSync(dir + '/slices', { recursive: true });
copyLicense(dir);
const extract = splArchive(archive, download, sha256);
const load = (name: string) => extract('Data/' + name);
const identifiers = new Map<number, string>();
for (const row of load('knee.ctbl').toString().trim().split('\n')) {
  if (row.startsWith('#')) continue;
  const [id, label] = row.split(' ');
  identifiers.set(Number(id), label);
}
assert.equal(items.length, 48);
assert.deepEqual(new Set(items.map((p) => p.id)), new Set(identifiers.keys()));

const buffers: Buffer[] = [];
const parts = items.map((p) => {
  const source = 'Model_' + p.id + '_' + identifiers.get(p.id) + '.vtk';
  const { vertices, triangles, packed } = pack(load(source), source);
  buffers.push(packed);
  return { ...p, source, vertices, triangles, slice: -1 };
});
const model = gzipSync(Buffer.concat(buffers), { level: 9 });
console.log(
  parts.length,
  'parts,',
  parts.reduce((n, p) => n + p.triangles, 0),
  'triangles,',
  model.length,
  'bytes',
);
writeFileSync(dir + '/model.bin', model);

// The MRI and the mask share a world frame but their dimensions, origins,
// slice centers, in-plane spacing and direction of the second axis differ.
const width = 512,
  size = width * width,
  spacing = 0.27344,
  radius = 255.5 * spacing;
const scan = {
  modality: 'MRT',
  plane: 'Axial',
  width,
  height: width,
  count: 119,
  initial: 46,
  origin: [-radius, -59, radius],
  u: [spacing, 0, 0],
  v: [0, 0, -spacing],
  step: [0, 1, 0],
  labels: ['Rechts', 'Links', 'Vorn', 'Hinten'],
};
function volume(name: string, count: number, directions: string, origin: string) {
  const data = nrrd(load(name + '.nrrd'), width, width, count, directions, origin);
  return new Int16Array(data.buffer, data.byteOffset, data.length / 2);
}
const mri = volume(
  'I',
  120,
  '(0.27344000000000002,0,0) (0,0.27344000000000002,0) (0,0,1)',
  '(-69.863920000000007,-69.863920000000007,-59.5)',
);
const masks = volume(
  'seg',
  119,
  '(0.27734019657873127,0,0) (0,-0.27734019657873127,0) (0,0,1)',
  '(-70.860420225865852,70.860420225865852,-59)',
);

const nearest = Array.from({ length: width }, (_, i) =>
  Math.round(((i - 255.5) * spacing + 70.860420225865852) / 0.27734019657873127),
);
assert(nearest.every((j) => j >= 0 && j < width));
const labels = new Uint8Array(size * scan.count);
const peaks = new Uint32Array(256);
const lengths = [];
for (let slice = 0; slice < scan.count; slice++) {
  const rows = Buffer.alloc((width * 3 + 1) * width);
  const area = new Uint32Array(256);
  let dst = 0;
  for (let y = 0; y < width; y++) {
    dst++; // PNG filter 0
    const mapRow = slice * size + width * (511 - nearest[y]);
    for (let x = 0; x < width; x++) {
      const i = slice * size + y * width + x;
      // Interpolate at the exact mask height and window as in the MRML scene.
      const value = (mri[i] + mri[i + size]) * 0.5;
      const grey = Math.max(0, Math.min(255, Math.round(((value - 1130.69) / 1917.39 + 0.5) * 255)));
      const id = masks[mapRow + nearest[x]];
      // Label 3 has neither a named entry in knee.ctbl nor a surface.
      assert(id === 0 || id === 3 || identifiers.has(id));
      rows[dst] = grey;
      rows[dst + 1] = labels[i] = id === 3 ? 0 : id;
      dst += 3;
      area[id]++;
    }
  }
  for (const p of parts)
    if (area[p.id] > peaks[p.id]) {
      peaks[p.id] = area[p.id];
      p.slice = slice;
    }
  if (slice === scan.initial) for (const id of [31, 32, 81, 83, 95, 96]) assert(area[id] > 100);
  const frame = pngSlice(width, width, rows);
  writeFileSync(dir + '/slices/' + slice + '.png', frame);
  lengths.push(frame.length);
}
assert(parts.every((p) => p.slice >= 0));
console.log(
  'MRI slices',
  lengths.length,
  Math.min(...lengths),
  Math.max(...lengths),
  'bytes each,',
  lengths.reduce((a, b) => a + b, 0),
  'bytes total',
);
// Verify the packed geometry against the resampled label map, independently
// of the VTK and NRRD readers. Surface smoothing and voxel boundaries mean
// exact pixel equality is inappropriate. Use a 7 × 7 × 3 neighborhood.
function nearby(id: number, x: number, y: number, z: number) {
  const col = Math.round((x - scan.origin[0]) / scan.u[0]);
  const row = Math.round((z - scan.origin[2]) / scan.v[2]);
  const section = Math.round((y - scan.origin[1]) / scan.step[1]);
  assert(col >= 3 && col < width - 3 && row >= 3 && row < width - 3);
  for (let k = Math.max(0, section - 1); k <= Math.min(scan.count - 1, section + 1); k++) {
    for (let j = row - 3; j <= row + 3; j++) {
      const center = k * size + j * width + col;
      for (let i = center - 3; i <= center + 3; i++) if (labels[i] === id) return true;
    }
  }
  return false;
}
for (const [i, p] of parts.entries()) {
  const data = buffers[i];
  for (let offset = 0; offset < p.vertices * 6; offset += 6) {
    const value = (j: number) => data.readInt16LE(offset + j) / 32;
    assert(nearby(p.id, value(0), value(2), value(4)), p.source);
  }
}
console.log(
  parts.reduce((n, p) => n + p.vertices, 0),
  'vertices match the neighborhood of their own label',
);
const index = {
  title: 'Knie · links',
  description:
    'Axiale MRT-Schichten eines linken Knies. Wähle einen Meniskus oder ein Kreuzband und vergleiche seine Lage im Schnitt und im 3D-Modell.',
  source: 'SPL Knee Atlas',
  url: 'https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html',
  license: '3D Slicer License · Teil B',
  credit:
    'Jen Richolt, Marianna Jakab und Ron Kikinis · Surgical Planning Laboratory, Brigham and Women’s Hospital, Harvard Medical School. Bearbeitete Fassung des SPL Knee Atlas.',
  download,
  sha256,
  parts,
  scan,
};
writeFileSync(dir + '/index.json', JSON.stringify(index, null, 2) + '\n');
