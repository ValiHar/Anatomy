import { organPieces } from './organs.ts';
import { groups, layerOf, type Part } from './catalog.ts';
export const opticIds = ['FMA50875', 'FMA50878'];
export const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export function cranial(p: Part) {
  if (opticIds.includes(p.id)) return 'II';
  return p.group === 'hirnnerven' ? p.title.split(' · ')[1] : undefined;
}
export function kind(p: Part) {
  if (organPieces[p.id])
    return p.latin.startsWith('Valva ') && p.parentId === 'herzaufbau'
      ? 'valve'
      : /^Muscul(us|i) /.test(p.latin)
        ? 'muscle'
        : 'organ';
  if (cranial(p)) return 'cranial_nerve';
  if (p.group === 'spinal' && p.id !== 'rueckenmark') return 'spinal_nerve';
  if (layerOf(p) === 'peripheral') return 'nerve';
  if (p.id === 'rueckenmark') return 'cord';
  if (p.latin.startsWith('Valva')) return 'valve';
  if (p.id === 'FMA78454' || p.id === 'FMA78449' || p.id === 'FMA78450') return 'ventricle';
  if (p.finish === 'coronary' || layerOf(p) === 'arteries') return 'artery';
  if (p.finish === 'vein' || layerOf(p) === 'veins') return 'vein';
  if (/^(Fascia|Tractus iliotibialis|Aponeurosis|Linea alba)/.test(p.latin)) return 'fascia';
  if (/^Tendo/i.test(p.latin) || /sehne$/i.test(p.title)) return 'tendon';
  if (groups[p.group][1] === 'muskeln' || p.latin.startsWith('M. ')) return 'muscle';
  if (p.parentId === 'scheiben') return 'disc';
  if (['hals', 'brustwirbel', 'lenden'].includes(p.parentId ?? '')) return 'vertebra';
  if (groups[p.group][1] === 'skelett')
    return p.finish === 'cartilage'
      ? 'cartilage'
      : p.group === 'kopf' && ['oben', 'unten'].includes(p.parentId ?? p.id)
        ? 'tooth'
        : 'bone';
  return 'organ';
}
export const aliases: Record<string, string> = {
  schaedel: 'kopf skull',
  herz: 'heart herzkranzgefäße',
  lunge: 'lungenflügel lunge lung',
  niere: 'kidney',
  kleinhirn: 'brain',
  grosshirn: 'gehirn cerebral brain',
  wade: 'fibula wadenbein',
  quadrizeps: 'oberschenkelstrecker',
  femur: 'oberschenkel',
  knie: 'kniescheibe',
  kiefer: 'kinn mandibula',
  aorta: 'schlagader hauptschlagader',
  becken: 'hüftknochen becken',
  dickdarm: 'colon blinddarm enddarm',
  oben: 'zähne zahn',
  unten: 'zähne zahn',
  schlaefe: 'schläfenmuskel',
  zwerchfell: 'atmung',
  rueckenmark: 'spinal cord',
  armplexus: 'brachial plexus',
  ischias: 'sciatic nerve',
  femoralarterie: 'femoral artery',
  rosenvene: 'saphenous vein',
  halsschlagader: 'carotid artery',
  radialarterie: 'Radialarterie radial artery',
  ulnararterie: 'Ulnararterie ulnar artery',
  vene: 'vena cava hohlvenen',
  manschette: 'Rotatorenmanschette der Schulter',
  beinbeuger: 'Ischiocrurale Muskulatur Hamstrings',
  FMA4761: 'linke Arm-Kopf-Vene Vena brachiocephalica sinistra',
  FMA4751: 'rechte Arm-Kopf-Vene Vena brachiocephalica dextra',
  FMA14752: 'rechte Nierenarterie arteria renalis dextra',
  FMA14753: 'linke Nierenarterie arteria renalis sinistra',
  FMA50875: 'optic nerve Sehnerv',
  FMA50878: 'optic nerve Sehnerv',
  lebervene: 'Vena hepatica Venae hepaticae Lebervenen',
  lebervenemitte: 'Vena hepatica media Venae hepaticae Lebervenen',
  gekroeseunten: 'Vena mesenterica inferior',
  zungenbein: 'Hyoid Os hyoideum',
  mund: 'Zunge Mund Mundraum Speicheldrüsen',
  herzaufbau: 'Herz Herzteile Kreislauf Herzklappen',
  nierenbau: 'Nierenaufbau Nierenschnitt Nierenquerschnitt',
  blasenaufbau: 'Blase Harnblase',
  atemweg: 'Kehlkopf Luftröhre Bronchien',
};
export const aliasOf = (p: Part) => organPieces[p.id]?.aliases ?? aliases[p.id.replace(/-[rl]$/, '')] ?? '';
export function role(p: Part) {
  if (/^(manschette|beinbeuger)-/.test(p.id)) return 'Funktionelle Gruppe';
  if (p.sources.length > 1) return 'Modellgruppe';
  if (kind(p) === 'fascia') return 'Bindegewebe';
  if (kind(p) === 'tendon') return 'Sehne';
  if (kind(p) === 'ventricle') return 'Liquorraum';
  if (kind(p) === 'valve') return 'Herzklappe';
  if (kind(p) === 'muscle') return 'Muskulatur';
  if (['FMA14752', 'FMA14753', 'FMA22696', 'FMA22697', 'FMA3802', 'FMA4685'].includes(p.id))
    return 'Arterienast';
  if (
    ['FMA4751', 'FMA4761', 'FMA14335', 'FMA14336', 'lebervene-r', 'lebervene-l', 'lebervenemitte'].includes(
      p.id,
    )
  )
    return 'Venöser Zufluss';
  if (kind(p) === 'artery') return 'Arterie';
  if (kind(p) === 'vein') return 'Vene';
  return 'Struktur';
}
// A branch or tributary must never inherit the name of the trunk in a compact label.
export const separateVessels = (id: string) =>
  /^(aorta|vene|(?:thoracica|brachialis|femoralvene|hueftarterie)-[rl])$/.test(id);
export const heartNote =
  'Das Körpermodell zeigt drei Klappen. Im Herzaufbau sind alle vier einzeln wählbar, auch die Aortenklappe.';
export const portalNote =
  'Die Pfortader führt Blut aus Verdauungsorganen und Milz zur Leber. Dort durchströmt es die Lebersinusoide. Über die Lebervenen gelangt es in die untere Hohlvene. Die Sinusoide sind nicht modelliert.';
export const opticNote =
  'Von der Netzhaut gelangen Signale über den Sehnerv zur Sehnervenkreuzung. Dort kreuzen Fasern der nasalen Netzhauthälften, die der temporalen bleiben auf derselben Seite. Der gezeigte Weg endet am Sehstrang. Die Netzhaut findest du im Augenaufbau. Seitlicher Kniehöcker, Sehstrahlung und Sehrinde sind hier nicht als eigene Stationen dargestellt.';
export const schematicNote =
  'Schematischer Verlauf. Die Dicke wurde für die Lesbarkeit angepasst. Linienenden markieren die Grenze der Darstellung.';
export const coverage: Record<
  string,
  { name: string; terms: string[]; text: string; route: string; teaching?: boolean }
> = {
  cauda: {
    name: 'Cauda equina · Pferdeschweif',
    terms: ['cauda equina', 'pferdeschweif'],
    text: 'Unter dem Rückenmarkskegel ziehen lumbale, sakrale und kokzygeale Nervenwurzeln im Wirbelkanal abwärts. Verfolge die schematischen Wurzeln bis zu ihren Austritten.',
    route: 'spinal',
  },
  conus: {
    name: 'Rückenmarkskegel · Conus medullaris',
    terms: ['conus', 'conus medullaris', 'rückenmarkskegel', 'konus'],
    text: 'Das Rückenmark verjüngt sich beim Erwachsenen meist auf Höhe L1–L2. Die Höhe variiert. Unterhalb ziehen die Wurzeln der Cauda equina weiter.',
    route: 'spinal',
  },
  ganglion: {
    name: 'Spinalganglion',
    terms: ['spinalganglion', 'ganglion spinale', 'hinterwurzelganglion'],
    text: 'Das Ganglion enthält Zellkörper sensibler Neurone der Hinterwurzel. Die schematischen Wurzeln lassen sich nur gemeinsam mit dem jeweiligen Spinalnerv auswählen.',
    route: 'spinal',
  },
  willis: {
    name: 'Willis-Kreis · Circulus arteriosus cerebri',
    terms: [
      'willis',
      'willis kreis',
      'circulus arteriosus cerebri',
      'circulus willisi',
      'circle of willis',
      'FMA50454',
      'BP9515',
    ],
    text: 'Die Ansicht von unten zeigt die beteiligten Arterien. Die Gefäßabschnitte sind einzeln wählbar. Aus ihrer Nähe lässt sich kein geschlossener Blutweg ableiten.',
    route: 'willis',
    teaching: true,
  },
  aorticSource: {
    name: 'Aortenklappe · BodyParts3D',
    terms: ['FMA7236', 'BP9447', 'FJ2426', 'FJ2431', 'FJ2435'],
    text: 'Die Klappe aus BodyParts3D ist nicht separat enthalten. Unter „Herzaufbau“ findest du die Aortenklappe aus dem Human Reference Atlas.',
    route: 'organe/herzaufbau',
  },
  chordae: {
    name: 'Sehnenfäden · Chordae tendineae',
    terms: ['sehnenfäden', 'sehnenfaden', 'chordae', 'chordae tendineae'],
    text: 'Sie verbinden die Segel von Mitral- und Trikuspidalklappe mit Papillarmuskeln. Die Taschenklappen haben keine Sehnenfäden.',
    route: 'kreislauf/herz',
  },
  profunda: {
    name: 'Tiefe Oberschenkelarterie · A. profunda femoris',
    terms: [
      'arteria profunda femoris',
      'tiefe oberschenkelarterie',
      'profunda femoris',
      'FMA20796',
      'FMA20797',
    ],
    text: 'Die durchbohrenden Äste sind als Gruppe dargestellt. Der Stamm der tiefen Oberschenkelarterie ist nicht einzeln wählbar.',
    route: 'beingefaesse',
  },
  fibular: {
    name: 'Wadenbeinarterie · A. fibularis',
    terms: ['arteria fibularis', 'arteria peronea', 'wadenbeinarterie', 'fibulararterie'],
    text: 'Die Schienbeinarterien sind separat wählbar. Für die Wadenbeinarterie fehlt ein geprüftes Einzelmodell.',
    route: 'beingefaesse',
  },
  brainVeins: {
    name: 'Hirnvenen und venöse Blutleiter',
    terms: [
      'hirnvene',
      'hirnvenen',
      'sinus sagittalis',
      'sinus sagittalis superior',
      'sinus sagittalis inferior',
      'venae cerebri',
    ],
    text: 'Die innere Halsvene ist dargestellt. Die Hirnvenen und die venösen Blutleiter im Schädel sind hier ausgespart.',
    route: 'kopfgefaesse',
  },
  coccyx: {
    name: 'Steißbein · Os coccygis',
    terms: ['steißbein', 'coccyx', 'os coccygis', 'os coccygeum'],
    text: 'Das Kreuzbein ist einzeln auswählbar. Ein gesondertes Steißbein ist im Atlas nicht ausgewiesen.',
    route: 'bein',
  },
};
