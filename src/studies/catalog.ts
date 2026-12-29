import type { Preset, Study } from './model.ts';

export const studies = {
  brain: [
    'Gehirn',
    'MRT',
    'MRT MRI Schnittbilder Kopf Gehirn Thalamus Hirnstamm Kleinhirn Hippocampus Augen Sehbahn',
  ],
  thorax: ['Brustkorb', 'CT', 'CT Schnittbilder Thorax Herz Lungen Bronchien Speiseröhre Brust'],
  pelvic: ['Prostata', 'MRT', 'MRI MRT Schnittbilder Becken männlich Vorsteherdrüse Harnröhre'],
  knee: [
    'Knie',
    'MRT',
    'Schnittbilder MRT MRI Kniegelenk Kreuzband Meniskus Menisken Femur Kniescheibe Schienbein Knorpel',
  ],
  abdomen: [
    'Bauchraum',
    'CT',
    'Schnittbilder CT Abdomen Leber Milz Pankreas Bauchspeicheldrüse Nieren Magen Bauchschlagader',
  ],
  shoulder: [
    'Schulter und Arm',
    'rechts',
    'Armgeflecht Rotatorenmanschette Schulterblatt Oberarm Schlüsselbein Bizeps Ellenbogen Ellbogen Unterarm Speiche Elle',
  ],
  hand: ['Hand', 'rechts', 'Handwurzel Karpaltunnel Finger Sehnen Mittelnerv Handgelenk'],
  leg: [
    'Bein',
    'rechts',
    'Unteres Bein Fuß Hüfte Sprunggelenk Unterschenkel Oberschenkel Zehen Achillessehne Knie Kreuzband',
  ],
  pelvis: ['Becken', 'weiblich', 'Eileiter Eierstöcke Eierstock Uterus Gebärmutter Harnblase'],
  skeleton: ['Skelett', 'weiblich', 'Präparat Knochen CT-Rekonstruktion Wirbel Rippen Schädel'],
} as const;
export type Key = keyof typeof studies;
export const keys = Object.keys(studies) as Key[];
export function studyPresets(key: Key, s: Study, includeGroups = true) {
  const choices: Preset[] = [...(s.presets ?? [])];
  if (key === 'hand') choices.sort((a, b) => Number(b.name === 'Hohlhand') - Number(a.name === 'Hohlhand'));
  const ids = (groups: string[]) => s.parts.filter((p) => groups.includes(p.group)).map((p) => p.id);
  if (key === 'knee') {
    const joint = ['Knochen', 'Menisken', 'Knorpel', 'Bänder'];
    choices.push(
      { name: 'Kniegelenk', ids: ids(joint) },
      { name: 'Menisken und Bänder', ids: ids(joint.slice(1)) },
      { name: 'Muskeln und Sehnen', ids: ids(['Knochen', 'Muskeln', 'Sehnen und Faszien']) },
      { name: 'Nerven und Gefäße', ids: ids(['Knochen', 'Nerven', 'Gefäße']) },
    );
  }
  if (!includeGroups) return choices;
  if (!choices.some((p) => p.ids.length === s.parts.length))
    choices.push({ name: 'Alle Strukturen', ids: s.parts.map((p) => p.id) });
  for (const group of new Set(s.parts.map((p) => p.group))) {
    if (!choices.some((c) => c.name === group)) choices.push({ name: group, ids: ids([group]) });
  }

  return choices;
}

export function presetId(name: string) {
  return name
    .toLowerCase()
    .replaceAll('ä', 'ae')
    .replaceAll('ö', 'oe')
    .replaceAll('ü', 'ue')
    .replaceAll('ß', 'ss')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export function presetPath(key: Key, name: string) {
  return studyPath(key) + '/view/' + presetId(name);
}

export type StudyTarget = { key: Key; part: number; solo: boolean; preset?: string };
export function studyPath(key: Key, part = 0, solo = false) {
  return '#atlas/' + key + (part ? '/' + part + (solo ? '/solo' : '') : '');
}
export function parseStudy(hash: string): StudyTarget | undefined {
  const [prefix, name, value, mode] = hash.split('/');
  const key = keys.find((k) => k === name);
  if (prefix !== '#atlas' || !key) return;
  if (value === 'view' && mode && /^[a-z0-9-]+$/.test(mode))
    return { key, part: 0, solo: false, preset: mode };
  const part = /^\d+$/.test(value) ? Number(value) : 0;
  return { key, part, solo: part > 0 && mode === 'solo' };
}
export function modality(key: Key) {
  const label = studies[key][1];
  return label === 'MRT' || label === 'CT' ? label : undefined;
}

// Corresponding bones in independent references. Never transfer coordinates
// between specimens. A name and side check in tests/studies.ts guards the IDs.
export const counterparts: [Key, number, number][] = [
  ['shoulder', 1, 142],
  ['shoulder', 2, 139],
  ['shoulder', 3, 140],
  ['shoulder', 97, 141],
  ['shoulder', 98, 143],
  ['hand', 3, 67],
  ['hand', 4, 55],
  ['hand', 5, 70],
  ['hand', 6, 66],
  ['hand', 7, 68],
  ['hand', 8, 69],
  ['hand', 9, 53],
  ['hand', 10, 54],
  ['hand', 11, 56],
  ['hand', 12, 57],
  ['hand', 13, 58],
  ['hand', 14, 59],
  ['hand', 15, 60],
  ['leg', 1, 78],
  ['leg', 2, 76],
  ['leg', 3, 79],
  ['leg', 4, 80],
  ['leg', 5, 77],
  ['leg', 6, 34],
  ['leg', 7, 18],
  ['leg', 8, 28],
  ['leg', 9, 19],
  ['leg', 10, 22],
  ['leg', 11, 20],
  ['leg', 12, 21],
  ['leg', 13, 23],
  ['leg', 14, 24],
  ['leg', 15, 25],
  ['leg', 16, 26],
  ['leg', 17, 27],
  ['knee', 95, 71],
  ['knee', 96, 75],
  ['knee', 97, 72],
  ['knee', 98, 74],
];
export function compare(key: Key, id: number) {
  for (const [region, bone, ct] of counterparts) {
    if (key === region && id === bone)
      return { label: 'Im CT-Skelett ansehen', href: studyPath('skeleton', ct, true) };
    if (key === 'skeleton' && id === ct)
      return {
        label: region === 'knee' ? 'Im Knie-MRT ansehen' : 'Im Lehrmodell ansehen',
        href: studyPath(region, bone),
      };
  }
  return undefined;
}
