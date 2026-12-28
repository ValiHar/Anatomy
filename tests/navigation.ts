import assert from 'node:assert/strict';
import { organOf, organs } from '../src/model/organs.ts';
import {
  catalog,
  bodyParts,
  parts,
  views,
  groups,
  nameOf,
  sourceId,
  type Route,
} from '../src/model/catalog.ts';
import { angles, fragment, includesPart, Navigation, parse, parent, tab } from '../src/viewer/navigation.ts';
import { components, lookup, leaves, interiors } from '../src/model/components.ts';
import { search } from '../src/model/search.ts';
import { placeColumn } from '../src/viewer/placement.ts';

// Crowded, multi-line labels at high zoom. All markers are inside
// the label column, including two at nearly the same height.
const column = [150, 152, 238, 365].map((y, i) => ({
  x: 95,
  y,
  tx: 20,
  ty: 0,
  w: 110,
  h: i === 1 ? 57 : 38,
}));
assert(!placeColumn(column, 60, 170, 6));
assert(placeColumn(column, 60, 500, 6));
let last = 60;
for (const box of column) {
  assert(box.ty >= last && box.ty + box.h <= 500);
  assert(column.every(({ y }) => y < box.ty - 6 || y > box.ty + box.h + 6));
  last = box.ty + box.h + 6;
}
const close = [
  { x: 104, y: 120 },
  { x: 204, y: 121 },
].map((p) => ({ ...p, tx: 300, ty: 0, w: 96, h: 32 }));
assert(placeColumn(close, 104, 250, 6));
assert(Math.abs(close[0].ty + 16 - close[1].y) > 8);

const nav = new Navigation();
const start = parse('');
assert.deepEqual(start, { route: 'uebersicht', alone: '' });
nav.visit(start.route, start.alone);
assert.equal(nav.pose.progress, 0);
assert(!nav.individualLabels);
nav.pose.zoom = 2;
assert(nav.individualLabels);
nav.pose.labelMode = 'compact';
assert(!nav.individualLabels);
nav.pose.zoom = 1;
nav.pose.labelMode = 'parts';
assert(nav.individualLabels);
nav.visit('skelett');
assert(!nav.individualLabels);
nav.visit('uebersicht');
assert(nav.individualLabels, 'Label detail is remembered per view');
nav.visit('uebersicht', '', true);
assert.equal(nav.pose.labelMode, 'auto');
assert.deepEqual(nav.visible, bodyParts, 'Start with all assemblies in place');
assert.deepEqual(
  nav.visible.flatMap((p) => components[p.id] ?? [p]),
  leaves.filter((p) => !organOf(p)),
);
assert(leaves.every((p) => includesPart(start.route, p) === !organOf(p)));
nav.pose.cutaway = true;
assert(nav.visible.includes(catalog.herz));
assert(!nav.visible.includes(catalog.brustbein));
nav.removed.add('herz');
nav.pose.cutaway = false;
assert.deepEqual(nav.visible, bodyParts, 'Cutaway hides only affect that view');
nav.pose.cutaway = true;
nav.visit('skelett');
assert(nav.visible.includes(catalog.brustbein));
nav.visit('uebersicht');
assert(nav.pose.cutaway && nav.removed.has('herz'));
nav.visit('uebersicht', '', true);
assert(!nav.pose.cutaway);
assert.deepEqual(nav.visible, bodyParts, 'Reset restores every assembly');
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
  if (p.latin) assert(search(p.latin).includes(p), p.latin);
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
assert.deepEqual(nav.visible, components.herz);
assert(!nav.single);
nav.pose.yaw = 0.85;
nav.showInterior(true);
assert.deepEqual(
  nav.visible.map((p) => p.id),
  interiors.herz,
);
nav.visit('organe', 'FMA7235');
assert(nav.single);
assert.equal(nav.backTo, 'herz');
assert.deepEqual(nav.visible, [lookup.FMA7235]);
nav.visit('organe', nav.backTo);
assert.equal(nav.pose.yaw, 0.85);
assert(nav.interior);
nav.showInterior(false);
assert.deepEqual(nav.visible, components.herz);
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

nav.visit('nerven');
assert(nav.network && nav.pose.reference);
assert(nav.visible.includes(catalog.grosshirn));
assert(!nav.visible.includes(catalog.herz));
const spinal = leaves.filter((p) => p.group === 'spinal' && p.id !== 'rueckenmark');
for (const side of [-1, 1]) assert.equal(spinal.filter((p) => p.side === side).length, 31);
nav.pose.layer = 'central';
assert(nav.visible.includes(catalog.rueckenmark));
assert(!nav.visible.includes(catalog['ischias-l']));
nav.pose.layer = 'peripheral';
assert(nav.visible.includes(catalog['ischias-l']));
assert(!nav.visible.includes(catalog.rueckenmark));
nav.removed.add('ischias-r');
nav.pose.layer = 'all';
assert(nav.visible.includes(catalog['ischias-r']));
nav.pose.layer = 'peripheral';
nav.pose.reference = false;
nav.visit('nerven', 'spinal-c-r');
assert(!nav.network);
assert.equal(nav.visible.length, 8);
assert(nav.visible.includes(lookup['N-C7-r']));
nav.visit('blut');
assert(nav.network && nav.pose.reference);
assert(nav.visible.includes(catalog.herz));
assert(!nav.visible.includes(catalog.grosshirn));
const vessels = nav.visible.filter((p) => p.id !== 'herz');
nav.pose.layer = 'arteries';
const arteries = nav.visible;
assert(arteries.includes(catalog.lungenarterie));
assert(arteries.includes(catalog.aorta));
assert(arteries.includes(catalog['radialarterie-l']));
nav.pose.layer = 'veins';
assert(nav.visible.includes(catalog.lungenvene));
assert(nav.visible.includes(catalog.vene));
assert(nav.visible.includes(catalog['rosenvene-r']));
assert(!nav.visible.some((p) => arteries.includes(p)));
assert.deepEqual(new Set([...arteries, ...nav.visible]), new Set(vessels));
nav.visit('nerven');
assert(!nav.pose.reference);
assert.equal(nav.pose.layer, 'peripheral');
assert(!nav.visible.includes(catalog['ischias-r']));
nav.visit('uebersicht', '', true);
assert.deepEqual(nav.visible, bodyParts);

for (const p of leaves) {
  assert.deepEqual(parse('#' + p.id), { route: p.group, alone: p.id });
  assert.deepEqual(parse(fragment(p.group, p.id)), { route: p.group, alone: p.id });
  assert(p.title && (p.latin || /^FMA7270[12]$|^(manschette|beinbeuger)-/.test(p.id)), p.id);
  assert(search(nameOf(p)).includes(p), p.id);
  if (p.latin) assert(search(p.latin).includes(p), p.id);
  assert.equal(search(sourceId(p.sources[0]))[0].id, p.id);
}
for (const [id, list] of Object.entries(components)) {
  nav.visit(lookup[id].group, id, true);
  if (organs[id]) {
    assert(!bodyParts.includes(catalog[id]));
    for (const [index, view] of organs[id].views.entries()) {
      const link = fragment('organe', id, index);
      assert.equal(encodeURI(link), link);
      assert.deepEqual(parse(link), { route: 'organe', alone: id, layer: index });
      nav.showOrganView(index);
      assert.deepEqual(new Set(nav.visible.map((p) => p.id)), new Set(view.members));
      assert(!nav.landmarks.some((p) => nav.visible.includes(p)));
      assert(nav.visible.length > 0);
      for (const key of view.cut?.shells ?? []) assert(view.members.includes(key));
    }
    const all = organs[id].views.findIndex((v) => v.members.length === list.length && !v.cut);
    assert(all >= 0);
    nav.showOrganView(all);
  }
  assert.deepEqual(nav.visible, list);
  nav.removed.add(list[0].id);
  assert(!nav.visible.includes(list[0]));
  nav.visit(nav.route);
  assert.equal(nav.visible.includes(catalog[id]), !organs[id]);
  nav.visit(nav.route, id);
  assert.equal(nav.visible.length, list.length - 1);
}
nav.visit('atmung', 'lunge-r', true);
assert(!nav.breathing);
assert.equal(nav.visible.length, 3);
nav.visit('atmung');
assert(nav.breathing);
for (const [q, id] of Object.entries({
  'FMA 7274': 'FMA7274',
  'Zahn 11': 'FMA55681',
  'Zahn 42': 'FMA57140',
  'Hippocampus links': 'FMA72714',
  Mitralklappe: 'FMA7235',
  'Bizeps kurzer Kopf links': 'FMA37685',
  'Lungenflügel Mittellappen': 'FMA7383',
  'Atlas C1': 'FMA12519',
  Th12: 'FMA10081',
  'L5 S1': 'FMA16037',
  'Halsnerv C7 links': 'N-C7-l',
  'Nervus medianus rechts': 'medianus-r',
  'Ischias rechts': 'ischias-r',
  'Spinal cord': 'rueckenmark',
  'Arteria radialis links': 'radialarterie-l',
  'Vena saphena magna rechts': 'rosenvene-r',
  'Daumen Grundglied links': 'FMA65470',
  'Fersenbein rechts': 'FMA24497',
  'M. vastus medialis rechts': 'FMA38932',
  Cor: 'herz',
  schaedel: 'schaedel',
  krumm: 'FMA7208',
  unbekannterbegriff: undefined,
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
