import { groups, parts, nameOf, sourceId, type Part } from './catalog.ts';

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
  const terms = normalize(
    [name, p.latin, aliases[p.id.split('-')[0]] ?? '', ...p.sources.map(sourceId)].join(' '),
  );
  return { p, name, terms, group: normalize(groups[p.group][0]) };
}
const rows = parts.map(index);
export function search(query: string) {
  const s = normalize(query).replace(/fma (\d+)/g, 'fma$1');
  const words = s.split(' ');
  function score(r: ReturnType<typeof index>) {
    if (r.name === s) return 5;
    if (r.terms.split(' ').includes(s)) return 4;
    if (r.name.startsWith(s)) return 3;
    if (words.every((w) => r.terms.includes(w))) return 2;
    return 1;
  }
  return rows
    .filter((r) => words.every((w) => r.terms.includes(w) || r.group.includes(w)))
    .sort((a, b) => score(b) - score(a))
    .map((r) => r.p);
}
