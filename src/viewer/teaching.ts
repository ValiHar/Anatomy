import { type Navigation, type Panel, tab } from './navigation.ts';
import { organOf, organs } from '../model/organs.ts';
import { lookup } from '../model/components.ts';
import { heartNote, schematicNote } from '../model/identity.ts';
import { referenceTitle } from '../model/study.ts';
import { $ } from './ui.ts';
const legend =
  '<span class="oxygen">Sauerstoffreich</span> <span class="low">Sauerstoffarm</span> · Kein Blutfluss simuliert';
function guidance(nav: Navigation) {
  const { route, pose, alone } = nav;
  const text: string[] = [];
  const organ = organOf(lookup[alone]);
  if (organ) {
    if (nav.organView && !pose.progress) text.push(nav.organView.hint);
    text.push(
      '<a href="https://humanatlas.io/3d-reference-library" target="_blank" rel="noopener noreferrer">Human Reference Atlas ↗</a>',
    );
  }
  if (pose.progress > 0 && !nav.breathing) text.push('Explosionsansicht – Abstände schematisch');
  if (pose.cutaway) text.push('Schnittansicht · selektiv freigelegt, ohne Schnittebene');
  if (nav.removed.size && !nav.interior) text.push('Präparation · Strukturen ausgeblendet');
  if (nav.breathing) text.push('Schematische Ruheatmung. Der Brustkorb ist ausgeblendet.');
  if (alone === 'herz' || lookup[alone]?.parentId === 'herz') text.push(heartNote);
  if (alone === 'rippenvenen')
    text.push('Gruppenmodell · vordere und hintere Abflussgebiete nicht einzeln getrennt');
  if (alone === 'schaedel')
    text.push('21 Knochen ohne Unterkiefer · <a href="#kopf/kiefer">Unterkiefer ansehen</a>');
  if (alone === 'oben' || alone === 'unten')
    text.push('28 bleibende Zähne ohne Weisheitszähne · 14 pro Kiefer im Modell');
  if (alone === 'grosshirn' && nav.interior)
    text.push('Tiefe Strukturen mit freigelegter Insel · äußere Schichten ausgeblendet');
  if (alone === 'sehbahn') text.push('II · Sehnerv · Zentralnervensystem · Dargestellt bis zum Sehstrang');
  if (alone && lookup[alone]?.sources.some((id) => /^[NV]-/.test(String(id)))) text.push(schematicNote);
  if (!alone) {
    if (route === 'muskeln')
      text.push('Linea alba und getrennte Muskelbäuche · Sehnenplatten nur teilweise dargestellt');
    if (route === 'spinal')
      text.push(
        'Wurzeln und Äste schematisch · ' +
          (pose.levels
            ? 'C8 zwischen C7 und Th1 · Conus bei L1/L2, darunter die Cauda equina · Wirbel blau'
            : '<a href="#spinal/N-C8-r">C8</a> zwischen C7 und Th1'),
      );
    if (route === 'nerven')
      text.push(
        'Nerven schematisch · <a href="#hirnnerven">12 Hirnnervenpaare</a> · <a href="#spinal">Spinalnerven</a> · <a href="#thoraxnerven">Thorax</a>',
      );
    if (route === 'hirnnerven')
      text.push(
        'II · Sehnerv gehört zum ZNS · <a href="#gehirn/sehbahn">Sehbahn erkunden</a> · Austritte schematisch',
      );
    if (route === 'armnerven' || route === 'beinnerven')
      text.push('Geflechte und Verzweigungen vereinfacht · keine exakten Hautgebiete');
    if (route === 'thoraxnerven')
      text.push(
        'An der Lungenwurzel verläuft der N. phrenicus vorn, der N. vagus hinten · Lage im Modell vereinfacht',
      );
    if (route === 'willis')
      text.push(
        'Gold · beteiligte Gefäßabschnitte einschließlich der Karotisenden. Gedämpft · Zu- und Abflüsse. Kein Nachweis eines geschlossenen Rings.',
      );
    if (route === 'portal')
      text.push(
        'Pfortader zur Leber · Sinusoide ausgespart · Lebervenen zur unteren Hohlvene · keine direkte Verbindung zwischen Pfortader und Hohlvene',
      );
    if (route === 'kopfgefaesse' && pose.layer === 'veins')
      text.push('Nur obere Halsvenen · Hirnvenen und venöse Blutleiter fehlen');
    if (tab(route) === 'blut' && route !== 'willis') text.push(legend);
    if (route === 'blut' || route === 'kopfgefaesse') text.push('<a href="#willis">Willis-Kreis</a>');
    if (route === 'blut' || route === 'rumpfgefaesse') text.push('<a href="#portal">Leberkreislauf</a>');
  }
  return text.join(' · ');
}
export function syncTeaching(nav: Navigation, mode: Panel) {
  const { pose, route, alone } = nav;
  const el = $('network');
  el.hidden = !!mode || !nav.teaching;
  const studies = $('organViews');
  studies.hidden = !(nav.organView || (!alone && route === 'organe'));
  if (!studies.hidden) {
    const key = alone || route;
    if (studies.dataset.scope !== key) {
      studies.dataset.scope = key;
      studies.innerHTML = alone
        ? organs[alone].views
            .map((v, i) => '<button data-section-index="' + i + '">' + v.title + '</button>')
            .join('')
        : '<strong>Organaufbau</strong><button data-study="herzaufbau">Herz</button><button data-study="nierenbau-r">Niere</button><button data-study="auge-r">Auge</button><button data-study="lungensegmente-r">Lunge</button>' +
          '<button data-gallery aria-controls="panel">Alle ' +
          Object.keys(organs).length +
          ' <span aria-hidden="true">›</span></button>';
    }
    for (const b of studies.querySelectorAll<HTMLButtonElement>('[data-section-index]'))
      b.setAttribute('aria-pressed', String(Number(b.dataset.sectionIndex) === pose.organView));
  }
  $('layerButtons').hidden = !nav.network;
  $('levels').hidden = !nav.spine;
  $('levels').setAttribute('aria-pressed', String(pose.levels));
  $('deep').hidden = !nav.musclePreset;
  $('deep').setAttribute('aria-pressed', String(pose.deep));
  $('reference').hidden = !nav.landmarks.length;
  const name = nav.organView ? 'Umriss' : referenceTitle(route, alone);
  $('referenceName').textContent = name;
  $('reference').title = name + ' zur Orientierung ' + (pose.reference ? 'ausblenden' : 'einblenden');
  $('reference').setAttribute('aria-pressed', String(pose.reference));
  const nerves = route === 'nerven';
  $('layerA').textContent = nerves ? 'Zentral' : 'Arterien';
  $('layerB').textContent = nerves ? 'Peripher' : 'Venen';
  $('layerAll').setAttribute('aria-pressed', String(pose.layer === 'all'));
  $('layerA').setAttribute('aria-pressed', String(pose.layer === (nerves ? 'central' : 'arteries')));
  $('layerB').setAttribute('aria-pressed', String(pose.layer === (nerves ? 'peripheral' : 'veins')));
}
export function teachingHeight(nav: Navigation, mode: Panel) {
  const box = $('studyNote'),
    bar = $('network'),
    focus = $('focusBar');
  const text = mode ? '' : guidance(nav);
  if (box.dataset.note !== text) {
    box.dataset.note = text;
    box.innerHTML = text;
    box.hidden = !text;
  }
  const origin = $('header').offsetHeight;
  let y = focus.hidden ? origin : focus.offsetTop + focus.offsetHeight;
  const previews = $('previews');
  if (!previews.hidden && previews.offsetHeight && $('app').clientWidth <= 720)
    y = previews.offsetTop + previews.offsetHeight;
  if (!bar.hidden) {
    bar.style.top = y + 6 + 'px';
    y += bar.offsetHeight + 6;
  }
  if (!box.hidden) {
    box.style.top = y + 5 + 'px';
    y += box.offsetHeight + 5;
  }
  const solo = $('organSolo');
  if (!solo.hidden) {
    solo.style.top = y + 4 + 'px';
    y += solo.offsetHeight + 4;
  }
  const restore = $('restore');
  if (!restore.hidden) restore.style.top = y + 3 + 'px';
  return y - origin;
}
