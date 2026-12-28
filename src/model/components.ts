import { organPieces } from './organs.ts';
import { parts, catalog, sourceId, type Part } from './catalog.ts';
import { description } from './notes.ts';
import { tissue } from './materials.ts';
import { nerveTerms } from './nerves.ts';
import { vesselTerms } from './vessels.ts';

// Map by source ID, not mirror order.
// Several left-hand phalanges, teeth and brain regions have irregular IDs.
type Source = number | string;
type Side = Part['side'];
const terms = new Map<Source, { title: string; latin: string; side: Side; text: string }>();
function term(id: Source, title: string, latin: string, side: Side = 0, text = '') {
  if (terms.has(id)) throw Error('Repeated term ' + id);
  terms.set(id, { title, latin, side, text });
}
function pair(right: Source, left: Source, title: string, latin: string, text = '') {
  term(right, title, latin, -1, text);
  term(left, title, latin, 1, text);
}
type Name = [string, string];
function mirrored(id: string, names: Name[]) {
  const r = catalog[id + '-r'].sources,
    l = catalog[id + '-l'].sources;
  if (names.length !== r.length || l.length !== r.length) throw Error('Names for ' + id);
  names.forEach(([title, latin], i) => pair(r[i], l[i], title, latin));
}

term(
  52734,
  'Stirnbein',
  'Os frontale',
  0,
  'Das Stirnbein bildet die Stirn und einen großen Teil des Dachs beider Augenhöhlen.',
);
term(
  52735,
  'Hinterhauptbein',
  'Os occipitale',
  0,
  'Durch das große Hinterhauptsloch geht das verlängerte Mark in das Rückenmark über.',
);
term(
  52736,
  'Keilbein',
  'Os sphenoidale',
  0,
  'Das Keilbein liegt in der Schädelbasis. Die Vertiefung in seiner Mitte nimmt die Hypophyse auf.',
);
pair(
  52738,
  52739,
  'Schläfenbein',
  'Os temporale',
  'Im Schläfenbein liegen die Strukturen des Mittel- und Innenohrs.',
);
term(
  52740,
  'Siebbein',
  'Os ethmoidale',
  0,
  'Feine Fasern des Riechnervs durchqueren die Siebplatte zwischen Nasen- und Schädelhöhle.',
);
term(
  9710,
  'Pflugscharbein',
  'Vomer',
  0,
  'Das dünne Pflugscharbein bildet den hinteren unteren Teil der knöchernen Nasenscheidewand.',
);
pair(
  52788,
  52789,
  'Scheitelbein',
  'Os parietale',
  'Die beiden Scheitelbeine treffen in der Pfeilnaht am Schädeldach aufeinander.',
);
pair(
  52892,
  52893,
  'Jochbein',
  'Os zygomaticum',
  'Das Jochbein bildet den Wangenknochen und einen Teil des äußeren Augenhöhlenrands.',
);
pair(
  53645,
  53646,
  'Tränenbein',
  'Os lacrimale',
  'Dieser kleine Knochen liegt an der Innenwand der Augenhöhle, nahe dem Tränensack.',
);
pair(
  53647,
  53648,
  'Nasenbein',
  'Os nasale',
  'Die beiden Nasenbeine bilden gemeinsam den knöchernen Nasenrücken.',
);
pair(
  53649,
  53650,
  'Oberkiefer',
  'Maxilla',
  'Der Oberkiefer trägt die oberen Zähne und bildet den vorderen Teil des harten Gaumens.',
);
pair(
  53655,
  53656,
  'Gaumenbein',
  'Os palatinum',
  'Die waagerechten Platten beider Gaumenbeine bilden den hinteren Teil des harten Gaumens.',
);
pair(
  54737,
  54738,
  'Untere Nasenmuschel',
  'Concha nasalis inferior',
  'Die gebogene Knochenplatte ragt von der Seitenwand in die Nasenhöhle.',
);

const teeth: Name[] = [
  ['Mittlerer Schneidezahn', 'Dens incisivus centralis'],
  ['Seitlicher Schneidezahn', 'Dens incisivus lateralis'],
  ['Eckzahn', 'Dens caninus'],
  ['Erster Vormahlzahn', 'Dens premolaris I'],
  ['Zweiter Vormahlzahn', 'Dens premolaris II'],
  ['Erster Mahlzahn', 'Dens molaris I'],
  ['Zweiter Mahlzahn', 'Dens molaris II'],
];
// Permanent teeth, FDI quadrants 1–4. This subject has no third molars.
[
  [55681, 55680, 55798, 55689, 55688, 55698, 55697],
  [55682, 55683, 55799, 55690, 55691, 55699, 55700],
  [57143, 57141, 55687, 55693, 55692, 55704, 55703],
  [57142, 57140, 55686, 55694, 55695, 55705, 55706],
].forEach((row, q) =>
  row.forEach((s, i) => {
    const [title, latin] = teeth[i];
    const n = (q + 1) * 10 + i + 1;
    term(
      s,
      'Zahn ' + n + ' · ' + title,
      latin + (q < 2 ? ' superior' : ' inferior'),
      q === 0 || q === 3 ? -1 : 1,
      'Die erste Ziffer steht für den ' +
        ['rechten Oberkiefer', 'linken Oberkiefer', 'linken Unterkiefer', 'rechten Unterkiefer'][q] +
        '. Von der Mitte aus ist dies Zahn ' +
        (i + 1) +
        '.',
    );
  }),
);

const levels: string[] = [];
for (const [id, prefix, german, latin] of [
  ['hals', 'C', 'Halswirbel', 'cervicalis'],
  ['brustwirbel', 'Th', 'Brustwirbel', 'thoracica'],
  ['lenden', 'L', 'Lendenwirbel', 'lumbalis'],
]) {
  catalog[id].sources.forEach((s, i) => {
    const level = prefix + (i + 1);
    levels.push(level);
    const title = level === 'C1' ? 'Atlas' : level === 'C2' ? 'Axis' : german;
    term(
      s,
      title + ' ' + level,
      'Vertebra ' + latin + ' ' + (i + 1),
      0,
      level === 'C1'
        ? 'Der erste Halswirbel trägt den Schädel. Zwischen Atlas und Hinterhauptbein findet ein großer Teil der Nickbewegung statt.'
        : level === 'C2'
          ? 'Der Zahn des zweiten Halswirbels bildet die Drehachse für den Atlas und den Kopf.'
          : '',
    );
  });
}
levels.push('S1');
catalog.scheiben.sources.forEach((s, i) => {
  const segment = levels[i + 1] + '/' + levels[i + 2];
  term(s, 'Bandscheibe ' + segment, 'Discus intervertebralis ' + segment);
});
mirrored(
  'rippen',
  Array.from({ length: 12 }, (_, i) => ['Rippe ' + (i + 1), 'Costa ' + (i + 1)]),
);
mirrored(
  'knorpel',
  Array.from({ length: 8 }, (_, i) => [
    i === 7 ? 'Weitere Rippenknorpel' : 'Rippenknorpel ' + (i + 1),
    i === 7 ? 'Cartilagines costales' : 'Cartilago costalis ' + (i + 1),
  ]),
);
term(7486, 'Brustbeingriff', 'Manubrium sterni');
term(7487, 'Brustbeinkörper', 'Corpus sterni');
term(7488, 'Schwertfortsatz', 'Processus xiphoideus');
mirrored('handwurzel', [
  ['Kahnbein', 'Os scaphoideum'],
  ['Mondbein', 'Os lunatum'],
  ['Dreiecksbein', 'Os triquetrum'],
  ['Erbsenbein', 'Os pisiforme'],
  ['Großes Vieleckbein', 'Os trapezium'],
  ['Kleines Vieleckbein', 'Os trapezoideum'],
  ['Kopfbein', 'Os capitatum'],
  ['Hakenbein', 'Os hamatum'],
]);
mirrored('fusswurzel', [
  ['Sprungbein', 'Talus'],
  ['Fersenbein', 'Calcaneus'],
  ['Fußkahnbein', 'Os naviculare'],
  ['Inneres Keilbein', 'Os cuneiforme mediale'],
  ['Mittleres Keilbein', 'Os cuneiforme intermedium'],
  ['Äußeres Keilbein', 'Os cuneiforme laterale'],
  ['Würfelbein', 'Os cuboideum'],
]);
const numerals = ['I', 'II', 'III', 'IV', 'V'];
mirrored(
  'mittelhand',
  numerals.map((n) => ['Mittelhandknochen ' + n, 'Os metacarpi ' + n]),
);
mirrored(
  'mittelfuss',
  numerals.map((n) => ['Mittelfußknochen ' + n, 'Os metatarsi ' + n]),
);
const leftHand = [
  65470, 71915, 71908, 71916, 66791, 23938, 23940, 23942, 23944, 23951, 23953, 23955, 23957, 23959,
];
for (const limb of ['finger', 'zehen']) {
  const hand = limb === 'finger';
  const digits = hand
    ? ['Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleinfinger']
    : ['Großzehe', 'Zweite Zehe', 'Dritte Zehe', 'Vierte Zehe', 'Kleinzehe'];
  const left = hand ? leftHand : catalog['zehen-l'].sources;
  catalog[limb + '-r'].sources.forEach((s, i) => {
    const j = i < 5 ? 0 : i < 9 ? 1 : 2;
    const digit = i - [0, 4, 9][j];
    pair(
      s,
      left[i],
      digits[digit] + ' · ' + ['Grundglied', 'Mittelglied', 'Endglied'][j],
      'Phalanx ' +
        ['proximalis', 'media', 'distalis'][j] +
        ' ' +
        numerals[digit] +
        (hand ? ' manus' : ' pedis'),
    );
  });
}

pair(46759, 46760, 'Stirnmuskel', 'Venter frontalis m. occipitofrontalis');
pair(46782, 46783, 'Augenring · Augenhöhle', 'M. orbicularis oculi, pars orbitalis');
pair(46785, 46786, 'Augenring · Lid', 'M. orbicularis oculi, pars palpebralis');
pair(46796, 46797, 'Augenbrauenrunzler', 'M. corrugator supercilii');
pair(46803, 46804, 'Oberlippen- und Nasenflügelheber', 'M. levator labii superioris alaeque nasi');
pair(46806, 46807, 'Oberlippenheber', 'M. levator labii superioris');
pair(46812, 46813, 'Großer Jochbeinmuskel', 'M. zygomaticus major');
pair(46814, 46815, 'Kleiner Jochbeinmuskel', 'M. zygomaticus minor');
pair(46817, 46818, 'Unterlippensenker', 'M. depressor labii inferioris');
pair(46823, 46824, 'Mundwinkelheber', 'M. levator anguli oris');
pair(46826, 46827, 'Kinnmuskel', 'M. mentalis');
pair(46829, 46830, 'Mundwinkelsenker', 'M. depressor anguli oris');
pair(46835, 46836, 'Wangenmuskel', 'M. buccinator');
pair(46839, 46840, 'Lachmuskel', 'M. risorius');
pair(55606, 55607, 'Nasenmuskel', 'M. nasalis');
term(46841, 'Mundringmuskel', 'M. orbicularis oris');
term(9756, 'Äußere Schicht', 'Mm. intercostales externi');
term(9757, 'Innere Schicht', 'Mm. intercostales interni');
term(9758, 'Innerste Schicht', 'Mm. intercostales intimi');
mirrored('strecksystem', [
  ['Darmbein-Rippen-Muskel · Lende', 'M. iliocostalis lumborum'],
  ['Darmbein-Rippen-Muskel · Brust', 'M. iliocostalis thoracis'],
  ['Darmbein-Rippen-Muskel · Hals', 'M. iliocostalis cervicis'],
  ['Längster Muskel · Brust', 'M. longissimus thoracis'],
  ['Längster Muskel · Hals', 'M. longissimus cervicis'],
  ['Längster Muskel · Kopf', 'M. longissimus capitis'],
  ['Dornfortsatzmuskel · Brust', 'M. spinalis thoracis'],
  ['Dornfortsatzmuskel · Hals', 'M. spinalis cervicis'],
]);
mirrored('bauchtief', [
  ['Innerer schräger Bauchmuskel', 'M. obliquus internus abdominis'],
  ['Querer Bauchmuskel', 'M. transversus abdominis'],
]);
mirrored('kauen', [
  ['Oberflächlicher Teil', 'Pars superficialis'],
  ['Tiefer Teil', 'Pars profunda'],
]);
mirrored('trapez', [
  ['Aufsteigender Teil', 'Pars ascendens'],
  ['Querer Teil', 'Pars transversa'],
  ['Absteigender Teil', 'Pars descendens'],
]);
mirrored('brust', [
  ['Schlüsselbeinteil', 'Pars clavicularis'],
  ['Brustbein-Rippen-Teil', 'Pars sternocostalis'],
  ['Bauchteil', 'Pars abdominalis'],
]);
mirrored('delta', [
  ['Schlüsselbeinteil', 'Pars clavicularis'],
  ['Schulterdachteil', 'Pars acromialis'],
  ['Schultergrätenteil', 'Pars spinalis'],
]);
mirrored('manschette', [
  ['Unterschulterblattmuskel', 'M. subscapularis'],
  ['Obergrätenmuskel', 'M. supraspinatus'],
  ['Untergrätenmuskel', 'M. infraspinatus'],
  ['Kleiner Rundmuskel', 'M. teres minor'],
]);
mirrored('bizeps', [
  ['Kurzer Kopf', 'Caput breve'],
  ['Langer Kopf', 'Caput longum'],
]);
mirrored('trizeps', [
  ['Innerer Kopf', 'Caput mediale'],
  ['Äußerer Kopf', 'Caput laterale'],
  ['Langer Kopf', 'Caput longum'],
]);
mirrored('handbeuger', [
  ['Speichenseitiger Handbeuger', 'M. flexor carpi radialis'],
  ['Langer Hohlhandmuskel', 'M. palmaris longus'],
  ['Tiefer Fingerbeuger', 'M. flexor digitorum profundus'],
  ['Langer Daumenbeuger', 'M. flexor pollicis longus'],
  ['Ellenseitiger Handbeuger · Oberarmkopf', 'M. flexor carpi ulnaris, caput humerale'],
  ['Ellenseitiger Handbeuger · Ellenkopf', 'M. flexor carpi ulnaris, caput ulnare'],
  [
    'Oberflächlicher Fingerbeuger · Oberarm und Elle',
    'M. flexor digitorum superficialis, caput humeroulnare',
  ],
  ['Oberflächlicher Fingerbeuger · Speiche', 'M. flexor digitorum superficialis, caput radiale'],
]);
mirrored('handstrecker', [
  ['Langer speichenseitiger Handstrecker', 'M. extensor carpi radialis longus'],
  ['Kurzer speichenseitiger Handstrecker', 'M. extensor carpi radialis brevis'],
  ['Fingerstrecker', 'M. extensor digitorum'],
  ['Kleinfingerstrecker', 'M. extensor digiti minimi'],
  ['Kurzer Daumenstrecker', 'M. extensor pollicis brevis'],
  ['Langer Daumenstrecker', 'M. extensor pollicis longus'],
  ['Zeigefingerstrecker', 'M. extensor indicis'],
]);
mirrored('handmuskel', [
  ['Kurzer Daumenspreizer', 'M. abductor pollicis brevis'],
  ['Daumengegensteller', 'M. opponens pollicis'],
  ['Kleinfingerspreizer', 'M. abductor digiti minimi'],
  ['Kurzer Kleinfingerbeuger', 'M. flexor digiti minimi brevis'],
  ['Kleinfingergegensteller', 'M. opponens digiti minimi'],
  ['Wurmmuskeln der Hand', 'Mm. lumbricales manus'],
  ['Hohlhandseitige Zwischenknochenmuskeln', 'Mm. interossei palmares'],
  ['Handrückenseitige Zwischenknochenmuskeln', 'Mm. interossei dorsales manus'],
  ['Kurzer Daumenbeuger · tief', 'M. flexor pollicis brevis, caput profundum'],
  ['Daumenanzieher · schräg', 'M. adductor pollicis, caput obliquum'],
  ['Daumenanzieher · quer', 'M. adductor pollicis, caput transversum'],
  ['Kurzer Daumenbeuger · oberflächlich', 'M. flexor pollicis brevis, caput superficiale'],
]);
mirrored('hueftbeuger', [
  ['Darmbeinmuskel', 'M. iliacus'],
  ['Großer Lendenmuskel', 'M. psoas major'],
]);
mirrored('abduktoren', [
  ['Mittlerer Gesäßmuskel', 'M. gluteus medius'],
  ['Kleiner Gesäßmuskel', 'M. gluteus minimus'],
]);
mirrored('quadrizeps', [
  ['Gerader Oberschenkelmuskel', 'M. rectus femoris'],
  ['Äußerer breiter Muskel', 'M. vastus lateralis'],
  ['Innerer breiter Muskel', 'M. vastus medialis'],
  ['Mittlerer breiter Muskel', 'M. vastus intermedius'],
]);
mirrored('adduktoren', [
  ['Kurzer Anzieher', 'M. adductor brevis'],
  ['Langer Anzieher', 'M. adductor longus'],
  ['Großer Anzieher', 'M. adductor magnus'],
  ['Schlanker Muskel', 'M. gracilis'],
]);
mirrored('beinbeuger', [
  ['Halbsehnenmuskel', 'M. semitendinosus'],
  ['Halbmembranmuskel', 'M. semimembranosus'],
  ['Beinbizeps · langer Kopf', 'M. biceps femoris, caput longum'],
  ['Beinbizeps · kurzer Kopf', 'M. biceps femoris, caput breve'],
]);
mirrored('zwilling', [
  ['Innerer Kopf', 'Caput mediale'],
  ['Äußerer Kopf', 'Caput laterale'],
]);
mirrored('fibularis', [
  ['Langer Wadenbeinmuskel', 'M. fibularis longus'],
  ['Kurzer Wadenbeinmuskel', 'M. fibularis brevis'],
]);
mirrored('strecker', [
  ['Langer Großzehenstrecker', 'M. extensor hallucis longus'],
  ['Langer Zehenstrecker', 'M. extensor digitorum longus'],
  ['Kurzer Zehenstrecker', 'M. extensor digitorum brevis'],
  ['Kurzer Großzehenstrecker', 'M. extensor hallucis brevis'],
]);
mirrored('sohle', [
  ['Großzehenspreizer', 'M. abductor hallucis'],
  ['Kurzer Zehenbeuger', 'M. flexor digitorum brevis'],
  ['Kleinzehenspreizer', 'M. abductor digiti minimi pedis'],
  ['Kurzer Kleinzehenbeuger', 'M. flexor digiti minimi brevis pedis'],
  ...numerals.slice(0, 4).map((n): Name => ['Wurmmuskel ' + n, 'M. lumbricalis ' + n + ' pedis']),
  ...numerals
    .slice(0, 3)
    .map((n): Name => ['Sohlenseitiger Zwischenknochenmuskel ' + n, 'M. interosseus plantaris ' + n]),
  ['Kurzer Großzehenbeuger · innen', 'M. flexor hallucis brevis, caput mediale'],
  ['Kurzer Großzehenbeuger · außen', 'M. flexor hallucis brevis, caput laterale'],
  ['Großzehenanzieher · schräg', 'M. adductor hallucis, caput obliquum'],
  ['Großzehenanzieher · quer', 'M. adductor hallucis, caput transversum'],
  ['Fußrückenseitige Zwischenknochenmuskeln', 'Mm. interossei dorsales pedis'],
]);
mirrored('tiefe-wade', [
  ['Langer Großzehenbeuger', 'M. flexor hallucis longus'],
  ['Langer Zehenbeuger', 'M. flexor digitorum longus'],
  ['Hinterer Schienbeinmuskel', 'M. tibialis posterior'],
]);

term(61822, 'Weiße Substanz', 'Substantia alba');
term(
  86464,
  'Balken',
  'Corpus callosum',
  0,
  'Der Balken ist ein breites Bündel von Nervenfasern. Er verbindet die beiden Großhirnhälften.',
);
pair(72653, 72654, 'Obere Stirnwindung', 'Gyrus frontalis superior');
pair(72655, 72656, 'Mittlere Stirnwindung', 'Gyrus frontalis medius');
pair(
  72661,
  72662,
  'Vordere Zentralwindung',
  'Gyrus precentralis',
  'Die vordere Zentralwindung liegt unmittelbar vor der Zentralfurche und enthält den primären motorischen Kortex.',
);
pair(
  72665,
  72666,
  'Hintere Zentralwindung',
  'Gyrus postcentralis',
  'Hinter der Zentralfurche verarbeitet die Hirnrinde unter anderem Berührungsreize aus dem Körper.',
);
pair(72667, 72668, 'Überrandwindung', 'Gyrus supramarginalis');
pair(72669, 72670, 'Winkelwindung', 'Gyrus angularis');
pair(72685, 72686, 'Mittlere Schläfenwindung', 'Gyrus temporalis medius');
pair(72687, 72688, 'Untere Schläfenwindung', 'Gyrus temporalis inferior');
pair(72689, 72690, 'Spindelwindung', 'Gyrus fusiformis');
pair(72701, 72702, 'Seitliche Hirnoberfläche · Zuordnung offen', '');
pair(72705, 72706, 'Hippocampuswindung', 'Gyrus parahippocampalis');
pair(72717, 72718, 'Gürtelwindung', 'Gyrus cinguli');
pair(72800, 72801, 'Obere Schläfenwindung · vorn', 'Gyrus temporalis superior, pars anterior');
pair(72804, 72805, 'Obere Schläfenwindung · hinten', 'Gyrus temporalis superior, pars posterior');
pair(
  72975,
  72976,
  'Hinterhauptlappen',
  'Lobus occipitalis',
  'Im hinteren Bereich des Großhirns liegt die primäre Sehrinde. Sie verarbeitet Signale aus der Sehbahn.',
);
pair(72977, 72978, 'Inselrinde', 'Insula');
pair('BP50', 'BP49', 'Oberes Scheitelläppchen und Präcuneus', 'Lobulus parietalis superior et precuneus');
term('BP51', 'Orbitale und gerade Windungen', 'Gyri orbitales et gyrus rectus');
pair(
  72713,
  72714,
  'Hippocampus',
  'Hippocampus',
  'Der Hippocampus liegt tief im Schläfenlappen und ist an der Bildung neuer Gedächtnisinhalte beteiligt.',
);
pair(72826, 72827, 'Schweifkern', 'Nucleus caudatus');
pair(72828, 72829, 'Schalenkern', 'Putamen');
pair(72830, 72831, 'Blasser Kern', 'Globus pallidus');
pair(
  72832,
  72833,
  'Mandelkern',
  'Amygdala',
  'Der Mandelkern ist an der emotionalen Bewertung von Sinneseindrücken beteiligt.',
);
pair(72924, 72925, 'Hirngewölbe', 'Fornix');
term(61970, 'Gewölbekommissur', 'Commissura fornicis');
term(61961, 'Vordere Kommissur', 'Commissura anterior');
term(61844, 'Durchsichtige Scheidewand', 'Septum pellucidum');
pair(
  78449,
  78450,
  'Seitenventrikel',
  'Ventriculus lateralis',
  'Der Seitenventrikel ist ein mit Gehirnflüssigkeit gefüllter Hohlraum. Das Modell zeigt seine räumliche Form.',
);
term(62004, 'Verlängertes Mark', 'Medulla oblongata');
term(67943, 'Brücke', 'Pons');
term(62394, 'Hirnschenkel', 'Pedunculus cerebri');
term('61993nsn', 'Mittelhirn', 'Mesencephalon');
pair(258714, 258716, 'Thalamus', 'Thalamus');
term('62008nsn', 'Hypothalamus', 'Hypothalamus');
term(62033, 'Zirbeldrüse', 'Glandula pinealis');
term(13889, 'Hirnanhangsdrüse', 'Hypophysis');
term(78454, 'Dritter Ventrikel', 'Ventriculus tertius');
term(12513, 'Augäpfel', 'Bulbi oculi');
pair(50875, 50878, 'II · Sehnerv', 'Nervus opticus');
term(62045, 'Sehnervenkreuzung', 'Chiasma opticum');
pair(62382, 67936, 'Sehstrang', 'Tractus opticus');

term(
  7274,
  'Herzwand',
  'Paries cordis',
  0,
  'Die Muskelschicht der Herzwand zieht sich bei jedem Herzschlag zusammen. Blende die Wand aus, um die Klappen und Papillarmuskeln zu sehen.',
);
term(3802, 'Rechte Herzkranzarterie', 'A. coronaria dextra');
term(3818, 'Rechter Randast', 'R. marginalis dexter');
term(4685, 'Linke Herzkranzarterie', 'A. coronaria sinistra');
term('3840nsn', 'Hinterer Kammerast', 'R. interventricularis posterior');
term('3862nsn', 'Vorderer Kammerast', 'R. interventricularis anterior');
term(3895, 'Umlaufender Ast', 'R. circumflexus');
term(76994, 'Rechter hinterer Seitenast', 'R. posterolateralis dexter');
term(
  4706,
  'Koronarsinus',
  'Sinus coronarius',
  0,
  'Der Koronarsinus sammelt Blut aus den Herzvenen und mündet in den rechten Vorhof.',
);
term(4707, 'Große Herzvene', 'V. cardiaca magna');
term(4713, 'Mittlere Herzvene', 'V. cardiaca media');
term(71567, 'Vordere Herzvenen', 'Vv. cardiacae anteriores');
term(76751, 'Hintere Venen der linken Kammer', 'Vv. posteriores ventriculi sinistri');
pair(71669, 71670, 'Äste zur Kammerscheidewand', 'Rr. interventriculares septales');
term(
  7234,
  'Trikuspidalklappe',
  'Valva tricuspidalis',
  0,
  'Die Trikuspidalklappe liegt zwischen rechtem Vorhof und rechter Kammer. Wenn sich die Kammer zusammenzieht, schließt die Klappe den Weg zum Vorhof.',
);
term(
  7235,
  'Mitralklappe',
  'Valva mitralis',
  0,
  'Die beiden Segel der Mitralklappe trennen den linken Vorhof von der linken Kammer. Sehnenfäden verbinden sie mit den Papillarmuskeln.',
);
term(
  7246,
  'Pulmonalklappe',
  'Valva trunci pulmonalis',
  0,
  'Die Pulmonalklappe liegt am Ausgang der rechten Herzkammer. Beim Entspannen der Kammer verhindert sie den Rückfluss aus dem Lungenstamm.',
);
const papillary =
  'Papillarmuskeln spannen die Sehnenfäden der Segelklappen und verhindern, dass die Segel beim Zusammenziehen der Kammern in die Vorhöfe umschlagen.';
term(7260, 'Vorderer Papillarmuskel', 'M. papillaris anterior', -1, papillary);
term(7261, 'Hinterer Papillarmuskel', 'M. papillaris posterior', -1, papillary);
term(7262, 'Septaler Papillarmuskel', 'M. papillaris septalis', -1, papillary);
term(7266, 'Hinterer Papillarmuskel', 'M. papillaris posterior', 1, papillary);
term('9352nsn', 'Papillarmuskel', 'M. papillaris', 1, papillary);
term(3736, 'Aufsteigende Aorta', 'Aorta ascendens');
term(3768, 'Aortenbogen', 'Arcus aortae');
term(3784, 'Absteigende Aorta', 'Aorta descendens');
term('3932nsn', 'Arm-Kopf-Stamm', 'Truncus brachiocephalicus');
pair(3941, 4058, 'Gemeinsame Halsschlagader · unterer Abschnitt', 'A. carotis communis');
pair(3953, 4694, 'Schlüsselbeinarterie', 'A. subclavia');
pair(14752, 14753, 'Nierenarterie', 'A. renalis');
pair(14765, 14766, 'Gemeinsame Beckenarterie', 'A. iliaca communis');
pair(18806, 18807, 'Äußere Beckenarterie', 'A. iliaca externa');
pair(18809, 18810, 'Innere Beckenarterie', 'A. iliaca interna');
term(50737, 'Bauchhöhlenstamm', 'Truncus coeliacus');
term(14768, 'Linke Magenarterie', 'A. gastrica sinistra');
term(14771, 'Gemeinsame Leberarterie', 'A. hepatica communis');
term(14773, 'Milzarterie', 'A. splenica');
term(14749, 'Obere Gekrösearterie', 'A. mesenterica superior');
term(14750, 'Untere Gekrösearterie', 'A. mesenterica inferior');
term(4720, 'Obere Hohlvene', 'V. cava superior');
term(10951, 'Untere Hohlvene', 'V. cava inferior');
term(4751, 'Arm-Kopf-Vene', 'V. brachiocephalica dextra', -1);
term(4761, 'Arm-Kopf-Vene', 'V. brachiocephalica sinistra', 1);
pair(4754, 4762, 'Innere Halsvene · unterer Abschnitt', 'V. jugularis interna');
pair(4755, 4763, 'Schlüsselbeinvene', 'V. subclavia');
pair(14335, 14336, 'Nierenvene', 'V. renalis');
pair(18885, 18886, 'Äußere Beckenvene', 'V. iliaca externa');
pair(18887, 18888, 'Innere Beckenvene', 'V. iliaca interna');
pair(21387, 21388, 'Gemeinsame Beckenvene', 'V. iliaca communis');
pair(7333, 7370, 'Oberlappen', 'Lobus superior pulmonis');
term(7383, 'Mittellappen', 'Lobus medius pulmonis', -1);
pair(7337, 7371, 'Unterlappen', 'Lobus inferior pulmonis');
term(
  7206,
  'Zwölffingerdarm',
  'Duodenum',
  0,
  'Der erste Abschnitt des Dünndarms schließt an den Magen an. Hier gelangen Galle und Verdauungssäfte aus der Bauchspeicheldrüse zum Speisebrei.',
);
term(
  7207,
  'Leerdarm',
  'Jejunum',
  0,
  'Der mittlere Abschnitt des Dünndarms geht ohne scharfe Grenze in den Krummdarm über.',
);
term(
  7208,
  'Krummdarm',
  'Ileum',
  0,
  'Der letzte Abschnitt des Dünndarms mündet im rechten Unterbauch in den Dickdarm.',
);
term('14543nsn', 'Grimmdarm', 'Colon');
term(
  14542,
  'Wurmfortsatz',
  'Appendix vermiformis',
  0,
  'Der schmale Wurmfortsatz hängt am Blinddarm, dem ersten Teil des Dickdarms.',
);
term(14544, 'Mastdarm', 'Rectum');

for (const [source, title, latin, side] of [...nerveTerms, ...vesselTerms]) term(source, title, latin, side);
export const components: Record<string, Part[]> = {};
export const lookup: Record<string, Part> = { ...catalog };
for (const parent of parts) {
  if (parent.sources.length < 2) continue;
  components[parent.id] = parent.sources.map((src) => {
    const organ = organPieces[src];
    const term = organ ?? terms.get(src);
    if (!term) throw Error('Missing anatomical term for ' + src);
    const id = sourceId(src);
    const p: Part = {
      ...parent,
      title: term.title,
      latin: term.latin,
      side: term.side,
      text: term.text,
      id,
      parentId: parent.id,
      sources: [src],
      finish: organ?.finish ?? tissue(src, parent.finish),
      travel: [0, 0, 0],
    };
    if (!organ) p.text = description(p);
    lookup[id] = p;
    return p;
  });
}
export const leaves = parts.flatMap((p) => components[p.id] ?? [p]);

// Structures that are enclosed in the initial view. A single control
// exposes the set, while individual parts can still be hidden or isolated.
export const interiors: Record<string, string[]> = {
  herz: [7234, 7235, 7246, 7260, 7261, 7262, 7266, '9352nsn'].map(sourceId),
  grosshirn: [
    86464, 72977, 72978, 72713, 72714, 72826, 72827, 72828, 72829, 72830, 72831, 72832, 72833, 72924, 72925,
    61970, 61961, 61844, 78449, 78450,
  ].map(sourceId),
  schaedel: [52736, 52740, 9710, 53645, 53646, 53655, 53656, 54737, 54738].map(sourceId),
};
