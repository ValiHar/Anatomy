import assert from 'node:assert/strict';
import { catalog, parts, views, groups, nameOf, sourceId, type Route } from '../src/model/catalog.ts';
import { angles, fragment, includesPart, Navigation, parse, parent, tab } from '../src/viewer/navigation.ts';
import { search } from '../src/model/search.ts';

const nav = new Navigation();
const routes = [...Object.keys(views), ...Object.keys(groups)] as Route[];
for (const route of routes) {
  assert.deepEqual(parse(fragment(route)), { route, alone: '' });
  assert(Object.hasOwn(views, tab(route)));
  assert(Object.hasOwn(views, parent(route)));
  for (const p of parts.filter((p) => includesPart(route, p))) {
    assert.deepEqual(parse(fragment(route, p.id)), { route, alone: p.id });
  }
}
assert.equal(angles.length, 7);
assert.equal(new Set(angles.map((a) => a.yaw + '-' + a.pitch)).size, 7);
for (const p of parts) {
  assert.deepEqual(parse('#' + p.id), { route: p.group, alone: p.id });
  assert(search(nameOf(p)).includes(p), p.id);
  assert(search(p.latin).includes(p), p.latin);
  for (const src of p.sources) assert(search(sourceId(src)).includes(p), sourceId(src));
}
assert.deepEqual(parse('#toString'), parse(''));
assert.deepEqual(parse('#atmung/femur-r'), parse('#atmung'));
nav.pose.zoom = 2;
nav.pose.progress = 0.6;
nav.removed.add('herz');
assert(!nav.visible.includes(catalog.herz));
nav.visit('organe');
assert(nav.visible.includes(catalog.herz));
assert.equal(nav.pose.progress, 0);
nav.pose.yaw = 1.3;
nav.visit('organe', 'herz');
assert.deepEqual(nav.visible, [catalog.herz]);
nav.visit('organe');
assert.equal(nav.pose.yaw, 1.3);
nav.visit('uebersicht');
assert.equal(nav.pose.zoom, 2);
assert.equal(nav.pose.progress, 0.6);
assert(nav.removed.has('herz'));
nav.visit('uebersicht', '', true);
assert.equal(nav.pose.zoom, 1);
assert.equal(nav.pose.progress, 0);
assert.equal(nav.removed.size, 0);

for (const [q, id] of Object.entries({
  'FMA 7274': 'herz',
  Cor: 'herz',
  schaedel: 'schaedel',
  krumm: undefined,
  'FEMUR links': 'femur-l',
  'Niere rechts': 'niere-r',
  Lunge: 'lunge-r',
  'Bizeps links': 'bizeps-l',
  Zwerchfell: 'zwerchfell',
  großhirn: 'grosshirn',
  Speiche: 'speiche-r',
})) {
  assert.equal(search(q)[0]?.id, id, q);
}
console.log(routes.length, 'views, all part links, saved poses, source and name searches checked');
