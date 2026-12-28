import { vesselFiles } from '../../scripts/vessel-files.ts';
import { representations } from './representations.ts';
import { lookup } from './components.ts';
import { groups, layerOf, nameOf, sourceId, type Part } from './catalog.ts';
import { aliasOf, coverage, cranial, kind, numerals } from './identity.ts';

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
    .trim()
    .replace(/\bt(\d+)\b/g, 'th$1');
}
const prefixes: Record<string, string> = {
  a: 'artery',
  aa: 'artery',
  arteria: 'artery',
  arteriae: 'artery',
  v: 'vein',
  vv: 'vein',
  vena: 'vein',
  venae: 'vein',
  n: 'nerve',
  nn: 'nerve',
  nervus: 'nerve',
  nervi: 'nerve',
  m: 'muscle',
  mm: 'muscle',
  musculus: 'muscle',
  musculi: 'muscle',
};
const singular: Record<string, string> = {
  artery: 'arteria',
  vein: 'vena',
  nerve: 'nervus',
  muscle: 'musculus',
};
function parseName(raw: string) {
  const head = raw
    .trim()
    .match(/^(aa?|vv?|nn?|mm?|arteria[e]?|venae?|nervus|nervi|musculus|musculi)(?:\.\s*|\s+)/i);
  const type = head ? prefixes[head[1].toLowerCase()] : undefined;
  const plurals: Record<string, string> = {
    femorales: 'femoralis',
    renales: 'renalis',
    ulnares: 'ulnaris',
    radiales: 'radialis',
    mediani: 'medianus',
    optici: 'opticus',
    vagi: 'vagus',
    fibulares: 'fibularis',
    vertebrales: 'vertebralis',
    hepaticae: 'hepatica',
  };
  const term = normalize(head ? raw.trim().slice(head[0].length) : raw)
    .split(' ')
    .map((w) => (head && Object.hasOwn(plurals, w) ? plurals[w] : w))
    .join(' ');
  return { type, term, full: type ? singular[type] + ' ' + term : term };
}
const level = /^(?:c|th|l|s|co)\d+$/;
function index(p: Part) {
  const parent = p.parentId ? lookup[p.parentId] : undefined;
  const number = cranial(p);
  const latin = parseName(p.latin);
  const tissue = kind(p);
  const type = number || tissue === 'spinal_nerve' ? 'nerve' : tissue;
  const title = normalize(p.title),
    name = normalize(nameOf(p));
  const tokens = normalize([p.title, p.latin, latin.full, aliasOf(p)].join(' ')).split(' ');
  const context = normalize(
    [parent?.title, parent?.latin, groups[p.group][0], systemTerms[layerOf(p)]].join(' '),
  ).split(' ');
  const levels = p.sources.length === 1 ? tokens.filter((t) => level.test(t)) : [];
  return { p, parent, title, name, latin, number, type, tokens, context, levels };
}
export const indexRows = Object.values(lookup).map(index);
const sourceIndex = new Map(
  indexRows.filter((r) => r.p.sources.length === 1).map((r) => [sourceId(r.p.sources[0]).toLowerCase(), r]),
);
for (const row of indexRows) {
  if (row.p.sources.length !== 1 || groups[row.p.group][1] !== 'blut') continue;
  const source = String(row.p.sources[0]);
  for (const id of [representations[source], ...(vesselFiles[source] ?? [])])
    if (id) sourceIndex.set(id.toLowerCase(), row);
}
const topics = new Map(
  Object.entries(coverage).flatMap(([key, topic]) =>
    topic.terms.map((term) => [parseName(term).full, key] as const),
  ),
);
const sides: Record<string, number> = {
  rechts: -1,
  rechter: -1,
  rechte: -1,
  rechtes: -1,
  rechten: -1,
  r: -1,
  dexter: -1,
  dextra: -1,
  dextrum: -1,
  right: -1,
  links: 1,
  linke: 1,
  linken: 1,
  linker: 1,
  linkes: 1,
  l: 1,
  sinistra: 1,
  sinister: 1,
  sinistrum: 1,
  left: 1,
};
export interface Result {
  matches: Part[];
  related: Part[];
  info?: string;
}
export function findParts(query: string): Result {
  const raw = query.trim();
  const empty: Result = { matches: [], related: [] };
  if (!raw) return empty;
  const source = raw.replace(/^(fma|bp|fj)\s+/i, '$1').toLowerCase();
  const byID = sourceIndex.get(source);
  if (byID) return { matches: [byID.p], related: byID.parent ? [byID.parent] : [] };
  const numeral = raw.match(/^(?:hirnnerv(?:en)?|cn|nervus cranialis)\s*([ivx]+|\d+)\b/i);
  if (numeral && /^\d+$/.test(numeral[1]) && (!Number(numeral[1]) || Number(numeral[1]) > 12)) return empty;
  const number = numeral ? (numerals[Number(numeral[1]) - 1] ?? numeral[1].toUpperCase()) : undefined;
  const { term, type } = parseName(numeral ? raw.slice(numeral[0].length) : raw);
  const words = term.split(' ').filter(Boolean);
  const side = words.find((w, i) => Object.hasOwn(sides, w) && !(i === 0 && /^rr?\./i.test(raw)));
  const wanted = side ? sides[side] : undefined;
  const terms = words.filter((w) => w !== side);
  const key = terms.join(' ');
  const info = topics.get((type ? singular[type] + ' ' : '') + key) ?? topics.get(normalize(raw));
  if (info) return { ...empty, info };
  if (/^(?:fma|bp|fj)\s*\d|^[nv]-/i.test(raw)) return empty;
  if (!words.length && !number && !type) return empty;
  const levels = terms.filter((t) => level.test(t));
  const exact = normalize(raw);
  const ranked: { p: Part; score: number }[] = [];
  const related: Part[] = [];
  for (const row of indexRows) {
    const { p } = row;
    if (wanted !== undefined && p.side !== wanted && !(p.side === 0 && row.tokens.includes(side!))) continue;
    if (number && row.number !== number) continue;
    if (type && type !== row.type) continue;
    const exactName = exact === row.name || exact === row.title || exact === normalize(p.latin);
    if (!exactName && !levels.every((t) => row.levels.includes(t))) continue;
    const matches = (tokens: string[], word: string) =>
      tokens.some(
        (t) =>
          t === word || (!level.test(word) && word.length > 2 && !/^\d+$/.test(word) && t.includes(word)),
      );
    const own = terms.every((w) => matches(row.tokens, w));
    const qualified =
      !type &&
      !levels.length &&
      row.parent &&
      terms.some((w) => matches(row.tokens, w)) &&
      terms.every((w) => matches(row.tokens, w) || matches(normalize(row.parent!.title).split(' '), w));
    if (!own && qualified) {
      ranked.push({ p, score: 8 });
      continue;
    }
    if (!own && !exactName) {
      if (
        !type &&
        !number &&
        !levels.length &&
        terms.every((w) => matches(row.tokens, w) || matches(row.context, w))
      )
        related.push(p);
      continue;
    }
    const score = exactName
      ? 12
      : row.latin.term === key ||
          row.title === key ||
          (row.number === 'II' && key === 'sehnerv') ||
          (type === 'vein' && /^hepaticae?$/.test(key) && p.id.startsWith('lebervene'))
        ? 11
        : terms.every((w) => row.tokens.includes(w))
          ? 9
          : row.title.startsWith(key)
            ? 7
            : 6;
    ranked.push({ p, score });
  }
  ranked.sort((a, b) => b.score - a.score);
  const first = ranked[0]?.score ?? 0;
  const matches: Part[] = [];
  for (const { p, score } of ranked) {
    if (
      (first >= 11 && score < 11) ||
      (levels.length === 1 && p.parentId === 'scheiben' && terms.length === 1)
    )
      related.push(p);
    else matches.push(p);
  }
  // Prefer the actual component over an identically named collection.
  const primary = matches.filter((p) => {
    if (
      p.sources.length > 1 &&
      matches.some(
        (q) => q.parentId === p.id && q.side === p.side && (q.title === p.title || q.latin === p.latin),
      )
    ) {
      related.push(p);
      return false;
    }
    return true;
  });
  return { matches: primary, related };
}
export function search(query: string) {
  const { matches, related } = findParts(query);
  return [...matches, ...related];
}
