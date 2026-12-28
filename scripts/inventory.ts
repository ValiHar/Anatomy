import { organPieces, organs, organReview } from '../src/model/organs.ts';
import { hraSources } from '../src/model/hraSources.ts';
import { readOrgan, reservedRegions, sourceURL } from './hra.ts';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync as read, writeFileSync as write, createReadStream } from 'node:fs';
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
import {
  groups,
  views,
  parts,
  layerOf,
  sourceId,
  sideName,
  type Part,
  type Route,
} from '../src/model/catalog.ts';
import { lookup, components, leaves, interiors } from '../src/model/components.ts';
import { representations } from '../src/model/representations.ts';
import { kind, aliasOf, role, coverage } from '../src/model/identity.ts';
import { includesPart, Navigation } from '../src/viewer/navigation.ts';
import { heightOf } from '../src/model/levels.ts';
import { vesselFiles } from './vessel-files.ts';
import { bounds, meshes } from './measure.ts';
import type { Range } from '../src/viewer/decode.ts';
import { details } from '../src/viewer/panels.ts';
const baseURL = 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/';
const tables: Record<string, string> = {
  'parts_list_e.txt': '20110915/parts_list_e.txt',
  'composite_parts.txt': '20110915/composite_parts.txt',
  'conventional_part_of.txt': '20110915/conventional_part_of.txt',
  'v4isa.tsv': 'LATEST/isa_parts_list_e.txt',
  'v4part.tsv': 'LATEST/partof_parts_list_e.txt',
  'isa_elements.tsv': 'LATEST/isa_element_parts.txt',
  'part_elements.tsv': 'LATEST/partof_element_parts.txt',
  'partof_BP3D_4.0_obj_99.zip': 'LATEST/partof_BP3D_4.0_obj_99.zip',
  'isa_BP3D_4.0_obj_99.zip': 'LATEST/isa_BP3D_4.0_obj_99.zip',
  'BodyParts3D_3.0_obj_99.zip': '20110915/BodyParts3D_3.0_obj_99.zip',
  'BodyParts3D_3.0_obj_95.zip': '20110915/BodyParts3D_3.0_obj_95.zip',
};
const sum = (file: string) => createHash('sha256').update(read(file)).digest('hex');
const folder = 'docs/accuracy/';
const archives = [];
for (const [file, suffix] of Object.entries(tables)) {
  const local = '.cache/' + file,
    url = baseURL + suffix;
  if (!existsSync(local)) execFileSync('curl', ['-fLsS', '--retry', '3', url, '-o', local]);
  const h = createHash('sha256');
  for await (const data of createReadStream(local)) h.update(data);
  archives.push({ file, url, sha256: h.digest('hex') });
}
if (existsSync(folder + 'sources.json'))
  assert.deepEqual(
    archives,
    JSON.parse(read(folder + 'sources.json', 'utf8')).archives,
    'Source archives changed. Inspect the new release before changing the recorded hashes.',
  );
if (!existsSync('.cache/partof4/partof_BP3D_4.0_obj_99/FJ2426.obj'))
  execFileSync('unzip', ['-oq', '.cache/partof_BP3D_4.0_obj_99.zip', '-d', '.cache/partof4']);
const table = (name: string) =>
  read('.cache/' + name, 'utf8')
    .trim()
    .split(/\r?\n/)
    .slice(1)
    .map((l) => l.split('\t'));
const old = Object.fromEntries(table('parts_list_e.txt')),
  parentage = table('conventional_part_of.txt');
const isa = table('v4isa.tsv'),
  part = table('v4part.tsv'),
  ie = table('isa_elements.tsv'),
  pe = table('part_elements.tsv');
const repr = (id: string, map: string[][]) => map.find((r) => r[0] === id);
const elements = (id: string, map: string[][]) => map.filter((r) => r[0] === id).map((r) => r[2]);
const candidates = [
  'FMA3958',
  'FMA4066',
  'FMA50454',
  'FMA7236',
  'FMA7096',
  'FMA7097',
  'FMA7098',
  'FMA7101',
  'FMA7133',
  'FMA7134',
  'FMA11336',
  'FMA52749',
  'FMA72701',
  'FMA72702',
  'FMA72977',
  'FMA72978',
  'FMA70839',
  'FMA44885',
  'FMA14338',
  'FMA14339',
  'FMA14340',
  'FMA15391',
];
const references = candidates.map((id) => ({
  id,
  v3: old[id],
  v3OBJ: existsSync('.cache/BodyParts3D_3.0_obj_99/' + id + '.obj'),
  isa: repr(id, isa),
  isaElements: elements(id, ie),
  partOf: repr(id, part),
  partOfElements: elements(id, pe),
}));
const hashes: Record<string, string> = {};
function record(path: string) {
  hashes[path] = sum('.cache/' + path);
  return path;
}
const obj4 = (id: string) => record('isa4/isa_BP3D_4.0_obj_99/' + id + '.obj');
for (const id of ['FJ2190', 'FJ1448']) obj4(id);
for (const id of elements('FMA7236', pe)) record('partof4/partof_BP3D_4.0_obj_99/' + id + '.obj');
const sources = Object.fromEntries(
  leaves.map((p) => {
    const raw = String(p.sources[0]),
      id = sourceId(p.sources[0]);
    const organ = organPieces[id];
    if (organ) {
      readOrgan(id);
      const dataset = hraSources[organ.source];
      return [
        id,
        {
          id,
          release: 'HRA ' + dataset.version,
          tree: 'GLB',
          nodes: organ.nodes,
          facesReservedFor: reservedRegions[id],
          url: sourceURL(organ.source),
          ...dataset,
          transform: 'metres × 1000, separate study space',
        },
      ];
    }
    if (/^[NV]-/.test(id))
      return [
        id,
        { release: 'atlas', tree: 'schematic', generator: 'scripts/paths.ts', transform: 'atlas mm', id },
      ];
    if (vesselFiles[raw]) {
      const linked = id.startsWith('FMA');
      if (linked) {
        assert.equal(repr(id, isa)?.[1], representations[raw], id);
        const expected = elements(id, ie).filter((fj) => fj !== 'FJ2190');
        assert.deepEqual(new Set(vesselFiles[raw]), new Set(expected), id);
      }
      return [
        id,
        {
          release: '4.0',
          tree: 'IS-A',
          id,
          concept: linked ? id : null,
          bp: representations[raw] ?? null,
          english: repr(id, isa)?.[2],
          elements: vesselFiles[raw],
          files: vesselFiles[raw].map(obj4),
          transform: 'scripts/geometry.ts#register/' + p.group,
        },
      ];
    }
    assert(old[id], id);
    return [
      id,
      {
        release: '3.0',
        tree: 'OBJ',
        id,
        concept: id.startsWith('FMA') ? id : null,
        bp: id.startsWith('BP') ? id : null,
        english: old[id],
        sourceParents: parentage.filter((r) => r[2] === id).map((r) => r[0]),
        files: ['99', '95'].map((n) => record('BodyParts3D_3.0_obj_' + n + '/' + id + '.obj')),
        transform: '(x,z,-y-100) mm',
      },
    ];
  }),
);
const files = [
  'scripts/geometry.ts',
  'scripts/hra.ts',
  'src/model/hraSources.ts',
  'src/model/organs.ts',
  'scripts/paths.ts',
  'src/model/levels.ts',
  'scripts/vessel-files.ts',
  'assets/geometry.gz',
  'dist/detail/index.json',
];
const provenance = {
  archives,
  organStudies: Object.values(organs).map(({ model, body, views }) => ({ id: model.id, body, views })),
  coordinates:
    'mm. x positive body left, y superior, z anterior. Imported OBJ transform (x,z,-y-100), then v4 register(group). Schematic coordinates already in atlas space.',
  files: Object.fromEntries(files.map((f) => [f, sum(f)])),
  references,
  excluded: [
    {
      id: 'FJ2190',
      listedUnder: 'FMA44885',
      reason: 'Left thigh in raw and registered space. No reassignment.',
    },
  ],
  sources,
  sha256: hashes,
};
const base = meshes(),
  hd = meshes(true);
const routes = Object.keys({ ...views, ...groups }) as Route[];
const nav = new Navigation();
const viewsIndex = routes.map((id) => {
  nav.visit(id, '', true);
  return {
    id,
    name: views[id as keyof typeof views] ?? groups[id as keyof typeof groups]?.[0],
    initial: nav.visible.map((p) => p.id),
    context: nav.landmarks.map((p) => p.id),
  };
});
const sizes = { base: 0, hd: 0 };
for (const p of parts) {
  sizes.base += base(p.id).index!.count / 3;
  sizes.hd += hd(p.id).index!.count / 3;
}
const mismatches: Record<string, string> = {
  ...organReview,
  FMA72701: 'Source attribution disputed, broad label only',
  FMA72702: 'Source attribution disputed, broad label only',
  FMA44885: 'FJ2190 excluded',
  rippenvenen: 'Set spans thorax, anterior versus posterior unverified',
  'fussrueckenvenen-r': 'FJ only, catalogue names the hand',
  'fussrueckenvenen-l': 'FJ only, catalogue names the hand',
  FMA9352nsn: 'Subclassification unknown',
};
function asset(p: Part, detail: boolean) {
  const root = p.parentId ?? p.id;
  const get = detail ? hd : base;
  const ranges: Range[] = get(root).userData.ranges;
  const segments = p.parentId ? ranges.filter((r) => r.id === p.id) : ranges;
  assert.equal(segments.length, p.sources.length, p.id);
  return {
    file: detail ? 'dist/detail/' + root + '.bin' : 'assets/geometry.gz',
    mesh: root,
    segments,
    bounds: bounds(get(p.id)),
  };
}
const records = Object.values(lookup).map((p) => {
  const sources = p.sources.map(sourceId);
  const reference = [...details(p, true, false).matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
  assert(reference.length, p.id);
  const root = p.parentId ?? p.id;
  const exit = heightOf(sources[0]);
  return {
    id: p.id,
    concept: p.latin || p.title,
    side: sideName(p) || 'unpaired/collective',
    de: p.title,
    latin: p.latin,
    aliases: aliasOf(p),
    type: kind(p),
    role: role(p),
    parent: p.parentId ?? null,
    layer: layerOf(p),
    group: p.group,
    views: routes.filter((r) => includesPart(r, p)),
    initial: viewsIndex.filter((r) => r.initial.includes(root) || r.initial.includes(p.id)).map((r) => r.id),
    inside: interiors[root]?.includes(p.id),
    sources,
    base: asset(p, false),
    hd: asset(p, true),
    anchor:
      exit && sources.length === 1
        ? 'visible exit y=' + exit + ' mm'
        : p.id === 'FMA7235' || p.id === 'FMA7234'
          ? 'broad visible patch above y=1231 mm'
          : 'dynamic nearest visible surface',
    review: mismatches[p.id] ?? 'automated checks only',
    expertReview: false,
    individualText: !!p.text,
    reference,
  };
});
function duplicates(key: (p: Part) => string) {
  const a = new Map<string, string[]>();
  for (const p of Object.values(lookup)) {
    const k = key(p);
    if (!k) continue;
    if (!a.has(k)) a.set(k, []);
    a.get(k)!.push(p.id);
  }
  return [...a.values()].filter((ids) => ids.length > 1);
}
const checks = {
  noIndividualText: records.filter((r) => !r.individualText).map((r) => r.id),
  emptyLatin: records.filter((r) => !r.latin).map((r) => r.id),
  copiedParent: leaves.filter((p) => p.parentId && p.text === lookup[p.parentId].text).map((p) => p.id),
  repeatedText: duplicates((p) => p.text),
  sharedLabels: duplicates((p) => p.title),
  sameSideLabels: duplicates((p) => p.title + p.side),
  sharedSources: duplicates((p) => (p.sources.length === 1 ? String(p.sources[0]) : '')),
  mismatches,
  expertReviewed: 0,
};
assert(!checks.sharedSources.length && !checks.copiedParent.length);
const counts = {
  views: routes.length,
  organStudies: Object.keys(organs).length,
  organParts: Object.keys(organPieces).length,
  packedMeshes: parts.length,
  separable: Object.keys(components).length,
  selectableLeaves: leaves.length,
  triangles: sizes,
  v4Elements: Object.values(vesselFiles).flat().length,
  byView: Object.fromEntries(routes.map((r) => [r, leaves.filter((p) => includesPart(r, p)).length])),
};
const edges: { type: string; from: string; to: string }[] = [];
function edge(type: string, from: string, to: string) {
  assert(lookup[from] && (type === 'isA' || lookup[to]), from + ' → ' + to);
  edges.push({ type, from, to });
}
for (const p of Object.values(lookup)) {
  edge('isA', p.id, kind(p));
  if (p.parentId) edge('displayMemberOf', p.id, p.parentId);
}
edge('partOf', 'FMA62394', 'FMA61993nsn');
for (const id of ['FMA61993nsn', 'FMA62004', 'FMA67943']) edge('partOf', id, 'hirnstamm');
for (const id of ['FMA7234', 'FMA7235', 'FMA7246']) edge('partOf', id, 'herz');
for (const id of ['milzvene', 'gekroesevene']) edge('drainsInto', id, 'pfortader');
for (const id of ['lebervene-r', 'lebervene-l', 'lebervenemitte']) edge('drainsInto', id, 'FMA10951');
for (const [i, s] of ['r', 'l'].entries()) {
  const pick = (a: number, b: number) => 'FMA' + (i ? b : a);
  const limb = (n: string) => n + '-' + s;
  edge('branchOf', pick(14752, 14753), 'FMA3784');
  edge('drainsInto', pick(14335, 14336), 'FMA10951');
  edge('drainsInto', pick(4751, 4761), 'FMA4720');
  edge('drainsInto', limb('rosenvene'), pick(21188, 21189));
  edge('continuesAs', pick(18806, 18807), limb('femoralarterie'));
  edge('continuesAs', limb('femoralarterie'), limb('kniearterie'));
  edge('continuesAs', pick(3953, 4694), limb('achselarterie'));
  edge('continuesAs', limb('achselarterie'), pick(22691, 22692));
  for (const n of ['radialarterie', 'ulnararterie']) edge('branchOf', limb(n), pick(22691, 22692));
  for (const level of ['C5', 'C6', 'C7', 'C8', 'Th1'])
    edge('contributesFibersTo', limb('N-' + level), limb('armplexus'));
  for (const level of ['C3', 'C4', 'C5']) edge('contributesFibersTo', limb('N-' + level), limb('phrenicus'));
}
write(folder + 'sources.json', JSON.stringify(provenance, null, 2) + '\n');
write(
  folder + 'inventory.json',
  JSON.stringify({ counts, views: viewsIndex, records, topics: coverage, checks, edges }, null, 2) + '\n',
);
console.log(counts, checks.noIndividualText.length, 'without individual copy');
