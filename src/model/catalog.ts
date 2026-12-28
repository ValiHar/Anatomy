import { organs, organOf } from './organs.ts';
import type { Finish } from './materials.ts';
import { nerveParts } from './nerves.ts';
import { vesselParts } from './vessels.ts';

export const views = {
  uebersicht: 'Übersicht',
  skelett: 'Skelett',
  muskeln: 'Muskeln',
  organe: 'Organe',
  nerven: 'Nerven',
  blut: 'Kreislauf',
  atmung: 'Atmung',
};
export type View = keyof typeof views;
export const groups = {
  kopf: ['Schädel und Zähne', 'skelett', 7],
  rumpf: ['Wirbelsäule und Brustkorb', 'skelett', 7],
  arm: ['Schulter, Arm und Hand', 'skelett', 8],
  bein: ['Becken, Bein und Fuß', 'skelett', 8],
  stamm: ['Kopf- und Rumpfmuskeln', 'muskeln', 11],
  armmuskeln: ['Schulter- und Armmuskeln', 'muskeln', 11],
  beinmuskeln: ['Hüft- und Beinmuskeln', 'muskeln', 11],
  gehirn: ['Gehirn', 'organe', 13],
  kreislauf: ['Herz und Gefäße', 'organe', 19],
  atemwege: ['Lunge und Atemwege', 'organe', 22],
  verdauung: ['Verdauungsorgane und Milz', 'organe', 23],
  harnwege: ['Nieren und Harnwege', 'organe', 25],
  hirnnerven: ['Hirnnerven', 'nerven', 13],
  spinal: ['Rückenmark und Spinalnerven', 'nerven', 13],
  rumpfnerven: ['Hals- und Rumpfnerven', 'nerven', 13],
  armnerven: ['Arm- und Handnerven', 'nerven', 13],
  beinnerven: ['Bein- und Fußnerven', 'nerven', 13],
  kopfgefaesse: ['Kopf- und Hirngefäße', 'blut', 20],
  rumpfgefaesse: ['Rumpfgefäße', 'blut', 20],
  armgefaesse: ['Arm- und Handgefäße', 'blut', 20],
  beingefaesse: ['Bein- und Fußgefäße', 'blut', 20],
  willis: ['Willis-Kreis', 'blut', 20],
  portal: ['Pfortader und Lebervenen', 'blut', 20],
  thoraxnerven: ['Vagus und Zwerchfellnerv', 'nerven', 13],
} as const;
export type Group = keyof typeof groups;
export type Route = View | Group;
export type Vector = [number, number, number];
export type Sources = (number | string)[];
export interface Part {
  id: string;
  group: Group;
  title: string;
  latin: string;
  text: string;
  finish: Finish;
  sources: Sources;
  travel: Vector;
  side: -1 | 0 | 1;
  parentId?: string;
}
const entries: Part[] = [];
// Source numbers in this file refer to BodyParts3D 3.0 FMA filenames. Distances
// are illustrative offsets in mm, applied only in exploded views.
function add(
  group: Group,
  id: string,
  title: string,
  latin: string,
  text: string,
  finish: Finish,
  sources: Sources,
  travel: Vector,
  side: Part['side'] = 0,
) {
  entries.push({ group, id, title, latin, text, finish, sources, travel, side });
}
function pair(
  group: Group,
  id: string,
  title: string,
  latin: string,
  text: string,
  finish: Finish,
  right: Sources,
  [x, y, z]: Vector,
  left: Sources = right.map((n) => Number(n) + 1),
) {
  add(group, id + '-r', title, latin, text, finish, right, [-x, y, z], -1);
  add(group, id + '-l', title, latin, text, finish, left, [x, y, z], 1);
}
function range(from: number, to: number) {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}
add(
  'kopf',
  'schaedel',
  'Schädel',
  'Cranium',
  '21 Knochen ohne Unterkiefer. Mit dem beweglichen Unterkiefer zählt man beim Erwachsenen üblicherweise 22 Schädelknochen.',
  'bone',
  [
    52734,
    52735,
    52736,
    52738,
    52739,
    52740,
    9710,
    52788,
    52789,
    52892,
    52893,
    ...range(53645, 53650),
    53655,
    53656,
    54737,
    54738,
  ],
  [0, 245, -30],
);
add(
  'kopf',
  'kiefer',
  'Unterkiefer',
  'Mandibula',
  'Der Unterkiefer trägt die untere Zahnreihe. Die Kaumuskeln heben und verschieben ihn beim Kauen.',
  'bone',
  [52748],
  [0, 135, 110],
);
add(
  'kopf',
  'oben',
  'Obere Zahnreihe',
  'Dentes superiores',
  'Die oberen Zähne sitzen im Oberkiefer. Schneide- und Eckzähne zerteilen die Nahrung, Backenzähne zermahlen sie.',
  'enamel',
  [...range(55680, 55683), ...range(55688, 55691), ...range(55697, 55700), 55798, 55799],
  [110, 175, 90],
);
add(
  'kopf',
  'unten',
  'Untere Zahnreihe',
  'Dentes inferiores',
  'Die unteren Zähne bewegen sich mit dem Unterkiefer. Das Modell zeigt je sieben Zähne pro Kieferhälfte.',
  'enamel',
  [55686, 55687, ...range(55692, 55695), ...range(55703, 55706), ...range(57140, 57143)],
  [-110, 170, 90],
);
add(
  'rumpf',
  'hals',
  'Halswirbelsäule',
  'Vertebrae cervicales',
  'Die sieben Halswirbel tragen den Kopf. Die beiden obersten Wirbel, Atlas und Axis, ermöglichen Nicken und Drehen.',
  'bone',
  [...range(12519, 12525)],
  [0, 44, 0],
);
add(
  'rumpf',
  'brustwirbel',
  'Brustwirbelsäule',
  'Vertebrae thoracicae',
  'An den zwölf Brustwirbeln setzen die Rippen an. Gemeinsam bilden sie den hinteren Teil des Brustkorbs.',
  'bone',
  [9165, 9187, 9209, 9248, 9922, 9945, 9968, 9991, 10014, 10037, 10059, 10081],
  [0, 0, -40],
);
add(
  'rumpf',
  'lenden',
  'Lendenwirbelsäule',
  'Vertebrae lumbales',
  'Die fünf kräftigen Lendenwirbel tragen einen großen Teil der Last des Oberkörpers.',
  'bone',
  range(13072, 13076),
  [0, -45, 0],
);
add(
  'rumpf',
  'scheiben',
  'Bandscheiben',
  'Disci intervertebrales',
  'Zwischen den Wirbelkörpern verteilen elastische Bandscheiben den Druck und erlauben kleine Bewegungen.',
  'cartilage',
  [25058, ...range(13896, 13900), 10458, 13495, ...range(13500, 13509), ...range(16033, 16037)],
  [100, 0, 180],
);
pair(
  'rumpf',
  'rippen',
  'Rippen',
  'Costae',
  'Zwölf Rippenpaare schützen Herz und Lunge. Beim Einatmen hebt sich der Brustkorb und schafft Platz für die Lungen.',
  'bone',
  [7857, 7882, 7909, 7957, 8066, 8175, 8229, 8283, 8364, 8445, 8531, 8533],
  [293, 12, 0],
  [7987, 8012, 8039, 8148, 8093, 8202, 8256, 8310, 8391, 8472, 8532, 8534],
);
pair(
  'rumpf',
  'knorpel',
  'Rippenknorpel',
  'Cartilagines costales',
  'Die Knorpel der ersten sieben Rippenpaare verbinden diese direkt mit dem Brustbein. Sie geben dem Brustkorb Elastizität.',
  'cartilage',
  [7875, 7886, 7913, 7976, 8070, 8194, 8248, 'BP28'],
  [148, 0, 110],
  [8005, 8031, 8058, 8167, 8112, 8221, 8275, 'BP24'],
);
add(
  'rumpf',
  'brustbein',
  'Brustbein',
  'Sternum',
  'Der flache Knochen an der Vorderseite des Brustkorbs verbindet die beiden Schlüsselbeine und die oberen Rippenknorpel.',
  'bone',
  [7486, 7487, 7488],
  [-95, 12, 240],
);
pair(
  'arm',
  'schluesselbein',
  'Schlüsselbein',
  'Clavicula',
  'Zwischen Brustbein und Schulterblatt hält das Schlüsselbein die Schulter auf Abstand zum Brustkorb.',
  'bone',
  [13322],
  [215, 118, 80],
);
pair(
  'arm',
  'schulterblatt',
  'Schulterblatt',
  'Scapula',
  'Das Schulterblatt gleitet über die Rückseite des Brustkorbs. Seine Gelenkpfanne nimmt den Kopf des Oberarmknochens auf.',
  'bone',
  [13395],
  [392, 228, -170],
);
pair(
  'arm',
  'oberarm',
  'Oberarmknochen',
  'Humerus',
  'Der Oberarmknochen reicht von der Schulter zum Ellenbogen. Dort trifft er auf Elle und Speiche.',
  'bone',
  [23130],
  [358, 0, 0],
);
pair(
  'arm',
  'speiche',
  'Speiche',
  'Radius',
  'Die Speiche liegt in anatomischer Grundstellung auf der Daumenseite. Beim Drehen der Hand kreuzt sie die Elle.',
  'bone',
  [23464],
  [410, -84, 75],
);
pair(
  'arm',
  'elle',
  'Elle',
  'Ulna',
  'Die Elle bildet mit dem Oberarmknochen ein Scharnier. Ihr oberes Ende ist als Ellenbogenspitze zu spüren.',
  'bone',
  [23467],
  [300, -84, -45],
);
pair(
  'arm',
  'handwurzel',
  'Handwurzel',
  'Ossa carpi',
  'Acht kleine Knochen in zwei Reihen vermitteln zwischen Unterarm und Mittelhand.',
  'bone',
  [24435, 24437, 24439, 24441, 24443, 23725, 24446, 24448],
  [330, -110, 0],
  [24436, 24438, 24440, 24442, 24444, 24445, 24447, 24449],
);
pair(
  'arm',
  'mittelhand',
  'Mittelhand',
  'Ossa metacarpi',
  'Fünf Mittelhandknochen stützen die Handfläche. Ihre Köpfe bilden die Knöchel der Faust.',
  'bone',
  [24464, 24466, 24468, 24470, 24472],
  [330, -145, 15],
);
pair(
  'arm',
  'finger',
  'Fingerknochen',
  'Phalanges manus',
  'Der Daumen hat zwei Glieder, die anderen Finger haben jeweils drei. Ihre Gelenke ermöglichen das Greifen.',
  'bone',
  range(24450, 24463),
  [330, -213, 30],
  [23938, 23940, 23942, 23944, 23951, 23953, 23955, 23957, 23959, 65470, 66791, 71908, 71915, 71916],
);
add(
  'bein',
  'kreuzbein',
  'Kreuzbein',
  'Os sacrum',
  'Das Kreuzbein besteht aus verschmolzenen Wirbeln und leitet das Gewicht des Rumpfes auf die beiden Hüftbeine weiter.',
  'bone',
  [16202],
  [0, -110, -100],
);
pair(
  'bein',
  'becken',
  'Hüftbein',
  'Os coxae',
  'Darmbein, Sitzbein und Schambein bilden zusammen ein Hüftbein. In seiner Pfanne bewegt sich der Oberschenkelkopf.',
  'bone',
  [16586],
  [128, -110, 0],
);
pair(
  'bein',
  'femur',
  'Oberschenkelknochen',
  'Femur',
  'Der längste Knochen des Körpers verbindet Hüfte und Knie. Sein kugeliger Kopf passt in die Gelenkpfanne des Hüftbeins.',
  'bone',
  [24474],
  [165, -220, 0],
);
pair(
  'bein',
  'knie',
  'Kniescheibe',
  'Patella',
  'Dieser Knochen liegt in der Sehne des Quadrizeps. Er vergrößert den Hebelarm des Muskels beim Strecken des Knies.',
  'bone',
  [24486],
  [300, -230, 150],
);
pair(
  'bein',
  'schienbein',
  'Schienbein',
  'Tibia',
  'Das Schienbein trägt den größten Teil der Last im Unterschenkel. Sein unteres Ende bildet den Innenknöchel.',
  'bone',
  [24477],
  [123, -288, 0],
);
pair(
  'bein',
  'wade',
  'Wadenbein',
  'Fibula',
  'Der schlanke Knochen liegt außen neben dem Schienbein. Er bildet den Außenknöchel und stabilisiert das Sprunggelenk.',
  'bone',
  [24480],
  [222, -288, 5],
);
pair(
  'bein',
  'fusswurzel',
  'Fußwurzel',
  'Ossa tarsi',
  'Sieben Knochen, darunter Sprungbein und Fersenbein, verbinden den Unterschenkel mit dem Mittelfuß.',
  'bone',
  [24482, 24497, 24500, 24521, 24523, 24525, 24528],
  [146, -340, 0],
);
pair(
  'bein',
  'mittelfuss',
  'Mittelfuß',
  'Ossa metatarsi',
  'Die fünf Mittelfußknochen bilden einen Teil des Fußgewölbes und übertragen die Last beim Abrollen.',
  'bone',
  [24507, 24509, 24511, 24513, 24515],
  [178, -415, 46],
);
pair(
  'bein',
  'zehen',
  'Zehenknochen',
  'Phalanges pedis',
  'Die Großzehe hat zwei Glieder. Beim Abstoßen vom Boden trägt sie einen großen Teil der Last.',
  'bone',
  [43253, 32634, 32636, 32638, 32640, 32642, 32644, 32646, 230986, 32650, 32652, 32654, 32656, 32658],
  [210, -468, 80],
  [43254, 32635, 32637, 32639, 32641, 32643, 32645, 32647, 230988, 32651, 32653, 32655, 32657, 32659],
);

add(
  'stamm',
  'gesicht',
  'Mimische Muskeln',
  'Musculi faciei',
  'Die mimischen Muskeln bewegen unter anderem Augenlider, Lippen und Mundwinkel. Viele ihrer Fasern setzen direkt an der Haut an.',
  'muscleLight',
  [
    46759,
    46760,
    46782,
    46783,
    46785,
    46786,
    46796,
    46797,
    46803,
    46804,
    46806,
    46807,
    ...range(46812, 46815),
    46817,
    46818,
    46823,
    46824,
    46826,
    46827,
    46829,
    46830,
    46835,
    46836,
    46839,
    46840,
    55606,
    55607,
    46841,
  ],
  [0, 380, 145],
);
add(
  'stamm',
  'zwischenrippen',
  'Zwischenrippenmuskeln',
  'Mm. intercostales',
  'Die Muskeln zwischen benachbarten Rippen bilden mehrere Schichten und wirken an der Atembewegung des Brustkorbs mit.',
  'muscle',
  [9756, 9757, 9758],
  [0, -760, 130],
);
pair(
  'stamm',
  'strecksystem',
  'Rückenstrecker',
  'M. erector spinae',
  'Drei Muskelzüge verlaufen längs der Wirbelsäule. Gemeinsam richten sie den Rumpf auf, einseitig neigen sie ihn zur Seite.',
  'muscleDeep',
  [22740, 22742, 22744, 22751, 22757, 22754, 22779, 22781],
  [619, 20, -260],
  [22741, 22743, 22745, 22753, 22758, 22756, 22780, 22782],
);
pair(
  'stamm',
  'bauchtief',
  'Tiefe Bauchwand',
  'M. obliquus internus et M. transversus abdominis',
  'Unter dem äußeren schrägen Bauchmuskel liegen die innere schräge und die quere Muskelschicht. Sie helfen, den Rumpf zu stabilisieren.',
  'muscleDeep',
  [13892, 22344],
  [330, -326, 130],
);
pair(
  'stamm',
  'schlaefe',
  'Schläfenmuskel',
  'M. temporalis',
  'Der fächerförmige Muskel hebt den Unterkiefer und kann ihn nach hinten ziehen.',
  'muscle',
  [49007],
  [-8, 122, 0],
);
pair(
  'stamm',
  'kauen',
  'Kaumuskel',
  'M. masseter',
  'Vom Jochbogen zieht dieser kräftige Muskel zum Unterkiefer. Er schließt den Mund beim Zubeißen.',
  'muscleLight',
  [49001, 49004],
  [61, 91, 85],
);
pair(
  'stamm',
  'kopfwender',
  'Kopfwender',
  'M. sternocleidomastoideus',
  'Zieht sich eine Seite zusammen, neigt sich der Kopf zu dieser Seite und das Gesicht dreht sich zur Gegenseite.',
  'muscleLight',
  [13408],
  [22, 2, 55],
);
pair(
  'stamm',
  'trapez',
  'Trapezmuskel',
  'M. trapezius',
  'Je nach Faserverlauf hebt oder senkt er das Schulterblatt oder zieht es zur Wirbelsäule.',
  'muscle',
  [33581, 33584, 33586],
  [147, 432, -110],
  [33583, 33585, 33587],
);
pair(
  'stamm',
  'brust',
  'Großer Brustmuskel',
  'M. pectoralis major',
  'Der große Brustmuskel zieht den Oberarm zum Rumpf und dreht ihn nach innen.',
  'muscleLight',
  [34690, 79979, 45874],
  [344, 385, 170],
);
pair(
  'stamm',
  'kleinbrust',
  'Kleiner Brustmuskel',
  'M. pectoralis minor',
  'Unter dem großen Brustmuskel verläuft er von den Rippen zum Schulterblatt und zieht es nach vorn und unten.',
  'muscleDeep',
  [13375],
  [101, 140, 90],
);
pair(
  'stamm',
  'saege',
  'Vorderer Sägemuskel',
  'M. serratus anterior',
  'Seine Zacken setzen an den Rippen an. Er zieht das Schulterblatt nach vorn und hält es am Brustkorb.',
  'muscle',
  [13398],
  [465, 65, 0],
);
pair(
  'stamm',
  'ruecken',
  'Breiter Rückenmuskel',
  'M. latissimus dorsi',
  'Er zieht den angehobenen Arm nach unten und hinten, etwa beim Klettern.',
  'muscle',
  [13358],
  [309, 179, -152],
);
pair(
  'stamm',
  'bauch',
  'Gerader Bauchmuskel',
  'M. rectus abdominis',
  'Der gerade Bauchmuskel verläuft vom Schambein zum Brustkorb. Er beugt den Rumpf nach vorn.',
  'muscleLight',
  [13377],
  [17, 42, 115],
);
pair(
  'stamm',
  'seitlich',
  'Äußerer schräger Bauchmuskel',
  'M. obliquus externus abdominis',
  'Er spannt die Bauchwand und dreht den Oberkörper zur Gegenseite.',
  'muscle',
  [13336],
  [139, 61, 100],
);

pair(
  'armmuskeln',
  'delta',
  'Deltamuskel',
  'M. deltoideus',
  'Der Deltamuskel umgibt das Schultergelenk. Sein mittlerer Teil hebt den Arm seitlich an.',
  'muscleLight',
  [34680, 34682, 34684],
  [-30, 203, 40],
);
pair(
  'armmuskeln',
  'manschette',
  'Rotatorenmanschette',
  '',
  'Vier Muskeln führen den Oberarmkopf in der Gelenkpfanne und helfen beim Drehen und Anheben des Arms.',
  'muscleDeep',
  [13414, 32544, 32547, 32553],
  [184, 199, -36],
);
pair(
  'armmuskeln',
  'bizeps',
  'Bizeps',
  'M. biceps brachii',
  'Seine beiden Köpfe entspringen am Schulterblatt. Der Bizeps beugt den Ellenbogen und dreht die Handfläche nach oben.',
  'muscle',
  [37684, 37686],
  [-101, 8, 114],
);
pair(
  'armmuskeln',
  'trizeps',
  'Trizeps',
  'M. triceps brachii',
  'Die drei Köpfe des Trizeps münden in eine gemeinsame Sehne an der Elle. Er streckt den Ellenbogen.',
  'muscleDeep',
  [37695, 37697, 37699],
  [177, -4, -107],
);
pair(
  'armmuskeln',
  'beuger',
  'Oberarmmuskel',
  'M. brachialis',
  'Dieser Muskel liegt unter dem Bizeps. Er beugt den Ellenbogen unabhängig von der Drehung des Unterarms.',
  'muscleLight',
  [37668],
  [22, 92, 0],
);
pair(
  'armmuskeln',
  'speichenmuskel',
  'Oberarmspeichenmuskel',
  'M. brachioradialis',
  'Er verbindet den Oberarm mit der Speiche und unterstützt die Beugung im Ellenbogengelenk.',
  'muscleLight',
  [38486],
  [143, -193, 0],
);
pair(
  'armmuskeln',
  'handbeuger',
  'Unterarmbeuger',
  'Flexores antebrachii',
  'Die hier gezeigten Beuger verlaufen an der Innenseite des Unterarms. Ihre langen Sehnen bewegen Hand und Finger.',
  'muscle',
  [38460, 38463, 38479, 38482, 38617, 38619, 38638, 38640],
  [-146, -113, 90],
  [38461, 38464, 38480, 38484, 38618, 38620, 38639, 38641],
);
pair(
  'armmuskeln',
  'handstrecker',
  'Unterarmstrecker',
  'Extensores antebrachii',
  'Diese Muskeln an der Rückseite des Unterarms strecken Handgelenk oder Finger.',
  'muscleDeep',
  [38495, 38498, 38501, 38504, 38519, 38522, 38525],
  [-9, -120, -98],
);
pair(
  'armmuskeln',
  'handmuskel',
  'Handmuskeln',
  'Musculi manus',
  'Die kurzen Handmuskeln bewegen die Finger gegeneinander. Sie ermöglichen fein abgestimmte Griffe.',
  'muscleLight',
  [37386, 37390, 37396, 37398, 37400, 42398, 42402, 42404, 46110, 46121, 46123, 65198],
  [-88, -303, 20],
);

pair(
  'beinmuskeln',
  'hueftbeuger',
  'Hüftbeuger',
  'M. iliopsoas',
  'Der große Lendenmuskel und der Darmbeinmuskel ziehen gemeinsam zum Oberschenkel. Sie heben das Bein in der Hüfte an.',
  'muscleDeep',
  [22322, 22342],
  [10, 206, 10],
);
pair(
  'beinmuskeln',
  'gesaess',
  'Großer Gesäßmuskel',
  'M. gluteus maximus',
  'Er streckt das Hüftgelenk, etwa beim Aufstehen und Treppensteigen.',
  'muscleLight',
  [22328],
  [181, 308, -103],
);
pair(
  'beinmuskeln',
  'abduktoren',
  'Seitliche Gesäßmuskeln',
  'Mm. glutei medius et minimus',
  'Sie führen das Bein zur Seite und halten beim Gehen das Becken über dem Standbein stabil.',
  'muscle',
  [22330, 22332],
  [324, 269, 38],
);
pair(
  'beinmuskeln',
  'quadrizeps',
  'Quadrizeps',
  'M. quadriceps femoris',
  'Die vier Muskelköpfe an der Vorderseite des Oberschenkels strecken das Knie. Der gerade Anteil beugt zusätzlich die Hüfte.',
  'muscleLight',
  [38928, 38930, 38932, 38934],
  [-15, 25, 122],
);
pair(
  'beinmuskeln',
  'schneider',
  'Schneidermuskel',
  'M. sartorius',
  'Der lange, schmale Muskel verläuft schräg über den Oberschenkel. Er beugt Hüfte und Knie.',
  'muscleDeep',
  [22354],
  [163, 16, 178],
);
pair(
  'beinmuskeln',
  'adduktoren',
  'Adduktoren',
  'Adductores femoris',
  'Diese Muskeln an der Innenseite des Oberschenkels führen das Bein zur Körpermitte.',
  'muscle',
  [22452, 22456, 22459, 43883],
  [311, 104, -50],
  [22454, 22457, 22460, 43884],
);
pair(
  'beinmuskeln',
  'beinbeuger',
  'Hintere Oberschenkelmuskeln',
  '',
  'Die vier Modelle zeigen drei Muskeln. Der Beinbizeps ist in zwei Köpfe aufgeteilt. Die vom Sitzbein ausgehenden Anteile strecken die Hüfte.',
  'muscle',
  [22358, 22448, 45888, 45891],
  [436, 101, -93],
);
pair(
  'beinmuskeln',
  'band',
  'Iliotibialband',
  'Tractus iliotibialis',
  'Dieser kräftige Bindegewebszug an der Außenseite des Oberschenkels reicht bis zum Schienbein.',
  'tendon',
  [58776],
  [524, -12, 0],
);
pair(
  'beinmuskeln',
  'zwilling',
  'Zwillingswadenmuskel',
  'M. gastrocnemius',
  'Er hebt die Ferse beim Abstoßen vom Boden. Da er auch über das Knie zieht, kann er das Knie beugen.',
  'muscle',
  [45957, 45960],
  [-9, -168, -116],
);
pair(
  'beinmuskeln',
  'scholle',
  'Schollenmuskel',
  'M. soleus',
  'Dieser tiefe Wadenmuskel hilft beim Stehen und hebt zusammen mit dem Zwillingswadenmuskel die Ferse.',
  'muscleDeep',
  [22558],
  [263, -99, -40],
);
pair(
  'beinmuskeln',
  'achilles',
  'Achillessehne',
  'Tendo calcaneus',
  'Die Achillessehne überträgt die Kraft der Wadenmuskeln auf das Fersenbein.',
  'tendon',
  [258847],
  [-4, -257, -116],
  [264844],
);
pair(
  'beinmuskeln',
  'fussheber',
  'Vorderer Schienbeinmuskel',
  'M. tibialis anterior',
  'Beim Gehen hebt er den Fuß an, damit die Zehen in der Schwungphase den Boden passieren.',
  'muscleLight',
  [22544],
  [131, -95, 87],
);
pair(
  'beinmuskeln',
  'fibularis',
  'Wadenbeinmuskeln',
  'Mm. fibulares longus et brevis',
  'Diese Muskeln heben den äußeren Fußrand und helfen, den Fuß nach unten zu bewegen.',
  'muscle',
  [22552, 22554],
  [378, -78, 10],
);
pair(
  'beinmuskeln',
  'strecker',
  'Zehenstrecker',
  'Extensores digitorum et hallucis',
  'Lange Sehnen ziehen über den Fußrücken bis zu den Zehen. Sie heben die Zehen an.',
  'muscleLight',
  [22546, 22548, 51142, 51144],
  [527, -87, 84],
);

pair(
  'beinmuskeln',
  'sohle',
  'Fußsohlenmuskeln',
  'Musculi plantae',
  'Mehrere Muskelschichten unter dem Fuß bewegen die Zehen und stützen die Fußgewölbe.',
  'muscle',
  [
    37459, 37461, 37463, 37471, 37717, 37719, 37485, 37483, 37745, 37743, 37741, 45971, 45973, 46018, 46020,
    74140,
  ],
  [227, -310, 100],
);
pair(
  'beinmuskeln',
  'tiefe-wade',
  'Tiefe Wadenmuskeln',
  'Flexores profundi cruris',
  'Ihre Sehnen verlaufen hinter dem Innenknöchel zum Fuß. Die langen Zehenbeuger ziehen weiter zu den Zehen.',
  'muscleDeep',
  [65014, 65016, 65018],
  [660, -109, -110],
);
add(
  'gehirn',
  'grosshirn',
  'Großhirn',
  'Cerebrum',
  'Die gefaltete Großhirnrinde verarbeitet Sinneseindrücke und spielt eine wichtige Rolle für Sprache, Denken und willkürliche Bewegungen.',
  'brain',
  [
    61822,
    86464,
    ...range(72653, 72656),
    72661,
    72662,
    ...range(72665, 72670),
    ...range(72685, 72690),
    72701,
    72702,
    72705,
    72706,
    72717,
    72718,
    72800,
    72801,
    72804,
    72805,
    ...range(72975, 72978),
    'BP49',
    'BP50',
    'BP51',
    72713,
    72714,
    ...range(72826, 72833),
    72924,
    72925,
    61970,
    61961,
    61844,
    78449,
    78450,
  ],
  [1, 142, 0],
);
add(
  'gehirn',
  'kleinhirn',
  'Kleinhirn',
  'Cerebellum',
  'Das Kleinhirn stimmt Bewegungen aufeinander ab. Es hilft beim Halten des Gleichgewichts und beim Erlernen neuer Bewegungsabläufe.',
  'cerebellum',
  [67944],
  [-154, 102, -55],
);
add(
  'gehirn',
  'hirnstamm',
  'Hirnstamm',
  'Truncus encephali',
  'Der Hirnstamm besteht aus Mittelhirn, Brücke und verlängertem Mark. Die Hirnschenkel sind Teil des Mittelhirns. Hier liegen Zentren, die Atmung und Kreislauf mitsteuern.',
  'stem',
  [62004, 67943, 62394, '61993nsn'],
  [156, 110, 34],
);
add(
  'gehirn',
  'zwischenhirn',
  'Zwischenhirn und Hypophyse',
  'Diencephalon et hypophysis',
  'Der Thalamus leitet viele Sinneseindrücke zur Großhirnrinde weiter. Der Hypothalamus steuert unter anderem die Hormonausschüttung der Hypophyse.',
  'stem',
  [258714, 258716, '62008nsn', 62033, 13889, 78454],
  [251, 104, 75],
);
add(
  'gehirn',
  'sehbahn',
  'Augen und Sehbahn',
  'Bulbi oculi et via optica',
  'Vom Auge ziehen die Sehnerven zur Sehnervenkreuzung. Die Sehstränge führen die Signale beider Augen weiter.',
  'tendon',
  [12513, 50875, 50878, 62045, 62382, 67936],
  [-284, 130, 80],
);
add(
  'kreislauf',
  'herz',
  'Herz',
  'Cor',
  'Die rechte Herzhälfte pumpt sauerstoffarmes Blut zur Lunge. Die linke treibt sauerstoffreiches Blut durch die Aorta in den Körper. Öffne die Innenansicht für die Mitral-, Trikuspidal- und Pulmonalklappe. Alle vier Klappen und die Kammern findest du im Herzaufbau.',
  'heart',
  [
    7274,
    3802,
    3818,
    4685,
    '3840nsn',
    '3862nsn',
    3895,
    76994,
    4706,
    4707,
    4713,
    71567,
    76751,
    71669,
    71670,
    7234,
    7235,
    7246,
    7260,
    7261,
    7262,
    7266,
    '9352nsn',
  ],
  [-22, -84, 175],
);
add(
  'kreislauf',
  'aorta',
  'Aorta und Äste',
  'Aorta',
  'Die Aorta beginnt an der linken Herzkammer. Sie zieht in einem Bogen nach hinten und verläuft vor der Wirbelsäule in den Bauchraum.',
  'artery',
  [
    3736,
    3768,
    3784,
    '3932nsn',
    3941,
    4058,
    3953,
    4694,
    14752,
    14753,
    14765,
    14766,
    18806,
    18807,
    18809,
    18810,
    50737,
    14768,
    14771,
    14773,
    14749,
    14750,
  ],
  [233, -168, -15],
);
add(
  'kreislauf',
  'vene',
  'Hohlvenen und Zuflüsse',
  'Venae cavae',
  'Die obere und untere Hohlvene führen Blut aus dem Körper zum rechten Vorhof zurück. Das Modell zeigt auch einige ihrer Zuflüsse.',
  'vein',
  [4720, 10951, 4751, 4761, 4754, 4762, 4755, 4763, 14335, 14336, 18885, 18886, 18887, 18888, 21387, 21388],
  [-239, -172, -120],
);
add(
  'kreislauf',
  'lungenarterie',
  'Lungenarterien',
  'Arteriae pulmonales',
  'Vom rechten Herzen fließt sauerstoffarmes Blut über die Lungenarterien zu den beiden Lungenflügeln.',
  'vein',
  [66326],
  [-264, 154, 42],
);
add(
  'kreislauf',
  'lungenvene',
  'Lungenvenen',
  'Venae pulmonales',
  'Die Lungenvenen führen das sauerstoffreiche Blut von der Lunge in den linken Vorhof des Herzens.',
  'artery',
  [66643],
  [265, 154, -55],
);

add(
  'atemwege',
  'luftroehre',
  'Luftröhre',
  'Trachea',
  'Die Luftröhre führt die Atemluft vom Kehlkopf zu den beiden Hauptbronchien. Knorpelspangen halten sie offen.',
  'airway',
  [7394],
  [1, 212, 55],
);
add(
  'atemwege',
  'bronchien',
  'Bronchien',
  'Bronchi',
  'Die Bronchien verzweigen sich in der Lunge wie ein Baum und verteilen die Luft bis in kleinere Atemwege.',
  'cartilage',
  [7409],
  [-1, 118, 112],
);
add(
  'atemwege',
  'lunge-r',
  'Lungenflügel',
  'Pulmo dexter',
  'Der rechte Lungenflügel hat drei Lappen. In den Lungenbläschen gelangt Sauerstoff ins Blut und Kohlendioxid in die Ausatemluft.',
  'lung',
  [7333, 7383, 7337],
  [-422, 115, 14],
  -1,
);
add(
  'atemwege',
  'lunge-l',
  'Lungenflügel',
  'Pulmo sinister',
  'Der linke Lungenflügel hat zwei Lappen. Die Einbuchtung an seiner Vorderkante lässt dem Herzen Platz.',
  'lung',
  [7370, 7371],
  [422, 116, 14],
  1,
);
add(
  'atemwege',
  'zwerchfell',
  'Zwerchfell',
  'Diaphragma',
  'Diese Muskelplatte trennt Brust- und Bauchraum. Beim Einatmen zieht sie sich zusammen und senkt sich. Dadurch vergrößert sich der Brustraum.',
  'diaphragm',
  [13295],
  [1, -147, 0],
);

add(
  'verdauung',
  'speiseroehre',
  'Speiseröhre',
  'Oesophagus',
  'Hinter der Luftröhre verläuft die Speiseröhre. Muskelwellen befördern geschluckte Nahrung in den Magen.',
  'stomach',
  [7131],
  [-355, -259, -127],
);
add(
  'verdauung',
  'leber',
  'Leber',
  'Hepar',
  'Die Leber verarbeitet Nährstoffe aus dem Darm, speichert Energie und bildet Galle für die Fettverdauung.',
  'liver',
  [7197],
  [-476, -12, 55],
);
add(
  'verdauung',
  'galle',
  'Gallenblase',
  'Vesica biliaris',
  'Die kleine Blase an der Leberunterseite speichert und konzentriert Galle. Sie gibt sie bei Bedarf in den Zwölffingerdarm ab.',
  'bile',
  [7202],
  [-438, -147, 135],
);
add(
  'verdauung',
  'magen',
  'Magen',
  'Gaster',
  'Der Magen nimmt Nahrung aus der Speiseröhre auf, durchmischt sie mit Magensaft und gibt den Brei portionsweise an den Dünndarm weiter.',
  'stomach',
  [7148],
  [433, -17, 100],
);
add(
  'verdauung',
  'pankreas',
  'Bauchspeicheldrüse',
  'Pancreas',
  'Die Drüse hinter dem Magen gibt Verdauungsenzyme in den Dünndarm ab. Ihre Hormone, darunter Insulin, regulieren den Blutzucker.',
  'pancreas',
  ['7198nsn'],
  [-4, -278, 130],
);
add(
  'verdauung',
  'duenndarm',
  'Dünndarm',
  'Intestinum tenue',
  'Im Zwölffingerdarm, Leerdarm und Krummdarm wird Nahrung weiter zerlegt. Über die Darmwand gelangt der Großteil der Nährstoffe in Blut und Lymphe.',
  'intestine',
  [7206, 7207, 7208],
  [-152, -472, 125],
);
add(
  'verdauung',
  'dickdarm',
  'Dickdarm',
  'Intestinum crassum',
  'Der Dickdarm rahmt die Schlingen des Dünndarms ein. Er nimmt Wasser und Salze auf und dickt den Darminhalt ein.',
  'colon',
  ['14543nsn', 14542, 14544],
  [147, -461, -25],
);
add(
  'verdauung',
  'milz',
  'Milz',
  'Splen',
  'Die Milz liegt links neben dem Magen und gehört zum lymphatischen System. Sie filtert das Blut und baut alte rote Blutkörperchen ab.',
  'spleen',
  [7196],
  [441, -178, -110],
);
pair(
  'harnwege',
  'niere',
  'Niere',
  'Ren',
  'Die Nieren liegen an der hinteren Bauchwand. Sie filtern das Blut, bilden Urin und regeln den Wasser- und Salzhaushalt.',
  'kidney',
  [7204],
  [335, -229, -80],
);
pair(
  'harnwege',
  'harnleiter',
  'Harnleiter',
  'Ureter',
  'Muskelwellen transportieren den Urin vom Nierenbecken zur Harnblase.',
  'urinary',
  [15571],
  [354, -367, 10],
);
add(
  'harnwege',
  'blase',
  'Harnblase',
  'Vesica urinaria',
  'Die dehnbare Harnblase sammelt den Urin aus beiden Harnleitern. Beim Entleeren zieht sich ihre Muskelwand zusammen.',
  'urinary',
  [15900],
  [1, -445, 15],
);

add(
  'stamm',
  'lineaalba',
  'Weiße Linie',
  'Linea alba',
  'In der vorderen Mittellinie verflechten sich Sehnenplatten der seitlichen Bauchmuskeln. Die Linea alba verbindet die beiden Rektusscheiden vom Schwertfortsatz bis zum Schambein. Die Sehnenplatten sind nicht vollständig modelliert.',
  'tendon',
  [11336],
  [1250, 350, 55],
);
add(
  'kopf',
  'zungenbein',
  'Zungenbein',
  'Os hyoideum',
  'Das Zungenbein liegt unterhalb des Unterkiefers im vorderen Hals. Muskeln und Bänder halten es in Position. Es unterstützt die Bewegung von Zunge und Kehlkopf beim Schlucken.',
  'bone',
  [52749],
  [398, 140, 0],
);
entries.push(...nerveParts, ...vesselParts);
// Study meshes are packed for offline use, but belong to separate references.
export const bodyParts = entries;
export const parts = [...bodyParts, ...Object.values(organs).map((o) => o.model)];
export const catalog: Record<string, Part> = Object.fromEntries(parts.map((p) => [p.id, p]));

export type Layer = 'all' | 'central' | 'peripheral' | 'arteries' | 'veins';
export function layerOf(p: Part): Layer {
  if (organOf(p)) return 'all';
  if (p.parentId) return layerOf(catalog[p.parentId]);
  if (p.group === 'gehirn' || p.id === 'rueckenmark') return 'central';
  if (groups[p.group][1] === 'nerven') return 'peripheral';
  // The pulmonary vessels are coloured by oxygenation, not vessel type.
  if (p.id === 'lungenarterie') return 'arteries';
  if (p.id === 'lungenvene') return 'veins';
  if (groups[p.group][1] === 'blut' || p.group === 'kreislauf')
    return p.finish === 'artery' ? 'arteries' : p.finish === 'vein' ? 'veins' : 'all';
  return 'all';
}
export const meshIds = parts.map((p) => p.id);
export const sourceId = (id: number | string) =>
  /^(BP|FJ|[NV]-|HRA-)/.test(String(id)) ? String(id) : 'FMA' + id;
export function sideName(p: Part) {
  return p.side === -1 ? 'rechts' : p.side === 1 ? 'links' : '';
}
export function nameOf(p: Part) {
  return p.title + (p.side ? ' · ' + sideName(p) : '');
}
