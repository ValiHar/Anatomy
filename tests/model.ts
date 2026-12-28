import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Box3, Mesh, Vector3 } from 'three';
import {
  catalog,
  groups,
  parts,
  bodyParts,
  meshIds,
  sourceId,
  views,
  type Route,
} from '../src/model/catalog.ts';
import { decodeGeometry } from '../src/viewer/decode.ts';
import { includesPart, isNetwork } from '../src/viewer/navigation.ts';
import { study } from '../src/model/study.ts';
import { components } from '../src/model/components.ts';
import { splitGeometry } from '../src/viewer/decode.ts';
import { spread } from '../src/viewer/explode.ts';
import { vesselFiles } from '../scripts/vessel-files.ts';
import { move, inhale } from '../src/viewer/motion.ts';

const compressed = readFileSync('assets/geometry.gz');
const bytes = gunzipSync(compressed);
const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const geometry = decodeGeometry(data);
assert.deepEqual(Object.keys(geometry), meshIds);
assert.equal(new Set(meshIds).size, parts.length);
const sources = parts.flatMap((p) => p.sources.map(sourceId));
assert.equal(new Set(sources).size, sources.length, 'Source file used twice');
const vesselObjects = Object.values(vesselFiles).flat();
assert.equal(new Set(vesselObjects).size, vesselObjects.length, 'Repeated vessel surface');
const vesselSources = parts
  .filter((p) => groups[p.group][1] === 'blut')
  .flatMap((p) => p.sources.map(String))
  .filter((id) => !id.startsWith('V-'));
assert.deepEqual(new Set(Object.keys(vesselFiles)), new Set(vesselSources));
const whole = new Box3();
let triangles = 0;
for (const p of parts) {
  assert(p.text && (p.latin || /^(manschette|beinbeuger)-/.test(p.id)) && p.title && p.sources.length, p.id);
  const g = geometry[p.id],
    b = g.boundingBox!;
  if (bodyParts.includes(p)) whole.union(b);
  assert(!b.isEmpty(), p.id);
  triangles += g.index!.count / 3;
  const { position, normal, ao, finish } = g.attributes;
  for (const a of [normal, ao, finish]) assert.equal(a.count, position.count, p.id);
  assert(position.array.every(Number.isFinite), p.id);
  assert(normal.array.every(Number.isFinite), p.id);
  if (p.side) {
    const c = b.getCenter(new Vector3());
    assert.equal(Math.sign(c.x), p.side, p.id);
    assert.equal(catalog[p.id.slice(0, -1) + (p.side === 1 ? 'r' : 'l')].side, -p.side);
  }
}
assert(
  whole.min.y > -15 && whole.min.y < 5 && whole.max.y > 1600 && whole.max.y < 1700,
  'Body scale or orientation changed',
);
assert(geometry.herz.boundingBox!.getCenter(new Vector3()).x > 0);
assert(geometry.leber.boundingBox!.getCenter(new Vector3()).x < 0);

const mesh = new Mesh();
const meshes = Object.fromEntries(parts.map((p) => [p.id, new Mesh(geometry[p.id])]));
for (const p of parts)
  if (components[p.id])
    for (const [id, g] of Object.entries(splitGeometry(p, geometry[p.id]))) {
      geometry[id] = g;
      meshes[id] = new Mesh(g);
    }
let poses = 0;
for (const route of [...Object.keys(views), ...Object.keys(groups)] as Route[]) {
  const active = study(route) ?? bodyParts.filter((p) => includesPart(route, p));
  assert(active.length > 1, route);
  const offsets = isNetwork(route) ? spread(active, meshes) : null;
  const boxes = new Map<string, Box3>();
  for (const p of active) {
    for (let i = 0; i <= 100; i++) {
      move(mesh, p, route, i / 100, offsets?.[p.id]);
      assert(mesh.position.toArray().every(Number.isFinite), route + '/' + p.id);
      assert(
        mesh.scale.toArray().every((s) => s > 0 && s < 1.2),
        route + '/' + p.id,
      );
      if (!i || (route === 'atmung' && i === 100)) {
        assert.equal(mesh.position.lengthSq(), 0, p.id);
        assert.deepEqual(mesh.scale.toArray(), [1, 1, 1]);
      }
      poses++;
    }
    // The overview intentionally keeps assemblies together. In the muscles
    // view the skeleton stays assembled as a spatial reference.
    if (route === 'atmung' || route === 'uebersicht') continue;
    const b = geometry[p.id].boundingBox!.clone().translate(mesh.position);
    for (const [id, a] of boxes) {
      if (
        route === 'muskeln' &&
        groups[p.group][1] === 'skelett' &&
        groups[catalog[id].group][1] === 'skelett'
      )
        continue;
      const dx = Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x);
      const dy = Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y);
      assert(dx <= 0 || dy <= 0, route + ' front projection overlap ' + id + ' / ' + p.id);
    }
    boxes.set(p.id, b);
  }
}
assert.equal(inhale(0), 0);
assert.equal(inhale(0.5), 1);
assert.equal(inhale(1), 0);
for (const id of ['lunge-l', 'lunge-r', 'zwerchfell']) {
  move(mesh, catalog[id], 'atmung', 0.5);
  mesh.updateMatrix();
  const rest = geometry[id].boundingBox!,
    atPeak = rest.clone().applyMatrix4(mesh.matrix);
  if (id === 'zwerchfell') {
    assert(atPeak.max.y < rest.max.y - 20);
    assert(atPeak.getSize(new Vector3()).y < rest.getSize(new Vector3()).y);
  } else {
    assert(atPeak.min.y < rest.min.y - 20);
    assert(Math.abs(atPeak.max.y - rest.max.y) < 1);
    assert(atPeak.getSize(new Vector3()).x > rest.getSize(new Vector3()).x);
  }
}
console.log(
  sources.length,
  'sources,',
  parts.length,
  'selectable parts,',
  triangles,
  'triangles,',
  poses,
  'poses',
);
