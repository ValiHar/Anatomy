import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { Box3, Mesh, OrthographicCamera, ShaderMaterial, Vector3 } from 'three';
import { parts, sourceId, catalog, type Part } from '../src/model/catalog.ts';
import { components, lookup, leaves } from '../src/model/components.ts';
import { decodeGeometry, splitGeometry } from '../src/viewer/decode.ts';
import { signature } from '../scripts/layout.ts';
import { spread } from '../src/viewer/explode.ts';
import { surfaceLabels } from '../src/viewer/raster.ts';
import type { Parts } from '../src/viewer/renderer.ts';

const expand = (buffer: Buffer, ids?: string[]) => {
  const data = gunzipSync(buffer);
  return decodeGeometry(new DataView(data.buffer, data.byteOffset, data.byteLength), ids);
};
const base = expand(read('assets/geometry.gz'));
const { files: versions, layout } = JSON.parse(read('dist/detail/index.json', 'utf8'));
assert.equal(layout, signature);
assert.equal(read('assets/layout.txt', 'utf8').trim(), signature);
assert.deepEqual(
  Object.keys(versions),
  parts.map((p) => p.id),
);
assert.equal(
  leaves.length,
  parts.reduce((n, p) => n + p.sources.length, 0),
);
const material = new ShaderMaterial();
function inspect(p: Part, g: Mesh['geometry']) {
  const pieces = splitGeometry(p, g);
  assert.deepEqual(Object.keys(pieces), p.sources.map(sourceId));
  const meshes: Parts = {};
  let indices = 0;
  for (const [id, piece] of Object.entries(pieces)) {
    const part = lookup[id];
    assert.equal(part.parentId, p.id);
    assert.deepEqual(part.sources.map(sourceId), [id]);
    assert(!piece.boundingBox!.isEmpty() && piece.boundingSphere!.radius > 0, id);
    const x = piece.boundingBox!.getCenter(new Vector3()).x;
    // Cardiac laterality refers to the chambers, not the body's midline.
    if (part.side && p.id !== 'herz') assert.equal(Math.sign(x), part.side, id);
    indices += piece.index!.count;
    meshes[id] = new Mesh(piece, material);
  }
  assert.equal(indices, g.index!.count);
  const offsets = spread(components[p.id], meshes);
  const boxes: Box3[] = [];
  for (const [id, offset] of Object.entries(offsets)) {
    assert(offset.toArray().every(Number.isFinite));
    const b = pieces[id].boundingBox!.clone().translate(offset);
    for (const a of boxes)
      assert(
        a.max.x < b.min.x || a.min.x > b.max.x || a.max.y < b.min.y || a.min.y > b.max.y,
        p.id + ' overlap ' + id,
      );
    boxes.push(b);
  }
  return meshes;
}
let triangles = 0;
for (const p of parts) {
  const packed = read('dist/detail/' + p.id + '.bin');
  assert.equal(versions[p.id], createHash('sha256').update(packed).digest('hex').slice(0, 12));
  const fine = expand(packed, [p.id])[p.id],
    small = base[p.id];
  assert(fine.index!.count > small.index!.count, p.id + ' resolution');
  triangles += fine.index!.count / 3;
  const b = fine.boundingBox!,
    a = small.boundingBox!;
  assert(b.min.distanceTo(a.min) < 5 && b.max.distanceTo(a.max) < 5, p.id + ' scale');
  if (!components[p.id]) continue;
  const low = inspect(p, small),
    high = inspect(p, fine);
  for (const id of Object.keys(low)) {
    const c = low[id].geometry.boundingBox!.getCenter(new Vector3());
    assert(c.distanceTo(high[id].geometry.boundingBox!.getCenter(new Vector3())) < 5, id + ' registration');
  }
  if (p === catalog.herz) {
    const c = b.getCenter(new Vector3());
    const camera = new OrthographicCamera(-120, 120, 120, -120, 0.1, 1000);
    camera.position.copy(c).add(new Vector3(0, 0, 500));
    camera.updateMatrixWorld(true);
    const labels = surfaceLabels(components.herz, high, camera, 720, 720);
    assert(labels.has(lookup.FMA7274));
    assert(!labels.has(lookup.FMA7235), 'Mitral valve occluded by wall');
    assert(surfaceLabels([lookup.FMA7235], high, camera, 720, 720).has(lookup.FMA7235));
  }
}
assert.throws(() => decodeGeometry(new DataView(new ArrayBuffer(16)), ['herz']));
console.log(
  leaves.length,
  'individual meshes,',
  Object.keys(components).length,
  'assemblies,',
  triangles,
  'detail triangles',
);
