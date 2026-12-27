import { views, groups, parts, nameOf, sourceId, type Group, type Part } from '../model/catalog.ts';
import { components, lookup, leaves, interiors } from '../model/components.ts';
import { materials } from '../model/materials.ts';
import { icon } from './ui.ts';
const dot = (p: Part) =>
  '<i class="swatch" style="background:#' + materials[p.finish].toString(16).padStart(6, '0') + '"></i>';
export function rows(list: Part[], context = false) {
  return (
    list
      .map(
        (p) =>
          `<div class="part-row"><button data-part="${p.id}">${dot(p)}<span>${nameOf(p)}<small>${context && p.parentId ? lookup[p.parentId].title + ' · ' : ''}${p.latin}</small></span>${components[p.id] ? '<em>' + components[p.id].length + ' Teile</em>' : ''}</button></div>`,
      )
      .join('') || '<p class="small">Keine Treffer. Versuche es mit „Herz“ oder „Femur“.</p>'
  );
}
export function menu(assembly = '') {
  return `<div class="search">${icon('search', 18)}<input type="search" autocapitalize="off" autocomplete="off" id="partSearch" placeholder="Deutsch, Latein oder FMA-Nummer" aria-label="Strukturen durchsuchen"></div>
  <div id="results" hidden></div>
  <div id="groups">
  ${components[assembly] ? `<div class="section"><h3>${nameOf(lookup[assembly])} · ${components[assembly].length} Teile</h3></div><div class="components">${rows(components[assembly])}</div>` : ''}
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
            const list = parts.filter((p) => p.group === key);
            return `<div class="group-row"><details id="group-${key}"><summary>${icon('down', 16)}${groups[key][0]}<small>${list.length}</small></summary><div class="parts">${rows(list)}</div></details><button data-show="${key}" aria-label="${groups[key][0]} ansehen">Ansehen</button></div>`;
          })
          .join(''),
    )
    .join('')}</div>`;
}
const book = 'https://openstax.org/books/anatomy-and-physiology-2e';
function link(href: string, name: string) {
  return `<a href="${href}" target="_blank" rel="noopener noreferrer">${name} ↗</a>`;
}
export function details(p: Part, alone: boolean, canHide: boolean) {
  const [name, system, sourceChapter] = groups[p.group];
  const schematic = p.sources.some((id) => /^[NV]-/.test(String(id)));
  const source = schematic ? 'Atlas' : 'BodyParts3D ' + (system === 'blut' ? '4.0' : '3.0');
  const chapter = p.id === 'milz' ? 21 : sourceChapter;
  const container = p.parentId ? lookup[p.parentId] : undefined;
  const children = components[p.id];
  const action = alone
    ? 'Zurück zu ' + (container ? nameOf(container) : 'allen Strukturen')
    : children
      ? children.length + ' Teile erkunden'
      : 'Einzeln ansehen';
  return `<div class="latin">${dot(p)}${p.latin}</div>
    ${container ? `<p class="context">${nameOf(container)}</p>` : ''}
    <p>${p.text || container?.text}</p>
    ${schematic ? '<p class="small">Schematischer Verlauf. Lage, Verzweigungen und Durchmesser sind vereinfacht.</p>' : ''}
    <div class="actions">
      <button id="solo" class="main">${icon(alone ? 'arrow' : 'cube', 17)}${action}</button>
      ${interiors[p.id] ? '<button id="openInside">Innenansicht öffnen</button>' : ''}
      ${canHide ? '<button id="hidePart">Ausblenden</button>' : ''}
      <button id="all">${icon('list', 16)}Alle Strukturen</button>
    </div>
    <div class="quick">
      <button id="region">${name} ansehen</button>
      ${p.group === 'atemwege' ? '<button id="motion">' + icon('play', 15) + 'Atmung beobachten</button>' : ''}
    </div>
    ${children ? `<h3>${children.length} Einzelteile</h3><div class="components">${rows(children)}</div>` : ''}
    <p class="small">Zum Nachlesen · ${link(book + '/pages/' + chapter + '-chapter-review', 'Anatomy & Physiology, Kap. ' + chapter)}</p>
    <details class="ids"><summary>${icon('down', 16)}${source} · Modell-IDs</summary><p class="small">${p.sources.map(sourceId).join(' · ')}</p></details>`;
}

export const about = `<p>Die Übersicht zeigt den ganzen Körper mit allen modellierten Muskeln, Knochen, Organen, Nerven und Gefäßen. Über das Schichtensymbol öffnest du die Schnittansicht. Sie legt Herz, Lunge und die Knochen der linken Körperhälfte frei. Rechts und links gelten aus Sicht des dargestellten Menschen.</p>
<h3>Nerven und Kreislauf</h3>
<p>Unter „Nerven“ zeigt „Zentral“ Gehirn, Sehbahn und Rückenmark. „Peripher“ zeigt Hirnnerven, die 31 Spinalnervenpaare und ausgewählte Äste. Rückenmark und Nervenverläufe sind schematisch.</p>
<p>Unter „Kreislauf“ kannst du Arterien und Venen getrennt betrachten. Rot steht für sauerstoffreiches, Blau für sauerstoffarmes Blut. Deshalb sind die Lungenarterien blau und die Lungenvenen rot. Am Herzen sind die Herzkranzarterien farblich hervorgehoben.</p>
<p>Das zuschaltbare Skelett dient in beiden Ansichten der Orientierung. Es liegt immer hinter den farbigen Strukturen. Beim Trennen blendet es sich aus.</p>
<h3>Modell bedienen</h3>
<p>Ziehe zum Drehen, halte die Umschalttaste zum Verschieben. Zoome mit dem Mausrad oder zwei Fingern. Wähle eine Beschriftung oder eine Struktur direkt im Modell aus.</p>
<p>Mit dem Regler trennst du die Strukturen. In der Ansicht „Atmung“ durchläufst du damit einen Atemzug.</p>
<h3>Beschriftungen</h3>
<p>Beim Heranzoomen erscheinen die Namen der sichtbaren Einzelteile. Fahre mit der Maus über eine Stelle, um auch Teile ohne eigene Linie zu erkennen. R steht für rechts und L für links.</p>
<p>Über den Pfeil am Etikettensymbol kannst du „Einzelteile“ schon in der Gesamtansicht zeigen. „Kompakt“ reduziert die Zahl der Linien. Im selben Menü schaltest du die lateinischen Namen ein und aus.</p>
<p class="small">/ Suche · L Beschriftungen · 1–7 Blickwinkel · Pfeiltasten drehen · + und − zoomen · Leertaste Wiedergabe · Esc zurück · R zurücksetzen</p>
<h3>Einzelteile erkunden</h3>
<p>Wähle „Teile erkunden“, um eine Gruppe zu öffnen. Der Regler trennt jetzt ihre Einzelteile. Das Farbsymbol hebt Grenzen hervor. Bei Herz, Schädel und Großhirn legt die Innenansicht verdeckte Strukturen frei.</p>
<h3>Umfang und Grenzen</h3>
<p>${leaves.length} einzeln aufrufbare Teilmodelle eines Erwachsenen. ${Object.keys(components).length} Gruppen lassen sich zerlegen. Die Online-Nahansichten laden feinere Oberflächen nach (HD). Die Offline-Kopie enthält alle Teile in Grundauflösung.</p>
<p>Die Auswahl ist unvollständig. Kleine Äste und Kapillarnetze fehlen. Die Gefäße zeigen keinen Blutfluss. Einige Kopf- und Halsgefäße, Farben, Explosionsabstände und Atmung sind schematisch. Bei der Auswahl erscheinen auch verdeckte Strukturen im Vordergrund. Das Modell dient der Anschauung und eignet sich nicht für medizinische Entscheidungen.</p>
<h3>Quellen</h3>
<p class="small">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. ${link('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/', 'Datensatz 3.0')} · ${link('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html', 'Datensatz 4.0')} · ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Auswahl, Ausrichtung, Gruppierung, Vereinfachung, Farbgebung, Verschattung und Bewegung für diesen Atlas. Die Verläufe mit N- und V-Kennung wurden für das Modell gezeichnet.</p>
<p class="small">Fachlicher Überblick · ${link(book + '/pages/1-introduction', 'OpenStax, Anatomy and Physiology 2e')}</p>
<p class="small">Viewer auf Basis von ${link('https://github.com/ValiHar/BMW-B48', 'BMW B48')} · ${link('https://github.com/ValiHar/Anatomy', 'Quellcode und Lizenzen')}</p>`;
