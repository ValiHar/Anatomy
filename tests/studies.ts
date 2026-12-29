import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { crc32, gunzipSync, inflateSync } from 'node:zlib';
import { Box3, Mesh, OrthographicCamera, Vector3 } from 'three';
import { spread } from '../src/viewer/explode.ts';
import { targets } from '../src/viewer/references.ts';
import { lookup } from '../src/model/components.ts';
import {
  compare,
  counterparts,
  keys,
  modality,
  parseStudy,
  studies,
  studyPath,
  studyPresets,
  presetPath,
  presetId,
  type Key,
} from '../src/studies/catalog.ts';
import { decode, type Scan, type Study, type Surface } from '../src/studies/model.ts';

// Use the browser decoder on the shipped files, independently of the importers.
function geometry(file: string, parts: Surface[]) {
  const data = gunzipSync(readFileSync(file));
  const models = decode(new DataView(data.buffer, data.byteOffset, data.byteLength), parts);
  return models.map((model, i) => {
    const p = parts[i];
    assert(Number.isInteger(p.vertices) && Number.isInteger(p.triangles), file);
    assert.equal(model.index?.count, p.triangles * 3);
    const { position, normal, uv } = model.attributes;
    assert.equal(position.count, p.vertices);
    assert.equal(normal.count, p.vertices);
    assert(normal.array.every(Number.isFinite), file);
    assert.equal(!!uv, !!p.uv, file);
    if (uv) assert(uv.count === p.vertices && uv.array.every(Number.isFinite), file);
    assert(model.boundingSphere && model.boundingSphere.radius > 0, file);
    assert(model.boundingBox && !model.boundingBox.isEmpty(), file);
    return { box: model.boundingBox, positions: position.array, mesh: new Mesh(model) };
  });
}

// The scan importer emits 8-bit RGB PNG with a single IDAT, no profiles and
// filter 0 on every row. Decode actual slices without a browser or source ZIP.
function frame(file: string, width: number, height: number) {
  const png = readFileSync(file);
  assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a', file);
  let offset = 8;
  function chunk(name: string) {
    const size = png.readUInt32BE(offset);
    const end = offset + 8 + size;
    assert.equal(png.toString('ascii', offset + 4, offset + 8), name, file);
    assert.equal(crc32(png.subarray(offset + 4, end)), png.readUInt32BE(end), file);
    const payload = png.subarray(offset + 8, end);
    offset = end + 4;
    return payload;
  }
  const header = chunk('IHDR');
  assert.equal(header.readUInt32BE(0), width, file);
  assert.equal(header.readUInt32BE(4), height, file);
  assert.deepEqual([...header.subarray(8)], [8, 2, 0, 0, 0], file);
  const bytes = inflateSync(chunk('IDAT'));
  assert.equal(chunk('IEND').length, 0, file);
  assert.equal(offset, png.length, file);
  assert.equal(bytes.length, height * (width * 3 + 1), file);
  return bytes;
}

// Identical modalities can have different physical scales and traverse
// the patient in opposite directions. Pin each source grid independently.
type Series = [
  modality: string,
  side: number,
  count: number,
  pixel: number,
  spacing: number,
  origin: number[],
];
const scans: Partial<Record<Key, Series>> = {
  brain: ['MRT', 256, 181, 1, 1, [-128, -95, 128]],
  thorax: ['CT', 256, 232, 1.288, 1.6, [-164.864, -185.6, 164.864]],
  pelvic: ['MRT', 384, 23, 0.5, 3, [-95.75, -33, 95.75]],
  knee: ['MRT', 512, 119, 0.27344, 1, [-69.86392, -59, 69.86392]],
  abdomen: ['CT', 256, 113, 0.9375, -1.5, [-119.53, 84, 119.5325]],
};

// Compare every decoded vertex to the distributed label volume. Allow
// one voxel per axis for sampling, and some misses on overlapping meshes
// where a voxel can carry only one of several structures' labels.
function alignment(scan: Scan, volume: Uint8Array, id: number, positions: ArrayLike<number>) {
  const { width, height, count, origin, u, v, step } = scan;
  let hits = 0;
  vertex: for (let i = 0; i < positions.length; i += 3) {
    const x = Math.round((positions[i] - origin[0]) / u[0]);
    const y = Math.round((positions[i + 2] - origin[2]) / v[2]);
    const z = Math.round((positions[i + 1] - origin[1]) / step[1]);
    for (let k = Math.max(0, z - 1); k <= Math.min(count - 1, z + 1); k++)
      for (let j = Math.max(0, y - 1); j <= Math.min(height - 1, y + 1); j++)
        for (let c = Math.max(0, x - 1); c <= Math.min(width - 1, x + 1); c++)
          if (volume[(k * height + j) * width + c] === id) {
            hits++;
            continue vertex;
          }
  }
  return hits / (positions.length / 3);
}

function checkScan(
  dir: string,
  study: Study,
  scan: Scan,
  models: ReturnType<typeof geometry>,
  series: Series,
) {
  const { width, height, count, initial, origin, u, v, step } = scan;
  const [mode, side, n, pixel, gap, start] = series;
  assert.deepEqual([scan.modality, width, height, count], [mode, side, side, n], dir);
  assert(
    origin.every((value, i) => Math.abs(value - start[i]) < 1e-5),
    dir,
  );
  const volume = new Uint8Array(count * height * width);
  assert.equal(scan.plane, 'Axial');
  assert.deepEqual(scan.labels, ['Rechts', 'Links', 'Vorn', 'Hinten']);
  assert.deepEqual(u, [pixel, 0, 0]);
  assert.deepEqual(v, [0, 0, -u[0]]);
  assert.deepEqual(step, [0, gap, 0]);
  assert.equal(readdirSync(dir + '/slices').length, count);
  assert(initial >= 0 && initial < count && Number.isInteger(initial));
  const masks = new Map(study.parts.map((p) => [p.id, { box: new Box3(), area: new Uint32Array(count) }]));
  const point = new Vector3();
  for (let k = 0; k < count; k++) {
    const file = dir + '/slices/' + k + '.png';
    const pixels = frame(file, width, height);
    let offset = 0,
      min = 255,
      max = 0;
    for (let row = 0; row < height; row++) {
      assert.equal(pixels[offset++], 0, file);
      for (let col = 0; col < width; col++, offset += 3) {
        const intensity = pixels[offset],
          id = pixels[offset + 1];
        min = Math.min(min, intensity);
        max = Math.max(max, intensity);
        if (pixels[offset + 2]) assert.fail('Unexpected blue channel in ' + file);
        if (!id) continue;
        const mask = masks.get(id);
        if (!mask) assert.fail('Unknown label ' + id + ' in ' + file);
        volume[(k * height + row) * width + col] = id;
        mask.area[k]++;
        mask.box.expandByPoint(
          point.set(origin[0] + u[0] * col, origin[1] + step[1] * k, origin[2] + v[2] * row),
        );
      }
    }
    assert(max > min, file + ' has no intensity contrast');
  }
  assert(
    [...masks.values()].some((mask) => mask.area[initial] > 0),
    dir,
  );
  for (const [i, p] of study.parts.entries()) {
    const { area, box } = masks.get(p.id)!;
    assert(p.slice !== undefined && area[p.slice] > 0, p.name);
    assert.equal(area[p.slice], Math.max(...area), p.name);
    const fraction = alignment(scan, volume, p.id, models[i].positions);
    assert(fraction >= 0.95, dir + ' / ' + p.name + ' mesh-to-mask overlap ' + fraction);
    // Check both extremes too, so a clipped branch cannot hide behind
    // high overall agreement on the rest of the model.
    const mesh = models[i].box,
      tolerance = 2 * Math.abs(step[1]);
    for (const edge of ['min', 'max'] as const) {
      const delta = mesh[edge].clone().sub(box[edge]).toArray();
      assert(
        delta.every((d) => Math.abs(d) <= tolerance),
        p.name + ' ' + edge + ' ' + delta,
      );
    }
    const y = origin[1] + step[1] * p.slice;
    assert(mesh.min.y - tolerance <= y && mesh.max.y + tolerance >= y, p.name);
  }
}

// Part count, group count, source, terms and approximate XYZ spans in mm.
const assets = {
  brain: [250, 17, 'www.openanatomy.org', '3D Slicer License · Teil B', [130, 153, 182]],
  thorax: [34, 8, 'www.openanatomy.org', '3D Slicer License · Teil B', [316, 372, 216]],
  pelvic: [5, 2, 'www.cancerimagingarchive.net', 'CC BY 3.0 · CC BY 4.0', [60.5, 57, 51.4]],
  knee: [48, 9, 'www.openanatomy.org', '3D Slicer License · Teil B', [115, 118, 111]],
  abdomen: [94, 7, 'www.openanatomy.org', '3D Slicer License · Teil B', [207, 167, 150]],
  shoulder: [183, 11, 'anatomytool.org', 'CC BY-SA 4.0', [403, 831, 243]],
  leg: [391, 14, 'anatomytool.org', 'CC BY-SA 4.0', [224, 1162, 253]],
  hand: [190, 9, 'anatomytool.org', 'CC BY-SA 4.0', [110, 185, 102]],
  pelvis: [41, 6, 'humanatlas.io', 'CC BY 4.0', [317, 212, 185]],
  skeleton: [143, 7, 'huggingface.co', 'CC BY 4.0', [475, 1717, 250]],
} as const;
const spl = {
  brain: ['spl-nac-brain', 'Halle', 'Kikinis'],
  knee: ['spl-knee', 'Richolt', 'Kikinis'],
  thorax: ['mauritania-thorax', 'Guermazi', 'Yahya'],
  abdomen: ['spl-abdomen', 'Talos', 'Kikinis'],
} as const;
function attribution(key: Key, study: Study, terms: string) {
  if (key === 'brain' || key === 'thorax' || key === 'knee' || key === 'abdomen') {
    const [slug, ...authors] = spl[key];
    assert.equal(new URL(study.url).pathname, '/atlas-pages/atlas-' + slug + '.html');
    assert.equal(terms, readFileSync('scripts/scans/SPL-LICENSE.txt', 'utf8'));
    for (const name of authors) assert(study.credit.includes(name), key + ' missing ' + name);
    assert.match(study.credit, /Bearbeit/i);
    return;
  }
  assert(terms.includes(study.license) && terms.includes(study.url), key);
  if (key === 'pelvic') {
    for (const name of ['Litjens', 'Holmlund', 'MedOtter'])
      assert(study.credit.includes(name) && terms.includes(name), name);
    for (const doi of ['10.7937/K9TCIA.2017.MURS5CL', '10.5281/zenodo.10718469'])
      assert(terms.includes('https://doi.org/' + doi), doi);
    for (const version of ['3.0', '4.0'])
      assert(terms.includes('https://creativecommons.org/licenses/by/' + version + '/'), version);
  } else if (key === 'leg') {
    assert.equal(terms, readFileSync('Lizenzen/Leg.md', 'utf8'));
  } else if (key === 'hand' || key === 'shoulder') {
    assert.equal(terms, readFileSync('Lizenzen/Joints.md', 'utf8'));
  } else {
    assert(terms.includes(key === 'pelvis' ? 'Browne' : 'Alavi'), key);
    assert(terms.includes('https://creativecommons.org/licenses/by/4.0/'), key);
  }
}

function checkArm({ parts, presets }: Study, models: ReturnType<typeof geometry>) {
  assert(presets);
  // Links to the original shoulder refer to IDs 1–96. Pin their GLB nodes,
  // independently of translations, and the original first view.
  const nodes = parts.map((p) => ('sourceNode' in p ? p.sourceNode : undefined));
  assert.deepEqual(
    nodes.slice(0, 96),
    [
      434, 433, 13, 504, 505, 18, 453, 27, 451, 452, 437, 454, 540, 455, 543, 17, 441, 442, 448, 444, 443,
      445, 15, 436, 447, 476, 464, 475, 478, 477, 462, 474, 468, 467, 466, 469, 470, 471, 33, 36, 39, 37, 34,
      38, 30, 35, 31, 32, 29, 489, 490, 59, 61, 62, 56, 487, 493, 415, 416, 417, 418, 570, 569, 565, 559, 558,
      567, 560, 563, 566, 41, 484, 485, 483, 482, 568, 561, 564, 562, 422, 1, 0, 8, 420, 421, 423, 425, 426,
      427, 428, 499, 500, 501, 68, 573, 572,
    ],
  );
  assert.deepEqual(
    presets.slice(0, 5).map((p) => p.name),
    ['Manschette', 'Gelenke', 'Schulterdach', 'Bizeps', 'Armgeflecht'],
  );
  assert.deepEqual(
    presets[0].ids,
    [
      1, 2, 3, 4, 5, 15, 6, 7, 8, 16, 17, 18, 19, 20, 21, 22, 24, 25, 12, 13, 14, 11, 9, 10, 26, 27, 28, 29,
      23,
    ],
  );
  assert.equal(new Set(nodes).size, parts.length);
  const views = new Set(presets.slice(5).flatMap((p) => p.ids));
  for (const [i, p] of parts.entries()) {
    assert.equal(p.id, i + 1);
    if (i < 96) continue;
    const node = nodes[i];
    assert(typeof node === 'number' && node < 196 && ![6, 148, 149, 150].includes(node), p.name);
    assert(views.has(p.id) && p.latin, p.name);
    if (p.group === 'Muskeln' || p.group === 'Sehnen') assert(p.diffuse, p.name);
    if (p.group === 'Knochen' || p.group === 'Kapseln') assert(p.normal, p.name);
  }
  const box = (id: number) => models[id - 1].box;
  assert(box(97).getCenter(new Vector3()).x < box(98).getCenter(new Vector3()).x);
  for (const [bone, cartilage] of [
    [3, 99],
    [97, 100],
    [98, 101],
    [97, 102],
    [98, 103],
  ]) {
    assert(box(bone).intersectsBox(box(cartilage)), parts[cartilage - 1].name);
  }
}

// Every part must remain individually reachable at full spread, including
// the larger collections and an oblique starting camera.
function explodedLayout(study: Study, models: ReturnType<typeof geometry>) {
  const view = new OrthographicCamera();
  view.position.set(1, 1, 3);
  view.lookAt(0, 0, 0);
  view.updateMatrixWorld();
  const meshes = Object.fromEntries(study.parts.map((p, i) => [p.id, models[i].mesh]));
  const offsets = spread(study.parts, meshes, 1.5, view.quaternion);
  const boxes = models.map(({ box }, i) => {
    const projected = box.clone().translate(offsets[study.parts[i].id]).applyMatrix4(view.matrixWorldInverse);
    projected.min.z = projected.max.z = 0;
    assert(!projected.isEmpty() && projected.getSize(new Vector3()).toArray().every(Number.isFinite));
    return projected;
  });
  for (const [i, box] of boxes.entries())
    for (let j = i + 1; j < boxes.length; j++)
      assert(!box.intersectsBox(boxes[j]), study.title + ' ' + i + ' ' + j);
}

function route(key: Key, part = 0, solo = false) {
  const hash = studyPath(key, part, solo);
  assert.equal(hash, '#atlas/' + key + (part ? '/' + part + (solo ? '/solo' : '') : ''));
  const link = new URL(hash, 'https://example.test/Anatomy/');
  assert.equal(link.pathname, '/Anatomy/');
  assert.equal(link.search, '');
  assert.deepEqual(parseStudy(link.hash), { key, part, solo });
}
for (const hash of ['', '#atlas', '#organe/herz', '#atlas/missing/1', '#atlas/__proto__'])
  assert.equal(parseStudy(hash), undefined);
assert.deepEqual(new Set(keys), new Set(Object.keys(assets)));
for (const key of keys) {
  const [count, groups, host, license, spans] = assets[key];
  route(key);
  const dir = 'dist/studies/' + key;
  const study: Study = JSON.parse(readFileSync(dir + '/index.json', 'utf8'));
  const { parts, scan, presets } = study;
  const choices = studyPresets(key, study);
  assert.equal(new Set(choices.map((c) => presetId(c.name))).size, choices.length, key);
  for (const c of choices) {
    assert.deepEqual(parseStudy(presetPath(key, c.name)), {
      key,
      part: 0,
      solo: false,
      preset: presetId(c.name),
    });
  }
  const ids = new Set(parts.map((p) => p.id));
  const textures = new Set<string>();
  const terms = readFileSync(dir + '/LICENSE.txt', 'utf8');
  assert(study.title.includes(studies[key][0]), key);
  assert.equal(new URL(study.url).origin, 'https://' + host);
  assert.equal(study.license, license);
  for (const text of [study.title, study.description, study.source, study.credit]) assert(text.trim(), key);
  assert.equal(parts.length, count, key);
  assert.equal(ids.size, count, key);
  assert.equal(new Set(parts.map((p) => p.group)).size, groups, key);
  assert.equal(new Set(parts.map((p) => p.name)).size, count, key);
  const models = geometry(dir + '/model.bin', parts);
  if (key === 'shoulder') checkArm(study, models);
  explodedLayout(study, models);
  for (const [id, [region, part, view]] of Object.entries(targets)) {
    assert(lookup[id], id);
    if (region !== key) continue;
    if (view)
      assert(
        choices.some((c) => c.name === view),
        view,
      );
    if (!part) continue;
    const target = parts.find((p) => p.id === part);
    assert(target, id);
    const side = lookup[id].side;
    const laterality = target.name + ' ' + study.title;
    if (side === -1) assert(!/· links/.test(laterality), id);
    if (side === 1) assert(!/· rechts/.test(laterality), id);
  }
  if (key === 'leg') {
    assert.equal(study.presets?.length, 17);
    assert.equal(parts.filter((p) => p.diffuse || p.normal).length, 181);
    assert(parts.every((p) => p.sourceName));
    assert.equal(parts[202].name, 'Achillessehne');
    assert.equal(parts[288].name, 'Ischiasnerv');
  }
  const bounds = models.reduce((all, model) => all.union(model.box), new Box3());
  const size = bounds.getSize(new Vector3()).toArray();
  assert(
    size.every((axis, i) => Math.abs(axis - spans[i]) < 0.05 * spans[i]),
    key + ' size ' + size,
  );
  for (const [i, p] of parts.entries()) {
    assert(Number.isInteger(p.id) && p.id > 0 && (!scan || p.id <= 255), key);
    route(key, p.id);
    route(key, p.id, true);
    assert(p.group.trim() && p.name.trim() && (p.source || p.sourceName)?.trim(), key);
    assert.match(p.color, /^#[0-9a-f]{6}$/i);
    assert.equal(!!p.uv, !!(p.diffuse || p.normal), p.name);
    for (const name of [p.diffuse, p.normal]) if (name) textures.add(name);
    assert.equal(!!p.detail, key === 'skeleton', p.name);
    if (p.detail) {
      assert(p.detail.triangles > p.triangles, p.name);
      const [hd] = geometry(dir + '/detail/' + p.id + '.bin', [p.detail]);
      for (const edge of ['min', 'max'] as const)
        assert(hd.box[edge].distanceTo(models[i].box[edge]) < 1, p.name);
    }
  }
  if (key === 'skeleton') assert.equal(readdirSync(dir + '/detail').length, count);
  assert.equal(!!textures.size, key === 'shoulder' || key === 'hand' || key === 'leg');
  assert.deepEqual(textures, new Set(readdirSync(dir).filter((name) => name.endsWith('.jpg'))));
  for (const name of textures) {
    const jpg = readFileSync(dir + '/' + name);
    assert.equal(jpg.readUInt16BE(0), 0xffd8, name);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9, name);
  }
  attribution(key, study, terms);
  const series = scans[key];
  assert.equal(modality(key), series?.[0], key);
  assert.equal(!!scan, !!series, key);
  if (scan && series) checkScan(dir, study, scan, models, series);
  else
    assert(
      parts.every((p) => p.slice === undefined),
      key,
    );
  if (key !== 'knee') {
    assert(presets?.length, key);
    if (scan) assert.deepEqual(new Set(presets.flatMap((p) => p.ids)), ids, key);
    assert.equal(new Set(presets.map((p) => p.name)).size, presets.length, key);
    for (const preset of presets) {
      assert(preset.name.trim() && preset.ids.length && preset.ids.every((id) => ids.has(id)), key);
      assert.equal(new Set(preset.ids).size, preset.ids.length, preset.name);
    }
  }
  console.log(
    key,
    parts.length,
    'parts,',
    parts.reduce((n, p) => n + p.triangles, 0),
    'triangles',
  );
}

// In an independent CT study only compare the matching side and bone.
function bone(key: string, id: number) {
  const s: Study = JSON.parse(readFileSync('dist/studies/' + key + '/index.json', 'utf8'));
  const match = s.parts.find((part) => part.id === id);
  assert(match?.latin);
  return match;
}
assert.equal(new Set(counterparts.map((row) => row[2])).size, counterparts.length);
for (const [region, part, id] of counterparts) {
  const left = bone(region, part),
    right = bone('skeleton', id);
  assert.equal(left.latin, right.latin);
  assert(right.name.endsWith(region === 'knee' ? 'links' : 'rechts'));
  assert.equal(compare(region, part)?.href, studyPath('skeleton', id, true));
  assert.equal(compare('skeleton', id)?.href, studyPath(region, part));
}
