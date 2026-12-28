import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { findParts } from '../src/model/search.ts';
import { coverage, kind, numerals, cranial, heartNote } from '../src/model/identity.ts';
import { components, lookup } from '../src/model/components.ts';
import { parse, includesPart } from '../src/viewer/navigation.ts';
import { regional } from '../src/model/study.ts';
import { details, menu, searchResults } from '../src/viewer/panels.ts';
const input = JSON.parse(readFileSync('tests/accuracy.json', 'utf8'));
const baseline = JSON.parse(readFileSync('docs/accuracy/before/search-online.json', 'utf8'));
// Semantic targets are independent of ranking, text and generated search tokens.
const expected: Record<string, string> = {
  I: 'olfactorius-r olfactorius-l',
  II: 'FMA50875 FMA50878',
  X: 'vagus-r vagus-l',
  C8: 'N-C8-r N-C8-l',
  Th1: 'FMA9165 N-Th1-r N-Th1-l',
  'Cauda equina': '@cauda',
  'Conus medullaris': '@conus',
  'Arteria femoralis': 'femoralarterie-r femoralarterie-l',
  'Vena femoralis': 'FMA21188 FMA21189',
  'Nervus femoralis': 'femoralis-r femoralis-l',
  'Arteria renalis': 'FMA14752 FMA14753',
  'Vena renalis': 'FMA14335 FMA14336',
  'Nervus ulnaris': 'ulnaris-r ulnaris-l',
  'Nervus medianus': 'medianus-r medianus-l',
  'Vena mesenterica superior': 'gekroesevene',
  'Vena mesenterica inferior': 'gekroeseunten',
  'Venae hepaticae': 'lebervene-r lebervene-l lebervenemitte',
  'Arteria profunda femoris': '@profunda',
  'Arteria fibularis': '@fibular',
  'Vena portae hepatis': 'pfortader',
  'Circulus arteriosus cerebri': '@willis',
  'Valva aortae': 'HRA-aortenklappe',
};
const rows = [];
for (const { query, expected: e, observed_count } of input.cases) {
  const result = findParts(query),
    { info, matches, related } = result;
  const primary = matches.map((p) => p.id),
    target = expected[e.concept];
  assert(target, query);
  assert.equal(baseline[query].parts.length, observed_count, query);
  assert.equal(info ? '@' + info : primary.join(' '), target, query);
  if (info) {
    assert(e.mode === 'teach' || e.mode === 'coverage');
    assert.equal(primary.length, 0);
    assert(searchResults(result).includes(info === 'willis' ? 'Lernansicht' : 'Nicht separat dargestellt'));
  } else {
    for (const p of matches) {
      if (e.mode !== 'level') assert.equal(kind(p), e.primary_type, query);
      if (e.laterality === 'unpaired') assert.equal(p.side, 0);
    }
    if (e.laterality === 'both')
      assert.deepEqual(
        matches.map((p) => p.side),
        [-1, 1],
      );
    assert(!related.some((p) => primary.includes(p.id)));
  }
  rows.push({
    query,
    concept: e.concept,
    baselineCount: observed_count,
    matches: primary,
    info,
    related: related.map((p) => p.id),
    passed: true,
  });
}
for (const [id, topic] of Object.entries(coverage)) {
  const target = parse(topic.route);
  assert.notEqual(target.route, 'uebersicht', id);
  assert(!topic.route.includes('/') || target.alone, id);
  for (const q of topic.terms) assert.equal(findParts(q).info, id, q);
}
for (const [q, expect] of Object.entries({
  'Atrium dextrum': 'HRA-vorhof-r',
  'linker Vorhof': 'HRA-vorhof-l',
  'rechte Herzkammer': 'HRA-kammer-r',
  'Ventriculus sinister': 'HRA-kammer-l',
  'Valva aortae': 'HRA-aortenklappe',
  'Nierenmark links': 'HRA-mark-l',
  'Gelber Fleck rechts': 'HRA-makula-r',
  'Auge links': 'auge-l',
  Netzhaut: 'HRA-netzhaut-r HRA-netzhaut-l',
  'Aa. renales': 'FMA14752 FMA14753',
  'Vv. renales': 'FMA14335 FMA14336',
  'Nn. mediani': 'medianus-r medianus-l',
  'M. rectus abdominis': 'bauch-r bauch-l',
  'Musculus rectus abdominis': 'bauch-r bauch-l',
  'Mm. rectus abdominis': 'bauch-r bauch-l',
  'Arteria femoralis sinistra': 'femoralarterie-l',
  'V. femoralis rechts': 'FMA21188',
  'A. renalis rechts': 'FMA14752',
  'Vena brachiocephalica sinistra': 'FMA4761',
  'N. opticus dexter': 'FMA50875',
  T1: expected.Th1,
  FMA9352nsn: 'FMA9352nsn',
  FMA9352: '',
  FJ1725: 'vertebralis-r',
  FJ1725M: 'vertebralis-l',
  BP8812: 'vertebralis-l',
  'V-wirbelarterie-r': 'wirbelarterie-r',
  'N-C8-r': 'N-C8-r',
  'Hirnnerv XIII': '',
  C80: '',
}))
  assert.equal(
    findParts(q)
      .matches.map((p) => p.id)
      .join(' '),
    expect,
    q,
  );
for (const n of numerals) {
  const pair = findParts('Hirnnerv ' + n).matches;
  assert.deepEqual(
    pair.map((p) => p.side),
    [-1, 1],
  );
  assert(pair.every((p) => cranial(p) === n && includesPart('hirnnerven', p)));
}
assert.equal(regional('hirnnerven').length, 24);
assert.equal(new Set(regional('hirnnerven')).size, 24);
for (const [id, term] of Object.entries({
  FMA78454: 'Liquor',
  FMA14752: 'Bauchaorta',
  FMA4761: 'Schlüsselbeinvene',
  FMA62394: 'Mittelhirn',
  'N-C8-r': 'siebten Halswirbel',
}))
  assert(lookup[id].text.includes(term));
for (const [id, children] of Object.entries(components)) {
  for (const p of children) {
    const card = details(p, false, true);
    if (!p.text) assert(card.includes('Keine geprüfte Einzelbeschreibung') && card.includes('Zur Gruppe'));
    assert.notEqual(p.text, lookup[id].text, p.id);
  }
}
assert(menu('herz').includes(heartNote));
assert(searchResults(findParts('Aortenklappe')).includes('HRA-aortenklappe'));
assert(details(lookup['HRA-aortenklappe'], false, true).includes('Human Reference Atlas'));
assert(findParts('FMA7236').info === 'aorticSource');
const json = JSON.stringify(rows, null, 2) + '\n';
if (process.argv.includes('--record')) writeFileSync('docs/accuracy/search.json', json);
else assert.equal(readFileSync('docs/accuracy/search.json', 'utf8'), json);
console.log(rows.length + ' semantic search cases plus ID, side, pair, topic, card and alias tests passed');
