export const studies = {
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
    'Schulter',
    'rechts',
    'Armgeflecht Rotatorenmanschette Schulterblatt Oberarm Schlüsselbein Bizeps',
  ],
  hand: ['Hand', 'rechts', 'Handwurzel Karpaltunnel Finger Sehnen Mittelnerv Handgelenk'],
  pelvis: ['Becken', 'weiblich', 'Eileiter Eierstöcke Eierstock Uterus Gebärmutter Harnblase'],
  skeleton: ['Skelett', 'weiblich', 'Präparat Knochen CT-Rekonstruktion Wirbel Rippen Schädel'],
} as const;
export type Key = keyof typeof studies;
export const keys = Object.keys(studies) as Key[];
export function studyPath(key: Key) {
  return '?view=' + key;
}

// Corresponding bones in independent references. Never transfer coordinates
// between specimens. A name and side check in tests/studies.ts guards the IDs.
export const counterparts: [Key, number, number][] = [
  ['shoulder', 1, 142],
  ['shoulder', 2, 139],
  ['shoulder', 3, 140],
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
  ['knee', 95, 71],
  ['knee', 96, 75],
  ['knee', 97, 72],
  ['knee', 98, 74],
];
export function compare(key: Key, id: number) {
  for (const [region, bone, ct] of counterparts) {
    if (key === region && id === bone)
      return { label: 'Im CT-Skelett ansehen', href: studyPath('skeleton') + '&part=' + ct + '&solo=1' };
    if (key === 'skeleton' && id === ct)
      return {
        label: region === 'knee' ? 'Im Knie-MRT ansehen' : 'Im Lehrmodell ansehen',
        href: studyPath(region) + '&part=' + bone,
      };
  }
  return undefined;
}
