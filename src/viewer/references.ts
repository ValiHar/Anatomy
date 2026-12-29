import { keys, modality, studies, studyPath, presetPath, type Key } from '../studies/catalog.ts';

declare const STUDY_TERMS: Record<Key, { parts: [number, string, string][]; views: string[] }>;
const online = () => globalThis.location?.protocol !== 'file:';
function link(key: Key, id?: number, label?: string, compact = false, preset?: string) {
  const [name, region] = studies[key];
  const title = (key === 'knee' ? 'Linkes Knie' : name) + ' · ' + region;
  const href =
    (online() ? '' : 'https://valihar.github.io/Anatomy/') +
    (preset ? presetPath(key, preset) : studyPath(key, id));
  const text = compact ? (modality(key) ?? '3D-Detail') : (label ?? title);
  const sub = label && !compact ? '<small>' + (preset ? 'Ansicht · ' : '') + title + '</small>' : '';
  return (
    '<a data-reference href="' +
    href +
    '" title="' +
    title +
    (online() ? '' : ' · online') +
    '"><span>' +
    text +
    sub +
    '</span>' +
    (compact ? '' : ' ›') +
    '</a>'
  );
}

export function introduction(scans: boolean) {
  return (
    '<div class="refs">' +
    keys
      .filter((k) => !!modality(k) === scans)
      .map((k) => link(k))
      .join('') +
    '</div>'
  );
}
// Links are by identity or region only. Coordinates never cross references.
type Target = [key: Key, id?: number] | [key: Key, id: undefined, preset: string];
export const targets: Record<string, Target> = {
  'fusswurzel-r': ['leg', undefined, 'Fußwurzel'],
  'mittelfuss-r': ['leg', undefined, 'Fuß'],
  'zehen-r': ['leg', undefined, 'Fuß'],
  'sohle-r': ['leg', undefined, 'Fußsohle'],
  'zwilling-r': ['leg', undefined, 'Unterschenkel'],
  'tiefe-wade-r': ['leg', undefined, 'Unterschenkel'],
  'quadrizeps-r': ['leg', undefined, 'Oberschenkel'],
  'beinbeuger-r': ['leg', undefined, 'Oberschenkel'],
  'adduktoren-r': ['leg', undefined, 'Oberschenkel'],
  'handwurzel-r': ['hand', undefined, 'Handwurzel'],
  'handbeuger-r': ['shoulder', undefined, 'Unterarm · Beuger'],
  'handstrecker-r': ['shoulder', undefined, 'Unterarm · Strecker und Daumenabspreizer'],
  'bizeps-r': ['shoulder', undefined, 'Bizeps'],
  'armplexus-r': ['shoulder', undefined, 'Armgeflecht'],
  // BodyParts3D leaves correspond to the same named side in the scan.
  'auge-r': ['brain', 238],
  'auge-l': ['brain', 237],
  FMA72705: ['brain', 66],
  FMA72706: ['brain', 65],
  FMA72713: ['brain', 72],
  FMA72714: ['brain', 71],
  FMA78454: ['brain', 91],
  FMA62033: ['brain', 143],
  FMA67943: ['brain', 147],
  FMA62004: ['brain', 149],
  FMA62045: ['brain', 232],
  FMA50875: ['brain', 234],
  FMA50878: ['brain', 233],
  FMA62382: ['brain', 236],
  FMA67936: ['brain', 235],
  FMA7333: ['thorax', 1],
  FMA7383: ['thorax', 12],
  FMA7337: ['thorax', 23],
  FMA7370: ['thorax', 28],
  FMA7371: ['thorax', 29],
  FMA3802: ['thorax', 3],
  FMA4685: ['thorax', 5],
  FMA4706: ['thorax', 7],
  FMA4720: ['thorax', 10],
  FMA10951: ['thorax', 13],
  azygos: ['thorax', 11],
  'knorpel-r': ['thorax', 19],
  'knorpel-l': ['thorax', 19],
  grosshirn: ['brain'],
  hirnstamm: ['brain'],
  zwischenhirn: ['brain'],
  kleinhirn: ['brain'],
  sehbahn: ['brain'],
  herz: ['thorax', 26],
  herzaufbau: ['thorax', 26],
  aorta: ['thorax', 2],
  lungenarterie: ['thorax', 9],
  lungenvene: ['thorax', 27],
  luftroehre: ['thorax', 30],
  atemweg: ['thorax', 30],
  bronchien: ['thorax', 32],
  speiseroehre: ['thorax', 14],
  'rippen-l': ['thorax', 18],
  'rippen-r': ['thorax', 18],
  leber: ['abdomen', 1],
  leberaufbau: ['abdomen', 1],
  milz: ['abdomen', 2],
  milzaufbau: ['abdomen', 2],
  pankreas: ['abdomen', 3],
  pankreasaufbau: ['abdomen', 3],
  galle: ['abdomen', 4],
  magen: ['abdomen', 5],
  duodenum: ['abdomen', 5],
  dickdarm: ['abdomen', 6],
  kolon: ['abdomen', 6],
  duenndarm: ['abdomen'],
  'niere-r': ['abdomen', 9],
  'niere-l': ['abdomen', 10],
  'nierenbau-r': ['abdomen', 9],
  'nierenbau-l': ['abdomen', 10],
  'harnleiter-r': ['abdomen', 13],
  'harnleiter-l': ['abdomen', 14],
  'becken-r': ['leg', 1],
  'femur-r': ['leg', 2],
  'knie-r': ['leg', 3],
  'schienbein-r': ['leg', 4],
  'wade-r': ['leg', 5],
  FMA24482: ['leg', 6],
  FMA24497: ['leg', 7],
  FMA24500: ['leg', 8],
  FMA24528: ['leg', 9],
  FMA24521: ['leg', 10],
  FMA24523: ['leg', 11],
  FMA24525: ['leg', 12],
  FMA24507: ['leg', 13],
  FMA24509: ['leg', 14],
  FMA24511: ['leg', 15],
  FMA24513: ['leg', 16],
  FMA24515: ['leg', 17],
  'band-r': ['leg', 129],
  FMA22342: ['leg', 143],
  FMA22322: ['leg', 145],
  'gesaess-r': ['leg', 146],
  FMA22330: ['leg', 147],
  FMA22332: ['leg', 148],
  'schneider-r': ['leg', 156],
  FMA38928: ['leg', 157],
  FMA38930: ['leg', 158],
  FMA38934: ['leg', 159],
  FMA38932: ['leg', 160],
  FMA22452: ['leg', 163],
  FMA22456: ['leg', 164],
  FMA22459: ['leg', 165],
  FMA43883: ['leg', 166],
  FMA45888: ['leg', 167],
  FMA45891: ['leg', 168],
  FMA22448: ['leg', 169],
  FMA22358: ['leg', 170],
  FMA45960: ['leg', 172],
  FMA45957: ['leg', 173],
  'scholle-r': ['leg', 174],
  'fussheber-r': ['leg', 176],
  FMA65018: ['leg', 177],
  FMA22554: ['leg', 178],
  FMA22552: ['leg', 179],
  FMA22548: ['leg', 181],
  FMA22546: ['leg', 182],
  FMA65016: ['leg', 183],
  FMA65014: ['leg', 184],
  FMA51142: ['leg', 185],
  FMA51144: ['leg', 186],
  'achilles-r': ['leg', 203],
  'femoralis-r': ['leg', 281],
  'saphenus-r': ['leg', 286],
  'ischias-r': ['leg', 289],
  'tibialis-r': ['leg', 290],
  'fibularisnerv-r': ['leg', 291],
  'fibularishaut-r': ['leg', 292],
  'fibularistief-r': ['leg', 293],
  'suralis-r': ['leg', 298],
  'kniearterie-r': ['leg', 322],
  'rosenvene-r': ['leg', 360],
  'kleinerosenvene-r': ['leg', 361],
  'knievene-r': ['leg', 369],
  'knie-l': ['knee', 98],
  'schienbein-l': ['knee', 96],
  'femur-l': ['knee', 95],
  'wade-l': ['knee', 97],
  FMA24435: ['hand', 3],
  FMA24437: ['hand', 4],
  FMA24439: ['hand', 5],
  FMA24441: ['hand', 6],
  FMA24443: ['hand', 7],
  FMA23725: ['hand', 8],
  FMA24446: ['hand', 9],
  FMA24448: ['hand', 10],
  FMA24464: ['hand', 11],
  FMA24466: ['hand', 12],
  FMA24468: ['hand', 13],
  FMA24470: ['hand', 14],
  FMA24472: ['hand', 15],
  'medianus-r': ['hand', 145],
  'speiche-r': ['shoulder', 97],
  'elle-r': ['shoulder', 98],
  'brust-r': ['shoulder', 34],
  'kleinbrust-r': ['shoulder', 33],
  'saege-r': ['shoulder', 38],
  'delta-r': ['shoulder', 31],
  FMA13414: ['shoulder', 28],
  FMA32544: ['shoulder', 26],
  FMA32547: ['shoulder', 27],
  FMA32553: ['shoulder', 29],
  FMA37686: ['shoulder', 40],
  FMA37684: ['shoulder', 41],
  FMA37699: ['shoulder', 42],
  FMA37697: ['shoulder', 43],
  FMA37695: ['shoulder', 44],
  'beuger-r': ['shoulder', 45],
  'speichenmuskel-r': ['shoulder', 114],
  FMA38460: ['shoulder', 119],
  FMA38617: ['shoulder', 120],
  FMA38619: ['shoulder', 121],
  FMA38463: ['shoulder', 122],
  FMA38638: ['shoulder', 123],
  FMA38640: ['shoulder', 124],
  FMA38479: ['shoulder', 125],
  FMA38482: ['shoulder', 126],
  FMA38498: ['shoulder', 127],
  FMA38495: ['shoulder', 128],
  FMA38501: ['shoulder', 131],
  FMA38525: ['shoulder', 132],
  FMA38504: ['shoulder', 133],
  FMA38519: ['shoulder', 135],
  FMA38522: ['shoulder', 136],
  'musculocutaneus-r': ['shoulder', 147],
  'radialis-r': ['shoulder', 148],
  'ulnaris-r': ['shoulder', 152],
  FMA22691: ['shoulder', 159],
  FMA22696: ['shoulder', 160],
  'radialarterie-r': ['shoulder', 165],
  'ulnararterie-r': ['shoulder', 167],
  'basilica-r': ['shoulder', 175],
  'cephalica-r': ['shoulder', 176],
  'ellenvene-r': ['shoulder', 178],
  'schulterblatt-r': ['shoulder', 1],
  'schluesselbein-r': ['shoulder', 2],
  'oberarm-r': ['shoulder', 3],
  blase: ['pelvis'],
  blasenaufbau: ['pelvis'],
  kreuzbein: ['pelvis'],
};
function match(id: string, system = ''): Target | undefined {
  if (Object.hasOwn(targets, id)) return targets[id];
  if (/^(lunge|lungensegmente)/.test(id)) return ['thorax'];
  if (/^(auge|sehbahn|schaedel|hirn)/.test(id)) return ['brain'];
  if (
    /^(fuss|mittelfuss|zehen|sohle|knienetz|quadrizeps|beinbeuger|adduktoren|hueftbeuger|abduktoren|fibularis|zwilling|tiefe-wade|strecker|femoral).*-r$/.test(
      id,
    )
  )
    return ['leg'];
  if (/^(knie|schienbein|femur|kniearterie|knienetz)/.test(id)) return ['knee'];
  if (
    /^(schulter|oberarm|schluesselbein|armplexus|manschette|bizeps|trizeps|delta|handbeuger|handstrecker)/.test(
      id,
    )
  )
    return ['shoulder'];
  if (/^(hand|mittelhand|finger)/.test(id)) return ['hand'];
  if (id.startsWith('becken')) return ['pelvis'];
  if (system === 'skelett') return ['skeleton'];
  return undefined;
}
export function relatedReference(id: string, system = '', compact = false, parent?: string) {
  const target = match(id) ?? (parent && match(parent)) ?? match(id, system);
  if (!target) return '';
  const [key, part, preset] = target;
  const anchor = link(key, part, preset, compact, preset);
  return compact ? anchor : '<div class="refs relatedViews">' + anchor + '</div>';
}
function normalized(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/([aou])e/g, '$1')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}
export function referenceResults(value: string, shown: string[]) {
  const query = normalized(value);
  if (query.length < 2) return { featured: '', related: '' };
  const words = query.split(/\s+/);
  const contains = (s: string) => {
    const a = normalized(s);
    return words.every((w) => (w.length === 1 ? a.split(' ').includes(w) : a.includes(w)));
  };
  const matches: string[] = [];
  const views: string[] = [];
  const linked = new Set(shown.map((id) => match(id)?.join('/')));
  for (const key of keys) {
    const [title, region, aliases] = studies[key];
    const { parts, views: presets } = STUDY_TERMS[key];
    if (query.length >= 3)
      for (const name of presets) {
        const text = normalized(name);
        if (text !== normalized(title) && (text === query || text.startsWith(query + ' ')))
          views.push(link(key, undefined, name, false, name));
      }
    const rows = parts
      .filter(
        ([id, name, latin]) =>
          !linked.has([key, id].join('/')) && (contains(name + ' ' + latin) || contains(name + ' ' + region)),
      )
      .sort((a, b) => Number(normalized(b[1]) === query) - Number(normalized(a[1]) === query));
    if (contains(title + ' ' + region)) {
      if (normalized(title) === query || region.toLowerCase() === query) views.push(link(key));
      else matches.push(link(key));
    } else if (rows.length) {
      const hits = rows.map(([id, name]) => link(key, id, name));
      matches.push(...hits.slice(0, 6));
      if (rows.length > 6)
        matches.push(
          '<details><summary>' +
            title +
            ' · ' +
            (rows.length - 6) +
            ' weitere</summary>' +
            hits.slice(6).join('') +
            '</details>',
        );
    } else if (contains(aliases) && !shown.length) matches.push(link(key));
  }
  const wrap = (links: string[]) => (links.length ? '<div class="refs">' + links.join('') + '</div>' : '');
  return { featured: wrap(views), related: wrap(matches) };
}
