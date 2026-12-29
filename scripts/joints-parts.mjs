// Numbers are node indices in the SHA-256 pinned AnatomyTOOL exports.
// No labels depend on position in a sorted tree, and repeated source names
// are resolved with the original node ID. Some meshes contain several parts.
const range = (start, end) => Array.from({ length: end - start + 1 }, (_, i) => start + i);
function region() {
  const labels = new Map();
  function add(group, rows) {
    for (const [index, name, latin] of rows) {
      if (labels.has(index)) throw new Error('Duplicate source node ' + index);
      labels.set(index, { name, latin, group });
    }
  }
  return { labels, add };
}

export function shoulderParts() {
  const { labels, add } = region();
  add('Knochen', [
    [434, 'Schulterblatt', 'Scapula'],
    [433, 'Schlüsselbein', 'Clavicula'],
    [13, 'Oberarmknochen', 'Humerus'],
    [504, 'Brustbeingriff', 'Manubrium sterni'],
    [505, 'Erste Rippe', 'Costa I'],
  ]);
  add('Knorpel', [
    [18, 'Gelenklippe der Schulterpfanne', 'Labrum glenoidale'],
    [453, 'Gelenkknorpel der Schulterpfanne', 'Cartilago articularis cavitatis glenoidalis'],
    [27, 'Gelenkknorpel des Oberarmkopfs', 'Cartilago articularis capitis humeri'],
    [451, 'Schultereckgelenk · Knorpel am Schlüsselbein'],
    [452, 'Schultereckgelenk · Knorpel am Schulterdach'],
    [437, 'Gelenkscheibe des Schultereckgelenks', 'Discus articularis acromioclavicularis'],
    [454, 'Brustbein-Schlüsselbein-Gelenk · Knorpel am Schlüsselbein'],
    [540, 'Brustbein-Schlüsselbein-Gelenk · Knorpel am Brustbeingriff'],
    [455, 'Gelenkscheibe am Brustbein', 'Discus articularis sternoclavicularis'],
    [543, 'Knorpel der ersten Rippe', 'Cartilago costalis I'],
  ]);
  add('Bänder', [
    [17, 'Rabenschnabelfortsatz-Oberarm-Band', 'Lig. coracohumerale'],
    [441, 'Rabenschnabelfortsatz-Schulterdach-Band', 'Lig. coracoacromiale'],
    [442, 'Rabenschnabelfortsatz-Schlüsselbein-Band', 'Lig. coracoclaviculare'],
    [448, 'Oberes queres Schulterblattband', 'Lig. transversum scapulae superius'],
    [444, 'Unteres queres Schulterblattband', 'Lig. transversum scapulae inferius'],
    [443, 'Rippen-Schlüsselbein-Band', 'Lig. costoclaviculare'],
    [445, 'Zwischenschlüsselbeinband', 'Lig. interclaviculare'],
  ]);
  add('Kapseln', [
    [15, 'Schultergelenkkapsel', 'Capsula articularis glenohumeralis'],
    [436, 'Kapsel des Schultereckgelenks', 'Capsula articularis acromioclavicularis'],
    [447, 'Kapsel des Brustbein-Schlüsselbein-Gelenks', 'Capsula articularis sternoclavicularis'],
  ]);
  add('Muskeln', [
    [476, 'Obergrätenmuskel', 'M. supraspinatus'],
    [464, 'Untergrätenmuskel', 'M. infraspinatus'],
    [475, 'Unterschulterblattmuskel', 'M. subscapularis'],
    [478, 'Kleiner Rundmuskel', 'M. teres minor'],
    [477, 'Großer Rundmuskel', 'M. teres major'],
    [462, 'Deltamuskel', 'M. deltoideus'],
    [474, 'Unterschlüsselbeinmuskel', 'M. subclavius'],
    [468, 'Kleiner Brustmuskel', 'M. pectoralis minor'],
    [467, 'Großer Brustmuskel', 'M. pectoralis major'],
    [466, 'Schulterblattheber', 'M. levator scapulae'],
    [469, 'Großer Rautenmuskel', 'M. rhomboideus major'],
    [470, 'Kleiner Rautenmuskel', 'M. rhomboideus minor'],
    [471, 'Vorderer Sägemuskel', 'M. serratus anterior'],
    [33, 'Rabenschnabel-Oberarmmuskel', 'M. coracobrachialis'],
    [36, 'Bizeps · langer Kopf', 'M. biceps brachii · caput longum'],
    [39, 'Bizeps · kurzer Kopf', 'M. biceps brachii · caput breve'],
    [37, 'Trizeps · langer Kopf', 'M. triceps brachii · caput longum'],
    [34, 'Trizeps · äußerer Kopf', 'M. triceps brachii · caput laterale'],
    [38, 'Trizeps · innerer Kopf', 'M. triceps brachii · caput mediale'],
    [30, 'Oberarmmuskel', 'M. brachialis'],
  ]);
  add('Sehnen', [
    [35, 'Sehnenscheide der langen Bizepssehne', 'Vagina tendinis capitis longi m. bicipitis brachii'],
    [31, 'Gemeinsame Bizepssehne am Ellenbogen', 'Tendo m. bicipitis brachii'],
    [32, 'Gemeinsame Trizepssehne am Ellenbogen', 'Tendo m. tricipitis brachii'],
    [29, 'Bizepssehnenplatte', 'Aponeurosis m. bicipitis brachii'],
  ]);
  add('Schleimbeutel', [
    [489, 'Schleimbeutel unter Schulterdach und Deltamuskel', 'Bursa subacromialis et subdeltoidea'],
    [490, 'Hautschleimbeutel über dem Schulterdach', 'Bursa subcutanea acromialis'],
    [59, 'Schleimbeutel des Untergrätenmuskels', 'Bursa subtendinea m. infraspinati'],
    [61, 'Schleimbeutel des Unterschulterblattmuskels', 'Bursa subtendinea m. subscapularis'],
    [62, 'Schleimbeutel des großen Rundmuskels', 'Bursa subtendinea m. teretis majoris'],
    [56, 'Schleimbeutel des Rabenschnabel-Oberarmmuskels', 'Bursa m. coracobrachialis'],
    [487, 'Unterer Schleimbeutel des Sägemuskels', 'Bursa infraserrata'],
    [493, 'Oberer Schleimbeutel des Sägemuskels', 'Bursa supraserrata'],
  ]);
  add('Nerven', [
    ...[415, 416, 417, 418, 570].map((id, i) => [
      id,
      'Armgeflecht · Wurzel ' + ['C5', 'C6', 'C7', 'C8', 'Th1'][i],
      'Plexus brachialis',
    ]),
    [569, 'Oberer Stamm des Armgeflechts', 'Truncus superior'],
    [565, 'Mittlerer Stamm des Armgeflechts', 'Truncus medius'],
    [559, 'Unterer Stamm des Armgeflechts', 'Truncus inferior'],
    [558, 'Vordere Teilungen des Armgeflechts', 'Divisiones anteriores'],
    [567, 'Hintere Teilungen des Armgeflechts', 'Divisiones posteriores'],
    [560, 'Seitlicher Strang des Armgeflechts', 'Fasciculus lateralis'],
    [563, 'Innerer Strang des Armgeflechts', 'Fasciculus medialis'],
    [566, 'Hinterer Strang des Armgeflechts', 'Fasciculus posterior'],
    [
      41,
      'Achselnerv mit oberem seitlichem Oberarmhautast',
      'N. axillaris · N. cutaneus brachii lateralis superior',
    ],
    [484, 'Oberer Schulterblattnerv', 'N. suprascapularis'],
    [485, 'Oberer Unterschulterblattnerv', 'N. subscapularis superior'],
    [483, 'Unterer Unterschulterblattnerv', 'N. subscapularis inferior'],
    [482, 'Rückseitiger Schulterblattnerv', 'N. dorsalis scapulae'],
    [568, 'Nerv des Unterschlüsselbeinmuskels', 'N. subclavius'],
    [561, 'Seitlicher Brustmuskelnerv', 'N. pectoralis lateralis'],
    [564, 'Innerer Brustmuskelnerv', 'N. pectoralis medialis'],
    [562, 'Langer Brustkorbnerv', 'N. thoracicus longus'],
  ]);
  add('Arterien', [
    [422, 'Unterschlüsselbeinarterie', 'A. subclavia'],
    [1, 'Achselarterie', 'A. axillaris'],
    [0, 'Vordere Oberarmringarterie', 'A. circumflexa humeri anterior'],
    [8, 'Hintere Oberarmringarterie', 'A. circumflexa humeri posterior'],
    [420, 'Schulterblattumgreifende Arterie', 'A. circumflexa scapulae'],
    [421, 'Rückseitige Schulterblattarterie', 'A. dorsalis scapulae'],
    [423, 'Unterschulterblattarterie', 'A. subscapularis'],
    [425, 'Obere Schulterblattarterie', 'A. suprascapularis'],
    [426, 'Schulterdachast', 'R. acromialis a. thoracoacromialis'],
    [427, 'Ast zum Deltamuskel', 'R. deltoideus a. thoracoacromialis'],
    [428, 'Brustmuskelast', 'R. pectoralis a. thoracoacromialis'],
    [499, 'Seitliche Brustkorbarterie', 'A. thoracica lateralis'],
    [500, 'Obere Brustkorbarterie', 'A. thoracica superior'],
    [501, 'Brustkorb-Rücken-Arterie', 'A. thoracodorsalis'],
  ]);
  add('Venen', [
    [68, 'Achselvene', 'V. axillaris'],
    [573, 'Unterschlüsselbeinvene', 'V. subclavia'],
    [572, 'Seitliche Brustkorbvene', 'V. thoracica lateralis'],
  ]);
  const bones = [434, 433, 13, 504, 505, 543],
    joint = [...bones, 18, 453, 27, 17, 441, 442, 448, 444, 443, 445, 436, 447, 454, 540, 455, 437, 451, 452];
  // Existing deep links refer to IDs 1–96. Keep their order, origin and presets.
  const frame = [...labels.keys()];
  const arm = armParts(add);
  return {
    labels,
    frame,
    presets: [
      ['Manschette', [...joint, 476, 464, 475, 478, 15]],
      ['Gelenke', joint],
      ['Schulterdach', [433, 434, 451, 452, 437, 436, 442, 441, 489, 448, 444]],
      ['Bizeps', [...bones, 18, 15, 36, 39, 35, 31, 29, 33, 30]],
      ['Armgeflecht', [...bones, 422, 1, ...range(415, 418), ...range(558, 570), 41, 482, 483, 484, 485]],
      ...arm,
    ],
  };
}

// Same upper-limb specimen as the shoulder. Keep the long muscles intact,
// including any distal tendons, but omit the separate hand and wrist nodes.
function armParts(add) {
  add('Knochen', [
    [139, 'Speiche', 'Radius'],
    [140, 'Elle', 'Ulna'],
  ]);
  add('Knorpel', [
    [26, 'Oberarmknochen · Gelenkknorpel am Ellenbogen', 'Cartilago articularis humeri distalis'],
    [153, 'Gelenkknorpel des Speichenkopfs', 'Cartilago articularis capitis radii'],
    [154, 'Elle · Gelenkknorpel am Ellenbogen', 'Cartilago articularis ulnae proximalis'],
    [152, 'Speiche · handnaher Gelenkknorpel', 'Cartilago articularis radii distalis'],
    [155, 'Elle · handnaher Gelenkknorpel', 'Cartilago articularis ulnae distalis'],
  ]);
  // Nodes 148–150 are transparent teaching overlays on the capsule.
  add('Bänder', [
    [144, 'Hinteres Speichen-Ellen-Band', 'Lig. radioulnare dorsale'],
    [145, 'Zwischenknochenmembran des Unterarms', 'Membrana interossea antebrachii'],
    [146, 'Schräges Band zwischen Elle und Speiche', 'Chorda obliqua'],
    [147, 'Viereckiges Band am Ellenbogen', 'Lig. quadratum'],
  ]);
  add('Kapseln', [[143, 'Ellenbogengelenkkapsel', 'Capsula articularis cubiti']]);
  add('Faszien', [
    [16, 'Oberarmfaszie', 'Fascia brachii'],
    [20, 'Äußere Muskelscheidewand des Oberarms', 'Septum intermusculare brachii laterale'],
    [21, 'Innere Muskelscheidewand des Oberarms', 'Septum intermusculare brachii mediale'],
    [142, 'Unterarmfaszie', 'Fascia antebrachii'],
  ]);
  add('Muskeln', [
    [158, 'Ellenbogenmuskel', 'M. anconeus'],
    [159, 'Oberarmspeichenmuskel', 'M. brachioradialis'],
    [179, 'Auswärtsdreher', 'M. supinator'],
    [176, 'Runder Einwärtsdreher · Oberarmkopf', 'M. pronator teres · caput humerale'],
    [182, 'Runder Einwärtsdreher · Ellenkopf', 'M. pronator teres · caput ulnare'],
    [178, 'Viereckiger Einwärtsdreher', 'M. pronator quadratus'],
    [169, 'Speichenseitiger Handbeuger', 'M. flexor carpi radialis'],
    [175, 'Ellenseitiger Handbeuger · Oberarmkopf', 'M. flexor carpi ulnaris · caput humerale'],
    [181, 'Ellenseitiger Handbeuger · Ellenkopf', 'M. flexor carpi ulnaris · caput ulnare'],
    [177, 'Langer Hohlhandmuskel', 'M. palmaris longus'],
    [
      171,
      'Oberflächlicher Fingerbeuger · Oberarm-Ellen-Kopf',
      'M. flexor digitorum superficialis · caput humeroulnare',
    ],
    [172, 'Oberflächlicher Fingerbeuger · Speichenkopf', 'M. flexor digitorum superficialis · caput radiale'],
    [170, 'Tiefer Fingerbeuger', 'M. flexor digitorum profundus'],
    [173, 'Langer Daumenbeuger', 'M. flexor pollicis longus'],
    [162, 'Kurzer speichenseitiger Handstrecker', 'M. extensor carpi radialis brevis'],
    [163, 'Langer speichenseitiger Handstrecker', 'M. extensor carpi radialis longus'],
    [174, 'Ellenseitiger Handstrecker · Oberarmkopf', 'M. extensor carpi ulnaris · caput humerale'],
    [180, 'Ellenseitiger Handstrecker · Ellenkopf', 'M. extensor carpi ulnaris · caput ulnare'],
    [165, 'Fingerstrecker', 'M. extensor digitorum'],
    [166, 'Zeigefingerstrecker', 'M. extensor indicis'],
    [164, 'Kleinfingerstrecker', 'M. extensor digiti minimi'],
    [157, 'Langer Daumenabspreizer', 'M. abductor pollicis longus'],
    [167, 'Kurzer Daumenstrecker', 'M. extensor pollicis brevis'],
    [168, 'Langer Daumenstrecker', 'M. extensor pollicis longus'],
  ]);
  add('Sehnen', [
    [160, 'Sehne des ellenseitigen Handstreckers', 'Tendo m. extensoris carpi ulnaris'],
    [161, 'Sehne des ellenseitigen Handbeugers', 'Tendo m. flexoris carpi ulnaris'],
  ]);
  add('Schleimbeutel', [
    [57, 'Schleimbeutel in der Trizepssehne am Ellenbogen', 'Bursa intratendinea olecrani'],
    [58, 'Hautschleimbeutel über der Ellenbogenspitze', 'Bursa subcutanea olecrani'],
    [187, 'Schleimbeutel zwischen Bizepssehne und Speiche', 'Bursa bicipitoradialis'],
    [188, 'Zwischenknochenschleimbeutel am Ellenbogen', 'Bursa cubitalis interossea'],
    [189, 'Schleimbeutel unter der Trizepssehne', 'Bursa subtendinea m. tricipitis brachii'],
  ]);
  add('Nerven', [
    [42, 'Mittelnerv · äußere Wurzel', 'Radix lateralis n. mediani'],
    [44, 'Mittelnerv · innere Wurzel', 'Radix medialis n. mediani'],
    [45, 'Mittelnerv', 'N. medianus'],
    [46, 'Muskel-Haut-Nerv', 'N. musculocutaneus'],
    [53, 'Speichennerv', 'N. radialis'],
    [47, 'Speichennerv · tiefer Ast', 'R. profundus n. radialis'],
    [52, 'Speichennerv · oberflächlicher Ast', 'R. superficialis n. radialis'],
    [51, 'Hinterer Zwischenknochennerv des Unterarms', 'N. interosseus antebrachii posterior'],
    [54, 'Ellennerv', 'N. ulnaris'],
    [43, 'Innerer Oberarmhautnerv', 'N. cutaneus brachii medialis'],
    [48, 'Unterer seitlicher Oberarmhautnerv', 'N. cutaneus brachii lateralis inferior'],
    [50, 'Hinterer Oberarmhautnerv', 'N. cutaneus brachii posterior'],
    [184, 'Innerer Unterarmhautnerv', 'N. cutaneus antebrachii medialis'],
    [185, 'Äußerer Unterarmhautnerv', 'N. cutaneus antebrachii lateralis'],
    [49, 'Hinterer Unterarmhautnerv', 'N. cutaneus antebrachii posterior'],
  ]);
  // Nodes 6 and 7 contain byte-identical Draco data. Keep only node 7.
  add('Arterien', [
    [2, 'Oberarmarterie', 'A. brachialis'],
    [4, 'Tiefe Oberarmarterie', 'A. profunda brachii'],
    [5, 'Untere ellenseitige Kollateralarterie', 'A. collateralis ulnaris inferior'],
    [11, 'Obere ellenseitige Kollateralarterie', 'A. collateralis ulnaris superior'],
    [7, 'Mittlere Kollateralarterie', 'A. collateralis media'],
    [10, 'Speichenseitige Kollateralarterie', 'A. collateralis radialis'],
    [134, 'Speichenarterie', 'A. radialis'],
    [135, 'Rückläufige Speichenarterie', 'A. recurrens radialis'],
    [137, 'Ellenarterie', 'A. ulnaris'],
    [136, 'Ellenarterie · rückseitiger Handwurzelast', 'R. carpalis dorsalis a. ulnaris'],
    [130, 'Rückläufige Ellenarterie · vorderer Ast', 'R. anterior a. recurrentis ulnaris'],
    [9, 'Rückläufige Ellenarterie · hinterer Ast', 'R. posterior a. recurrentis ulnaris'],
    [131, 'Gemeinsame Zwischenknochenarterie', 'A. interossea communis'],
    [129, 'Vordere Zwischenknochenarterie', 'A. interossea anterior'],
    [133, 'Hintere Zwischenknochenarterie', 'A. interossea posterior'],
    [132, 'Rückläufige Zwischenknochenarterie', 'A. interossea recurrens'],
  ]);
  add('Venen', [
    [64, 'Innere oberflächliche Armvene', 'V. basilica'],
    [65, 'Äußere oberflächliche Armvene', 'V. cephalica'],
    [66, 'Mittlere Unterarmvene', 'V. mediana antebrachii'],
    [67, 'Mittlere Ellenbeugenvene', 'V. mediana cubiti'],
    [69, 'Tiefe Oberarmvenen', 'Vv. brachiales'],
    [193, 'Speichenvenen', 'Vv. radiales'],
    [194, 'Ellenvenen', 'Vv. ulnares'],
    [191, 'Vordere Zwischenknochenvenen', 'Vv. interosseae anteriores'],
    [192, 'Hintere Zwischenknochenvenen', 'Vv. interosseae posteriores'],
  ]);

  const forearm = [139, 140, 144, 145, 146, 147, 152, 153, 154, 155];
  const arm = [13, 26, ...forearm];
  // Short views omit the long bones so the camera frames the actual joint.
  const elbow = [26, 153, 154];
  return [
    ['Ellenbogen · Gelenkflächen', elbow],
    ['Ellenbogen · Kapsel und Sehnen', [...elbow, 143, 29, 31, 32, 57, 58, 187, 188, 189]],
    ['Ellenbogen · Beuger und Strecker', [...arm, 30, 31, 32, 34, 36, 37, 38, 39, 158, 159]],
    ['Unterarm · Drehung', [...forearm, 176, 182, 178, 179]],
    ['Unterarm · Beuger', [...forearm, 161, 169, 170, 171, 172, 173, 175, 177, 181]],
    ['Unterarm · Strecker und Daumenabspreizer', [...forearm, 157, 160, ...range(162, 168), 174, 180]],
    ['Arm · Faszien und Septen', [...arm, 16, 20, 21, 142]],
    ['Arm · Nerven', [...arm, 560, 563, 566, ...range(42, 54), 184, 185]],
    ['Arm · Arterien', [...arm, 1, 2, 4, 5, 7, 9, 10, 11, ...range(129, 137)]],
    ['Arm · Venen', [...arm, ...range(64, 69), ...range(191, 194)]],
  ];
}

export function handParts() {
  const { labels, add } = region();
  const fingers = ['Daumen', 'Zeigefinger', 'Mittelfinger', 'Ringfinger', 'Kleinfinger'];
  const digit = ['I', 'II', 'III', 'IV', 'V'];
  const wrist = [
    [45, 'Kahnbein', 'Os scaphoideum', 60],
    [33, 'Mondbein', 'Os lunatum', 57],
    [49, 'Dreiecksbein', 'Os triquetrum', 63],
    [38, 'Erbsenbein', 'Os pisiforme', 58],
    [47, 'Großes Vieleckbein', 'Os trapezium', 61],
    [48, 'Kleines Vieleckbein', 'Os trapezoideum', 62],
    [26, 'Kopfbein', 'Os capitatum', 55],
    [32, 'Hakenbein', 'Os hamatum', 56],
  ];
  add('Knochen', [
    [44, 'Speiche · handnahes Ende', 'Radius'],
    [50, 'Elle · handnahes Ende', 'Ulna'],
    ...wrist,
    ...fingers.map((name, i) => [
      21 + i,
      'Mittelhandknochen ' + (i + 1) + ' · ' + name,
      'Os metacarpale ' + digit[i],
    ]),
    ...fingers.map((name, i) => [39 + i, name + ' · Grundglied', 'Phalanx proximalis digiti ' + digit[i]]),
    ...range(1, 4).map((i) => [33 + i, fingers[i] + ' · Mittelglied', 'Phalanx media digiti ' + digit[i]]),
    ...fingers.map((name, i) => [27 + i, name + ' · Endglied', 'Phalanx distalis digiti ' + digit[i]]),
    [46, 'Sesambeine der Hand', 'Ossa sesamoidea manus'],
  ]);
  add('Knorpel', [
    [68, 'Dreieckiger Faserknorpeldiskus', 'Discus articularis radioulnaris'],
    [59, 'Gelenkknorpel am Speichenende'],
    [54, 'Gelenkknorpel am Ellenende'],
    ...wrist.map(([, name, , id]) => [id, 'Gelenkknorpel · ' + name]),
    [65, 'Gelenkknorpel der Mittelhandknochen'],
    [67, 'Gelenkknorpel der Grundglieder'],
    [66, 'Gelenkknorpel der Mittelglieder'],
    [64, 'Gelenkknorpel der Endglieder'],
  ]);
  add('Kapseln', [
    [74, 'Handgelenkkapsel', 'Capsula articularis radiocarpalis'],
    [137, 'Gelenkkapseln der Fingergrundgelenke'],
    [76, 'Gelenkkapseln der Fingermittelgelenke'],
    [75, 'Gelenkkapseln der Fingerendgelenke'],
  ]);
  add('Bänder', [
    [71, 'Strecksehnenhalteband', 'Retinaculum extensorum'],
    [72, 'Beugesehnenhalteband', 'Retinaculum flexorum'],
    [112, 'Queres Handwurzelband', 'Lig. carpi transversum'],
    [77, 'Zwischenknochenband von Kopf- und Hakenbein', 'Lig. capitohamatum interosseum'],
    [78, 'Tiefes queres Mittelhandband', 'Lig. metacarpale transversum profundum'],
    [79, 'Rückseitige Handwurzel-Mittelhand-Bänder', 'Ligg. carpometacarpalia dorsalia'],
    [80, 'Rückseitige Zwischenhandwurzelbänder', 'Ligg. intercarpalia dorsalia'],
    [81, 'Rückseitige Mittelhandbänder', 'Ligg. metacarpalia dorsalia'],
    [82, 'Rückseitiges Speichen-Ellen-Band', 'Lig. radioulnare dorsale'],
    [83, 'Rückseitiges Kahnbein-Dreiecksbein-Band', 'Lig. scaphotriquetrum dorsale'],
    [84, 'Rückseitiges Ellen-Handwurzel-Band', 'Lig. ulnocarpale dorsale'],
    [91, 'Zwischenknochenbänder der Mittelhand', 'Ligg. metacarpalia interossea'],
    [97, 'Zwischenknochenband von Mond- und Dreiecksbein', 'Lig. lunotriquetrum interosseum'],
    [98, 'Handflächenseitiges Kopfbein-Hakenbein-Band', 'Lig. capitohamatum palmare'],
    [99, 'Handflächenseitige Handwurzel-Mittelhand-Bänder', 'Ligg. carpometacarpalia palmaria'],
    [100, 'Handflächenseitiges Mondbein-Dreiecksbein-Band', 'Lig. lunotriquetrum palmare'],
    [101, 'Handflächenseitige Mittelhandbänder', 'Ligg. metacarpalia palmaria'],
    [102, 'Handflächenseitiges Speichen-Ellen-Band', 'Lig. radioulnare palmare'],
    [103, 'Handflächenseitiges Kahnbein-Dreiecksbein-Band', 'Lig. scaphotriquetrum palmare'],
    [104, 'Band zwischen kleinem Vieleckbein und Kopfbein · Handfläche', 'Lig. trapezoideocapitatum palmare'],
    [105, 'Erbsenbein-Hakenbein-Band', 'Lig. pisohamatum'],
    [106, 'Erbsenbein-Dreiecksbein-Band', 'Lig. pisotriquetrum'],
    [107, 'Strahlenförmiges Handwurzelband', 'Lig. carpi radiatum'],
    [108, 'Speichen-Kahnbein-Kopfbein-Band', 'Lig. radioscaphocapitatum'],
    [109, 'Kahnbein-Kopfbein-Band', 'Lig. scaphocapitatum'],
    [110, 'Zwischenknochenband von Kahn- und Mondbein', 'Lig. scapholunatum interosseum'],
    [111, 'Band vom Kahnbein zu beiden Vieleckbeinen', 'Lig. scaphotrapeziotrapezoideum'],
    [113, 'Zwischenknochenband beider Vieleckbeine', 'Lig. trapeziotrapezoideum interosseum'],
    [
      114,
      'Zwischenknochenband von kleinem Vieleckbein und Kopfbein',
      'Lig. trapezoideocapitatum interosseum',
    ],
    [115, 'Dreiecksbein-Kopfbein-Band', 'Lig. triquetrocapitatum'],
    [116, 'Dreiecksbein-Hakenbein-Band', 'Lig. triquetrohamatum'],
    [117, 'Ellen-Erbsenbein-Band', 'Lig. ulnopisiforme'],
    [118, 'Ellen-Dreiecksbein-Band', 'Lig. ulnotriquetrum'],
    [170, 'Oberflächliches queres Mittelhandband', 'Lig. metacarpale transversum superficiale'],
  ]);
  add('Sehnen', [
    [52, 'Synoviale Sehnenscheiden der Finger', 'Vaginae synoviales digitorum manus'],
    ...range(1, 4).map((i) => [84 + i, 'Streckaponeurose · ' + fingers[i]]),
    [89, 'Fibröse Sehnenscheiden der Finger', 'Vaginae fibrosae digitorum manus'],
    [90, 'Fibröse Sehnenscheide des Daumens'],
    [92, 'Querverbindungen der Fingerstrecksehnen', 'Juncturae tendinum'],
    ...range(1, 4).map((i) => [92 + i, 'Seitenzügel der Streckaponeurose · ' + fingers[i]]),
    [136, 'Hohlhandsehnenplatte', 'Aponeurosis palmaris'],
    [139, 'Gemeinsame Beugesehnenscheide', 'Vagina communis tendinum musculorum flexorum'],
    [140, 'Sehne des ellenseitigen Handstreckers', 'Tendo m. extensoris carpi ulnaris'],
    [141, 'Sehne des ellenseitigen Handbeugers', 'Tendo m. flexoris carpi ulnaris'],
    [151, 'Sehnenscheide der Finger- und Zeigefingerstrecker'],
  ]);
  // In this cropped hand model the long forearm muscles are represented by
  // their distal tendon segments. Keep the GLB source names for provenance.
  for (const [id, title, latin, sheath] of [
    [133, 'Langer Daumenabspreizer', 'M. abductor pollicis longus', 134],
    [138, 'Oberarmspeichenmuskel', 'M. brachioradialis'],
    [143, 'Kurzer speichenseitiger Handstrecker', 'M. extensor carpi radialis brevis', 144],
    [145, 'Langer speichenseitiger Handstrecker', 'M. extensor carpi radialis longus', 146],
    [148, 'Kleinfingerstrecker', 'M. extensor digiti minimi', 149],
    [150, 'Fingerstrecker', 'M. extensor digitorum'],
    [152, 'Zeigefingerstrecker', 'M. extensor indicis'],
    [153, 'Kurzer Daumenstrecker', 'M. extensor pollicis brevis', 154],
    [155, 'Langer Daumenstrecker', 'M. extensor pollicis longus', 156],
    [157, 'Speichenseitiger Handbeuger', 'M. flexor carpi radialis', 158],
    [160, 'Tiefer Fingerbeuger', 'M. flexor digitorum profundus'],
    [161, 'Oberflächlicher Fingerbeuger', 'M. flexor digitorum superficialis'],
    [162, 'Langer Daumenbeuger', 'M. flexor pollicis longus', 163],
    [167, 'Langer Hohlhandmuskel', 'M. palmaris longus'],
  ]) {
    add('Sehnen', [[id, title + ' · Sehnenanteil', latin]]);
    if (sheath) add('Sehnen', [[sheath, title + ' · Sehnenscheide']]);
  }
  add('Sehnen', [[147, 'Ellenseitiger Handstrecker · Sehnenscheide']]);
  add('Muskeln', [
    ...range(0, 3).map((i) => [
      120 + i * 3,
      i + 1 + '. rückseitiger Zwischenknochenmuskel',
      'M. interosseus dorsalis ' + digit[i],
    ]),
    ...range(0, 2).map((i) => [
      122 + i * 3,
      i + 1 + '. handflächenseitiger Zwischenknochenmuskel',
      'M. interosseus palmaris ' + digit[i],
    ]),
    ...range(0, 3).map((i) => [121 + i * 3, i + 1 + '. Wurmmuskel', 'M. lumbricalis ' + digit[i]]),
    [131, 'Kleinfingerabspreizer', 'M. abductor digiti minimi'],
    [132, 'Kurzer Daumenabspreizer', 'M. abductor pollicis brevis'],
    [135, 'Daumenanzieher', 'M. adductor pollicis'],
    [142, 'Kurzer Daumenbeuger · tiefer Kopf', 'M. flexor pollicis brevis · caput profundum'],
    [159, 'Kurzer Kleinfingerbeuger', 'M. flexor digiti minimi brevis'],
    [164, 'Kleinfingergegensteller', 'M. opponens digiti minimi'],
    [165, 'Daumengegensteller', 'M. opponens pollicis'],
    [166, 'Kurzer Hohlhandmuskel', 'M. palmaris brevis'],
    [168, 'Viereckiger Einwärtsdreher · handnaher Anteil', 'M. pronator quadratus'],
    [169, 'Kurzer Daumenbeuger · oberflächlicher Kopf', 'M. flexor pollicis brevis · caput superficiale'],
  ]);
  add('Nerven', [
    [172, 'Mittelnerv', 'N. medianus'],
    [173, 'Mittelnerv · gemeinsamer Fingerast zum Daumen'],
    [174, 'Mittelnerv · gemeinsame Fingeräste'],
    [175, 'Mittelnerv · Hohlhandast', 'R. palmaris n. mediani'],
    [176, 'Mittelnerv · eigene Fingeräste'],
    [177, 'Mittelnerv · eigene Äste zum Daumen'],
    [178, 'Mittelnerv · rückläufiger Ast zum Daumenballen'],
    [179, 'Speichennerv · rückseitige Fingeräste'],
    [180, 'Speichennerv · oberflächlicher Ast', 'R. superficialis n. radialis'],
    [181, 'Ellennerv', 'N. ulnaris'],
    [182, 'Ellennerv · Verbindungsast'],
    [183, 'Ellennerv · tiefer Ast', 'R. profundus n. ulnaris'],
    [184, 'Ellennerv · rückseitiger Hautast', 'R. dorsalis n. ulnaris'],
    [185, 'Ellennerv · Hautast zur Hohlhand', 'R. palmaris n. ulnaris'],
    [186, 'Ellennerv · gemeinsamer Fingerast'],
    [187, 'Ellennerv · eigene Fingeräste'],
  ]);
  add('Arterien', [
    [15, 'Speichenarterie', 'A. radialis'],
    [18, 'Ellenarterie', 'A. ulnaris'],
    [17, 'Oberflächlicher Hohlhandbogen', 'Arcus palmaris superficialis'],
    [2, 'Tiefer Hohlhandbogen', 'Arcus palmaris profundus'],
    [0, 'Vordere Zwischenknochenarterie', 'A. interossea anterior'],
    [1, 'Gemeinsame Fingerarterien der Handfläche', 'Aa. digitales palmares communes'],
    [3, 'Rückseitiger Handwurzelbogen'],
    [4, 'Arteriennetz am Handrücken', 'Rete carpale dorsale'],
    [5, 'Rückseitige Fingerarterien', 'Aa. digitales dorsales'],
    [6, 'Rückseitige Mittelhandarterie', 'A. metacarpalis dorsalis'],
    [7, 'Rückseitige Zeigefingerarterie'],
    [8, 'Rückseitige Daumenarterie'],
    [9, 'Handflächenseitige Handwurzeläste', 'Rr. carpales palmares'],
    [10, 'Handflächenseitige Mittelhandarterien', 'Aa. metacarpales palmares'],
    [11, 'Durchbohrende Arterienäste der Hand', 'Rr. perforantes'],
    [12, 'Hintere Zwischenknochenarterie', 'A. interossea posterior'],
    [13, 'Hauptarterie des Daumens', 'A. princeps pollicis'],
    [14, 'Eigene Fingerarterien der Handfläche', 'Aa. digitales palmares propriae'],
    [16, 'Speichenseitige Zeigefingerarterie', 'A. radialis indicis'],
    [19, 'Ellenarterie · rückseitiger Handwurzelast', 'R. carpalis dorsalis a. ulnaris'],
  ]);
  // Source node 222 names the metatarsus and has no verified hand label.
  add('Venen', [
    [220, 'Tiefer Hohlhandvenenbogen', 'Arcus venosus palmaris profundus'],
    [221, 'Rückseitige Fingervenen', 'Vv. digitales dorsales'],
    [223, 'Venennetz am Handrücken', 'Rete venosum dorsale manus'],
    [224, 'Verbindungsvenen zwischen den Mittelhandköpfchen', 'Vv. intercapitulares'],
    [226, 'Handflächenseitige Fingervenen', 'Vv. digitales palmares'],
    [227, 'Handflächenseitige Mittelhandvenen', 'Vv. metacarpales palmares'],
    [228, 'Venennetz der Handfläche', 'Rete venosum palmare manus'],
    [230, 'Speichenvenen', 'Vv. radiales'],
    [231, 'Oberflächlicher Hohlhandvenenbogen', 'Arcus venosus palmaris superficialis'],
    [233, 'Ellenvenen', 'Vv. ulnares'],
  ]);
  const bones = range(21, 50),
    carpal = [44, 50, ...wrist.map((row) => row[0])];
  return {
    labels,
    presets: [
      [
        'Hand',
        [...bones, ...range(54, 68), ...range(75, 84), 91, ...range(97, 111), ...range(113, 118), 137],
      ],
      [
        'Handwurzel',
        [
          ...carpal,
          ...range(54, 63),
          68,
          77,
          80,
          82,
          83,
          84,
          ...range(97, 98),
          100,
          ...range(102, 111),
          ...range(113, 118),
        ],
      ],
      ['Karpaltunnel', [...bones, 112, 160, 161, 162, 172, ...range(173, 178)]],
      [
        'Sehnen',
        [
          ...bones,
          ...range(85, 88),
          92,
          ...range(93, 96),
          140,
          141,
          143,
          145,
          148,
          150,
          152,
          153,
          155,
          157,
          160,
          161,
          162,
        ],
      ],
      [
        'Hohlhand',
        [...bones, ...range(120, 132), 135, 142, 159, 164, 165, 169, 15, 18, 17, 2, 1, 13, 14, 16],
      ],
    ],
  };
}
