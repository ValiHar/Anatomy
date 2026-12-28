import type { Vector } from '../src/model/catalog.ts';
import { components, lookup } from '../src/model/components.ts';
import { meshes, obj, round, nearest, section, points, bounds } from './measure.ts';
import { move } from '../src/viewer/motion.ts';
import { Mesh } from 'three';
type Model = ReturnType<typeof meshes>;
const subset = (p: Vector[], n = 2600) => p.filter((_, i) => !(i % Math.ceil(p.length / n)));
function envelope(points: Vector[]) {
  return [0, 1, 2].map((k) => {
    const values = points.map((p) => p[k]);
    return [Math.min(...values), Math.max(...values)].map(round);
  });
}
function breathing(m: Model) {
  const fixed: Record<string, Vector[]> = {};
  function rest(id: string) {
    return (fixed[id] ??= points(m(id)));
  }
  return [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const transformed: Record<string, Vector[]> = {};
    function positions(id: string) {
      if (transformed[id]) return transformed[id];
      const parent = lookup[id].parentId ?? id;
      const o = new Mesh(m(parent));
      move(o, lookup[parent], 'atmung', t);
      return (transformed[id] = rest(id).map(
        (v) => v.map((q, i) => q * o.scale.getComponent(i) + o.position.getComponent(i)) as Vector,
      ));
    }
    const near = (a: string, b: string) => nearest(subset(positions(a)), subset(positions(b)));
    const sides = ['r', 'l'].map((side) => {
      const lung = 'lunge-' + side,
        sign = side === 'r' ? -1 : 1;
      const dome = positions('zwerchfell').filter((p) => sign * p[0] > 12);
      const lobes = components[lung];
      const fissures = lobes.flatMap((p, i) =>
        lobes.slice(i + 1).map((q) => ({ from: p.id, to: q.id, ...near(p.id, q.id) })),
      );
      const edge = rest('zwerchfell').reduce((j, v, i, a) => (v[0] * sign > a[j][0] * sign ? i : j), 0);
      return {
        side,
        peripheralPoint: positions('zwerchfell')[edge].map(round),
        domeY: round(Math.max(...dome.map((p) => p[1]))),
        baseY: round(Math.min(...positions(lung).map((p) => p[1]))),
        baseToDome: near(lung, 'zwerchfell'),
        fissures,
        bronchus: near('bronchien', lung),
      };
    });
    return { t, sides, airway: near('luftroehre', 'bronchien') };
  });
}
export function landmarks(m: Model, hd: boolean) {
  const abdomen = { samples: 0, boneInFront: 0, uncovered: 0, intervalOverlap: 0 };
  for (let x = -130; x <= -55; x += 5)
    for (let y = 1030; y <= 1205; y += 5) {
      const bone = ['rippen-r', 'knorpel-r'].flatMap((id) => section(m(id), x, y));
      if (!bone.length) continue;
      const front = section(m('seitlich-r'), x, y);
      abdomen.samples++;
      if (!front.length) {
        abdomen.uncovered++;
        continue;
      }
      if (Math.max(...bone) > Math.max(...front)) abdomen.boneInFront++;
      if (bone.some((z) => front.filter((a) => a > z).length % 2 === 1)) abdomen.intervalOverlap++;
    }
  const stomach = { sharedRays: 0, pancreasPosterior: 0 };
  for (let x = -40; x <= 65; x += 5)
    for (let y = 1060; y <= 1095; y += 4) {
      const a = section(m('magen'), x, y),
        b = section(m('pankreas'), x, y);
      if (!a.length || !b.length) continue;
      stomach.sharedRays++;
      if (Math.max(...b) < Math.max(...a)) stomach.pancreasPosterior++;
    }
  const cortex = ['FMA72701', 'FMA72702', 'FMA72977', 'FMA72978'].map((id) => {
    const original = obj(id, '3', 'rumpfgefaesse', hd);
    const g = m(id),
      side = lookup[id].side;
    const profile = [1558, 1567, 1580, 1595].map((y) => {
      const slice = points(g).filter((p) => Math.abs(p[1] - y) < 1.5);
      return { y, lateralExtent: slice.length ? round(Math.max(...slice.map((p) => p[0] * side))) : null };
    });
    return { id, source: envelope(original), exported: bounds(g), profile };
  });
  const ribVeins = ['FJ1985', 'FJ1994'].map((id) => {
    const v = obj(id, 'isa');
    return {
      id,
      bounds: envelope(v),
      toAzygos: nearest(v, points(m('azygos'))),
      toHemiazygos: nearest(v, points(m('hemiazygos'))),
      toSternum: nearest(v, points(m('brustbein'))),
    };
  });
  const portalConfluence = nearest(points(m('milzvene')), points(m('gekroesevene')));
  const [x, y] = portalConfluence.a;
  const pancreasAtConfluence = section(m('pankreas'), x, y).map(round);
  const limbs = ['r', 'l'].map((side) => {
    const region = (id: string, lo: number, hi: number) =>
      points(m(id + '-' + side)).filter((v) => v[1] >= lo && v[1] <= hi);
    const compare = (id: string, ref: string, lo: number, hi: number) => {
      const a = region(id, lo, hi),
        b = region(ref, lo, hi);
      return { id, ref, level: [lo, hi], nerve: envelope(a), bone: envelope(b), ...nearest(a, b) };
    };
    return {
      side,
      checks: [
        compare('ulnaris', 'oberarm', 1045, 1080),
        compare('medianus', 'handwurzel', 770, 840),
        compare('radialis', 'oberarm', 1100, 1230),
        compare('ischias', 'femur', 560, 720),
        compare('fibularisnerv', 'wade', 325, 378),
        compare('femoralis', 'femur', 670, 760),
        compare('obturatorius', 'femur', 670, 760),
      ],
    };
  });
  return {
    abdomen,
    stomach,
    cortex,
    ribVeins,
    portalConfluence,
    pancreasAtConfluence,
    limbs,
    breathingSamples: breathing(m),
  };
}
