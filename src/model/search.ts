import { lookup } from './components.ts';
import { groups, catalog, layerOf, nameOf, sourceId, type Part } from './catalog.ts';

const aliases: Record<string, string> = {
  schaedel: 'kopf skull',
  herz: 'heart herzkranzgefäße',
  lunge: 'lungenflügel lunge lung',
  niere: 'kidney',
  kleinhirn: 'brain',
  grosshirn: 'gehirn cerebral brain',
  wade: 'fibula wadenbein',
  quadrizeps: 'oberschenkelstrecker',
  femur: 'oberschenkel',
  knie: 'kniescheibe',
  kiefer: 'kinn',
  aorta: 'schlagader',
  becken: 'hüftknochen becken',
  dickdarm: 'colon blinddarm enddarm',
  oben: 'zähne zahn',
  unten: 'zähne zahn',
  schlaefe: 'schläfenmuskel',
  zwerchfell: 'atmung',
  rueckenmark: 'spinal cord',
  armplexus: 'brachial plexus',
  ischias: 'sciatic nerve',
  femoralarterie: 'femoral artery',
  rosenvene: 'saphenous vein',
  halsschlagader: 'carotid artery',
  radialarterie: 'Radialarterie radial artery',
  ulnararterie: 'Ulnararterie ulnar artery',
  vene: 'vena cava',
};
const systemTerms = {
  central: 'Nerven zentrales Nervensystem ZNS nervous system',
  peripheral: 'Nerven peripheres Nervensystem PNS nervous system',
  arteries: 'Blutkreislauf Blutgefäße Arterien blood vessels arteries',
  veins: 'Blutkreislauf Blutgefäße Venen blood vessels veins',
  all: '',
};
function normalize(s: string) {
  return s
    .toLowerCase()
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/([aou])e/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
function index(p: Part) {
  const name = normalize(nameOf(p));
  const context = p.parentId ? catalog[p.parentId] : undefined;
  const terms = normalize(
    [
      name,
      p.latin,
      p.latin.replace(/^N\. /, 'Nervus ').replace(/^A\. /, 'Arteria ').replace(/^V\. /, 'Vena '),
      aliases[p.id.split('-')[0]] ?? '',
      context?.title,
      context?.latin,
      ...p.sources.map(sourceId),
    ].join(' '),
  );
  const source = p.sources.length === 1 ? normalize(sourceId(p.sources[0])) : '';
  return { p, name, terms, source, group: normalize(groups[p.group][0] + ' ' + systemTerms[layerOf(p)]) };
}
const rows = Object.values(lookup).map(index);
export function search(query: string) {
  const s = normalize(query).replace(/fma (\d+)/g, 'fma$1');
  const words = s.split(' ');
  function score(r: ReturnType<typeof index>) {
    if (r.source === s) return 7;
    if (r.name === s) return 6;
    if (normalize(r.p.title) === s) return 5;
    // Keep an individual vertebra ahead of a whole range like Th1–Th12.
    if (r.terms.split(' ').includes(s)) return r.source && /^(c|th|l|s)\d+$/.test(s) ? 4.5 : 4;
    if (r.name.startsWith(s)) return 3;
    if (words.every((w) => r.terms.includes(w))) return 2;
    return 1;
  }
  return rows
    .filter((r) => words.every((w) => r.terms.includes(w) || r.group.includes(w)))
    .sort((a, b) => score(b) - score(a))
    .map((r) => r.p);
}
