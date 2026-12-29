import { compare, keys, studies, studyPath } from './catalog.ts';
import type { Piece, Preset, Study } from './model.ts';
import { createScene } from './scene.ts';
import { slices } from './scan.ts';
import { button, el, status, tooltip } from './ui.ts';

const params = new URLSearchParams(location.search);
const key = keys.find((k) => k === params.get('view')) ?? 'knee';
const nav = document.querySelector('nav')!;
for (const k of keys) {
  const a = document.createElement('a');
  a.href = studyPath(k);
  a.textContent = studies[k][0];
  a.append(document.createElement('small'));
  a.lastChild!.textContent = studies[k][1];
  if (k === key) a.setAttribute('aria-current', 'page');
  nav.append(a);
}
nav.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
try {
  el<HTMLAnchorElement>('back').hash = sessionStorage.getItem('atlasReturn') ?? '';
} catch {
  /* Storage is optional. */
}
const query = el<HTMLInputElement>('query');
const preset = el<HTMLSelectElement>('preset');
function drawer(open: boolean) {
  el('browser').classList.toggle('open', open);
  button('browse').setAttribute('aria-expanded', String(open));
  if (open && !matchMedia('(pointer:coarse)').matches) query.focus();
}
button('browse').onclick = () => drawer(true);
button('dismiss').onclick = () => drawer(false);
button('sources').onclick = () => el<HTMLDialogElement>('info').showModal();
function presets(s: Study) {
  const choices: Preset[] = [...(s.presets ?? [])];
  if (key === 'hand') choices.sort((a, b) => Number(b.name === 'Hohlhand') - Number(a.name === 'Hohlhand'));
  const ids = (groups: string[]) => s.parts.filter((p) => groups.includes(p.group)).map((p) => p.id);
  if (key === 'knee') {
    const joint = ['Knochen', 'Menisken', 'Knorpel', 'Bänder'];
    choices.push(
      { name: 'Kniegelenk', ids: ids(joint) },
      { name: 'Menisken und Bänder', ids: ids(joint.slice(1)) },
      { name: 'Muskeln und Sehnen', ids: ids(['Knochen', 'Muskeln', 'Sehnen']) },
      { name: 'Nerven und Gefäße', ids: ids(['Knochen', 'Nerven', 'Gefäße']) },
    );
  }
  if (!choices.some((p) => p.ids.length === s.parts.length))
    choices.push({ name: 'Alle Strukturen', ids: s.parts.map((p) => p.id) });
  for (const group of new Set(s.parts.map((p) => p.group))) {
    if (!choices.some((c) => c.name === group)) choices.push({ name: group, ids: ids([group]) });
  }
  for (const p of choices) preset.add(new Option(p.name));
  const custom = new Option('Eigene Auswahl');
  custom.disabled = true;
  preset.add(custom);
  return choices;
}
function normalize(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ß/g, 'ss');
}

async function start() {
  const response = await fetch(key + '/index.json');
  if (!response.ok) throw Error(key);
  const study: Study = await response.json();
  const { parts, scan } = study;
  document.title = study.title + ' · Detailatlas';
  document.querySelector('main')!.classList.toggle('compare', !!scan);
  for (const [id, value] of Object.entries({
    title: study.title,
    origin: study.source,
    license: study.license + ' ↗',
    infoTitle: study.title,
    description: study.description,
    credit: study.credit,
  })) {
    el(id).textContent = value;
  }
  el<HTMLAnchorElement>('source').href = study.url;
  for (const id of ['terms', 'license']) el<HTMLAnchorElement>(id).href = key + '/LICENSE.txt';
  const options = presets(study);
  const groups = new Map<string, Piece[]>();
  for (const p of parts) {
    if (!groups.has(p.group)) groups.set(p.group, []);
    groups.get(p.group)!.push(p);
  }
  const list = el('parts');
  let visible = new Set(options[0].ids),
    selected: Piece | undefined,
    isolated = false;
  let viewer: ReturnType<typeof createScene> | undefined;
  try {
    viewer = createScene(key, study, (item) => select(item, true));
  } catch (error) {
    console.warn(error);
    status('3D benötigt WebGL 2. Bitte Hardwarebeschleunigung aktivieren.');
  }
  const scanView = scan
    ? slices(
        key,
        scan,
        parts,
        (p) => select(p, false),
        (canvas, i, pixel) => viewer?.setSlice(canvas, i, pixel),
      )
    : undefined;

  function renderList() {
    const fragment = document.createDocumentFragment();
    const tokens = normalize(query.value.trim()).split(/\s+/);
    for (const [group, entries] of groups) {
      const filtered = entries.filter((p) => {
        const names = normalize([group, p.name, p.latin, p.sourceName].join(' '));
        return tokens.every((word) => names.includes(word));
      });
      if (!filtered.length) continue;
      const title = document.createElement('button');
      title.className = 'group';
      const shown = (p: Piece) => (isolated ? selected === p : visible.has(p.id));
      const active = entries.filter(shown).length;
      const hide = active === entries.length && !isolated;
      const showAll = hide && visible.size === active;
      title.textContent = group;
      title.title = showAll ? 'Alle Strukturen anzeigen' : 'Gruppe ' + (hide ? 'ausblenden' : 'einblenden');
      const count = document.createElement('span');
      count.textContent = showAll ? 'Alle anzeigen' : active + ' / ' + entries.length + (hide ? ' −' : ' +');
      title.append(count);
      title.onclick = () => {
        if (isolated) visible = new Set(entries.map((p) => p.id));
        else if (showAll) visible = new Set(parts.map((p) => p.id));
        else
          for (const p of entries)
            if (hide) visible.delete(p.id);
            else visible.add(p.id);
        preset.selectedIndex = options.length;
        reset();
      };
      fragment.append(title);
      for (const p of filtered) {
        const row = document.createElement('button'),
          dot = document.createElement('i'),
          label = document.createElement('span');
        dot.style.background = p.color;
        label.textContent = p.name;
        if (p.latin) {
          const small = document.createElement('small');
          small.lang = 'la';
          small.textContent = p.latin;
          label.append(small);
        }
        row.append(dot, label);
        row.dataset.id = String(p.id);
        row.dataset.shown = String(shown(p));
        if (p === selected) row.setAttribute('aria-current', 'true');
        row.onclick = () => {
          select(p, true);
          drawer(false);
        };
        fragment.append(row);
      }
    }
    if (!fragment.childElementCount) {
      const empty = document.createElement('p');
      empty.textContent = 'Kein Treffer in diesem Modell.';
      fragment.append(empty);
    }
    list.replaceChildren(fragment);
  }
  function update(refit: boolean) {
    const p = selected;
    const twin = p && compare(key, p.id);
    const link = el<HTMLAnchorElement>('compare');
    link.hidden = !twin;
    if (twin) {
      link.href = twin.href;
      link.textContent = twin.label + ' ›';
    }
    history.replaceState(null, '', studyPath(key) + (p ? '&part=' + p.id : '') + (isolated ? '&solo=1' : ''));
    el('name').textContent = p?.name ?? study.title;
    el('meta').textContent = p
      ? [p.group, p.latin].filter(Boolean).join(' · ')
      : scan
        ? 'Struktur in 3D oder im Schnitt wählen'
        : key === 'skeleton'
          ? 'CT-Rekonstruktion · Knochen einzeln in HD öffnen'
          : 'Ziehen zum Drehen · Struktur auswählen';
    el('summary').textContent =
      (isolated ? 1 : visible.size) + ' von ' + parts.length + ' Strukturen sichtbar';
    button('clear').hidden = button('isolate').hidden = !p;
    button('isolate').textContent = isolated ? 'Umgebung' : p?.detail ? 'Einzeln in HD' : 'Einzeln';
    button('plane').disabled = button('clip').disabled = isolated;
    viewer?.display(visible, p, isolated, refit);
    renderList();
    if (p && query.value && !list.querySelector('[aria-current]')) {
      query.value = '';
      renderList();
    }
    if (p) list.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  }
  function select(item?: Piece, jump = false, resetView = false) {
    tooltip();
    const fit = resetView || isolated || !!(item && !visible.has(item.id));
    if (!item) isolated = false;
    else if (!visible.has(item.id)) {
      visible.add(item.id);
      preset.selectedIndex = options.length;
    }
    selected = item;

    update(fit);
    scanView?.(item, jump);
  }
  function reset() {
    select(undefined, false, true);
  }
  preset.onchange = () => {
    visible = new Set(options[preset.selectedIndex].ids);
    query.value = '';
    reset();
    list.scrollTop = 0;
  };
  button('clear').onclick = () => select();
  button('isolate').onclick = () => {
    isolated = !isolated;
    update(true);
  };
  query.oninput = () => {
    renderList();
    list.scrollTop = 0;
  };
  query.onkeydown = (e) => {
    if (e.key === 'Enter') list.querySelector<HTMLButtonElement>('[data-id]')?.click();
  };
  document.addEventListener('keydown', (e) => {
    if (el<HTMLDialogElement>('info').open) return;
    if (e.key === 'Escape') {
      if (el('browser').classList.contains('open')) drawer(false);
      else if (query.value) {
        query.value = '';
        renderList();
      } else select();
    }
    if (e.key === '/' && document.activeElement !== query) {
      e.preventDefault();
      drawer(true);
    }
  });
  const initial = parts.find((p) => p.id === Number(params.get('part')));
  isolated = !!initial && params.get('solo') === '1';
  select(initial, true);
  await viewer?.load();
}
start().catch((error) => {
  console.error(error);
  status('Modell konnte nicht geladen werden. Bitte Seite neu laden.');
});
