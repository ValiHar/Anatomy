import type { Group, Part } from './catalog.ts';

type Region = Extract<Group, 'kopfgefaesse' | 'rumpfgefaesse' | 'armgefaesse' | 'beingefaesse'>;
type Vessel = 'artery' | 'vein';
type Segment = [right: number, left: number, title: string, latin: string];
export const vesselParts: Part[] = [];
export const vesselTerms: [number, string, string, Part['side']][] = [];

// Use explicit FMA pairs, since many left and right IDs aren't consecutive.
// Compound structures keep a separate face range for every named segment.
function pair(
  group: Region,
  finish: Vessel,
  key: string,
  title: string,
  latin: string,
  text: string,
  items: [number, number] | Segment[],
) {
  for (const side of [-1, 1] as const) {
    const pos = side === -1 ? 0 : 1;
    const id = key + (side < 0 ? '-r' : '-l');
    const sources =
      typeof items[0] === 'number'
        ? [items[pos] as number]
        : (items as Segment[]).map((segment) => {
            const fma = segment[pos];
            vesselTerms.push([fma, segment[2], segment[3], side]);
            return fma;
          });
    vesselParts.push({ group, id, title, latin, text, finish, sources, side, travel: [0, 0, 0] });
  }
}
function one(
  group: Region,
  finish: Vessel,
  id: string,
  title: string,
  latin: string,
  text: string,
  source: number,
) {
  vesselParts.push({ group, id, title, latin, text, finish, sources: [source], side: 0, travel: [0, 0, 0] });
}

pair(
  'kopfgefaesse',
  'artery',
  'carotis',
  'Innere Halsschlagader',
  'A. carotis interna',
  'Die innere Halsschlagader tritt an der Schädelbasis ein. Sie speist die vordere und mittlere Hirnarterie.',
  [3949, 4062],
);
pair(
  'kopfgefaesse',
  'artery',
  'vertebralis',
  'Wirbelarterie · oberer Verlauf',
  'A. vertebralis',
  'Die Wirbelarterien steigen durch die Halswirbelsäule auf und vereinigen sich vor dem Hirnstamm zur Basilararterie.',
  [3958, 4066],
);
one(
  'kopfgefaesse',
  'artery',
  'basilaris',
  'Basilararterie',
  'A. basilaris',
  'Diese Arterie verläuft vor der Brücke und teilt sich in die hinteren Hirnarterien.',
  50542,
);
one(
  'kopfgefaesse',
  'artery',
  'communicans',
  'Vordere Verbindungsarterie',
  'A. communicans anterior',
  'Dieses kurze Gefäß verbindet die beiden vorderen Hirnarterien miteinander.',
  50169,
);
pair(
  'kopfgefaesse',
  'artery',
  'augearterie',
  'Augenarterie',
  'A. ophthalmica',
  'Sie zweigt von der inneren Halsschlagader ab und erreicht mit dem Sehnerv die Augenhöhle.',
  [49869, 49870],
);
pair(
  'kopfgefaesse',
  'artery',
  'hirnvorn',
  'Vordere Hirnarterie',
  'A. cerebri anterior',
  'Die Äste ziehen im Spalt zwischen den Großhirnhälften über den Balken zur inneren Hirnoberfläche.',
  [
    [50029, 50030, 'Vordere Hirnarterie · Stamm', 'A. cerebri anterior'],
    [50347, 50348, 'Balkenrandarterie', 'A. callosomarginalis'],
    [50359, 50360, 'Balkenarterie', 'A. pericallosa'],
    [50351, 50352, 'Mittlerer innerer Stirnast', 'R. intermediomedialis'],
    [50353, 50354, 'Hinterer innerer Stirnast', 'R. posteromedialis'],
    [50357, 50358, 'Parazentraler Ast', 'R. paracentralis'],
  ],
);
pair(
  'kopfgefaesse',
  'artery',
  'hirnmitte',
  'Mittlere Hirnarterie',
  'A. cerebri media',
  'Die mittlere Hirnarterie zieht in der seitlichen Hirnfurche zur Insel. Ihre Äste versorgen weite Teile der äußeren Großhirnfläche.',
  [
    [50366, 50367, 'Keilbeinabschnitt · M1', 'Pars sphenoidalis'],
    [50369, 50370, 'Inselabschnitt · M2', 'Pars insularis'],
    [50445, 50478, 'Präfrontale Arterie', 'A. prefrontalis'],
    [50486, 50487, 'Vordere Scheitelarterie', 'A. parietalis anterior'],
    [50489, 50490, 'Hintere Scheitelarterie', 'A. parietalis posterior'],
    [50383, 50384, 'Vordere Schläfenarterie', 'A. temporalis anterior'],
    [50467, 50468, 'Mittlerer Schläfenast', 'R. temporalis medius'],
    [50470, 50471, 'Hinterer Schläfenast', 'R. temporalis posterior'],
    [50473, 50474, 'Schläfen-Hinterhaupt-Ast', 'R. temporooccipitalis'],
    [50476, 50477, 'Ast zur Winkelwindung', 'R. gyri angularis'],
  ],
);
pair(
  'kopfgefaesse',
  'artery',
  'hirnhinten',
  'Hintere Hirnarterie und Verbindung',
  'A. cerebri posterior et A. communicans posterior',
  'Die hintere Hirnarterie zieht um das Mittelhirn zum Hinterhauptslappen. Eine Verbindungsarterie verbindet sie mit der inneren Halsschlagader.',
  [
    [50639, 50640, 'Hintere Hirnarterie · P1', 'Pars precommunicalis'],
    [50641, 50642, 'Hintere Hirnarterie · P2', 'Pars postcommunicalis'],
    [50085, 50086, 'Hintere Verbindungsarterie', 'A. communicans posterior'],
    [50643, 50644, 'Seitliche Hinterhauptarterie', 'A. occipitalis lateralis'],
    [50645, 50646, 'Innere Hinterhauptarterie', 'A. occipitalis medialis'],
  ],
);
pair(
  'kopfgefaesse',
  'artery',
  'kleinhirnarterien',
  'Kleinhirnarterien',
  'Aa. cerebelli',
  'Die abgebildeten Arterien erreichen das Kleinhirn von der Wirbelarterie und der Basilararterie aus.',
  [
    [50519, 50520, 'Hintere untere Kleinhirnarterie', 'A. inferior posterior cerebelli'],
    [50574, 50575, 'Obere Kleinhirnarterie', 'A. superior cerebelli'],
  ],
);

pair(
  'rumpfgefaesse',
  'artery',
  'thoracica',
  'Innere Brustwandarterie',
  'A. thoracica interna',
  'Die Arterie verläuft neben dem Brustbein abwärts und verzweigt sich in Richtung Zwerchfell und Bauchwand.',
  [
    [3969, 4068, 'Innere Brustwandarterie', 'A. thoracica interna'],
    [3988, 4083, 'Obere Bauchwandarterie', 'A. epigastrica superior'],
    [10692, 4077, 'Muskel-Zwerchfell-Arterie', 'A. musculophrenica'],
  ],
);
pair(
  'rumpfgefaesse',
  'artery',
  'baucharterie',
  'Untere Bauchwandarterie',
  'A. epigastrica inferior',
  'Sie zieht von der äußeren Beckenarterie aufwärts zum geraden Bauchmuskel.',
  [20688, 20689],
);
pair(
  'rumpfgefaesse',
  'vein',
  'bauchvene',
  'Bauchwandvenen',
  'Vv. epigastricae',
  'Die obere und untere Bauchwandvene führen Blut aus der vorderen Bauchwand ab.',
  [
    [4771, 4785, 'Obere Bauchwandvene', 'V. epigastrica superior'],
    [21163, 21164, 'Untere Bauchwandvene', 'V. epigastrica inferior'],
  ],
);
one(
  'rumpfgefaesse',
  'artery',
  'rippenarterien',
  'Zwischenrippenarterien',
  'Aa. intercostales posteriores',
  'Die hinteren Zwischenrippenarterien verlaufen entlang der Rippen und versorgen die Brustwand.',
  63822,
);
one(
  'rumpfgefaesse',
  'vein',
  'rippenvenen',
  'Zwischenrippenvenen',
  'Vv. intercostales',
  'Vorn fließt Blut zum inneren Brustwandvenensystem, hinten überwiegend über das Azygos- und Hemiazygos-System. Die beiden ausgedehnten Quellflächen sind gemeinsam wählbar. Ihre Abflussgebiete sind nicht getrennt belegt.',
  70839,
);
one(
  'rumpfgefaesse',
  'vein',
  'azygos',
  'Azygosvene',
  'V. azygos',
  'Neben der Brustwirbelsäule sammelt diese Vene Blut aus der Brustwand und mündet in die obere Hohlvene.',
  4838,
);
one(
  'rumpfgefaesse',
  'vein',
  'hemiazygos',
  'Hemiazygosvene',
  'V. hemiazygos',
  'Diese Vene nimmt Blut aus den unteren linken Zwischenrippenräumen auf und zieht zur Azygosvene.',
  4944,
);
one(
  'rumpfgefaesse',
  'vein',
  'pfortader',
  'Pfortader',
  'V. portae hepatis',
  'Hinter dem Pankreashals vereinigen sich typischerweise die Milzvene und die obere Gekrösevene zur Pfortader. Sie zieht zur Leberpforte.',
  50735,
);
one(
  'rumpfgefaesse',
  'vein',
  'milzvene',
  'Milzvene',
  'V. splenica',
  'Die Milzvene vereinigt sich hinter der Bauchspeicheldrüse mit der oberen Gekrösevene zur Pfortader.',
  14331,
);
one(
  'rumpfgefaesse',
  'vein',
  'gekroesevene',
  'Obere Gekrösevene',
  'V. mesenterica superior',
  'Sie führt Blut aus dem Dünndarm und Teilen des Dickdarms zur Pfortader.',
  14332,
);

pair(
  'armgefaesse',
  'artery',
  'achselarterie',
  'Achselarterie',
  'A. axillaris',
  'Die Schlüsselbeinarterie setzt sich in der Achselhöhle als Achselarterie fort. Am Oberarm wird sie zur Oberarmarterie.',
  [22655, 22656],
);
pair(
  'armgefaesse',
  'artery',
  'schulterarterien',
  'Schulterarterien',
  'Arteriae regionis deltoideae',
  'Die Äste um das Schulterblatt und den Oberarmkopf verbinden verschiedene Gefäßwege der Schulter.',
  [
    [10698, 10681, 'Obere Schulterblattarterie', 'A. suprascapularis'],
    [23180, 23181, 'Umlaufende Schulterblattarterie', 'A. circumflexa scapulae'],
    [22682, 22683, 'Vordere Oberarmkopfarterie', 'A. circumflexa humeri anterior'],
    [22675, 22676, 'Seitliche Brustwandarterie', 'A. thoracica lateralis'],
  ],
);
pair(
  'armgefaesse',
  'artery',
  'brachialis',
  'Oberarmarterie',
  'A. brachialis',
  'Das Hauptgefäß des Oberarms teilt sich in der Ellenbeuge in die Speichen- und die Ellenarterie.',
  [
    [22691, 22692, 'Oberarmarterie', 'A. brachialis'],
    [22696, 22697, 'Tiefe Oberarmarterie', 'A. profunda brachii'],
  ],
);
pair(
  'armgefaesse',
  'artery',
  'radialarterie',
  'Speichenarterie',
  'A. radialis',
  'Sie verläuft auf der Daumenseite des Unterarms. Am Handgelenk liegt sie dicht unter der Haut.',
  [22733, 22734],
);
pair(
  'armgefaesse',
  'artery',
  'ulnararterie',
  'Ellenarterie',
  'A. ulnaris',
  'Die Ellenarterie zieht auf der Kleinfingerseite zur Hand und speist den oberflächlichen Hohlhandbogen.',
  [22797, 22798],
);
pair(
  'armgefaesse',
  'artery',
  'zwischenarterie',
  'Zwischenknochenarterien',
  'Aa. interosseae',
  'Die gemeinsame Zwischenknochenarterie zweigt von der Ellenarterie ab. Ihr vorderer Ast verläuft zwischen Elle und Speiche.',
  [
    [22807, 22808, 'Gemeinsame Zwischenknochenarterie', 'A. interossea communis'],
    [22812, 22813, 'Vordere Zwischenknochenarterie', 'A. interossea anterior'],
  ],
);
pair(
  'armgefaesse',
  'artery',
  'handarterien',
  'Hohlhandbögen',
  'Arcus palmares',
  'Die beiden arteriellen Bögen verbinden die Versorgungsgebiete der Speichen- und Ellenarterie in der Hand.',
  [
    [22835, 22837, 'Oberflächlicher Hohlhandbogen', 'Arcus palmaris superficialis'],
    [22839, 22840, 'Tiefer Hohlhandbogen', 'Arcus palmaris profundus'],
    [22856, 85118, 'Gemeinsame Fingerarterie I', 'A. digitalis palmaris communis I'],
    [85119, 85120, 'Gemeinsame Fingerarterie II', 'A. digitalis palmaris communis II'],
    [85121, 85122, 'Gemeinsame Fingerarterie III', 'A. digitalis palmaris communis III'],
    [85123, 85124, 'Gemeinsame Fingerarterie IV', 'A. digitalis palmaris communis IV'],
  ],
);
pair(
  'armgefaesse',
  'vein',
  'achselvene',
  'Achselvene',
  'V. axillaris',
  'Sie sammelt Blut aus dem Arm und geht unter dem Schlüsselbein in die Schlüsselbeinvene über.',
  [13330, 13331],
);
pair(
  'armgefaesse',
  'vein',
  'cephalica',
  'Äußere Armvene',
  'V. cephalica',
  'Diese oberflächliche Vene zieht an der Daumenseite aufwärts und mündet nahe der Schulter in die Achselvene.',
  [13325, 13326],
);
pair(
  'armgefaesse',
  'vein',
  'basilica',
  'Innere Armvene',
  'V. basilica',
  'Sie zieht von der Kleinfingerseite am inneren Arm entlang und verbindet sich mit den tiefen Venen.',
  [22909, 22910],
);
pair(
  'armgefaesse',
  'vein',
  'ellenvene',
  'Ellenbeugenvene',
  'V. mediana cubiti',
  'Sie verbindet in der Ellenbeuge die beiden großen oberflächlichen Armvenen.',
  [22964, 22965],
);
pair(
  'armgefaesse',
  'vein',
  'armvenen',
  'Tiefe Armvenen',
  'Venae profundae membri superioris',
  'Die tiefen Armvenen begleiten die Arterien von der Hand zur Achselhöhle.',
  [
    [22935, 22936, 'Innere Oberarmvene', 'V. brachialis medialis'],
    [22948, 22949, 'Speichenvene', 'V. radialis'],
    [22951, 22952, 'Ellenvene', 'V. ulnaris'],
  ],
);
pair(
  'armgefaesse',
  'vein',
  'handvenen',
  'Handvenen',
  'Venae manus',
  'Das Venennetz des Handrückens sammelt Blut aus den Fingern. In der Hohlhand verlaufen oberflächliche und tiefe Venenbögen.',
  [
    [62506, 62507, 'Venennetz des Handrückens', 'Rete venosum dorsale manus'],
    [22912, 22913, 'Tiefer Hohlhandvenenbogen', 'Arcus venosus palmaris profundus'],
    [22915, 22916, 'Oberflächlicher Hohlhandvenenbogen', 'Arcus venosus palmaris superficialis'],
    [85096, 85097, 'Handflächenseitige Zeigefingervenen', 'Vv. digitales palmares propriae indicis'],
    [85098, 85099, 'Handflächenseitige Mittelfingervenen', 'Vv. digitales palmares propriae digiti medii'],
    [85100, 85101, 'Handflächenseitige Ringfingervenen', 'Vv. digitales palmares propriae digiti anularis'],
    [85102, 85103, 'Handflächenseitige Kleinfingervenen', 'Vv. digitales palmares propriae digiti minimi'],
  ],
);

pair(
  'beingefaesse',
  'artery',
  'femoralarterie',
  'Oberschenkelarterie',
  'A. femoralis',
  'Unter dem Leistenband geht die äußere Beckenarterie in die Oberschenkelarterie über. Sie zieht zur Kniekehle.',
  [70249, 70250],
);
pair(
  'beingefaesse',
  'artery',
  'hueftarterie',
  'Äußere Hüftarterie',
  'A. circumflexa femoris lateralis',
  'Ihre Äste erreichen die Hüftregion und die vorderen Oberschenkelmuskeln.',
  [
    [20801, 20802, 'Äußere Hüftarterie', 'A. circumflexa femoris lateralis'],
    [21422, 21423, 'Absteigender Ast', 'R. descendens'],
  ],
);
pair(
  'beingefaesse',
  'artery',
  'kniearterie',
  'Kniekehlenarterie',
  'A. poplitea',
  'Hinter dem Kniegelenk setzt sich die Oberschenkelarterie als Kniekehlenarterie fort.',
  [77380, 77381],
);
one(
  'beingefaesse',
  'artery',
  'perforantes',
  'Durchbohrende Oberschenkelarterien',
  'Aa. perforantes',
  'Diese Äste der tiefen Oberschenkelarterie ziehen durch die Adduktoren zur Rückseite des Oberschenkels.',
  70815,
);
pair(
  'beingefaesse',
  'artery',
  'knienetz',
  'Kniegelenkarterien',
  'Rete articulare genus',
  'Mehrere Äste bilden ein Gefäßnetz um das Knie und versorgen die Gelenkkapsel und das umliegende Gewebe.',
  [
    [22507, 22508, 'Absteigende Kniearterie', 'A. descendens genus'],
    [22586, 22587, 'Obere innere Kniearterie', 'A. superior medialis genus'],
    [22588, 22589, 'Obere äußere Kniearterie', 'A. superior lateralis genus'],
    [22562, 22563, 'Mittlere Kniearterie', 'A. media genus'],
    [43890, 43891, 'Untere innere Kniearterie', 'A. inferior medialis genus'],
    [43892, 43893, 'Untere äußere Kniearterie', 'A. inferior lateralis genus'],
    [43907, 43908, 'Rückläufige vordere Schienbeinarterie', 'A. recurrens tibialis anterior'],
  ],
);
pair(
  'beingefaesse',
  'vein',
  'kniegelenkvenen',
  'Kniegelenkvenen',
  'Vv. geniculares',
  'Die kleinen Venen am Knie leiten das Blut aus der Gelenkregion zur Kniekehlenvene.',
  [44887, 44888],
);
pair(
  'beingefaesse',
  'artery',
  'tibialisvorn',
  'Vordere Schienbeinarterie',
  'A. tibialis anterior',
  'Sie zieht durch die vordere Muskelloge des Unterschenkels und geht in die Fußrückenarterie über.',
  [43896, 43897],
);
pair(
  'beingefaesse',
  'artery',
  'tibialishinten',
  'Hintere Schienbeinarterie',
  'A. tibialis posterior',
  'Sie verläuft tief in der Wade und zieht hinter dem Innenknöchel zur Fußsohle.',
  [43898, 43899],
);
pair(
  'beingefaesse',
  'artery',
  'fussarterien',
  'Fußarterien',
  'Arteriae pedis',
  'Fußrückenarterie und Fußsohlenarterien versorgen gemeinsam den Fuß. Über den tiefen Fußsohlenast sind sie miteinander verbunden.',
  [
    [43916, 43917, 'Fußrückenarterie', 'A. dorsalis pedis'],
    [69490, 69491, 'Seitliche Fußwurzelarterie', 'A. tarsalis lateralis'],
    [69494, 69495, 'Bogenarterie des Fußrückens', 'A. arcuata'],
    [43929, 43930, 'Innere Fußsohlenarterie', 'A. plantaris medialis'],
    [
      43937,
      43938,
      'Oberflächlicher Ast der inneren Fußsohlenarterie',
      'R. superficialis a. plantaris medialis',
    ],
    [43931, 43932, 'Äußere Fußsohlenarterie', 'A. plantaris lateralis'],
    [43943, 43944, 'Fußsohlenbogen', 'Arcus plantaris'],
    [69514, 69515, 'Tiefer Fußsohlenast', 'R. plantaris profundus'],
  ],
);
pair(
  'beingefaesse',
  'vein',
  'femoralvene',
  'Oberschenkelvene',
  'V. femoralis',
  'Die Oberschenkelvene führt Blut aus dem Bein unter dem Leistenband zur äußeren Beckenvene.',
  [
    [21188, 21189, 'Oberschenkelvene', 'V. femoralis'],
    [51042, 51043, 'Tiefe Oberschenkelvene', 'V. profunda femoris'],
    [44918, 44919, 'Innere Hüftvene', 'V. circumflexa femoris medialis'],
    [44920, 44922, 'Äußere Hüftvene', 'V. circumflexa femoris lateralis'],
  ],
);
pair(
  'beingefaesse',
  'vein',
  'rosenvene',
  'Große Rosenvene',
  'V. saphena magna',
  'Die große Rosenvene steigt vom inneren Fußrand an der Innenseite des Beins bis zur Leiste auf.',
  [21379, 21380],
);
pair(
  'beingefaesse',
  'vein',
  'kleinerosenvene',
  'Kleine Rosenvene',
  'V. saphena parva',
  'Sie verläuft vom äußeren Fußrand an der Rückseite der Wade zur Kniekehle.',
  [44334, 44335],
);
pair(
  'beingefaesse',
  'vein',
  'knievene',
  'Kniekehlenvene',
  'V. poplitea',
  'Sie nimmt Blut aus dem Unterschenkel auf und geht in die Oberschenkelvene über.',
  [44328, 44329],
);
pair(
  'beingefaesse',
  'vein',
  'unterschenkelvenen',
  'Tiefe Unterschenkelvenen',
  'Venae profundae cruris',
  'Sie führen Blut aus der Tiefe des Unterschenkels in Richtung Kniekehle.',
  [
    [44336, 44337, 'Vordere Schienbeinvenen', 'Vv. tibiales anteriores'],
    [44338, 44339, 'Hintere Schienbeinvenen', 'Vv. tibiales posteriores'],
    [44885, 44886, 'Wadenbeinvenen', 'Vv. fibulares'],
  ],
);
pair(
  'beingefaesse',
  'vein',
  'fussvenen',
  'Fußvenen',
  'Venae pedis',
  'Das oberflächliche Venennetz auf dem Fußrücken steht mit den beiden Rosenvenen in Verbindung.',
  [
    [44881, 44882, 'Venenbogen des Fußrückens', 'Arcus venosus dorsalis pedis'],
    [44883, 44884, 'Venenbogen der Fußsohle', 'Arcus venosus plantaris'],
  ],
);
pair(
  'armgefaesse',
  'artery',
  'fingerarterien',
  'Fingerarterien',
  'Aa. digitales palmares propriae',
  'Diese feinen Gefäße begleiten die Finger bis zu den Endgliedern.',
  [
    [23050, 23051, 'Zeigefinger · innere Arterie', 'A. digitalis palmaris propria medialis indicis'],
    [22858, 22860, 'Mittelfinger · äußere Arterie', 'A. digitalis palmaris propria lateralis digiti medii'],
    [85115, 85116, 'Ringfinger · äußere Arterie', 'A. digitalis palmaris propria lateralis digiti anularis'],
    [23054, 23055, 'Kleinfinger · äußere Arterie', 'A. digitalis palmaris propria lateralis digiti minimi'],
  ],
);
one(
  'beingefaesse',
  'artery',
  'mittelfussarterien',
  'Mittelfußarterien der Fußsohle',
  'Aa. metatarsales plantares',
  'Die Mittelfußarterien ziehen vom Fußsohlenbogen nach vorn zu den Zehenarterien.',
  43956,
);
one(
  'beingefaesse',
  'artery',
  'zehenrueckenarterien',
  'Zehenrückenarterien',
  'Aa. digitales dorsales pedis',
  'Auf der Oberseite der Zehen verlaufen kleine Äste der Fußrückenarterien.',
  44660,
);
one(
  'beingefaesse',
  'vein',
  'mittelfussvenen',
  'Mittelfußvenen der Fußsohle',
  'Vv. metatarsales plantares',
  'Sie sammeln Blut aus dem Vorfuß und führen es zum Venenbogen der Fußsohle.',
  44504,
);
one(
  'beingefaesse',
  'vein',
  'sohlenzehenvenen',
  'Zehenvenen der Fußsohle',
  'Vv. digitales plantares',
  'An der Unterseite der Zehen sammeln kleine Venen das Blut aus dem Gewebe.',
  70919,
);
for (const side of [-1, 1] as const) {
  vesselParts.push({
    group: 'beingefaesse',
    id: 'fussrueckenvenen-' + (side === -1 ? 'r' : 'l'),
    side,
    title: 'Mittelfußvenen des Fußrückens',
    latin: 'Vv. metatarsales dorsales pedis',
    text: 'Die Venen ziehen vom Bereich der Zehen über den Fußrücken zum oberflächlichen Venenbogen.',
    finish: 'vein',
    sources: [side === -1 ? 'FJ2199' : 'FJ2186'],
    travel: [0, 0, 0],
  });
}
one(
  'beingefaesse',
  'artery',
  'zehenarterien',
  'Gemeinsame Zehenarterien',
  'Aa. digitales plantares communes',
  'Die Arterien der Fußsohle teilen sich vor den Zehen in kleinere Äste.',
  70821,
);
one(
  'beingefaesse',
  'vein',
  'zehenvenen',
  'Zehenvenen',
  'Vv. digitales dorsales pedis',
  'Die Venen am Zehenrücken leiten Blut in Richtung des Fußrückens.',
  70917,
);

// Explicitly distinguish schematic continuations from the archived surfaces.
for (const [key, finish, title, latin, text] of [
  [
    'halsschlagader',
    'artery',
    'Halsschlagader · oberer Abschnitt',
    'A. carotis communis',
    'Die gemeinsame Halsschlagader teilt sich in die innere und äußere Halsschlagader.',
  ],
  [
    'carotisexterna',
    'artery',
    'Äußere Halsschlagader',
    'A. carotis externa',
    'Äste der äußeren Halsschlagader versorgen Gesicht und Kopfhaut.',
  ],
  [
    'wirbelarterie',
    'artery',
    'Wirbelarterie · Ursprung',
    'A. vertebralis, pars prevertebralis',
    'Der erste Abschnitt zieht von der Schlüsselbeinarterie zur Halswirbelsäule.',
  ],
  [
    'jugularis',
    'vein',
    'Innere Halsvene · oberer Stamm',
    'V. jugularis interna',
    'Der Stamm zieht vom Bereich der Schädelbasis zur unteren Halsvene. Der genaue Übergang am Foramen jugulare und der intrakranielle Abfluss sind nicht dargestellt. Der ungesicherte Gesichtsast wurde ausgeblendet.',
  ],
] as const) {
  for (const side of [-1, 1] as const) {
    const id = key + (side < 0 ? '-r' : '-l');
    vesselParts.push({
      group: 'kopfgefaesse',
      id,
      title,
      latin,
      text,
      finish,
      sources: ['V-' + id],
      side,
      travel: [0, 0, 0],
    });
  }
}

pair(
  'rumpfgefaesse',
  'vein',
  'lebervene',
  'Lebervene',
  'V. hepatica',
  'Die Lebervene leitet Blut aus der Leber in die untere Hohlvene. Das Modell zeigt größere Äste. Die feinen Sinusoide im Lebergewebe fehlen.',
  [14338, 14339],
);
one(
  'rumpfgefaesse',
  'vein',
  'lebervenemitte',
  'Mittlere Lebervene',
  'V. hepatica media',
  'Sie verläuft zwischen dem rechten und linken funktionellen Leberanteil zur unteren Hohlvene. Ihr Zusammenfluss mit anderen Lebervenen variiert.',
  14340,
);
one(
  'rumpfgefaesse',
  'vein',
  'gekroeseunten',
  'Untere Gekrösevene',
  'V. mesenterica inferior',
  'Sie sammelt Blut unter anderem aus dem absteigenden Dickdarm und dem Sigma. Typischerweise mündet sie in die Milzvene. Die Mündung kann variieren.',
  15391,
);
