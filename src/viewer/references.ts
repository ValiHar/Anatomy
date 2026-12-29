import { keys, studies, studyPath, type Key } from '../studies/catalog.ts';

declare const STUDY_TERMS: Record<Key, [number, string, string][]>;
const online = () => globalThis.location?.protocol !== 'file:';
function link(key: Key, id?: number, label?: string) {
  const [name, region] = studies[key];
  const title = name + ' · ' + region;
  const href = studyPath(key) + (id ? '&part=' + id : '');
  return (
    '<a data-reference href="' +
    (online() ? './' : 'https://valihar.github.io/Anatomy/') +
    'studies/' +
    href +
    '"><span>' +
    (label ?? title) +
    (label ? '<small>' + title + '</small>' : '') +
    '</span> ›</a>'
  );
}
function group(links: string) {
  return links
    ? '<div class="refs"><h3>Detailatlas' + (online() ? '' : ' · online') + '</h3>' + links + '</div>'
    : '';
}
export function introduction() {
  return group(keys.map((key) => link(key)).join(''));
}
export function relatedReference(id: string, system: string) {
  const key = /^(knie|schienbein|oberschenkel)/.test(id)
    ? 'knee'
    : /^(schulter|oberarm|schluesselbein|armplexus)/.test(id)
      ? 'shoulder'
      : /^(hand|mittelhand|finger)/.test(id)
        ? 'hand'
        : /^(blase|becken|kreuzbein)/.test(id)
          ? 'pelvis'
          : /^(leber|milz|pankreas|magen|niere|dickdarm|duenndarm|duodenum|kolon)/.test(id)
            ? 'abdomen'
            : system === 'skelett'
              ? 'skeleton'
              : null;
  return key ? group(link(key)) : '';
}
function normalized(s: string) {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/([aou])e/g, '$1');
}
export function referenceResults(value: string) {
  const query = normalized(value);
  if (query.length < 2) return '';
  const words = query.split(/\s+/);
  const contains = (s: string) => words.every((w) => normalized(s).includes(w));
  const matches: string[] = [];
  for (const key of keys) {
    const [title, region, aliases] = studies[key];
    if (contains(title + ' ' + region)) matches.push(link(key));
    else {
      const rows = STUDY_TERMS[key].filter(([, name, latin]) => contains(name + ' ' + latin));
      if (rows.length) {
        for (const [id, name] of rows.slice(0, 4)) matches.push(link(key, id, name));
        if (rows.length > 4) matches.push(link(key));
      } else if (contains(aliases)) matches.push(link(key));
    }
  }
  return group(matches.join(''));
}
export function openReference() {
  document.addEventListener('click', (e) => {
    const a = e.target instanceof Element ? e.target.closest('a[data-reference]') : null;
    if (!a) return;
    try {
      sessionStorage.setItem('atlasReturn', location.hash);
    } catch {
      /* No stored return link in private mode. */
    }
  });
  const entry = document.querySelector<HTMLAnchorElement>('#studies')!;
  if (!online()) {
    entry.href = 'https://valihar.github.io/Anatomy/studies/?view=knee';
    entry.title += ' · online';
    entry.querySelector('span')!.textContent += ' ↗';
  }
}
