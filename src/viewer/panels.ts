import { views, groups, parts, nameOf, sourceId, type Group, type Part } from '../model/catalog.ts';
import { materials } from '../model/materials.ts';
import { icon } from './ui.ts';
const dot = (p: Part) =>
  '<i class="swatch" style="background:#' + materials[p.finish].toString(16).padStart(6, '0') + '"></i>';
export function rows(list: Part[]) {
  return (
    list
      .map(
        (p) =>
          `<div class="part-row"><button data-part="${p.id}">${dot(p)}<span>${nameOf(p)}<small>${p.latin}</small></span></button></div>`,
      )
      .join('') || '<p class="small">Keine Treffer. Versuche es mit „Herz“ oder „Femur“.</p>'
  );
}
export function menu() {
  return `<div class="search">${icon('search', 18)}<input type="search" autocapitalize="off" autocomplete="off" id="partSearch" placeholder="Deutsch, Latein oder FMA-Nummer" aria-label="Strukturen durchsuchen"></div>
  <div id="results" hidden></div>
  <div id="groups">${(['skelett', 'muskeln', 'organe'] as const)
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
  const [name, , sourceChapter] = groups[p.group];
  const chapter = p.id === 'milz' ? 21 : sourceChapter;
  return `<div class="latin">${dot(p)}${p.latin}</div>
    <p>${p.text}</p>
    <div class="actions">
      <button id="solo" class="main">${icon(alone ? 'arrow' : 'cube', 17)}${alone ? 'Zurück zum Modell' : 'Einzeln ansehen'}</button>
      ${canHide ? '<button id="hidePart">Ausblenden</button>' : ''}
      <button id="all">${icon('list', 16)}Alle Strukturen</button>
    </div>
    <div class="quick">
      <button id="region">${name} ansehen</button>
      ${p.group === 'atemwege' ? '<button id="motion">' + icon('play', 15) + 'Atmung beobachten</button>' : ''}
    </div>
    <p class="small">Zum Nachlesen · ${link(book + '/pages/' + chapter + '-chapter-review', 'Anatomy & Physiology, Kap. ' + chapter)}</p>
    <details class="ids"><summary>${icon('down', 16)}BodyParts3D · Modell-IDs</summary><p class="small">${p.sources.map(sourceId).join(' · ')}</p></details>`;
}

export const about = `<p>Die Übersicht zeigt rechts am Körper ausgewählte Muskeln und links die Knochen. Der Brustkorb ist teilweise geöffnet, damit du Herz und Lunge sehen kannst. Rechts und links gelten aus Sicht des dargestellten Menschen.</p>
<h3>Modell bedienen</h3>
<p>Ziehe zum Drehen, halte die Umschalttaste zum Verschieben. Zoome mit dem Mausrad oder zwei Fingern. Wähle eine Beschriftung oder eine Struktur direkt im Modell aus.</p>
<p>Mit dem Regler trennst du die Strukturen. In der Ansicht „Atmung“ durchläufst du damit einen Atemzug.</p>
<p class="small">/ Suche · 1–7 Blickwinkel · Pfeiltasten drehen · + und − zoomen · Leertaste Wiedergabe · Esc zurück · R zurücksetzen</p>
<h3>Umfang und Grenzen</h3>
<p>${parts.length} auswählbare Strukturen und Gruppen aus ${parts.reduce((s, p) => s + p.sources.length, 0)} Teilmodellen eines Erwachsenen. Die Auswahl ist unvollständig. Farben, Explosionsabstände und Atmung sind schematisch. Bei der Auswahl erscheinen auch verdeckte Strukturen im Vordergrund. Das Modell dient der Anschauung und eignet sich nicht für medizinische Entscheidungen.</p>
<h3>Quellen</h3>
<p class="small">BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International. ${link('https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/', 'Datensatz 3.0')} · ${link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}. Auswahl, Gruppierung, Vereinfachung, Farbgebung, Verschattung und Bewegung für diesen Atlas.</p>
<p class="small">Fachlicher Überblick · ${link(book + '/pages/1-introduction', 'OpenStax, Anatomy and Physiology 2e')}</p>
<p class="small">Viewer auf Basis von ${link('https://github.com/ValiHar/BMW-B48', 'BMW B48')} · ${link('https://github.com/ValiHar/Anatomy', 'Quellcode und Lizenzen')}</p>`;
