import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { Box3, Mesh, OrthographicCamera, ShaderMaterial, Vector3 } from 'three';
import { parts, sourceId, catalog, type Part } from '../src/model/catalog.ts';
import { components, lookup, leaves } from '../src/model/components.ts';
import { decodeGeometry, hitPart, splitGeometry } from '../src/viewer/decode.ts';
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
    if (part.side && p.id !== 'herz' && p.id !== 'herzaufbau') assert.equal(Math.sign(x), part.side, id);
    assert.equal(hitPart(p.id, g, indices / 3), id);
    indices += piece.index!.count;
    assert.equal(hitPart(p.id, g, indices / 3 - 1), id);
    assert.equal(hitPart(id, piece, 0), id);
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
    const labels = surfaceLabels(components.herz, high, camera, 720, 720).coords;
    assert(labels.has(lookup.FMA7274));
    assert(!labels.has(lookup.FMA7235), 'Mitral valve occluded by wall');
    assert(surfaceLabels([lookup.FMA7235], high, camera, 720, 720).coords.has(lookup.FMA7235));
  }
  if (p === catalog['lunge-r']) {
    const camera = new OrthographicCamera(-150, 150, 150, -150, 0.1, 1000);
    camera.position.copy(a.getCenter(new Vector3())).add(new Vector3(0, 0, 500));
    camera.updateMatrixWorld(true);
    const packed = { [p.id]: new Mesh(small, material) };
    const group = surfaceLabels([p], packed, camera, 720, 720).coords;
    assert.deepEqual([...group.keys()], [p]);
    const individual = surfaceLabels([p], packed, camera, 720, 720, { individual: true }).coords;
    const split = surfaceLabels(components[p.id], low, camera, 720, 720).coords;
    assert.equal(individual.size, 3, 'All three right lung lobes are visible');
    assert.deepEqual(individual, split, 'Label the same lobe at the same spot in either view');
    const clipped = surfaceLabels([p], packed, camera, 720, 720, {
      individual: true,
      top: 180,
      bottom: 320,
    }).coords;
    assert(clipped.size);
    for (const [, y] of clipped.values()) assert(y >= 180 && y < 320);
  }
  if (p === catalog['spinal-c-l']) {
    const camera = new OrthographicCamera(-150, 150, 150, -150, 0.1, 1000);
    camera.position.copy(a.getCenter(new Vector3())).add(new Vector3(0, 0, 500));
    camera.updateMatrixWorld(true);
    const { coords, nearby } = surfaceLabels(components[p.id], low, camera, 320, 320, { fine: true });
    assert(nearby);
    const [x, y] = coords.get(lookup['N-C7-l'])!;
    assert.equal(nearby(x / 320, y / 320, 3), 'N-C7-l');
    assert.equal(nearby(0, 0, 7), '');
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
