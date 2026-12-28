import assert from 'node:assert/strict';
import { Mesh, Vector3 } from 'three';
import { organs, organPieces, organReview } from '../src/model/organs.ts';
import { hraSources } from '../src/model/hraSources.ts';
import { components, lookup } from '../src/model/components.ts';
import { bodyParts, nameOf } from '../src/model/catalog.ts';
import { bounds, meshes, points } from '../scripts/measure.ts';
import { Navigation, parse, fragment } from '../src/viewer/navigation.ts';
import { setSection } from '../src/viewer/section.ts';
import { details } from '../src/viewer/panels.ts';
import { findParts } from '../src/model/search.ts';

const nodes = new Set<string>();
const nav = new Navigation();
let layers = 0,
  cuts = 0;
for (const { model, body, views } of Object.values(organs)) {
  for (const id of body) {
    assert(bodyParts.includes(lookup[id]), id);
    assert(details(lookup[id], false, true).includes('organe/' + model.id));
  }
  nav.visit('organe', model.id, true);
  for (const p of components[model.id]) {
    const piece = organPieces[p.id];
    assert(piece && piece.text && piece.latin && piece.nodes.length, p.id);
    assert.equal(p.finish, piece.finish);
    for (const q of [p.id, nameOf(p), p.latin]) assert(findParts(q).matches.includes(p), q);
    assert(details(p, false, true).includes(hraSources[piece.source].doi));
    for (const node of piece.nodes) {
      const key = piece.source + '/' + node;
      assert(!nodes.has(key), key);
      nodes.add(key);
    }
    nav.reveal(p.id, true);
    assert(nav.visible.includes(p), nameOf(p));
    assert(!nav.landmarks.includes(p), p.id);
    nav.visit('organe', p.id);
    assert.equal(nav.backTo, model.id);
    nav.visit('organe', model.id);
    assert(nav.visible.includes(p), p.id);
  }
  for (const [index, v] of views.entries()) {
    layers++;
    const link = fragment('organe', model.id, index);
    assert.equal(parse(link).layer, index);
    assert.equal(new Set(v.members).size, v.members.length, link);
    assert(
      v.outline.every((k) => lookup[k].parentId === model.id && !v.members.includes(k)),
      link,
    );
  }
}
for (const [id, note] of Object.entries(organReview)) assert(details(lookup[id], false, true).includes(note));
assert.equal(parse('#organe/herzaufbau/schnitt').layer, 1);
assert.equal(parse('#organe/herzaufbau/ungueltig').layer, undefined);
assert.equal(parse('#uebersicht/herzaufbau').alone, '');
assert.equal(parse('#organe/nierenbau-l/schnitt').layer, 0);
const seams = new Map<string, Set<string>>();
for (const hd of [false, true]) {
  const get = meshes(hd);
  const box = (id: string) => bounds(get('HRA-' + id));
  // These regions were also included in adjacent meshes in the source.
  // Distinct node names alone are not sufficient to prevent ambiguous picks.
  for (const id of ['kolon', 'leberaufbau']) {
    const faces = new Map<string, string>();
    for (const p of components[id]) {
      const g = get(p.id),
        index = g.index!.array,
        v = g.attributes.position.array;
      const key = (i: number) => [v[i * 3], v[i * 3 + 1], v[i * 3 + 2]].join(',');
      for (let i = 0; i < index.length; i += 3) {
        const face = [key(index[i]), key(index[i + 1]), key(index[i + 2])].sort().join('/');
        const owner = faces.get(face);
        assert(!owner || owner === p.id, 'Duplicate face in ' + owner + ' and ' + p.id);
        faces.set(face, p.id);
      }
    }
  }
  for (const [s, d] of [
    ['r', -1],
    ['l', 1],
  ] as const) {
    assert(box('vorhof-' + s).center[1] > box('kammer-' + s).center[1]);
    assert(box('becken-' + s).center[0] * d < box('kapsel-' + s).center[0] * d);
    assert(box('hornhaut-' + s).center[2] > box('linse-' + s).center[2]);
    assert(box('linse-' + s).center[2] > box('netzhaut-' + s).center[2]);
    assert(box('papille-' + s).center[0] * d < box('fovea-' + s).center[0] * d);
    assert(box('s1-' + s).center[1] > box('s10-' + s).center[1]);
  }
  // Reducing the offline file must retain the shared rim of each colonic bend.
  const colon = ['ascendens', 'flexur-r', 'transversum', 'flexur-l', 'descendens'];
  const vertices = (id: string) => new Set(points(get('HRA-' + id)).map((v) => v.join(',')));
  for (let i = 1; i < colon.length; i++) {
    const id = colon[i],
      next = vertices(id);
    const seam = new Set([...vertices(colon[i - 1])].filter((v) => next.has(v)));
    assert(seam.size > 0, id);
    if (hd) assert.deepEqual(seam, seams.get(id), id + ' boundary');
    else seams.set(id, seam);
  }
  assert(box('dach').center[1] > box('grund').center[1]);
  assert(box('b1-r').center[1] > box('b6-r').center[1]);
  assert(box('b8-r').center[1] < box('b2-r').center[1]);
  for (const id of ['1-r', '8-r', '10-l']) {
    const { min, max } = box('s' + id);
    const branch = box('b' + id);
    assert(
      branch.center.every((v, k) => v >= min[k] && v <= max[k]),
      id,
    );
  }
  assert(box('kopf').center[0] < box('schwanz').center[0]);
  assert(box('aortenklappe').center[1] > box('kammer-l').center[1]);
  for (const { views } of Object.values(organs)) {
    for (const { cut } of views) {
      if (!cut) continue;
      const normal = new Vector3(...cut.normal).normalize(),
        point = new Vector3(),
        origin = new Vector3(...cut.origin);
      for (const id of cut.shells) {
        const g = get(id),
          mesh = new Mesh(g);
        setSection(mesh, cut);
        const result = mesh.geometry;
        assert.notEqual(result, g);
        setSection(mesh, cut);
        assert.equal(mesh.geometry, result);
        const vertices = result.attributes.position.array;
        assert(result.index!.count > 0 && result.index!.array.every((k) => k * 3 < vertices.length), id);
        const distances = [];
        for (let i = 0; i < vertices.length; i += 3)
          distances.push(point.fromArray(vertices, i).sub(origin).dot(normal));
        assert(
          distances.every((d) => Number.isFinite(d) && d < 0.0001),
          id,
        );
        assert(distances.some((d) => Math.abs(d) < 0.0001) && distances.some((d) => d < -0.01), id);
        assert(result.attributes.normal.array.every(Number.isFinite), id);
        setSection(mesh);
        assert.equal(mesh.geometry, g);
        cuts++;
      }
    }
  }
}
console.log(
  Object.keys(organs).length,
  'organ studies,',
  nodes.size,
  'source surfaces,',
  layers,
  'views,',
  cuts,
  'wall sections checked',
);
