import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { crc32, gunzipSync, inflateSync } from 'node:zlib';
import { Box3, Vector3 } from 'three';
import { compare, counterparts, keys, studies, studyPath } from '../src/studies/catalog.ts';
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
    return model.boundingBox;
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

function checkScan(dir: string, study: Study, scan: Scan, boxes: Box3[]) {
  const { width, height, count, initial, origin, u, v, step } = scan;
  const knee = scan.modality === 'MRT';
  assert.deepEqual([width, height, count], knee ? [512, 512, 119] : [256, 256, 113]);
  assert.equal(scan.plane, 'Axial');
  assert.deepEqual(scan.labels, ['Rechts', 'Links', 'Vorn', 'Hinten']);
  assert.deepEqual(u, [knee ? 0.27344 : 0.9375, 0, 0]);
  assert.deepEqual(v, [0, 0, -u[0]]);
  assert.deepEqual(step, [0, knee ? 1 : -1.5, 0]);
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
    // Compare the physical extents of the labels and the independent VTK
    // surfaces, allowing for voxel spacing and smoothing at boundaries.
    const mesh = boxes[i],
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
  knee: [48, 9, 'www.openanatomy.org', '3D Slicer License · Teil B', [115, 118, 111]],
  abdomen: [94, 7, 'www.openanatomy.org', '3D Slicer License · Teil B', [207, 167, 150]],
  shoulder: [96, 10, 'anatomytool.org', 'CC BY-SA 4.0', [320, 503, 243]],
  hand: [190, 9, 'anatomytool.org', 'CC BY-SA 4.0', [110, 185, 102]],
  pelvis: [41, 6, 'humanatlas.io', 'CC BY 4.0', [317, 212, 185]],
  skeleton: [143, 7, 'huggingface.co', 'CC BY 4.0', [475, 1717, 250]],
} as const;
assert.deepEqual(new Set(keys), new Set(Object.keys(assets)));
for (const key of keys) {
  const [count, groups, host, license, spans] = assets[key];
  assert.equal(
    new URL(studyPath(key), 'https://example.test/Anatomy/studies/').searchParams.get('view'),
    key,
  );
  const dir = 'dist/studies/' + key;
  const study: Study = JSON.parse(readFileSync(dir + '/index.json', 'utf8'));
  const { parts, scan, presets } = study;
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
  const boxes = geometry(dir + '/model.bin', parts);
  const bounds = boxes.reduce((all, box) => all.union(box), new Box3());
  const size = bounds.getSize(new Vector3()).toArray();
  assert(
    size.every((axis, i) => Math.abs(axis - spans[i]) < 0.05 * spans[i]),
    key + ' size ' + size,
  );
  for (const [i, p] of parts.entries()) {
    assert(Number.isInteger(p.id) && p.id > 0 && (!scan || p.id <= 255), key);
    assert(p.group.trim() && p.name.trim() && (p.source || p.sourceName)?.trim(), key);
    assert.match(p.color, /^#[0-9a-f]{6}$/i);
    assert.equal(!!p.uv, !!(p.diffuse || p.normal), p.name);
    for (const name of [p.diffuse, p.normal]) if (name) textures.add(name);
    assert.equal(!!p.detail, key === 'skeleton', p.name);
    if (p.detail) {
      assert(p.detail.triangles > p.triangles, p.name);
      const [hd] = geometry(dir + '/detail/' + p.id + '.bin', [p.detail]);
      for (const edge of ['min', 'max'] as const) assert(hd[edge].distanceTo(boxes[i][edge]) < 1, p.name);
    }
  }
  if (key === 'skeleton') assert.equal(readdirSync(dir + '/detail').length, count);
  assert.equal(!!textures.size, key === 'shoulder' || key === 'hand');
  assert.deepEqual(textures, new Set(readdirSync(dir).filter((name) => name.endsWith('.jpg'))));
  for (const name of textures) {
    const jpg = readFileSync(dir + '/' + name);
    assert.equal(jpg.readUInt16BE(0), 0xffd8, name);
    assert.equal(jpg.readUInt16BE(jpg.length - 2), 0xffd9, name);
  }
  assert.equal(scan?.modality, key === 'knee' ? 'MRT' : key === 'abdomen' ? 'CT' : undefined);
  if (scan) {
    assert.equal(new URL(study.url).pathname, '/atlas-pages/atlas-spl-' + key + '.html');
    assert.equal(terms, readFileSync('scripts/scans/SPL-LICENSE.txt', 'utf8'));
    checkScan(dir, study, scan, boxes);
  } else {
    assert(terms.includes(license) && terms.includes(study.url), key);
  }
  if (key !== 'knee') {
    assert(presets?.length, key);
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
  assert.equal(compare(region, part)?.href, '?view=skeleton&part=' + id + '&solo=1');
  assert.equal(compare('skeleton', id)?.href, '?view=' + region + '&part=' + part);
}
