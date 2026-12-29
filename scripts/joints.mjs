// Run from the repository root with Node.js. Reads pinned AnatomyTOOL
// geometry and embedded JPEGs only. No external viewer code is used.
import { readFileSync as read, writeFileSync as write, mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { resolve, dirname } from 'node:path';
import assert from 'node:assert/strict';

import { handParts, shoulderParts } from './joints-parts.mjs';
import { legParts } from './leg-parts.mjs';
const cache = resolve('.cache/joints');
mkdirSync(cache, { recursive: true });
const require = createRequire(import.meta.url);
// Three's vendored Draco wrapper is CommonJS in a type=module package.
const wrapper = require.resolve('three/addons/libs/draco/gltf/draco_wasm_wrapper.js');
copyFileSync(wrapper, cache + '/draco.cjs');
const draco = await require(cache + '/draco.cjs')({
  wasmBinary: read(dirname(wrapper) + '/draco_decoder.wasm'),
});

function decode(bytes, attributeIds) {
  const mesh = new draco.Mesh(),
    decoder = new draco.Decoder(),
    input = new draco.DecoderBuffer();
  const attr = new draco.DracoFloat32Array(),
    face = new draco.DracoInt32Array();
  try {
    input.Init(new Int8Array(bytes.buffer, bytes.byteOffset, bytes.byteLength), bytes.byteLength);
    const status = decoder.DecodeBufferToMesh(input, mesh);
    assert(status.ok(), status.error_msg());
    const vertices = mesh.num_points();
    const triangles = mesh.num_faces();
    const indices = new Uint32Array(3 * triangles);
    for (let i = 0; i < triangles; i++) {
      decoder.GetFaceFromMesh(mesh, i, face);
      for (let j = 0; j < 3; j++) indices[i * 3 + j] = face.GetValue(j);
    }
    function attribute(name, n) {
      const field = decoder.GetAttributeByUniqueId(mesh, attributeIds[name]);
      assert(field && decoder.GetAttributeFloatForAllPoints(mesh, field, attr));
      assert.equal(attr.size(), n * vertices);
      const values = Float32Array.from({ length: attr.size() }, (_, i) => attr.GetValue(i));
      assert(values.every(Number.isFinite));
      return values;
    }
    assert(indices.every((i) => i < vertices));
    return {
      vertices,
      triangles,
      indices,
      pos: attribute('POSITION', 3),
      normals: attribute('NORMAL', 3),
      uv: attributeIds.TEXCOORD_0 === undefined ? undefined : attribute('TEXCOORD_0', 2),
    };
  } finally {
    for (const obj of [face, attr, input, mesh, decoder]) draco.destroy(obj);
  }
}

function load(key, hash) {
  const zip = cache + '/' + key + '.zip';
  const url = 'https://caskanatomy.info/open3dmodelfiles/' + key + '/' + key + '-glb.zip';
  if (!existsSync(zip)) execFileSync('curl', ['-fsSL', '--retry', '3', '--remove-on-error', url, '-o', zip]);
  assert.equal(
    createHash('sha256').update(read(zip)).digest('hex'),
    hash,
    'Unexpected AnatomyTOOL release: ' + key,
  );
  const bytes = execFileSync('unzip', ['-p', zip, key + '.glb'], { maxBuffer: 10_000_000 });
  const u = (i) => bytes.readUInt32LE(i);
  const start = 20 + u(12);
  assert(
    u(0) === 0x46546c67 &&
      u(4) === 2 &&
      u(8) === bytes.length &&
      u(16) === 0x4e4f534a &&
      u(start + 4) === 0x004e4942 &&
      start + 8 + u(start) === bytes.length,
  );
  const doc = JSON.parse(bytes.toString('utf8', 20, start));
  assert(doc.nodes.every((n) => !n.rotation && !n.scale && !n.translation && !n.matrix));
  function buffer(i) {
    const view = doc.bufferViews[i],
      offset = start + 8 + (view.byteOffset ?? 0);
    assert(view.buffer === 0 && offset + view.byteLength <= bytes.length);
    return bytes.subarray(offset, offset + view.byteLength);
  }
  function geometry(id) {
    const node = doc.nodes[id];
    const list = doc.meshes[node.mesh].primitives;
    assert.equal(list.length, 1);
    const p = list[0];
    assert.equal(p.mode, 4);
    const dr = p.extensions.KHR_draco_mesh_compression;
    const g = decode(buffer(dr.bufferView), dr.attributes);
    assert.equal(g.triangles * 3, doc.accessors[p.indices].count);
    assert.equal(g.vertices, doc.accessors[p.attributes.POSITION].count);
    return { ...g, material: doc.materials[p.material], sourceName: node.name };
  }
  function texture(info) {
    const src = doc.textures[info.index].source;
    const image = doc.images[src];
    assert.equal(image.mimeType, 'image/jpeg');
    return { name: 'map-' + src + '.jpg', bytes: buffer(image.bufferView) };
  }
  return { url, hash, geometry, texture };
}

const hand = load('hand', 'eec4529c90f440a8f0ce00459601a75348f5e819e39df292934822623ff7e6ca');
const shoulder = load('upper-limb', '6e42dce574f044fc7f2c4a608be213f6349d538d31d190db343f314ec7ca5368');

const colors = {
  Knochen: '#ead9bd',
  Knorpel: '#87d7d4',
  Bänder: '#e4c690',
  Kapseln: '#bdac92',
  Faszien: '#d9e3df',
  Menisken: '#56bca8',
  Sehnenscheiden: '#76aec7',
  Fettkörper: '#e5b963',
  Sehnen: '#e6ded2',
  Muskeln: '#be5146',
  Schleimbeutel: '#82b4cd',
  Nerven: '#e8c344',
  Arterien: '#d44243',
  Venen: '#527bb5',
};

function bounds(pos, n) {
  const min = Array(n).fill(Infinity),
    max = Array(n).fill(-Infinity);
  for (let i = 0; i < pos.length; i++) {
    const axis = i % n;
    min[axis] = Math.min(min[axis], pos[i]);
    max[axis] = Math.max(max[axis], pos[i]);
  }
  return { min, max };
}

// Keep seam splits and source normals. Some muscle and ligament atlases tile
// beyond the unit square. Preserve the signed UV range for repeat wrapping.
function encode(g, part, center) {
  const { pos, normals, uv, indices, vertices } = g;
  const bytes = Buffer.alloc(vertices * (part.uv ? 13 : 9) + indices.length * 4);
  let offset = 0;
  for (let i = 0; i < pos.length; i++)
    offset = bytes.writeInt16LE(Math.round((pos[i] * 1000 - center[i % 3]) * 32), offset);
  if (part.uv) {
    const { min, max } = bounds(uv, 2);
    const origin = min.map((v) => Math.min(v, 0));
    const span = max.map((v, i) => Math.max(v, 1) - origin[i]);
    if (origin.some((v) => v !== 0) || span.some((v) => v !== 1)) part.uvRange = [...origin, ...span];
    for (let i = 0; i < uv.length; i++) {
      const value = (uv[i] - origin[i % 2]) / span[i % 2];
      offset = bytes.writeUInt16LE(Math.round(value * 65535), offset);
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const len = Math.hypot(normals[i], normals[i + 1], normals[i + 2]);
    assert(len > 0);
    for (let j = i; j < i + 3; j++) offset = bytes.writeInt8(Math.round((normals[j] * 127) / len), offset);
  }
  let prev = 0;
  for (const index of indices) {
    offset = bytes.writeInt32LE(index - prev, offset);
    prev = index;
  }
  assert.equal(bytes.length, offset);
  return bytes;
}

function build(key, source, { labels, presets, frame }, title, description) {
  assert(labels.size > 0);
  const items = Array.from(labels, ([node, meta], i) => {
    const g = source.geometry(node);
    assert(!g.material.name.startsWith('Overlays'), node);
    assert(colors[meta.group]);
    return { id: i + 1, node, meta, g, ...bounds(g.pos, 3) };
  });
  const nodes = new Map(items.map((item) => [item.node, item]));
  const midpoint = (node, k) => (nodes.get(node).min[k] + nodes.get(node).max[k]) / 2;
  // Check laterality and orientation using landmarks in each pinned model.
  if (key === 'hand') {
    assert(midpoint(27, 0) < midpoint(31, 0)); // Thumb lateral to little finger.
    assert(midpoint(29, 1) < midpoint(44, 1)); // Fingertips below radius.
    assert(midpoint(136, 2) > midpoint(23, 2)); // Palmar aponeurosis anterior.
  } else if (key === 'leg') {
    assert(midpoint(56, 0) < midpoint(86, 0)); // Fibula lateral to tibia.
    assert(midpoint(55, 1) > midpoint(86, 1)); // Femur above tibia.
    assert(midpoint(74, 2) > midpoint(55, 2)); // Patella anterior to femur.
    assert(midpoint(51, 0) > midpoint(50, 0)); // Great toe medial to fifth.
  } else {
    assert(midpoint(13, 0) < midpoint(434, 0)); // Humerus lateral to scapula.
    assert(midpoint(13, 1) < midpoint(433, 1)); // Humerus below clavicle.
    assert(midpoint(434, 2) < midpoint(504, 2)); // Scapula posterior to sternum.
    assert(midpoint(139, 0) < midpoint(140, 0)); // Radius lateral to ulna.
    assert(midpoint(153, 1) > midpoint(152, 1)); // Radial head above distal cartilage.
    assert(midpoint(58, 2) < midpoint(187, 2)); // Olecranon bursa behind bicipitoradial bursa.
  }
  // Centre on the initial region and keep the same frame for extensions.
  const reference = frame ? frame.map((node) => nodes.get(node)) : items;
  const center = [0, 1, 2].map(
    (k) => 500 * (Math.min(...reference.map((p) => p.min[k])) + Math.max(...reference.map((p) => p.max[k]))),
  );
  const images = new Map(),
    chunks = [];
  const parts = items.map(({ id, node, meta, g }) => {
    const { vertices, triangles, material, sourceName } = g;
    const part = {
      id,
      ...meta,
      color: colors[meta.group],
      sourceNode: node,
      sourceName,
      vertices,
      triangles,
      normals: true,
    };
    for (const [field, info] of [
      ['diffuse', material.pbrMetallicRoughness.baseColorTexture],
      ['normal', material.normalTexture],
    ]) {
      if (!info || !g.uv || info.texCoord === -1) continue;
      assert(!info.texCoord && !info.extensions);
      const image = source.texture(info);
      images.set(image.name, image.bytes);
      part[field] = image.name;
      part.uv = true;
    }
    if (part.diffuse) part.textureColor = '#ffffff';
    if (material.alphaMode === 'BLEND') {
      const rgba = material.pbrMetallicRoughness.baseColorFactor;
      assert(rgba[3] > 0 && rgba[3] < 1);
      part.opacity = Number(rgba[3].toFixed(3));
      if (material.name === 'sheathmat') part.color = '#6ca9d2';
    }
    chunks.push(encode(g, part, center));
    return part;
  });
  const study = {
    title,
    description,
    source: 'AnatomyTOOL · Open 3D Anatomical Model for Education',
    url: 'https://anatomytool.org/open3dmodel-create',
    license: 'CC BY-SA 4.0',
    credit:
      'AnatomyTOOL, Leiden University Medical Center und Partner · E. Lee, D. Jansma, P. Gobée und Team. Auswahl und deutsche Beschriftung für den Anatomieatlas.',
    archive: source.url,
    sha256: source.hash,
    presets: presets.map(([name, selection]) => {
      assert.equal(new Set(selection).size, selection.length);
      const ids = selection.map((node) => {
        assert(nodes.has(node), 'Unknown node ' + node + ' in ' + name);
        return nodes.get(node).id;
      });
      return { name, ids };
    }),
    parts,
  };
  const compressed = gzipSync(Buffer.concat(chunks), { level: 9 });
  const manifest = JSON.stringify(study, null, 2) + '\n';
  const imageBytes = [...images.values()].reduce((s, v) => s + v.length, 0);
  const total = compressed.length + imageBytes + Buffer.byteLength(manifest);
  assert(total < 8_000_000, 'Region exceeds download target');
  const dir = 'dist/studies/' + key + '/';
  mkdirSync(dir, { recursive: true });
  for (const [name, bytes] of images) write(dir + name, bytes);
  write(dir + 'model.bin', compressed);
  write(dir + 'index.json', manifest);
  copyFileSync(key === 'leg' ? 'Lizenzen/Leg.md' : 'Lizenzen/Joints.md', dir + 'LICENSE.txt');
  console.log(key, {
    parts: parts.length,
    triangles: parts.reduce((s, p) => s + p.triangles, 0),
    images: images.size,
    imageBytes,
    modelBytes: compressed.length,
    total,
  });
}

build(
  'hand',
  hand,
  handParts(),
  'Hand · rechts',
  'Handwurzel, Fingergelenke und Sehnen bis zum distalen Unterarm. Im Karpaltunnel verlaufen der Mittelnerv und die Beugesehnen.',
);
build(
  'shoulder',
  shoulder,
  shoulderParts(),
  'Schulter und Arm · rechts',
  'Von der Rotatorenmanschette über das Ellenbogengelenk bis zu den Muskeln, Sehnen, Nerven und Gefäßen des Unterarms. Die Hand ist ein eigenes Detailmodell.',
);
build(
  'leg',
  load('lower-limb', 'd989a6f076054ada639f597a0d21764e7e7b165a008f73493b5c803af826d7f0'),
  legParts(),
  'Bein · rechts',
  'Rechtes Bein von der Hüfte bis zu den Zehen. Vergleiche Menisken und Kreuzbänder oder verfolge die Sehnen bis zum Fuß.',
);
