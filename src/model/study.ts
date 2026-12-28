import { groups, bodyParts as parts, type Part, type Route } from './catalog.ts';
import { components, lookup } from './components.ts';
import { cranial, numerals, opticIds } from './identity.ts';
const ids = (...list: string[]) => list.map((id) => lookup[id]);
export const circle = ['communicans', 'FMA50029', 'FMA50030', 'FMA50085', 'FMA50086', 'FMA50639', 'FMA50640'];
const studies: Partial<Record<Route, Part[]>> = {
  hirnnerven: [...parts.filter((p) => p.group === 'hirnnerven'), ...ids(...opticIds)].sort(
    (a, b) => numerals.indexOf(cranial(a)!) - numerals.indexOf(cranial(b)!),
  ),
  willis: ids(
    ...circle,
    'carotis-r',
    'carotis-l',
    'FMA50366',
    'FMA50367',
    'basilaris',
    'vertebralis-r',
    'vertebralis-l',
  ),
  portal: ids(
    'pfortader',
    'milzvene',
    'gekroesevene',
    'gekroeseunten',
    'lebervene-r',
    'lebervene-l',
    'lebervenemitte',
    'FMA10951',
  ),
  thoraxnerven: ids(
    'phrenicus-r',
    'phrenicus-l',
    'vagus-r',
    'vagus-l',
    'bronchien',
    'lungenarterie',
    'lungenvene',
  ),
};
export const study = (route: Route) => studies[route];
export const regional = (route: Route) => study(route) ?? parts.filter((p) => p.group === route);
const skeleton = parts.filter((p) => groups[p.group][1] === 'skelett');
export const vertebrae = ['hals', 'brustwirbel', 'lenden'].flatMap((id) => components[id]);
const landmarks: Partial<Record<Route, Part[]>> = {
  nerven: skeleton,
  blut: skeleton,
  spinal: [...vertebrae, ...ids('kreuzbein', 'FMA52735')],
  hirnnerven: ids('FMA12513', 'hirnstamm', 'FMA52735', 'FMA52736', 'FMA52740', 'FMA52738', 'FMA52739'),
  kopfgefaesse: ids('schaedel', 'hals'),
  rumpfnerven: ids('hals', 'brustwirbel', 'rippen-r', 'rippen-l', 'brustbein'),
  rumpfgefaesse: ids('brustwirbel', 'lenden', 'rippen-r', 'rippen-l', 'brustbein'),
  portal: ids('leber', 'pankreas', 'milz'),
  thoraxnerven: ids('lunge-r', 'lunge-l', 'zwerchfell'),
};
landmarks.armgefaesse = landmarks.armnerven = skeleton.filter((p) => p.group === 'arm' || p.id === 'hals');
landmarks.beingefaesse = landmarks.beinnerven = skeleton.filter(
  (p) => p.group === 'bein' || p.id === 'lenden',
);
export function contextParts(route: Route, alone: string, inside: boolean) {
  if (alone === 'herz' && inside) return ids('FMA7274');
  if (alone === 'grosshirn' && inside) return ids('FMA72701', 'FMA72702');
  if (alone === 'sehbahn') return ids('hirnstamm', 'FMA52736');
  if (alone) return [];
  return landmarks[route] ?? [];
}
export const contextAssemblies = new Set(
  [...Object.values(studies).flat(), ...Object.values(landmarks).flat()].flatMap((p) =>
    p.parentId ? [p.parentId] : [],
  ),
);
export const referenceTitle = (route: Route, alone: string) =>
  alone === 'herz'
    ? 'Herzwand'
    : alone === 'grosshirn'
      ? 'Umriss'
      : alone === 'sehbahn' || route === 'hirnnerven'
        ? 'Landmarken'
        : route === 'portal'
          ? 'Organe'
          : route === 'thoraxnerven'
            ? 'Lunge'
            : 'Skelett';
