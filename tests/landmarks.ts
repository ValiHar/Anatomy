import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { createHash } from 'node:crypto';
import { parts, groups, views, sourceId, layerOf, type Route } from '../src/model/catalog.ts';
import { components, lookup, leaves } from '../src/model/components.ts';
import { kind } from '../src/model/identity.ts';
import { Navigation, includesPart, angles } from '../src/viewer/navigation.ts';
import { bounds, meshes, section } from '../scripts/measure.ts';
import { vesselFiles } from '../scripts/vessel-files.ts';
import { exits } from '../src/model/levels.ts';
import { findParts } from '../src/model/search.ts';
const json = (name: string) => JSON.parse(read('docs/accuracy/' + name + '.json', 'utf8'));
const { counts, records, edges, checks } = json('inventory');
assert.equal(counts.views, Object.keys(groups).length + Object.keys(views).length);
assert.equal(counts.separable, Object.keys(components).length);
assert.equal(counts.packedMeshes, parts.length);
assert.equal(counts.selectableLeaves, leaves.length);
assert.equal(counts.v4Elements, Object.values(vesselFiles).flat().length);
assert.equal(new Set(records.map((p: { id: string }) => p.id)).size, Object.keys(lookup).length);
assert.deepEqual(checks.sharedSources, []);
assert.deepEqual(checks.copiedParent, []);
const readme = read('README.md', 'utf8');
for (const n of [
  counts.packedMeshes,
  counts.selectableLeaves,
  counts.triangles.base,
  counts.triangles.hd,
  counts.byView.blut,
  counts.byView.nerven,
]) {
  assert(readme.includes(n.toLocaleString('de-DE')), 'Stale README count ' + n);
}
const sources = json('sources');
for (const [file, sha] of Object.entries(sources.files))
  assert.equal(createHash('sha256').update(read(file)).digest('hex'), sha, file);
for (const row of records) {
  const p = lookup[row.id];
  assert(p);
  assert.deepEqual(
    [row.de, row.latin, row.type, row.layer, row.individualText],
    [p.title, p.latin, kind(p), layerOf(p), !!p.text],
    p.id,
  );
  assert.deepEqual(row.sources, p.sources.map(sourceId));
  for (const source of row.sources) assert(sources.sources[source]);
  assert.equal(row.base.segments.length, row.hd.segments.length);
  for (const x of row.views) assert(includesPart(x as Route, p));
}
assert(!edges.some((e: { from: string; to: string }) => e.from === 'pfortader' && e.to === 'FMA10951'));
assert(!Object.values(vesselFiles).flat().includes('FJ2190'));
assert.equal(findParts('FJ2190').matches.length, 0);
const order = (a: number[]) => a.slice(1).every((v, i) => v < a[i]);
assert.equal(exits.length, 31);
assert(order(exits));
for (const [id, n] of Object.entries({
  hals: 7,
  brustwirbel: 12,
  lenden: 5,
  'rippen-r': 12,
  'rippen-l': 12,
  'lunge-r': 3,
  'lunge-l': 2,
  oben: 14,
  unten: 14,
  schaedel: 21,
}))
  assert.equal(components[id].length, n);
for (const hd of [false, true]) {
  const get = meshes(hd);
  const center = (id: string) => bounds(get(id)).center;
  const stats = json('after/geometry-' + (hd ? 'hd' : 'base'));
  assert.equal(stats.levels.length, 31);
  for (const l of stats.levels) assert.deepEqual(l.boneAtPoint, [[], []], l.level);
  for (const c of stats.cord) assert.deepEqual(c.boneAtCenter, []);
  const end = bounds(get('rueckenmark')).min[1];
  assert(end < center('FMA13072')[1] && end > center('FMA13073')[1]);
  assert.equal(stats.midline.length, 0);
  for (let y = 820; y < 1170; y += 3)
    assert(
      section(get('lineaalba'), 0, y).some((z) => z > 30),
      'linea alba ' + y,
    );
  for (const e of stats.joins) {
    assert(Number.isFinite(e.relativeGap) && e.relativeGap >= 0);
    if (e.relation === 'segment') assert(Number.isFinite(e.angleDegrees));
    if (e.other.startsWith('vertebralis')) assert(e.centerOffset < 0.5);
  }
  assert.equal(stats.breathingSamples.length, 5);
  assert.deepEqual(stats.breathingSamples[0].sides, stats.breathingSamples[4].sides);
  assert.deepEqual(stats.breathingSamples[1].sides, stats.breathingSamples[3].sides);
  for (let i = 0; i < 2; i++)
    for (const key of ['domeY', 'baseY'])
      assert(
        order(
          stats.breathingSamples.slice(0, 3).map((s: { sides: Record<string, number>[] }) => s.sides[i][key]),
        ),
      );
  assert.deepEqual(stats.breathing[0].objects, stats.breathing[4].objects);
  assert(center('niere-r')[1] < center('niere-l')[1]);
  assert(center('leber')[0] < 0 && center('magen')[0] > 0);
  assert(center('pankreas')[2] < center('magen')[2]);
  assert(stats.stomach.sharedRays > 0 && stats.stomach.pancreasPosterior === stats.stomach.sharedRays);
  assert(stats.pancreasAtConfluence[0] > stats.portalConfluence.a[2]);
  for (const p of leaves) {
    const b = bounds(get(p.id));
    if (p.side && p.parentId !== 'herz' && p.parentId !== 'herzaufbau') {
      assert(p.side * b.center[0] > 0, p.id);
      for (const i of [0, 2])
        assert.equal(Math.sign(Math.cos(angles[i].yaw) * b.center[0]), i === 0 ? p.side : -p.side, p.id);
      if (['armgefaesse', 'beingefaesse', 'armnerven', 'beinnerven'].includes(p.group))
        assert(p.side * (p.side === -1 ? b.max[0] : b.min[0]) > 0, p.id);
    }
    if (p.parentId === 'herzaufbau' && p.side)
      assert(sources.sources[p.id].nodes[0].includes(p.side === -1 ? 'right' : 'left'), p.id);
    if (p.parentId === 'herz' && p.side)
      assert(sources.sources[p.id].english.includes(p.side === -1 ? 'right' : 'left'), p.id);
  }
  for (const id of ['hals', 'brustwirbel', 'lenden', 'rippen-r', 'rippen-l'])
    assert(order(components[id].map((p) => center(p.id)[1])), id);
  for (const suffix of ['-r', '-l']) {
    for (const name of ['finger', 'mittelhand', 'zehen', 'mittelfuss']) {
      const list = components[name + suffix],
        hand = name === 'finger' || name === 'mittelhand';
      // The left hand archive uses a different physical packing order.
      const digits = hand
        ? ['Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleinfinger']
        : ['Großzehe', 'Zweite Zehe', 'Dritte Zehe', 'Vierte Zehe', 'Kleinzehe'];
      for (const segment of list.length === 5 ? [''] : ['Grundglied', 'Mittelglied', 'Endglied']) {
        const series = segment
          ? digits
              .slice(segment === 'Mittelglied' ? 1 : 0)
              .map((d) => list.find((p) => p.title === d + ' · ' + segment)!)
          : list;
        const row = series.map((p) => Math.abs(center(p.id)[0]));
        assert(order(hand ? row : row.reverse()), name + suffix);
      }
    }
  }
}
const nav = new Navigation();
nav.visit('muskeln');
assert(!nav.visible.includes(lookup.lenden));
nav.pose.deep = true;
assert(nav.visible.includes(lookup.lenden));
nav.visit('kopfgefaesse');
nav.pose.layer = 'veins';
assert(nav.visible.length && nav.visible.every((p) => kind(p) === 'vein'));
nav.visit('blut');
nav.pose.layer = 'arteries';
assert(nav.visible.includes(lookup.lungenarterie) && !nav.visible.includes(lookup.lungenvene));
nav.pose.layer = 'veins';
assert(nav.visible.includes(lookup.lungenvene) && !nav.visible.includes(lookup.lungenarterie));
nav.visit('willis');
assert.equal(nav.pose.pitch, angles[6].pitch);
assert.equal(nav.visible.filter((p) => p.id.startsWith('carotis-')).length, 2);
for (const p of nav.visible) assert.equal(kind(p), 'artery');
nav.visit('spinal');
assert.equal(nav.landmarks.filter((p) => kind(p) === 'vertebra').length, 24);
console.log(
  'Inventory, landmarks, laterality, segment joins, breathing and teaching controls passed at both resolutions',
);
