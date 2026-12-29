import { organs, organOf, linkedOrgans, organPieces, organReview } from '../model/organs.ts';
import { hraSources } from '../model/hraSources.ts';
import { views, groups, nameOf, sourceId, type Group, type Part } from '../model/catalog.ts';
import { components, lookup, leaves, interiors } from '../model/components.ts';
import { representations } from '../model/representations.ts';
import { vesselFiles } from '../../scripts/vessel-files.ts';
import { materials } from '../model/materials.ts';
import { role, coverage, heartNote, schematicNote, opticNote, portalNote } from '../model/identity.ts';
import { spinalNote } from '../model/notes.ts';
import { regional } from '../model/study.ts';
import type { Result } from '../model/search.ts';
import { introduction, relatedReference } from './references.ts';
import { icon } from './ui.ts';
const dot = (p: Part) =>
  '<i class="swatch" style="background:#' + materials[p.finish].toString(16).padStart(6, '0') + '"></i>';
export function rows(list: Part[], context = false) {
  return (
    list
      .map(
        (p) =>
          `<div class="part-row"><button data-part="${p.id}">${dot(p)}<span>${nameOf(p)}<small>${context && p.parentId ? lookup[p.parentId].title + ' · ' : ''}${p.latin}</small></span>${components[p.id] ? '<em>' + components[p.id].length + ' Teile</em>' : ''}</button>${relatedReference(p.id, '', true)}</div>`,
      )
      .join('') || '<p class="small">Keine Treffer. Versuche es mit „Herz“ oder „Femur“.</p>'
  );
}
function childrenOf(id: string) {
  const list = components[id];
  if (id !== 'hirnstamm') return rows(list);
  return (
    rows(list.filter((p) => p.id !== 'FMA62394')) +
    '<div class="nested"><small>Teil des Mittelhirns</small>' +
    rows([lookup.FMA62394]) +
    '</div>'
  );
}
export function searchResults({ matches, related, info }: Result, references = '', featured = false) {
  if (info) {
    const topic = coverage[info];
    return `<div class="topic"><h3>${topic.name}</h3><strong>${topic.teaching ? 'Lernansicht' : 'Nicht separat dargestellt im Körpermodell'}</strong><p>${topic.text}</p><button class="main" data-topic="${info}" data-route="${topic.route}">Ansicht öffnen</button></div>${references}`;
  }
  const exact =
    matches.length || (!related.length && !references && !featured)
      ? `<div data-primary>${matches.some((p) => p.id === 'herz' || p.parentId === 'herz') ? '<p class="small">' + heartNote + '</p>' : ''}${rows(matches, true)}</div>`
      : '';
  return (
    exact +
    references +
    (related.length
      ? `<section class="related"><h3>Verwandte Strukturen · ${related.length}</h3>${rows(related, true)}</section>`
      : '')
  );
}
export function organGallery(priority: string[] = []) {
  return (
    '<p class="small">Wähle ein Organ und lege seine Schichten frei. Alle Ansichten sind eigenständige 3D-Modelle aus dem Human Reference Atlas.</p><div class="organ-grid">' +
    Object.values(organs)
      .sort((a, b) => Number(priority.includes(b.model.id)) - Number(priority.includes(a.model.id)))
      .map(
        ({ model: p, views }) =>
          `<button data-study="${p.id}"><canvas aria-hidden="true" width="160" height="160" data-preview="${p.id}"></canvas><span>${nameOf(p)}</span><small>${p.sources.length} Teile · ${views.length} Ansichten</small></button>`,
      )
      .join('') +
    '</div>'
  );
}
function studyLinks(root: string) {
  const org = organs[root];
  if (org) {
    const original = lookup[org.body[0]];
    return (
      '<div class="studyLinks"><button data-visit="' +
      original.group +
      '/' +
      original.id +
      '">' +
      icon('cube', 17) +
      'Im Körpermodell · ' +
      nameOf(original) +
      '</button></div>'
    );
  }
  const studies = linkedOrgans[root];
  return studies
    ? '<div class="studyLinks">' +
        studies
          .map(
            (id) =>
              '<button data-visit="organe/' +
              id +
              '">' +
              icon('layers', 17) +
              '<span>' +
              nameOf(lookup[id]) +
              '<small>' +
              components[id].length +
              ' Teile erkunden</small></span>›</button>',
          )
          .join('') +
        '</div>'
    : '';
}
export function menu(assembly = '', active = '') {
  return `<div class="search">${icon('search', 18)}<input type="search" autocapitalize="off" autocomplete="off" id="partSearch" placeholder="Deutsch, Latein oder Modell-ID" aria-label="Strukturen durchsuchen"></div>
  <div id="results" hidden></div>
  <div id="catalogTabs">
   ${active ? '<button data-catalog="active">Teile</button>' : ''}
   <button data-catalog="body">Körper</button>
   <button data-catalog="organs">Aufbau</button>
   <button data-catalog="scans">MRT &amp; CT</button>
  </div>
  <div id="catalogContent" hidden></div>
  <div id="groups">
  ${components[assembly] ? `<div class="section"><h3>${nameOf(lookup[assembly])} · ${components[assembly].length} Teile</h3></div><div class="components">${assembly === 'herz' ? '<p class="small">' + heartNote + '</p>' : ''}${childrenOf(assembly)}</div>` : ''}
  <div class="section"><h3>Gliedmaßen und weibliche Anatomie</h3></div>${introduction(false)}
  <div class="section"><h3>Direkt ins Detail</h3></div>
  <div class="shortcuts">${['schaedel', 'herz', 'grosshirn', 'gesicht', 'hals', 'handwurzel-r'].map((id) => `<button data-zoom="${id}">${lookup[id].title} <small>${components[id].length}</small></button>`).join('')}</div>
  ${(['skelett', 'muskeln', 'organe', 'nerven', 'blut'] as const)
    .map(
      (section) =>
        '<div class="section"><h3>' +
        views[section] +
        '</h3></div>' +
        (Object.keys(groups) as Group[])
          .filter((key) => groups[key][1] === section)
          .map((key) => {
            const list = regional(key);
            return `<div class="group-row"><details id="group-${key}"><summary>${icon('down', 16)}${groups[key][0]}<small>${list.length}</small></summary><div class="parts">${key === 'kreislauf' ? '<p class="small">' + heartNote + '</p>' : ''}${rows(list)}</div></details><button data-show="${key}" aria-label="${groups[key][0]} ansehen">Ansehen</button></div>`;
          })
          .join(''),
    )
    .join('')}</div>`;
}
const book = 'https://openstax.org/books/anatomy-and-physiology-2e';
function link(href: string, name: string) {
  return `<a href="${href}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
}
export function details(p: Part, alone: boolean, canHide: boolean, back = 'allen Strukturen') {
  const [name, system, sourceChapter] = groups[p.group];
  const schematic = p.sources.some((id) => /^[NV]-/.test(String(id)));
  const organ = organOf(p);
  const source = organ
    ? 'Human Reference Atlas'
    : schematic
      ? 'Atlas'
      : 'BodyParts3D ' + (system === 'blut' ? '4.0' : '3.0');
  const chapter = p.id === 'milz' ? 21 : sourceChapter;
  const container = p.parentId ? lookup[p.parentId] : undefined;
  const children = components[p.id];
  const root = p.parentId ?? p.id;
  const chapters: Partial<Record<Group, string>> = {
    gehirn: '13-2-the-central-nervous-system',
    atemwege: '22-2-the-lungs',
    arm: '8-2-bones-of-the-upper-limb',
    bein: '8-4-bones-of-the-lower-limb',
    armmuskeln: '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs',
    beinmuskeln: '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs',
  };
  function chapterPath() {
    if (root === 'herz') return '19-1-heart-anatomy';
    if (system === 'blut' || p.group === 'kreislauf') return '20-5-circulatory-pathways';
    if (system === 'nerven') return '13-4-the-peripheral-nervous-system';
    if (root === 'schaedel' || root === 'kiefer') return '7-2-the-skull';
    if (p.group === 'rumpf')
      return /^(brustbein|knorpel|rippen)/.test(root) ? '7-4-the-thoracic-cage' : '7-3-the-vertebral-column';
    if (/^(lineaalba|seitlich|bauch|zwischenrippen)/.test(root))
      return '11-4-axial-muscles-of-the-abdominal-wall-and-thorax';
    return chapters[p.group] ?? chapter + '-chapter-review';
  }
  const section = chapterPath();
  const reference = organ
    ? [...new Set(p.sources.map((key) => organPieces[key].source))]
        .map((k) => {
          const f = hraSources[k];
          return link(f.doi, f.authors + ' · ' + k + ' ' + f.version);
        })
        .join('<br>')
    : '';
  const ids = organ
    ? p.sources.map((key) => key + ' · ' + organPieces[key].nodes.join(', ')).join('<br>')
    : p.sources
        .map((id) =>
          [...new Set([sourceId(id), representations[id], ...(vesselFiles[id] ?? [])].filter(Boolean))].join(
            ' · ',
          ),
        )
        .join('<br>');
  const reading = organ
    ? link('https://www.ncbi.nlm.nih.gov/books/' + organ.reading + '/', 'NCBI Bookshelf')
    : root === 'sehbahn'
      ? link('https://www.ncbi.nlm.nih.gov/sites/books/NBK553189/', 'Sehbahn · NCBI')
      : p.group === 'spinal'
        ? link('https://www.ncbi.nlm.nih.gov/books/NBK542218/', 'Spinalnerven · NCBI')
        : p.id === 'FMA78454'
          ? link('https://www.ncbi.nlm.nih.gov/books/NBK11083/', 'Ventrikel · NCBI')
          : link(
              book + '/pages/' + section,
              'OpenStax · ' +
                section
                  .split('-')
                  .slice(0, 2)
                  .filter((t) => /^\d+$/.test(t))
                  .join('.'),
            );
  const portion =
    root === 'herz'
      ? heartNote
      : root === 'sehbahn' && p.id !== 'FMA62045'
        ? opticNote
        : p.group === 'spinal'
          ? spinalNote
          : ['pfortader', 'milzvene', 'gekroesevene', 'gekroeseunten'].includes(root) ||
              root.startsWith('lebervene')
            ? portalNote
            : '';

  const action = alone
    ? 'Zurück zu ' + back
    : children
      ? children.length + ' Teile erkunden'
      : 'Einzeln ansehen';
  return `<div class="latin">${dot(p)}${p.latin}</div>
    <p class="context">${role(p)} · ${container ? nameOf(container) : name}${!alone ? ' · Im Vordergrund hervorgehoben' : ''}</p>
    <p>${p.text || 'Keine geprüfte Einzelbeschreibung vorhanden.'}</p>
    ${organReview[p.id] ? '<p class="small"><strong>Quellenhinweis</strong> · ' + organReview[p.id] + '</p>' : ''}
    ${!organ ? studyLinks(root) : ''}
    ${relatedReference(p.id, system, false, root)}
    ${schematic ? '<p class="small">' + schematicNote + '</p>' : ''}
    ${portion ? '<p class="small">' + portion + '</p>' : ''}
    ${!organ && container && container.text && container.text !== p.text ? '<h3>Zur Gruppe · ' + nameOf(container) + '</h3><p class="small">' + container.text + '</p>' : ''}
    ${root === 'herz' ? '<p class="small">Blutweg · schematisch · Rechter Vorhof → Trikuspidalklappe → rechte Kammer → Pulmonalklappe → Lungenstamm. Linker Vorhof → Mitralklappe → linke Kammer → Aortenklappe → Aorta. Die Gefäße enden hier am Bildausschnitt. Nur die beiden Segelklappen haben Sehnenfäden.</p>' : ''}
    <div class="actions">
      <button id="solo" class="main">${icon(alone ? 'arrow' : 'cube', 17)}${action}</button>
      ${interiors[p.id] ? '<button id="openInside">Innenansicht öffnen</button>' : ''}
      ${canHide ? '<button id="hidePart">Ausblenden</button>' : ''}
      <button id="all">${icon('list', 16)}Alle Strukturen</button>
    </div>
    <div class="quick">
      ${p.id === 'schaedel' ? '<button data-visit="kopf/kiefer">Unterkiefer ansehen</button>' : ''}
      ${root === 'sehbahn' ? '<button data-visit="hirnnerven">Alle Hirnnerven</button>' : ''}
      <button id="region">${name} ansehen</button>
      ${p.group === 'atemwege' ? '<button id="motion">' + icon('play', 15) + 'Atmung beobachten</button>' : ''}
    </div>
    ${organ ? studyLinks(root) + '<p class="small">Eigenständiges Referenzmodell · ' + reference + ' · ' + link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') + '</p>' : ''}
    ${children ? `<h3>${children.length} Einzelteile</h3><div class="components">${childrenOf(p.id)}</div>` : ''}
    <p class="small">Zum Nachlesen · ${reading}</p>
    <details class="ids"><summary>${icon('down', 16)}${source} · Modell-IDs</summary><p class="small">${ids}</p></details>`;
}

export const about = `<p>Die Übersicht zeigt den ganzen Körper mit allen modellierten Muskeln, Knochen, Organen, Nerven und Gefäßen. Über das Schichtensymbol öffnest du die Schnittansicht. Sie blendet gezielt Schichten aus, ohne eine Schnittebene zu berechnen. Sie legt Herz, Lunge und die Knochen der linken Körperhälfte frei. Rechts und links gelten aus Sicht des dargestellten Menschen.</p>
<h3>Organaufbau</h3>
<p>Öffne unter „Organe“ die Nahansichten. Wähle eine Schicht, um verdeckte Strukturen freizulegen. Unter „Schnitt“ siehst du angeschnittene Hüllen von Herz, Niere und Auge. Ausgewählte innere Teile bleiben vollständig. Über „Teile“ erreichst du auch ausgeblendete Strukturen. Die Zahl vor dem Schrägstrich zeigt, wie viele gerade eingeblendet sind. Farben dienen der Unterscheidung.</p>
<p>Die ${Object.keys(organs).length} Nahansichten mit ${Object.keys(organPieces).length} Teilmodellen stammen aus dem Human Reference Atlas. Sie zeigen eine eigene Anatomie, die vom Körpermodell abweichen kann. „Umriss“ legt ausgeblendete Hüllen zur Orientierung hinter die sichtbaren Teile.</p>
<h3>Nerven und Kreislauf</h3>
<p>Unter „Nerven“ zeigt „Zentral“ Gehirn, Sehbahn und Rückenmark. Das Verzeichnis „Hirnnerven“ enthält alle zwölf Paare, auch den zum ZNS gehörenden Sehnerv II. „Peripher“ zeigt die übrigen Hirnnerven, die 31 Spinalnervenpaare und ausgewählte Äste. Rückenmark und Nervenverläufe sind schematisch.</p>
<p>Unter „Kreislauf“ kannst du Arterien und Venen getrennt betrachten. Rot steht für sauerstoffreiches, Blau für sauerstoffarmes Blut. Arterien führen vom Herzen weg, Venen zum Herzen hin. Deshalb sind die Lungenarterien blau und die Lungenvenen rot. Am Herzen sind die Herzkranzarterien farblich hervorgehoben.</p>
<p>Das zuschaltbare Skelett dient in beiden Ansichten der Orientierung. Es liegt immer hinter den farbigen Strukturen. Beim Trennen blendet es sich aus.</p>
<h3>Schnittbilder und Gewebe · online</h3>
<p>Unter „Strukturen“ findest du MRT-Aufnahmen von Gehirn, Knie und Prostata sowie CT-Aufnahmen von Brustkorb und Bauchraum. Wähle eine Struktur im Schnittbild oder im 3D-Modell. Mit dem Explosionsregler ziehst du die Teile auseinander. Bei 0 % liegt die Schnittebene wieder im Modell.</p>
<p class="small">Unter „Modelldaten“ findest du die jeweilige Quelle und Lizenz. Die Originaltexturen von Hand, Arm und Bein stammen von AnatomyTOOL. Unter „Beschriftungen und Texturen“ kannst du die Texturen ausschalten. Die übrigen Oberflächenmuster veranschaulichen Gewebe. Sie sind keine histologischen Befunde.</p>
<h3>Modell bedienen</h3>
<p>Ziehe zum Drehen, halte die Umschalttaste zum Verschieben. Zoome mit dem Mausrad oder zwei Fingern. Wähle eine Beschriftung oder eine Struktur direkt im Modell aus.</p>
<p>Mit dem Regler trennst du die Strukturen. In der Ansicht „Atmung“ durchläufst du damit einen schematischen Atemzyklus. Von 0 bis 50 % senkt sich das Zwerchfell. Die Lunge dehnt sich passiv aus. Die Rippen heben sich dabei nach außen, sind hier aber ausgeblendet. Bis 100 % folgt die überwiegend passive Ausatmung. Die Prozentzahl zeigt den Zyklusfortschritt, keine Zeit- oder Volumenmessung. ${link(book + '/pages/22-3-the-process-of-breathing', 'OpenStax 22.3')}</p>
<h3>Beschriftungen</h3>
<p>Beim Heranzoomen erscheinen die Namen der sichtbaren Einzelteile. Fahre mit der Maus über eine Stelle, um auch Teile ohne eigene Linie zu erkennen. R steht für rechts und L für links.</p>
<p>Über den Pfeil am Etikettensymbol kannst du „Einzelteile“ schon in der Gesamtansicht zeigen. „Kompakt“ reduziert die Zahl der Linien. Im selben Menü schaltest du die lateinischen Namen ein und aus.</p>
<p class="small">/ Suche · L Beschriftungen · 1–7 Blickwinkel · Pfeiltasten drehen · + und − zoomen · Leertaste Wiedergabe · Esc zurück · R zurücksetzen</p>
<h3>Einzelteile erkunden</h3>
<p>Wähle „Teile erkunden“, um eine Gruppe zu öffnen. Der Regler trennt jetzt ihre Einzelteile. Das Farbsymbol hebt Grenzen hervor. Bei Herz, Schädel und Großhirn legt die Innenansicht verdeckte Strukturen frei.</p>
<h3>Umfang und Grenzen</h3>
<p>Der Körperatlas enthält ${leaves.length} einzeln aufrufbare Teilmodelle einschließlich der Organansichten. Die verknüpften Modelle und Schnittbilder zeigen weitere auswählbare Strukturen in ihrer jeweiligen Referenz. Das Körpermodell basiert auf der erwachsenen männlichen ${link('https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html', 'BodyParts3D-Referenz')}.  ${Object.keys(components).length} Gruppen lassen sich zerlegen. Die Online-Nahansichten laden feinere Oberflächen nach (HD). Die Offline-Kopie enthält alle Teile in Grundauflösung.</p>
<p>Das Skelett enthält 21 Schädelknochen und den Unterkiefer als 22. Knochen. Die Zahnreihen zeigen 28 bleibende Zähne ohne Weisheitszähne. Zahnzahl und Anatomie können variieren. Die Muskelschicht umfasst auch Sehnen und Faszien. Sehnenplatten sind lückenhaft. Organe zeigen eine Auswahl. Die Vorhöfe, Kammern und vier Herzklappen sind im Herzaufbau einzeln wählbar. Nervenwurzeln und Äste sind teilweise zusammengefasst.</p>
<p>Die Auswahl ist unvollständig. Kleine Äste und Kapillarnetze fehlen. Die Gefäße zeigen keinen Blutfluss. Einige Kopf- und Halsgefäße, Farben, Explosionsabstände und Atmung sind schematisch. Bei der Auswahl erscheinen auch verdeckte Strukturen im Vordergrund. Das Modell dient der Anschauung und eignet sich nicht für medizinische Entscheidungen.</p>
<h3>Quellen</h3>
<p class="small">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. ${link('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/', 'Datensatz 3.0')} · ${link('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html', 'Datensatz 4.0')} · ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Auswahl, Ausrichtung, Gruppierung, Vereinfachung, Farbgebung, Verschattung und Bewegung für diesen Atlas. Die Verläufe mit N- und V-Kennung wurden für das Modell gezeichnet.</p>
<p class="small">${link('https://humanatlas.io/3d-reference-library', 'Human Reference Atlas · HuBMAP')} · 3D Reference Object Library von Kristen Browne und Heidi Schlehlein. Visible Human Project der National Library of Medicine, Dickdarm mit Daten von Arie Kaufman (Stony Brook University). ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Auswahl, Gruppierung, Vereinfachung, Farbgebung, Schattierung und Beschriftung für diesen Atlas. Die Einzelkarten verlinken die jeweiligen Datensätze.</p>
<p class="small">Begriffe · ${link('https://ifaa.net/committees/anatomical-terminology-fipat/', 'IFAA / FIPAT')} · Fachlicher Überblick · ${link(book + '/pages/1-introduction', 'OpenStax, Anatomy and Physiology 2e')}</p>
<p class="small">Viewer auf Basis von ${link('https://github.com/ValiHar/BMW-B48', 'BMW B48')} · ${link('https://github.com/ValiHar/Anatomy', 'Quellcode und Lizenzen')}</p>`;
