import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';
import { Mesh, OrthographicCamera, ShaderMaterial } from 'three';
import { components, lookup } from '../src/model/components.ts';
import { decodeGeometry, hitPart } from '../src/viewer/decode.ts';
import { bodyRefinement } from '../src/viewer/refine.ts';
import type { Parts } from '../src/viewer/renderer.ts';

const raw = gunzipSync(read('assets/geometry.gz'));
const base = decodeGeometry(new DataView(raw.buffer, raw.byteOffset, raw.byteLength));
const { files } = JSON.parse(read('dist/detail/index.json', 'utf8'));
const camera = new OrthographicCamera(-1200, 1200, 1200, -1200, 0.1, 8000);
camera.position.set(0, 800, 4000);
camera.updateMatrixWorld(true);
const parts: Parts = {};
for (const id of [
  'schaedel',
  'herz',
  'lunge-r',
  'niere-r',
  'niere-l',
  'leber',
  'milz',
  'pankreas',
  'zwischenrippen',
  'grosshirn',
]) {
  const material = new ShaderMaterial({ uniforms: { reference: { value: 0 } } });
  parts[id] = new Mesh(base[id], material);
  parts[id].name = id;
}
const requests: string[] = [];
let hold = false;
let responseSignal: AbortSignal | undefined;
const location = { protocol: 'file:' };
Object.defineProperty(globalThis, 'location', { value: location });
globalThis.fetch = async (input, options) => {
  const [, id, version] = /^\.\/detail\/(.+)\.bin\?v=(.+)$/.exec(String(input))!;
  assert.equal(files[id], version);
  requests.push(id);
  if (hold) {
    responseSignal = options?.signal ?? undefined;
    await wait(50);
  }
  return new Response(new Uint8Array(read('dist/detail/' + id + '.bin')));
};

const hd = bodyRefinement(parts, base, camera, files);
let paints = 0;
const redraw = () => {
  paints++;
};
const visible = (...ids: string[]) => new Map(ids.map((id) => [lookup[id], [0, 0] as [number, number]]));
const leaf = components['lunge-r'][0].id;
const coords = visible('leber', leaf, 'schaedel', 'niere-r', 'niere-l', 'milz', 'pankreas');
const update = (zoom = 2, moving = false) => hd.update(zoom, moving, leaf, redraw, coords);
async function until(test: () => boolean) {
  for (let i = 0; i < 500; i++) {
    if (test()) return;
    await wait(10);
  }
  assert.fail('Timed out waiting for detail, requests ' + requests.join(', '));
}

// Never start network work on file://, while moving, or at whole-body scale.
update();
await wait(190);
location.protocol = 'https:';
update(1.59);
await wait(190);
update();
update(2, true);
await wait(190);
assert.equal(requests.length, 0);

parts['niere-r'].material.uniforms.reference.value = 1;
parts['niere-l'].userData.uncut = base['niere-l'];
parts.milz.position.x = 4000;
parts.milz.updateMatrixWorld(true);
parts.pankreas.visible = false;
update();
await until(() => paints === 1);
assert.deepEqual(requests, ['lunge-r', 'leber']);
const fine = parts['lunge-r'].geometry;
assert(fine.index!.count > base['lunge-r'].index!.count);
assert.equal(hitPart('lunge-r', fine, 0), leaf);
for (const key of ['finish', 'ao']) {
  const attr = fine.attributes[key];
  assert.equal(attr.array.byteLength, attr.array.buffer.byteLength);
  assert.equal(attr.normalized, base['lunge-r'].attributes[key].normalized);
}
assert.equal(parts.schaedel.geometry, base.schaedel);
update(2, true);
assert.equal(parts['lunge-r'].geometry, base['lunge-r']);
update();
await until(() => paints === 2);
assert.equal(parts['lunge-r'].geometry, fine);
assert.equal(requests.length, 2);
let released = false;
fine.addEventListener('dispose', () => {
  released = true;
});
update(1);
assert(released);
assert.equal(parts['lunge-r'].geometry, base['lunge-r']);

// Navigating to an individual detail during a request must leave its
// geometry intact, even when the response arrives after cancellation.
hold = true;
update();
await until(() => !!responseSignal);
hd.clear();
assert(responseSignal?.aborted);
await wait(100);
assert.equal(paints, 2);
assert.equal(parts['lunge-r'].geometry, base['lunge-r']);

// Three of the largest actual files exceed the touch budget together.
// Verify priority, the fetch cap and proper eviction when focus changes.
hold = false;
Object.defineProperty(globalThis, 'matchMedia', { value: () => ({ matches: true }) });
const mobile = bodyRefinement(parts, base, camera, files);
const triangles = () =>
  Object.entries(parts).reduce(
    (sum, [id, m]) => sum + (m.geometry === base[id] ? 0 : m.geometry.index!.count / 3),
    0,
  );
requests.length = 0;
mobile.update(2, false, 'zwischenrippen', redraw);
await until(() => paints === 3);
assert.equal(requests[0], 'zwischenrippen');
assert(requests.length <= 4);
assert.notEqual(parts.zwischenrippen.geometry, base.zwischenrippen);
assert(triangles() <= 1_000_000);
mobile.update(2, false, 'grosshirn', redraw);
await until(() => paints === 4);
assert.notEqual(parts.grosshirn.geometry, base.grosshirn);
assert.equal(parts.zwischenrippen.geometry, base.zwischenrippen);
assert(triangles() <= 1_000_000);
mobile.clear();
assert.equal(triangles(), 0);
console.log(
  'Zoom detail: offline, visibility, priorities, hit ranges, cancellation, reuse and budget verified',
);
