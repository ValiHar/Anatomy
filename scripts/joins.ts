import { writeFileSync as write } from 'node:fs';
import { meshes, points, round, dist, nearest, section, bounds, obj } from './measure.ts';
import { paths, roots, canal } from './paths.ts';
import { lookup } from '../src/model/components.ts';
import type { Vector } from '../src/model/catalog.ts';
import { move } from '../src/viewer/motion.ts';
import { Mesh } from 'three';
import { landmarks } from './landmarks.ts';
import assert from 'node:assert/strict';
const dir = 'docs/accuracy/after';
function measure(hd: boolean) {
  const m = meshes(hd);
  const cloud: Record<string, Vector[]> = {};
  function p(id: string) {
    return (cloud[id] ??= points(m(id)));
  }
  const pairs: [string, string, string][] = [];
  function route(type: string, ...ids: string[]) {
    for (let i = 1; i < ids.length; i++) {
      assert(lookup[ids[i - 1]] && lookup[ids[i]], ids.join(' '));
      pairs.push([type, ids[i - 1], ids[i]]);
    }
  }
  const joins = [];
  const avg = (a: Vector[]) => [0, 1, 2].map((k) => a.reduce((s, v) => s + v[k], 0) / a.length) as Vector;
  const axis = (a: Vector, b: Vector) => a.map((v, k) => (b[k] - v) / Math.sqrt(dist(a, b))) as Vector;
  for (const [side, s] of [
    ['r', -1],
    ['l', 1],
  ] as const) {
    const limb = (id: string) => id + '-' + side;
    const f = (r: number, l: number) => 'FMA' + (s === -1 ? r : l);
    for (const [key, other, first, top] of [
      ['wirbelarterie', limb('vertebralis'), false, false],
      ['halsschlagader', limb('carotis'), false, false],
      ['halsschlagader', f(3941, 4058), true, true],
      ['jugularis', f(4754, 4762), true, true],
      ['wirbelarterie', f(3953, 4694), true, true],
    ] as const) {
      const data = paths.get(key)![0],
        line = data.points.map(([x, y, z]) => [x * s, y, z] as Vector);
      if (!first) line.reverse();
      const id = limb(key),
        target = p(other),
        end = line[0],
        ostium = key === 'wirbelarterie' && first;
      const extremum = top ? Math.max(...target.map((a) => a[1])) : Math.min(...target.map((a) => a[1]));
      const sectionAt = (d: number) =>
        target.filter((a) => Math.abs(a[1] - extremum + (top ? 1 : -1) * d) < (top ? 2.8 : 2));
      const a = sectionAt(1),
        b = sectionAt(key === 'jugularis' ? 12 : 6);
      const c = avg(a),
        t = axis(c, avg(b)),
        u = axis(line[1], end);
      const diameter = 2 * data.radius * (first ? 1 : data.end);
      const gap = nearest(p(id), target);
      joins.push({
        id,
        other,
        relation: ostium ? 'branch origin' : 'segment',
        schematicEnd: end,
        diameter: round(diameter),
        tangent: u.map(round),
        ...(!ostium
          ? {
              sectionCenter: c.map(round),
              approxDiameter: round(
                2 *
                  Math.sqrt(
                    a.reduce((sum, v) => sum + (c[0] - v[0]) ** 2 + (c[2] - v[2]) ** 2, 0) / a.length,
                  ),
              ),
              sectionAxis: t.map(round),
              angleDegrees: round(
                (Math.acos(
                  Math.max(
                    -1,
                    Math.min(
                      1,
                      t.reduce((q, v, k) => q + u[k] * v, 0),
                    ),
                  ),
                ) *
                  180) /
                  Math.PI,
              ),
              centerOffset: round(Math.sqrt(dist(end, c))),
            }
          : {}),
        nearestVertices: gap,
        relativeGap: round(gap.distance / diameter),
      });
    }
    const arm = f(3953, 4694);
    const brachial = f(22691, 22692);
    route('continuesAs', arm, limb('achselarterie'), brachial);
    route('branchOf', limb('radialarterie'), brachial);
    route('branchOf', limb('ulnararterie'), brachial);
    route('palmarRoute', limb('radialarterie'), f(22839, 22840), limb('fingerarterien'));
    route('palmarRoute', limb('ulnararterie'), f(22835, 22837), limb('fingerarterien'));
    route('venousRoute', f(22948, 22949), f(22935, 22936), limb('achselvene'));
    route('venousRoute', f(22951, 22952), f(22935, 22936));
    route('arterialRoute', limb('tibialisvorn'), f(43916, 43917));
    route('arterialRoute', limb('tibialishinten'), f(43931, 43932), f(43943, 43944));
    route('venousRoute', f(44885, 44886), f(44338, 44339), limb('knievene'));
    route('venousRoute', limb('jugularis'), f(4754, 4762), f(4751, 4761));
    route('landmark', limb('jugularis'), f(52738, 52739));
    route('arterialRoute', limb('carotis'), f(50366, 50367));
    route('landmark', limb('vagus'), 'bronchien');
    route('landmark', limb('phrenicus'), 'bronchien');
    route('landmark', limb('phrenicus'), 'zwerchfell');
    route('nerveRoute', limb('lumbalplexus'), limb('obturatorius'));
    route('nerveRoute', limb('fibularisnerv'), limb('fibularishaut'));
    route('landmark', limb('tibialis'), limb('fusswurzel'));
    for (const nerve of [
      'olfactorius',
      'oculomotorius',
      'trochlearis',
      'trigeminus',
      'abducens',
      'facialis',
      'vestibularis',
      'glossopharyngeus',
      'vagus',
      'accessorius',
      'hypoglossus',
    ]) {
      route('landmark', limb(nerve), nerve === 'olfactorius' ? 'grosshirn' : 'hirnstamm');
    }
    for (const name of ['cephalica', 'basilica', 'armvenen'])
      route('venousRoute', limb(name), limb('achselvene'), f(4755, 4763));
    route(
      'arterialRoute',
      f(18806, 18807),
      ...['femoralarterie', 'kniearterie', 'tibialisvorn', 'fussarterien'].map(limb),
    );
    route(
      'arterialRoute',
      limb('kniearterie'),
      limb('tibialishinten'),
      limb('fussarterien'),
      'mittelfussarterien',
      'zehenarterien',
    );
    route('proximityOnly', limb('femoralarterie'), 'perforantes', limb('hueftarterie'));
    route('drainsInto', limb('rosenvene'), f(21188, 21189), f(18885, 18886));
    route('drainsInto', limb('kleinerosenvene'), limb('knievene'), f(21188, 21189));
    route(
      'arterialRoute',
      limb('vertebralis'),
      'basilaris',
      f(50639, 50640),
      f(50085, 50086),
      limb('carotis'),
      f(50029, 50030),
      'communicans',
    );
    route('visualPathway', 'FMA12513', f(50875, 50878), 'FMA62045', f(62382, 67936));
    for (const name of ['radialis', 'medianus', 'ulnaris'])
      route('contributesFibersTo', limb('armplexus'), limb(name));
    for (const level of ['C5', 'C6', 'C7', 'C8', 'Th1'])
      route('contributesFibersTo', limb('N-' + level), limb('armplexus'));
    for (const level of ['C3', 'C4', 'C5'])
      route('contributesFibersTo', limb('N-' + level), limb('phrenicus'));
    route('nerveRoute', ...['lumbalplexus', 'femoralis', 'saphenus'].map(limb));
    route('nerveRoute', ...['sakralplexus', 'ischias', 'tibialis'].map(limb));
    route('nerveRoute', ...['ischias', 'fibularisnerv', 'fibularistief'].map(limb));
    route('landmark', limb('fibularisnerv'), limb('wade'));
    for (const [nerve, bone] of [
      ['medianus', 'handwurzel'],
      ['ulnaris', 'oberarm'],
      ['radialis', 'oberarm'],
    ])
      route('landmark', limb(nerve), limb(bone));
    route('landmark', 'lineaalba', limb('bauch'));
    route('landmark', f(72701, 72702), f(72977, 72978));
  }
  route('drainsInto', 'gekroeseunten', 'milzvene', 'pfortader');
  route('drainsInto', 'gekroesevene', 'pfortader');
  route('landmark', 'pfortader', 'pankreas');
  route('landmark', 'pfortader', 'leber');
  for (const vein of ['lebervene-r', 'lebervene-l', 'lebervenemitte']) route('drainsInto', vein, 'FMA10951');
  for (const id of ['azygos', 'hemiazygos', 'brustbein']) route('landmark', 'rippenvenen', id);
  for (const id of ['FMA4751', 'FMA4761']) route('drainsInto', id, 'FMA4720');
  for (const id of ['FMA7234', 'FMA7235', 'FMA7246']) route('landmark', id, 'FMA7274');
  route('landmark', 'FMA7246', 'lungenarterie');
  const unique = new Map(
    pairs.map(([relation, a, b]) => [a + '/' + b, { relation, from: a, to: b, ...nearest(p(a), p(b)) }]),
  );
  const levels = Object.entries(roots).map(([level, exit]) => ({
    level,
    exit: exit.map(round),
    boneAtPoint: [1, -1].map((s) =>
      ['hals', 'brustwirbel', 'lenden', 'kreuzbein'].filter(
        (bone) => section(m(bone), exit[0] * s, exit[1]).filter((z) => z > exit[2]).length % 2 === 1,
      ),
    ),
  }));
  const cord = Array.from(
    { length: Math.floor((1485 - paths.get('rueckenmark')![1].points.at(-1)![1]) / 5) + 1 },
    (_, i) => 1485 - i * 5,
  ).map((y) => ({
    y,
    z: round(canal(y)),
    boneAtCenter: ['hals', 'brustwirbel', 'lenden'].filter(
      (bone) => section(m(bone), 0, y).filter((z) => z > canal(y)).length % 2 === 1,
    ),
  }));
  const midline = Array.from({ length: 350 }, (_, i) => i + 820).filter(
    (y) =>
      !['bauch-r', 'bauch-l', 'lineaalba'].some(
        (id) => lookup[id] && section(m(id), 0, y).some((z) => z > 30),
      ),
  );
  const regions = [
    'niere-r',
    'niere-l',
    'magen',
    'pankreas',
    'leber',
    'FMA72701',
    'FMA72702',
    'FMA72977',
    'FMA72978',
    'FMA7235',
    'FMA7246',
    'FMA3736',
    'rueckenmark',
    'FMA13900',
    'rippenvenen',
    'bronchien',
    'kreuzbein',
    'FMA78454',
    'FMA4761',
    'FMA4720',
    'FMA10951',
    'FMA12519',
    'FMA12525',
    'FMA9165',
    'FMA16033',
  ];
  const breathing = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    t,
    objects: Object.fromEntries(
      ['lunge-r', 'lunge-l', 'zwerchfell', 'bronchien', 'luftroehre'].map((id) => {
        const mesh = new Mesh(m(id));
        move(mesh, lookup[id], 'atmung', t);
        mesh.updateMatrix();
        const b = m(id).boundingBox!.clone().applyMatrix4(mesh.matrix);
        return [
          id,
          {
            scale: mesh.scale.toArray(),
            translation: mesh.position.toArray(),
            min: b.min.toArray().map(round),
            max: b.max.toArray().map(round),
          },
        ];
      }),
    ),
  }));
  const candidate = ['FJ2426', 'FJ2431', 'FJ2435'].map((id) => ({
    id,
    toRoot: nearest(obj(id, 'partof'), p('FMA3736')),
    toPulmonary: nearest(obj(id, 'partof'), p('FMA7246')),
  }));
  const thorax = [-1, 1].map((s) => ({
    side: s,
    samples: [1320, 1300, 1280, 1260, 1240].map((y) => ({
      y,
      depth: Object.fromEntries(
        [
          'bronchien',
          'lungenarterie',
          'lungenvene',
          ...['phrenicus', 'vagus'].map((id) => id + (s < 0 ? '-r' : '-l')),
        ].map((id) => {
          const z = p(id)
            .filter((pt) => Math.abs(y - pt[1]) < 7 && pt[0] * s > 14 && pt[0] * s < 71)
            .map((pt) => pt[2])
            .sort((a, b) => a - b);
          return [id, z.length ? [z[0], z[z.length >> 1], z.at(-1)!].map(round) : null];
        }),
      ),
    })),
  }));
  return {
    hd,
    ...landmarks(m, hd),
    joins,
    pairs: [...unique.values()],
    levels,
    cord,
    midline,
    regions: Object.fromEntries(regions.map((id) => [id, bounds(m(id))])),
    breathing,
    candidate,
    thorax,
  };
}
for (const hd of [false, true]) {
  const data = measure(hd);
  write(dir + '/geometry-' + (hd ? 'hd' : 'base') + '.json', JSON.stringify(data, null, 2) + '\n');
  console.log(
    hd,
    data.joins.map((q) => q.centerOffset),
    data.midline.length,
    data.levels.filter((q) => q.boneAtPoint.some((a) => a.length)).map((q) => q.level),
    data.cord.filter((q) => q.boneAtCenter.length).length,
  );
}
