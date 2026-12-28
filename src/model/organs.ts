import type { Group, Part, Vector } from './catalog.ts';
import type { Finish } from './materials.ts';
import type { SourceKey } from './hraSources.ts';

// Every surface belongs to exactly one study. HRA models retain their own
// coordinate frame, even where an anatomical term also occurs in the body.
export interface Dissection {
  origin: Vector;
  normal: Vector;
  shells: string[];
}
export interface OrganView {
  cut?: Dissection;
  title: string;
  hint: string;
  members: string[];
  yaw: number;
  pitch: number;
  outline: string[];
}
export interface Organ {
  model: Part;
  body: string[];
  reading: string;
  views: OrganView[];
}
export interface OrganPiece {
  source: SourceKey;
  nodes: string[];
  title: string;
  latin: string;
  text: string;
  finish: Finish;
  side: Part['side'];
  aliases: string;
}
export const organs: Record<string, Organ> = {};
export const organPieces: Record<string, OrganPiece> = {};
export const linkedOrgans: Record<string, string[]> = {};

// Keep ambiguous source mappings visible on the cards and in the inventory.
// The study labels describe the named GLB surfaces, without assigning FMA IDs.
const bladderNote =
  'Die Quelle nutzt dieselbe Kennung für Dach und Basis. Wir unterscheiden die beiden Wandflächen nach Modellnamen und Lage.';
export const organReview: Record<string, string> = {
  'HRA-dach': bladderNote,
  'HRA-grund': bladderNote,
  'HRA-s10-l':
    'Die Quelle ordnet dieser Fläche im linken Unterlappen dieselbe Kennung wie dem Bronchus B10 zu. Die Einteilung folgt dem 3D-Modell. Die Kennung ist ungeklärt.',
  'HRA-b1-r':
    'Die Quelle verwendet für B1 und B6 dieselbe Kennung. Der Modellname und der Verlauf zur Lungenspitze sprechen für B1.',
  'HRA-b8-r':
    'Die Quelle verwendet für B8 und B2 dieselbe Kennung. Der Modellname und der Verlauf im Unterlappen sprechen für B8.',
};
type Piece = [
  key: string,
  nodes: string | string[],
  title: string,
  latin: string,
  finish: Finish,
  description: string,
  aliases?: string,
  side?: Part['side'],
  source?: SourceKey,
];
type Layer = [label: string, keys: string, hint: string, yaw?: number, pitch?: number, outline?: string];
function organ(
  id: string,
  group: Group,
  body: string[],
  title: string,
  latin: string,
  text: string,
  reading: string,
  file: SourceKey,
  contents: Piece[],
  layers: Layer[],
  side: Part['side'] = 0,
) {
  const sources: string[] = [];
  const keys = new Map<string, string>();
  for (const [
    key,
    names,
    name,
    term,
    finish,
    description,
    aliases = '',
    relative = side,
    source = file,
  ] of contents) {
    const code = 'HRA-' + key + (side ? (side === -1 ? '-r' : '-l') : '');
    if (organPieces[code]) throw Error('Duplicate HRA surface ' + code);
    const nodes = (typeof names === 'string' ? [names] : names).map((n) => 'VH_M_' + n);
    organPieces[code] = {
      source,
      nodes,
      title: name,
      latin: term,
      finish,
      text: description,
      side: relative,
      aliases,
    };
    sources.push(code);
    keys.set(key, code);
  }
  const members = (s: string) =>
    s === '*'
      ? sources
      : s
          .split(' ')
          .filter(Boolean)
          .map((key) => {
            const code = keys.get(key);
            if (!code) throw Error('Unknown view member ' + id + '/' + key);
            return code;
          });
  const model: Part = {
    id,
    group,
    title,
    latin,
    text,
    side,
    finish: contents[0][4],
    sources,
    travel: [0, 0, 0],
  };
  if (!layers.some((l) => l[1] === '*')) layers.push(['Alle', '*', text]);
  const views = layers.map(([title, list, hint, yaw = 0, pitch = 0, outline = '']) => ({
    title,
    hint,
    members: members(list),
    yaw,
    pitch,
    outline: members(outline),
  }));
  organs[id] = { model, body, reading, views };
  for (const key of body) (linkedOrgans[key] ??= []).push(id);
}
export const organOf = (p?: Part) => p && organs[p.parentId ?? p.id];

organ(
  'herzaufbau',
  'kreislauf',
  ['herz'],
  'Herzaufbau',
  'Cor · atria, ventriculi et valvae',
  'Beide Vorhöfe, beide Kammern und die Kammerscheidewand lassen sich einzeln abheben. Die Klappen liegen an den Ein- und Ausgängen der Kammern.',
  'NBK482452',
  'heart-male',
  [
    [
      'vorhof-r',
      'right_cardiac_atrium',
      'Vorhof',
      'Atrium dextrum',
      'irisBlue',
      'Der rechte Vorhof nimmt vor allem Blut aus den beiden Hohlvenen auf und leitet es durch die Trikuspidalklappe in die rechte Kammer.',
      'Vorhöfe Herzvorhof rechter Vorhof atrium cordis atria right atrium',
      -1,
    ],
    [
      'kammer-r',
      'heart_right_ventricle',
      'Herzkammer',
      'Ventriculus dexter',
      'lagoon',
      'Die rechte Kammer liegt weit vorn. Sie pumpt sauerstoffarmes Blut durch die Pulmonalklappe in den Lungenstamm.',
      'Kammer rechte Herzkammer Herzkammern Ventrikel ventriculus cordis right ventricle',
      -1,
    ],
    [
      'vorhof-l',
      'left_cardiac_atrium',
      'Vorhof',
      'Atrium sinistrum',
      'lung',
      'Die Lungenvenen münden in den linken Vorhof an der Rückseite des Herzens. Von hier gelangt das Blut zur Mitralklappe.',
      'Vorhöfe Herzvorhof linker Vorhof atrium cordis atria left atrium',
      1,
    ],
    [
      'kammer-l',
      'heart_left_ventricle',
      'Herzkammer',
      'Ventriculus sinister',
      'heart',
      'Die linke Kammer bildet die Herzspitze. Ihre kräftige Muskelwand treibt das Blut durch die Aortenklappe in den Körperkreislauf.',
      'Kammer linke Herzkammer Herzkammern Ventrikel ventriculus cordis left ventricle',
      1,
    ],
    [
      'septum',
      'interventricular_septum',
      'Kammerscheidewand',
      'Septum interventriculare',
      'stomach',
      'Sie trennt die beiden Herzkammern. Der größte Teil besteht aus Muskelgewebe, ein kleiner Teil aus Bindegewebe.',
      'Herzscheidewand Septum',
    ],
    [
      'trikuspidal',
      'tricuspid_valve',
      'Trikuspidalklappe',
      'Valva tricuspidalis',
      'airway',
      'Die rechte Segelklappe trennt Vorhof und Kammer. Sehnenfäden verbinden die Segel mit Papillarmuskeln.',
      'Herzklappe Segelklappe',
    ],
    [
      'pulmonal',
      'pulmonary_valve',
      'Pulmonalklappe',
      'Valva trunci pulmonalis',
      'irisBlue',
      'Diese Taschenklappe verhindert, dass Blut aus dem Lungenstamm in die rechte Kammer zurückströmt.',
      'Herzklappe Taschenklappe',
    ],
    [
      'mitral',
      'mitral_valve',
      'Mitralklappe',
      'Valva mitralis',
      'urinary',
      'Zwei Segel verschließen beim Zusammenziehen der linken Kammer den Weg zurück in den linken Vorhof.',
      'Herzklappe Bikuspidalklappe Segelklappe',
    ],
    [
      'aortenklappe',
      'aortic_valve',
      'Aortenklappe',
      'Valva aortae',
      'muscleLight',
      'Die Taschenklappe am Ausgang der linken Kammer schließt, wenn der Druck in der Aorta den Kammerdruck übersteigt. Ihre Taschen haben keine Sehnenfäden.',
      'Valva aortica aortic valve Herzklappe Taschenklappe',
    ],
    [
      'papillar',
      ['anterior', 'anterolateral', 'medial', 'posterior', 'posteromedial'].map(
        (n) => 'papillary_muscle_of_heart_' + n,
      ),
      'Papillarmuskeln',
      'Musculi papillares',
      'muscle',
      'Über Sehnenfäden stabilisieren die Papillarmuskeln die Segel der Mitral- und Trikuspidalklappe. Fünf Muskelanteile sind hier zusammengefasst.',
      'Papillarmuskel',
    ],
  ],
  [
    [
      'Gesamt',
      '*',
      '„Schnitt“ öffnet die Herzwände. „Klappen“ zeigt die vier Herzklappen von oben.',
      0.42,
      0.28,
    ],
    [
      'Klappen',
      'trikuspidal pulmonal mitral aortenklappe',
      'Beide Segelklappen und beide Taschenklappen von oben. Die Sehnenfäden sind nicht separat wählbar.',
      0,
      1.35,
      'vorhof-r kammer-r vorhof-l kammer-l',
    ],
    [
      'Septum',
      'septum papillar trikuspidal mitral aortenklappe pulmonal',
      'Die freie Kammerwand ist ausgeblendet. Folge den beiden Segelklappen zu den Papillarmuskeln.',
      0.55,
      0.25,
    ],
    [
      'Rechts',
      'vorhof-r trikuspidal kammer-r pulmonal',
      'Rechter Vorhof → Trikuspidalklappe → rechte Kammer → Pulmonalklappe.',
      -0.8,
      0.4,
    ],
    [
      'Links',
      'vorhof-l mitral kammer-l aortenklappe',
      'Linker Vorhof → Mitralklappe → linke Kammer → Aortenklappe.',
      1.1,
      0.32,
    ],
  ],
);

for (const side of [-1, 1] as const) {
  const right = side === -1,
    s = right ? 'r' : 'l',
    cap = s.toUpperCase();
  const kidney: SourceKey = right ? 'kidney-male-right' : 'kidney-male-left';
  const drainage: SourceKey = right ? 'ureter-male-right' : 'ureter-male-left';
  const set = (prefix: string, count: number) =>
    Array.from({ length: count }, (_, i) => prefix + '_' + String.fromCharCode(97 + i));
  organ(
    'nierenbau-' + s,
    'harnwege',
    ['niere-' + s, 'harnleiter-' + s],
    'Nierenaufbau',
    'Ren · cortex et medulla',
    'Die Kapsel umgibt die Rinde. Darunter liegen die Pyramiden des Nierenmarks. Ihre Spitzen ragen in die kleinen Nierenkelche.',
    'NBK482385',
    kidney,
    [
      [
        'kapsel',
        'kidney_capsule_' + cap,
        'Nierenkapsel',
        'Capsula fibrosa renis',
        'kidney',
        'Eine dünne Bindegewebshülle liegt der Nierenoberfläche direkt an. Außen schließt sich Fettgewebe an.',
        'Kapsel',
      ],
      [
        'hilum',
        'hilum_of_kidney_' + cap,
        'Nierenpforte',
        'Hilum renale',
        'liver',
        'An dieser Einziehung verlaufen Nierengefäße, Nerven und der Übergang zum Harnleiter. Gezeigt ist die Region der Pforte.',
        'Nierenhilus',
      ],
      [
        'rinde',
        'outer_cortex_of_kidney_' + cap,
        'Äußere Nierenrinde',
        'Cortex renalis',
        'muscleLight',
        'Unter der Kapsel liegt die Rinde mit den Nierenkörperchen. Rindengewebe zieht als Nierensäulen zwischen die Markpyramiden.',
        'Cortex Rinde renal cortex',
      ],
      [
        'saeulen',
        'renal_column_' + cap,
        'Nierensäulen',
        'Columnae renales',
        'stomach',
        'Diese Fortsetzungen der Nierenrinde trennen benachbarte Markpyramiden.',
        'Bertin Säulen',
      ],
      [
        'mark',
        set(right ? 'renal_pyramid' : 'renal_pyramid_L', right ? 10 : 9),
        'Markpyramiden',
        'Pyramides renales',
        'pancreas',
        'Die Pyramiden bilden das Nierenmark. Ihre breiten Basen weisen zur Rinde, ihre Spitzen zu den Kelchen. Die Zahl der Pyramiden variiert.',
        'Nierenmark Markpyramide Nierenpyramide medulla renalis',
      ],
      [
        'papillen',
        set('renal_papilla_' + cap, right ? 10 : 9),
        'Nierenpapillen',
        'Papillae renales',
        'enamel',
        'An den Spitzen der Markpyramiden geben die Papillengänge den Urin in kleine Nierenkelche ab.',
        'Nierenpapille',
      ],
      [
        'kleine-kelche',
        set('minor_calyx_' + cap, 9),
        'Kleine Nierenkelche',
        'Calices renales minores',
        'lagoon',
        'Die kleinen Kelche umfassen die Papillen und sammeln den austretenden Urin.',
        'Nierenkelch kleine Kelche calix',
        side,
        drainage,
      ],
      [
        'grosse-kelche',
        set('major_calyx_' + cap, right ? 2 : 3),
        'Große Nierenkelche',
        'Calices renales majores',
        'irisBlue',
        'Mehrere kleine Nierenkelche vereinigen sich zu größeren Kelchen, die in das Nierenbecken münden.',
        'Nierenkelch große Kelche calix',
        side,
        drainage,
      ],
      [
        'becken',
        'renal_pelvis_' + cap,
        'Nierenbecken',
        'Pelvis renalis',
        'airway',
        'Dieser trichterförmige Sammelraum geht in den Harnleiter über. Der Harnleiter selbst ist in der Körperansicht zu sehen.',
        'Pyelon',
        side,
        drainage,
      ],
    ],
    [
      [
        'Mark',
        'mark papillen kleine-kelche grosse-kelche becken',
        'Die hellen Papillen sitzen an den Spitzen der Markpyramiden. Die Rinde ist ausgeblendet.',
        side * 0.59,
        0.12,
        'kapsel',
      ],
      [
        'Harnweg',
        'papillen kleine-kelche grosse-kelche becken',
        'Von den Papillen über kleine und große Nierenkelche zum Nierenbecken.',
        side * 0.42,
        0.22,
      ],
      [
        'Rinde',
        'rinde saeulen mark hilum',
        'Trenne die Rinde mit dem Regler vom Mark. Die Säulen reichen zwischen die Pyramiden.',
        side * 0.63,
        0.16,
      ],
    ],
    side,
  );

  const eye: Piece[] = [
    [
      'sklera',
      'sclera',
      'Lederhaut',
      'Sclera',
      'enamel',
      'Die feste äußere Hülle gibt dem Augapfel Form und geht vorne in die Hornhaut über.',
      'Sklera',
    ],
    [
      'hornhaut',
      'cornea',
      'Hornhaut',
      'Cornea',
      'airway',
      'Durch die durchsichtige Hornhaut fällt Licht ins Auge. Ein großer Teil der Lichtbrechung findet an ihrer Vorderfläche statt.',
      'Kornea',
    ],
    [
      'limbus',
      'corneo_scleral_junction',
      'Hornhautrand',
      'Limbus corneae',
      'cartilage',
      'Hier grenzt die klare Hornhaut an die weiße Lederhaut.',
    ],
    [
      'iris',
      'iris',
      'Regenbogenhaut',
      'Iris',
      'lagoon',
      'Muskeln der Iris regulieren die Weite der Pupille und damit den Lichteinfall.',
    ],
    [
      'pupille',
      'pupil',
      'Pupille',
      'Pupilla',
      'pupil',
      'Die Pupille ist die Öffnung in der Iris. Das Modell markiert die Öffnung als Fläche, sie ist kein Gewebe.',
    ],
    [
      'linse',
      'lens',
      'Augenlinse',
      'Lens',
      'urinary',
      'Die Linse bündelt das Licht auf der Netzhaut. Ihre Form verändert sich bei der Einstellung auf verschiedene Entfernungen.',
      'Linse',
    ],
    [
      'zonula',
      'suspensory_ligament_of_lens',
      'Zonulafasern',
      'Zonula ciliaris',
      'tendon',
      'Die feinen Fasern verbinden den Ziliarkörper mit der Linsenkapsel. Ihre Spannung beeinflusst die Linsenform.',
      'Linsenaufhängung',
    ],
    [
      'muskel',
      'ciliary_muscle',
      'Ziliarmuskel',
      'Musculus ciliaris',
      'muscleLight',
      'Bei der Nahakkommodation zieht er sich zusammen. Die Zonulafasern entspannen sich und die Linse wird runder.',
      'Akkommodation',
    ],
    [
      'ziliar',
      'ciliary_body',
      'Ziliarkörper',
      'Corpus ciliare',
      'spleen',
      'Der ringförmige Ziliarkörper liegt zwischen Iris und Aderhaut und enthält den Ziliarmuskel.',
      'Strahlenkörper',
    ],
    [
      'fortsaetze',
      'ciliary_processes',
      'Ziliarfortsätze',
      'Processus ciliares',
      'stomach',
      'Das Epithel dieser gefalteten Fortsätze bildet Kammerwasser.',
    ],
    [
      'wasser',
      'aqueous_humor',
      'Kammerwasser',
      'Humor aquosus',
      'airway',
      'Das Kammerwasser versorgt unter anderem die gefäßlosen Gewebe von Hornhaut und Linse.',
    ],
    [
      'trabekel',
      'trabecular_meshwork',
      'Trabekelwerk',
      'Reticulum trabeculare',
      'stem',
      'Im Kammerwinkel gelangt Kammerwasser durch dieses Gewebe zum Schlemm-Kanal.',
    ],
    [
      'schlemm',
      'schlemms_canal',
      'Schlemm-Kanal',
      'Sinus venosus sclerae',
      'irisBlue',
      'Der ringförmige Kanal nimmt Kammerwasser aus dem Trabekelwerk auf und leitet es in Richtung des venösen Systems ab.',
      'Schlemmkanal',
    ],
    [
      'glaskoerper',
      'vitreous_humor',
      'Glaskörper',
      'Corpus vitreum',
      'cartilage',
      'Die durchsichtige, gelartige Masse füllt den großen Raum hinter der Linse.',
    ],
    [
      'aderhaut',
      'optic_choroid',
      'Aderhaut',
      'Choroidea',
      'liver',
      'Diese gefäßreiche Schicht liegt zwischen Lederhaut und Netzhaut. Sie versorgt die äußeren Netzhautschichten.',
    ],
    [
      'netzhaut',
      'retina',
      'Netzhaut',
      'Retina',
      'stomach',
      'Stäbchen und Zapfen wandeln Lichtreize in Signale um. Die Axone der Ganglienzellen bilden den Sehnerv.',
    ],
    [
      'ora',
      'ora_serrata_of_retina',
      'Gezackter Netzhautrand',
      'Ora serrata',
      'muscleDeep',
      'Hier endet vorne der lichtempfindliche Teil der Netzhaut.',
    ],
    [
      'makula',
      'macula_lutea',
      'Gelber Fleck',
      'Macula lutea',
      'coronary',
      'Diese Region der zentralen Netzhaut dient dem detailreichen Sehen. In ihrer Mitte liegt die Sehgrube.',
      'Makula',
    ],
    [
      'fovea',
      'fovea',
      'Sehgrube',
      'Fovea centralis',
      'heart',
      'Das Zentrum des gelben Flecks ist besonders reich an Zapfen und ermöglicht schärfstes Sehen.',
      'Netzhautgrube',
    ],
    [
      'papille',
      'optic_disc',
      'Sehnervpapille',
      'Discus nervi optici',
      'enamel',
      'Hier verlassen Nervenfasern das Auge. Da an dieser Stelle Fotorezeptoren fehlen, entsteht der blinde Fleck.',
      'Blinder Fleck Sehnervenkopf',
    ],
    [
      'bindehaut',
      'bulbar_conjunctiva',
      'Augapfelbindehaut',
      'Tunica conjunctiva bulbi',
      'tendon',
      'Dieser Teil der Bindehaut bedeckt vorne die Lederhaut bis zum Hornhautrand.',
    ],
    [
      'oberlid',
      'palpebral_conjunctiva_of_upper_eyelid',
      'Bindehaut am Oberlid',
      'Tunica conjunctiva palpebrae superioris',
      'lung',
      'Die Bindehaut kleidet die Innenseite des Oberlids aus.',
    ],
    [
      'unterlid',
      'palpebral_conjunctiva_of_lower_eyelid',
      'Bindehaut am Unterlid',
      'Tunica conjunctiva palpebrae inferioris',
      'lowerLung',
      'Die Bindehaut kleidet die Innenseite des Unterlids aus.',
    ],
  ];
  for (const piece of eye) piece[1] += '_' + cap;
  organ(
    'auge-' + s,
    'gehirn',
    ['sehbahn'],
    'Auge',
    'Bulbus oculi',
    'Die transparente Hornhaut, das Kammerwasser und der Glaskörper erscheinen zur Unterscheidung als farbige Flächen.',
    'NBK11120',
    right ? 'eye-male-right' : 'eye-male-left',
    eye,
    [
      [
        'Vorne',
        'sklera iris pupille linse ziliar zonula aderhaut netzhaut',
        'Hornhaut und Bindehaut sind abgehoben. Öffne „Fokus“ für den Blick hinter die Iris.',
        side * 0.26,
        0.13,
      ],
      [
        'Fokus',
        'linse zonula muskel fortsaetze',
        'Zonulafasern verbinden die Linse mit dem Ziliarkörper. Der Muskel verändert ihre Spannung.',
        0.35,
        0.3,
      ],
      [
        'Netzhaut',
        'netzhaut makula fovea papille ora',
        'Blick durch die geöffnete Vorderseite auf Sehgrube und Sehnervpapille.',
        0,
        0,
      ],
      [
        'Abfluss',
        'trabekel schlemm wasser fortsaetze',
        'Kammerwasser gelangt durch das Trabekelwerk in den Schlemm-Kanal.',
        0.32,
        0.6,
      ],
    ],
    side,
  );
}

for (const side of [-1, 1] as const) {
  const right = side === -1,
    s = right ? 'r' : 'l',
    cap = s.toUpperCase(),
    name = right ? 'right' : 'left';
  const segments: [string, string, string, Finish][] = [
    ['apical', 'Spitzensegment', 'apicale', 'stem'],
    ['posterior', 'Hinteres Segment', 'posterius', 'spleen'],
    ['anterior', 'Vorderes Segment', 'anterius', 'lung'],
    ...((right
      ? [
          ['lateral', 'Seitliches Segment', 'laterale', 'lagoon'],
          ['medial', 'Mediales Segment', 'mediale', 'urinary'],
        ]
      : [
          ['lingula_superior', 'Oberes Lingulasegment', 'lingulare superius', 'lagoon'],
          ['lingula_inferior', 'Unteres Lingulasegment', 'lingulare inferius', 'urinary'],
        ]) as [string, string, string, Finish][]),
    ['superior', 'Oberes Unterlappensegment', 'superius', 'irisBlue'],
    ['medial_basal', 'Mediales Basalsegment', 'basale mediale', 'pancreas'],
    ['anterior_basal', 'Vorderes Basalsegment', 'basale anterius', 'muscleLight'],
    ['lateral_basal', 'Seitliches Basalsegment', 'basale laterale', 'lowerLung'],
    ['posterior_basal', 'Hinteres Basalsegment', 'basale posterius', 'liver'],
  ];
  const pieces: Piece[] = [];
  for (const [i, [slug, title, latin, finish]] of segments.entries()) {
    const n = i + 1,
      lobe = n >= 6 ? 'Unterlappen' : n <= 3 || !right ? 'Oberlappen' : 'Mittellappen';
    // The left HRA lung has distinct S1/S2 volumes but no separate B2 mesh.
    const node = !right && n === 10 ? 'posetrior_basal' : slug;
    pieces.push([
      's' + n,
      name + '_' + node + '_bronchopulmonary_segment',
      'S' + n + ' · ' + title,
      'Segmentum ' + latin,
      finish,
      'S' +
        n +
        ' gehört zum ' +
        lobe +
        '. ' +
        (!right && n <= 2
          ? 'Die Segmente S1 und S2 sind links häufig zum apikoposterioren Segment zusammengefasst.'
          : !right && (n === 4 || n === 5)
            ? 'Die Lingula ist ein zungenförmiger Teil des linken Oberlappens.'
            : 'Ein Segmentbronchus versorgt diesen Abschnitt des Lungengewebes mit Luft.'),
      lobe + ' Lungensegment Segment ' + n,
    ]);
    if (!right && n === 2) continue;
    const branch = right && n === 10 ? 'posterior_basal' : slug + '_bronchus';
    pieces.push([
      'b' + n,
      name + '_' + branch,
      'B' + n + ' · Segmentbronchus',
      'Bronchus segmentalis ' +
        latin.replace(/ale\b/g, 'alis').replace(/are\b/g, 'aris').replace(/ius$/, 'ior'),
      'airway',
      'Dieser Ast zieht im ' +
        lobe +
        ' in Richtung S' +
        n +
        '. ' +
        (!right && n === 1
          ? 'Die Quelle weist links keinen eigenen hinteren Oberlappenast B2 aus.'
          : 'Weiter peripher verzweigt er sich in kleinere Bronchien.'),
      'Bronchus ' + title + ' ' + lobe,
    ]);
  }
  pieces.push(
    [
      'lobus-o',
      name + '_superior_lobar_bronchus',
      'Oberlappenbronchus',
      'Bronchus lobaris superior',
      'pancreas',
      'Vom Oberlappenbronchus gehen die Segmentbronchien des oberen Lungenlappens ab.',
    ],
    [
      'lobus-u',
      name + (right ? '_lower' : '_inferior') + '_lobar_bronchus',
      'Unterlappenbronchus',
      'Bronchus lobaris inferior',
      'muscleLight',
      'Der Unterlappenbronchus führt zu den Ästen für das obere und die basalen Segmente des Unterlappens.',
    ],
    [
      'lappenknorpel',
      'cartilage_of_the_lobar_bronchus_' + cap,
      'Knorpel der Lappenbronchien',
      'Cartilagines bronchiales',
      'enamel',
      'Knorpelanteile stützen die größeren Bronchien innerhalb der Lunge.',
    ],
    [
      'segmentknorpel',
      'cartilage_of_the_tertiary_bronchus_' + cap,
      'Knorpel der Segmentbronchien',
      'Cartilagines bronchiales segmentales',
      'cartilage',
      'Kleine Knorpelplatten verstärken die Wände der Segmentbronchien. Zu den Bronchiolen hin endet die Knorpelstütze.',
    ],
  );
  if (right)
    pieces.push(
      [
        'lobus-m',
        'right_middle_lobar_bronchus',
        'Mittellappenbronchus',
        'Bronchus lobaris medius',
        'lagoon',
        'Dieser Lappenbronchus teilt sich in die Äste zum seitlichen und medialen Segment.',
      ],
      [
        'intermedius',
        'right_intermediate_bronchus',
        'Zwischenbronchus',
        'Bronchus intermedius',
        'stem',
        'Nach Abgang des Oberlappenbronchus setzt sich der rechte Hauptbronchus in Richtung Mittel- und Unterlappen fort.',
      ],
    );
  else
    pieces.push([
      'lingula',
      'left_lingular_bronchus',
      'Lingulabronchus',
      'Bronchus lingularis',
      'lagoon',
      'Der Ast zur Lingula teilt sich in einen oberen und einen unteren Ast.',
    ]);
  const surface = pieces
    .map((p) => p[0])
    .filter((k) => /^s\d/.test(k))
    .join(' ');
  const air = pieces
    .map((p) => p[0])
    .filter((k) => !/^s\d|knorpel/.test(k))
    .join(' ');
  organ(
    'lungensegmente-' + s,
    'atemwege',
    ['lunge-' + s, 'bronchien'],
    'Lungensegmente',
    'Segmenta bronchopulmonalia',
    'Zu jedem Lungensegment gehört ein versorgender Bronchialast. Das Modell trennt zehn Regionen je Seite. Besonders links sind auch gemeinsame Segmente üblich.',
    'NBK556044',
    'lung-male',
    pieces,
    [
      [
        'Segmente',
        surface,
        'S steht für das Lungensegment, B für den Bronchialast. Die Einteilung kann individuell variieren.',
        side * 0.65,
        0.12,
      ],
      [
        'Bronchien',
        air,
        'Lappenbronchien verzweigen sich in Segmentbronchien. Kleinste Äste und Lungenbläschen sind ausgespart.',
        side * 0.36,
        0.1,
        surface,
      ],
      [
        'Knorpel',
        'lappenknorpel segmentknorpel',
        'Knorpelplatten halten die größeren Atemwege offen.',
        side * 0.45,
        0,
      ],
    ],
    side,
  );
}
organ(
  'atemweg',
  'atemwege',
  ['luftroehre', 'bronchien'],
  'Kehlkopf und Luftröhre',
  'Larynx, trachea et bronchi principales',
  'Vom Kehlkopf führt die Luftröhre zu den beiden Hauptbronchien. Das Modell zeigt Knorpel und die Aufteilung an der Bifurkation.',
  'NBK553185',
  'larynx-male',
  [
    [
      'schild',
      'thyroid_cartilage',
      'Schildknorpel',
      'Cartilago thyroidea',
      'cartilage',
      'Der größte Kehlkopfknorpel bildet die Vorderwand und schützt die innen liegenden Stimmlippen.',
    ],
    [
      'ring',
      'cricoid_cartilage',
      'Ringknorpel',
      'Cartilago cricoidea',
      'airway',
      'Dieser geschlossene Knorpelring liegt zwischen Schildknorpel und Luftröhre. Seine breite Platte liegt hinten.',
    ],
    [
      'deckel',
      'epiglottic_cartilage',
      'Kehldeckelknorpel',
      'Cartilago epiglottica',
      'lung',
      'Der elastische Knorpel stützt den Kehldeckel. Dieser hilft beim Schlucken, den Kehlkopfeingang zu verschließen.',
      'Epiglottis',
    ],
    [
      'trachea',
      'trachea',
      'Luftröhrenwand',
      'Trachea',
      'lowerLung',
      'Die Luftröhre verbindet Kehlkopf und Hauptbronchien. Ihre elastische Hinterwand grenzt an die Speiseröhre.',
      '',
      0,
      'trachea-male',
    ],
    [
      'spangen',
      'tracheal_cartilage',
      'Knorpelspangen',
      'Cartilagines tracheales',
      'cartilage',
      'Die Spangen sind nach hinten offen und stützen die Luftröhre.',
      'Trachealknorpel',
      0,
      'trachea-male',
    ],
    [
      'carina',
      'carina',
      'Luftröhrensporn',
      'Carina tracheae',
      'pancreas',
      'An der Aufteilung der Luftröhre trennt dieser Sporn die Öffnungen der beiden Hauptbronchien.',
      'Bifurkation',
      0,
      'trachea-male',
    ],
    ...([-1, 1] as const).flatMap((side): Piece[] => {
      const r = side === -1,
        s = r ? 'R' : 'L';
      return [
        [
          'stell-' + s,
          'arytenoid_cartilage_' + s,
          'Stellknorpel',
          'Cartilago arytenoidea',
          'stem',
          'An den beweglichen Stellknorpeln setzen hinten die Stimmbänder an. Ihre Bewegung verändert die Weite der Stimmritze.',
          'Aryknorpel',
          side,
        ],
        [
          'horn-' + s,
          'corniculate_cartilage_' + s,
          'Hörnchenknorpel',
          'Cartilago corniculata',
          'pancreas',
          'Dieser kleine Knorpel sitzt auf der Spitze des Stellknorpels.',
          '',
          side,
        ],
        [
          'haupt-' + s,
          (r ? 'right' : 'left') + '_main_bronchus',
          'Hauptbronchus',
          'Bronchus principalis',
          'lung',
          r
            ? 'Der rechte Hauptbronchus verläuft meist steiler als der linke. Er führt zu den drei rechten Lappenbronchien.'
            : 'Der linke Hauptbronchus zieht unter dem Aortenbogen zur linken Lunge.',
          '',
          side,
          'main-bronchus-male',
        ],
        [
          'knorpel-' + s,
          'cartilage_of_the_main_bronchus_' + s,
          'Hauptbronchusknorpel',
          'Cartilagines bronchiales',
          'cartilage',
          'Die Knorpelanteile stabilisieren die Wand des Hauptbronchus.',
          '',
          side,
          'main-bronchus-male',
        ],
      ];
    }),
  ],
  [
    [
      'Verlauf',
      '*',
      'Von oben nach unten folgen Kehlkopf, Luftröhre und die beiden Hauptbronchien aufeinander.',
      -0.31,
      0.05,
    ],
    [
      'Kehlkopf',
      'schild ring deckel stell-R stell-L horn-R horn-L',
      'Von hinten sind die paarigen Stellknorpel oberhalb des Ringknorpels zu sehen.',
      2.75,
      0.23,
    ],
    [
      'Gabelung',
      'haupt-R haupt-L carina knorpel-R knorpel-L',
      'Die Luftröhre ist abgehoben. Der Sporn liegt zwischen den beiden Hauptbronchien.',
      0,
      0.6,
    ],
  ],
);

organ(
  'leberaufbau',
  'verdauung',
  ['leber', 'galle'],
  'Leberaufbau',
  'Hepar · lobi et ligamenta',
  'Die Leber hat eine dem Zwerchfell zugewandte und eine den Bauchorganen zugewandte Fläche. Auf der Unterseite liegt die Leberpforte.',
  'NBK500014',
  'liver-male',
  [
    [
      'leber-r',
      [
        'right_posteroinferior_segment',
        'right_posterosuperior_segment',
        'right_anterosuperior_segment',
        'right_anteroinferior_segment',
      ],
      'Rechte Leberregion',
      'Pars dextra hepatis',
      'liver',
      'Die vier rechten Teilflächen der Referenz sind hier zusammengefasst. Die äußere Lappengrenze entspricht nicht überall der funktionellen Teilung.',
      'rechter Leberlappen',
    ],
    [
      'lateral',
      ['left_anterolateral_segment', 'left_posterolateral_segment'],
      'Linke äußere Leberregion',
      'Sectio lateralis sinistra',
      'stomach',
      'Die seitlichen Anteile der linken Leber reichen in Richtung Magen. Die beiden Teilflächen sind zusammengefasst.',
      'linker Leberlappen',
    ],
    [
      'medial',
      ['left_superiomedial_segment', 'left_inferomedial_segment'],
      'Linke innere Leberregion',
      'Sectio medialis sinistra',
      'lowerLung',
      'Diese Region liegt näher an der Lebermitte. Der quadratische Lappen ist zusätzlich als eigene Oberfläche dargestellt.',
    ],
    [
      'caudatus',
      'caudate_lobe_of_liver',
      'Geschwänzter Lappen',
      'Lobus caudatus',
      'pancreas',
      'Der kleine Lappen liegt hinten nahe der unteren Hohlvene und oberhalb der Leberpforte.',
      'Spiegellappen',
    ],
    [
      'quadratus',
      'quadrate_lobe_of_liver',
      'Quadratischer Lappen',
      'Lobus quadratus',
      'spleen',
      'Auf der Unterseite liegt dieser Lappen zwischen Gallenblasengrube und der Furche des runden Leberbands.',
    ],
    [
      'pforte',
      'porta_hepatis',
      'Leberpforte',
      'Porta hepatis',
      'lagoon',
      'Hier treten Pfortader und Leberarterie ein und die Lebergänge aus. Die farbige Fläche markiert die Region.',
      'Leberhilus',
    ],
    [
      'kapselleber',
      'liver_capsule',
      'Leberkapsel',
      'Capsula fibrosa hepatis',
      'liver',
      'Eine dünne Bindegewebskapsel umgibt das Lebergewebe.',
    ],
    [
      'frei',
      'bare_area_of_liver',
      'Bauchfellfreie Fläche',
      'Area nuda hepatis',
      'lowerLung',
      'Dieser Bereich liegt dem Zwerchfell ohne dazwischenliegenden Bauchfellüberzug an.',
    ],
    [
      'falciforme',
      'falciform_ligament',
      'Sichelband',
      'Ligamentum falciforme hepatis',
      'enamel',
      'Die sichelförmige Falte verbindet die Leber mit vorderer Bauchwand und Zwerchfell.',
      'Sichelförmiges Leberband',
    ],
    [
      'teres',
      'round_ligament_of_liver',
      'Rundes Leberband',
      'Ligamentum teres hepatis',
      'urinary',
      'Im freien Rand des Sichelbands verläuft der Rest der früheren Nabelvene.',
    ],
    [
      'venosum',
      'ligamentum_venosum',
      'Venenband',
      'Ligamentum venosum',
      'irisBlue',
      'Diese bindegewebige Struktur geht aus dem fetalen Ductus venosus hervor.',
    ],
    [
      'kranz',
      'coronary_ligament_of_liver',
      'Kranzband',
      'Ligamentum coronarium hepatis',
      'tendon',
      'Bauchfellfalten am Übergang zum Zwerchfell begrenzen die bauchfellfreie Fläche.',
    ],
    [
      'dreieck',
      'triangular_ligament_of_liver',
      'Dreiecksband',
      'Ligamentum triangulare hepatis',
      'airway',
      'Am seitlichen Ende treffen die Blätter des Kranzbands aufeinander. Die Referenz zeigt hier einen Ausschnitt.',
    ],
    [
      'hepatoduodenale',
      'hepataduodenal_ligament',
      'Leber-Zwölffingerdarm-Band',
      'Ligamentum hepatoduodenale',
      'bile',
      'Im freien Rand des kleinen Netzes ziehen Gallengang, Leberarterie und Pfortader.',
    ],
    ...(
      [
        ['gastric', 'Magen', 'gastrica', 'lung'],
        ['renal', 'Niere', 'renalis', 'kidney'],
        ['duodenal', 'Zwölffingerdarm', 'duodenalis', 'urinary'],
        ['colic', 'Dickdarm', 'colica', 'colon'],
        ['esophageal', 'Speiseröhre', 'oesophagea', 'airway'],
        ['suprarenal', 'Nebenniere', 'suprarenalis', 'pancreas'],
      ] as const
    ).map(([key, title, latin, finish]): Piece => [
      'abdruck-' + key,
      key + '_impression_of_liver',
      'Kontaktfläche · ' + title,
      'Impressio ' + latin,
      finish,
      'Diese Vertiefung der Leberoberfläche zeigt die Nachbarschaft zum Organ „' +
        title +
        '“. Die Form hängt von den angrenzenden Strukturen ab.',
    ]),
  ],
  [
    [
      'Regionen',
      'leber-r lateral medial caudatus quadratus pforte',
      'Blick von unten auf die Leberpforte und die angrenzenden Lappen. Die Farben markieren Regionen der Referenz.',
      -0.1,
      -0.95,
    ],
    [
      'Bänder',
      'falciforme teres venosum kranz dreieck hepatoduodenale pforte',
      'Die Leber ist als Umriss zu sehen. Beachte den freien Rand des Sichelbands.',
      0.53,
      -0.64,
      'kapselleber',
    ],
    [
      'Nachbarn',
      'frei pforte abdruck-gastric abdruck-renal abdruck-duodenal abdruck-colic abdruck-esophageal abdruck-suprarenal',
      'Die farbigen Flächen zeigen Abdrücke benachbarter Organe an der Leber.',
      2.8,
      -0.96,
      'kapselleber',
    ],
  ],
);
organ(
  'pankreasaufbau',
  'verdauung',
  ['pankreas'],
  'Bauchspeicheldrüse',
  'Pancreas · partes',
  'Vom Kopf in der Schlinge des Zwölffingerdarms zieht die Bauchspeicheldrüse quer durch den Oberbauch bis in die Nähe der Milz.',
  'NBK54134',
  'pancreas-male',
  [
    [
      'kopf',
      'head_of_pancreas',
      'Pankreaskopf',
      'Caput pancreatis',
      'pancreas',
      'Der breite Kopf liegt in der C-förmigen Schlinge des Zwölffingerdarms.',
      'Kopf',
    ],
    [
      'haken',
      'uncinate_process_of_the_pancreas',
      'Hakenfortsatz',
      'Processus uncinatus pancreatis',
      'muscleLight',
      'Der hakenförmige Fortsatz geht unten vom Kopf aus und zieht hinter den oberen Mesenterialgefäßen entlang.',
    ],
    [
      'hals',
      'neck_of_pancreas',
      'Pankreashals',
      'Collum pancreatis',
      'lagoon',
      'Der kurze Hals verbindet Kopf und Körper. Hinter ihm vereinigen sich typischerweise die Milzvene und die obere Mesenterialvene zur Pfortader.',
      'Hals',
    ],
    [
      'koerper',
      'body_of_pancreas',
      'Pankreaskörper',
      'Corpus pancreatis',
      'urinary',
      'Dieser lange Abschnitt zieht hinter dem Magen nach links.',
      'Körper',
    ],
    [
      'schwanz',
      'tail_of_pancreas',
      'Pankreasschwanz',
      'Cauda pancreatis',
      'stomach',
      'Das schmalere linke Ende erstreckt sich in Richtung Milzpforte.',
      'Schwanz',
    ],
  ],
  [
    ['Gesamt', '*', 'Der Hakenfortsatz liegt am unteren Rand des Kopfes.', 0.2, 0.12],
    ['Kopf und Hals', 'kopf haken hals', 'Der Pankreashals verbindet den Kopf mit dem Körper.', -0.25, -0.18],
  ],
);
organ(
  'milzaufbau',
  'verdauung',
  ['milz'],
  'Milzflächen',
  'Splen · facies',
  'Die konvexe Außenseite folgt der Wölbung des Zwerchfells. Auf der Innenseite liegen die Milzpforte und Kontaktflächen zu Nachbarorganen.',
  'NBK482235',
  'spleen-male',
  [
    [
      'zwerchfell',
      'diaphragmatic_surface_of_spleen',
      'Zwerchfellfläche',
      'Facies diaphragmatica splenis',
      'spleen',
      'Die gewölbte Fläche liegt dem Zwerchfell an.',
    ],
    [
      'magen',
      'gastric_surface_of_spleen',
      'Magenfläche',
      'Facies gastrica splenis',
      'lung',
      'Diese nach innen gewandte Fläche grenzt an den Magen.',
    ],
    [
      'niere',
      'renal_surface_of_spleen',
      'Nierenfläche',
      'Facies renalis splenis',
      'stomach',
      'Die Nierenfläche grenzt an die linke Niere.',
    ],
    [
      'darm',
      'colic_surface_of_spleen',
      'Dickdarmfläche',
      'Facies colica splenis',
      'pancreas',
      'Hier liegt die linke Dickdarmbiegung der Milz benachbart.',
    ],
    [
      'milzpforte',
      'hilum_of_spleen',
      'Milzpforte',
      'Hilum splenis',
      'lagoon',
      'An der Milzpforte verlaufen unter anderem die Äste der Milzarterie und die Zuflüsse der Milzvene.',
      'Milzhilus',
    ],
  ],
  [
    [
      'Innenseite',
      '*',
      'Die Kontaktflächen zeigen, wo Magen, linke Niere und Dickdarm der Milz benachbart sind.',
      -1.05,
      -0.36,
    ],
    [
      'Außenseite',
      'zwerchfell milzpforte',
      'Die Zwerchfellfläche bildet die gewölbte Außenseite.',
      1.8,
      0.16,
    ],
  ],
);
organ(
  'blasenaufbau',
  'harnwege',
  ['blase'],
  'Harnblasenaufbau',
  'Vesica urinaria · partes',
  'Die beiden Harnleitermündungen und die innere Öffnung der Harnröhre begrenzen das Blasendreieck.',
  'NBK540963',
  'urinary-bladder-male',
  [
    [
      'dach',
      'fundus_of_urinary_bladder_dome',
      'Blasendach',
      'Pars superior vesicae',
      'lung',
      'Die obere Blasenwand wölbt sich bei zunehmender Füllung nach oben.',
    ],
    [
      'grund',
      'fundus_of_urinary_bladder_base1',
      'Blasenbasis',
      'Basis vesicae',
      'stomach',
      'Der untere und hintere Wandabschnitt ist in dieser Referenz als gemeinsame Fläche modelliert.',
      'Blasengrund',
    ],
    [
      'trigonum',
      'trigone_of_urinary_bladder',
      'Blasendreieck',
      'Trigonum vesicae',
      'pancreas',
      'Die Schleimhaut zwischen den beiden Harnleitermündungen und dem Blasenausgang bleibt vergleichsweise glatt.',
    ],
    [
      'blasenhals',
      'urinary_bladder_neck_smooth_muscle',
      'Blasenhalsmuskulatur',
      'Musculatura colli vesicae',
      'muscleDeep',
      'Glatte Muskulatur am Blasenhals trägt zum Verschluss des Blasenausgangs bei.',
    ],
    [
      'muendung-r',
      'ureteral_orifice_R',
      'Harnleitermündung',
      'Ostium ureteris',
      'lagoon',
      'An der rechten oberen Ecke des Blasendreiecks mündet der rechte Harnleiter.',
      '',
      -1,
    ],
    [
      'muendung-l',
      'ureteral_orifice_L',
      'Harnleitermündung',
      'Ostium ureteris',
      'lagoon',
      'An der linken oberen Ecke des Blasendreiecks mündet der linke Harnleiter.',
      '',
      1,
    ],
  ],
  [
    [
      'Blasendreieck',
      'trigonum blasenhals muendung-r muendung-l',
      'Oben liegen die beiden Harnleitermündungen. Unten schließt der Blasenhals an.',
      0.12,
      0.33,
      'dach grund',
    ],
    [
      'Offen',
      'grund trigonum blasenhals muendung-r muendung-l',
      'Blick durch das abgehobene Blasendach.',
      0,
      1.19,
    ],
  ],
);

organ(
  'duodenum',
  'verdauung',
  ['duenndarm', 'magen', 'pankreas'],
  'Zwölffingerdarm',
  'Duodenum · partes',
  'Der erste Dünndarmabschnitt verläuft vom Magenausgang in einer C-förmigen Schleife bis zum Leerdarm.',
  'NBK482390',
  'small-intestine-male',
  [
    [
      'bulbus',
      'duodenal_ampulla',
      'Zwölffingerdarmampulle',
      'Ampulla duodeni',
      'stem',
      'Der erweiterte Anfang des oberen Abschnitts liegt direkt hinter dem Magenpförtner.',
      'Bulbus duodeni',
    ],
    [
      'oberteil',
      'duodenum_superior',
      'Oberer Teil',
      'Pars superior duodeni',
      'pancreas',
      'Der erste Abschnitt verläuft vom Magenausgang zur oberen Biegung des Zwölffingerdarms.',
      'Duodenum',
    ],
    [
      'abstieg',
      'duodenum_descending',
      'Absteigender Teil',
      'Pars descendens duodeni',
      'stomach',
      'In den zweiten Abschnitt münden die Ausführungsgänge von Leber und Bauchspeicheldrüse.',
      'Duodenum',
    ],
    [
      'querteil',
      'duodenum_horizonal',
      'Waagerechter Teil',
      'Pars horizontalis duodeni',
      'lung',
      'Der dritte Abschnitt zieht vor der Wirbelsäule von rechts nach links.',
      'Duodenum',
    ],
    [
      'aufstieg',
      'duodenum_ascending',
      'Aufsteigender Teil',
      'Pars ascendens duodeni',
      'lowerLung',
      'Der vierte Abschnitt steigt bis zur Biegung am Übergang in den Leerdarm an.',
      'Duodenum',
    ],
    [
      'oddi',
      'sphincter_of_hepatopancreatic_ampulla',
      'Oddi-Schließmuskel',
      'Musculus sphincter ampullae hepatopancreaticae',
      'bile',
      'Der Schließmuskel reguliert den Einstrom von Galle und Pankreassekret in den Darm.',
      'Sphinkter',
    ],
    [
      'santorini',
      'papilla_of_santorini',
      'Kleine Duodenalpapille',
      'Papilla duodeni minor',
      'lagoon',
      'Hier kann ein zusätzlicher Bauchspeicheldrüsengang in den Darm münden.',
      'Santorini',
    ],
  ],
  [
    [
      'Abschnitte',
      '*',
      'Folge dem Bogen vom oberen über den absteigenden und waagerechten zum aufsteigenden Teil.',
      0.2,
      0.28,
    ],
    [
      'Mündungen',
      'santorini oddi',
      'Kleine Papille und Schließmuskel sind freigelegt. Die Gangsysteme sind hier ausgespart.',
      1.2,
      0,
      'abstieg',
    ],
  ],
);
organ(
  'kolon',
  'verdauung',
  ['dickdarm'],
  'Dickdarmabschnitte',
  'Intestinum crassum · partes',
  'Vom Blinddarm rechts unten führt der Weg aufwärts, quer durch den Bauch und links abwärts. Das Sigma verbindet den absteigenden Abschnitt mit dem Mastdarm.',
  'NBK470577',
  'large-intestine-male',
  [
    [
      'caecum',
      'caecum',
      'Blinddarm',
      'Caecum',
      'pancreas',
      'Der Blinddarm liegt am Beginn des Dickdarms unterhalb der Einmündung des Krummdarms. An ihm hängt der Wurmfortsatz.',
      'Zäkum',
    ],
    [
      'klappe',
      'ileocecal_valve',
      'Ileozäkalklappe',
      'Valva ileocaecalis',
      'bile',
      'An dieser Stelle mündet der Krummdarm in den Blinddarm. Die Klappe hemmt den Rückfluss von Darminhalt.',
      'Bauhin Klappe',
    ],
    [
      'appendix',
      'vermiform_appendix',
      'Wurmfortsatz',
      'Appendix vermiformis',
      'muscleLight',
      'Der schmale, blind endende Fortsatz geht vom Blinddarm ab. Seine Lage ist variabel.',
    ],
    [
      'ascendens',
      'ascending_colon',
      'Aufsteigender Grimmdarm',
      'Colon ascendens',
      'lowerLung',
      'Rechts steigt der Grimmdarm vom Blinddarm zur rechten Dickdarmbiegung an.',
      'aufsteigender Dickdarm',
    ],
    [
      'flexur-r',
      'hepatic_flexure_of_colon',
      'Rechte Dickdarmbiegung',
      'Flexura coli dextra',
      'urinary',
      'Unter der Leber geht der aufsteigende in den queren Grimmdarm über.',
      'Leberflexur rechts',
    ],
    [
      'transversum',
      'transverse_colon',
      'Querer Grimmdarm',
      'Colon transversum',
      'colon',
      'Der bewegliche Querdarm erstreckt sich zwischen den beiden Dickdarmbiegungen.',
      'Querdarm',
    ],
    [
      'flexur-l',
      'splenic_flexure_of_colon',
      'Linke Dickdarmbiegung',
      'Flexura coli sinistra',
      'spleen',
      'In der Nähe der Milz biegt der Grimmdarm nach unten ab.',
      'Milzflexur links',
    ],
    [
      'descendens',
      'descending_colon',
      'Absteigender Grimmdarm',
      'Colon descendens',
      'lung',
      'Dieser Abschnitt zieht auf der linken Seite zum Sigma.',
      'absteigender Dickdarm',
    ],
    [
      'sigma',
      'sigmoid_colon',
      'Sigma',
      'Colon sigmoideum',
      'stomach',
      'Der S-förmige Abschnitt zieht in das kleine Becken und geht in den Mastdarm über.',
      'Sigmadarm',
    ],
    [
      'rectum',
      'rectum',
      'Mastdarm',
      'Rectum',
      'liver',
      'Der Mastdarm folgt der Krümmung des Kreuzbeins und speichert Stuhl vor der Entleerung.',
      'Rektum',
    ],
  ],
  [
    ['Verlauf', '*', 'Die rechte Biegung liegt unter der Leber, die linke nahe der Milz.', -0.18, 0.05],
    [
      'Blinddarm',
      'caecum klappe appendix',
      'Die Ileozäkalklappe markiert die Einmündung des Dünndarms.',
      0.68,
      0.15,
    ],
    ['Becken', 'sigma rectum', 'Das Sigma geht in den Mastdarm über.', 0.83, 0.23],
  ],
);
organ(
  'mund',
  'verdauung',
  ['kiefer', 'oben', 'unten', 'speiseroehre'],
  'Mundhöhle',
  'Cavitas oris',
  'Die Zunge liegt am Mundboden unter dem Gaumen. Drei große paarige Speicheldrüsen geben ihr Sekret in die Mundhöhle ab.',
  'NBK538325',
  'mouth-male',
  [
    [
      'ruecken',
      'dorsal_tongue',
      'Zungenrücken',
      'Dorsum linguae',
      'lung',
      'Auf der Oberseite der Zunge sitzen verschiedene Papillen. Zwei Formen sind hier einzeln dargestellt.',
    ],
    [
      'wurzel',
      'posterior_part_of_tongue',
      'Hinterer Zungenabschnitt',
      'Radix linguae',
      'muscleDeep',
      'Der hintere Zungenabschnitt grenzt an den Rachen und bewegt sich beim Schlucken.',
      'Zungengrund',
    ],
    [
      'unterseite',
      'ventral_tongue',
      'Zungenunterseite',
      'Facies inferior linguae',
      'lowerLung',
      'Die Unterseite der beweglichen Zunge ist dem Mundboden zugewandt.',
    ],
    [
      'pilz',
      'fungiform_papillae',
      'Pilzpapillen',
      'Papillae fungiformes',
      'urinary',
      'Diese kleinen Papillen liegen vor allem an Spitze und Rändern der Zunge. Sie können Geschmacksknospen tragen.',
      'Geschmack',
    ],
    [
      'wall',
      'circumvallate_papillae',
      'Wallpapillen',
      'Papillae vallatae',
      'pancreas',
      'Die großen Wallpapillen stehen in einer Reihe vor dem hinteren Zungenabschnitt. Ihre seitlichen Wände enthalten Geschmacksknospen.',
      'Geschmack',
    ],
    [
      'boden',
      'mouth_floor',
      'Mundboden',
      'Diaphragma oris',
      'muscleLight',
      'Der Mundboden bildet die untere Begrenzung der Mundhöhle. Die Zunge liegt darüber.',
    ],
    [
      'hart',
      'hard_palate',
      'Harter Gaumen',
      'Palatum durum',
      'bone',
      'Das knöcherne Dach des vorderen Mundraums trennt Mund- und Nasenhöhle.',
    ],
    [
      'weich',
      'mucosa_of_soft_palate',
      'Schleimhaut des Gaumensegels',
      'Tunica mucosa palati mollis',
      'stomach',
      'Der weiche Gaumen schließt hinten an den harten Gaumen an. Die Referenz zeigt hier seine Schleimhaut.',
    ],
    ...([-1, 1] as const).flatMap((side): Piece[] => {
      const s = side === -1 ? 'R' : 'L';
      return [
        [
          'ohr-' + s,
          'parotid_gland_' + s,
          'Ohrspeicheldrüse',
          'Glandula parotidea',
          'pancreas',
          'Die größte der drei großen Speicheldrüsen liegt vor und unter dem Ohr. Ihr Gang mündet in den Mundvorhof.',
          'Parotis Speicheldrüse',
          side,
        ],
        [
          'unterkiefer-' + s,
          'submandibular_gland_' + s,
          'Unterkieferspeicheldrüse',
          'Glandula submandibularis',
          'lagoon',
          'Ihr Ausführungsgang führt nach vorne und mündet neben dem Zungenbändchen.',
          'Speicheldrüse',
          side,
        ],
        [
          'unterzunge-' + s,
          'sublingual_gland_' + s,
          'Unterzungenspeicheldrüse',
          'Glandula sublingualis',
          'urinary',
          'Sie liegt direkt unter der Schleimhaut des Mundbodens und besitzt mehrere kleine Ausführungsgänge.',
          'Speicheldrüse',
          side,
        ],
      ];
    }),
  ],
  [
    [
      'Zunge',
      'ruecken wurzel unterseite pilz wall',
      'Die großen Wallpapillen liegen weiter hinten als die meisten Pilzpapillen.',
      -0.2,
      1.04,
    ],
    [
      'Drüsen',
      'ohr-R ohr-L unterkiefer-R unterkiefer-L unterzunge-R unterzunge-L',
      'Ohr-, Unterkiefer- und Unterzungenspeicheldrüsen sind paarig angelegt.',
      -0.47,
      0.35,
      'ruecken wurzel unterseite',
    ],
    [
      'Gaumen',
      'hart weich',
      'Blick von unten auf den harten Gaumen und das bewegliche Gaumensegel.',
      0,
      -1.23,
    ],
  ],
);

// Illustrative windows through selected walls, in HRA millimetres. Keep
// structures behind the opening whole so they can be traced and removed.
function windowView(
  id: string,
  index: number,
  origin: Vector,
  normal: Vector,
  shells: string,
  keep: string,
  hint: string,
  yaw: number,
  pitch: number,
) {
  const org = organs[id];
  const ids = (list: string) => list.split(' ').map((key) => 'HRA-' + key);
  const members = keep === '*' ? org.model.sources.map(String) : ids(keep);
  org.views.splice(index, 0, {
    title: 'Schnitt',
    hint,
    members,
    outline: [],
    yaw,
    pitch,
    cut: { origin, normal, shells: ids(shells) },
  });
}
windowView(
  'herzaufbau',
  1,
  [19, 467, 39],
  [0.49, 0.47, 0.74],
  'vorhof-r vorhof-l kammer-r kammer-l septum',
  '*',
  'Schrägschnitt durch die Herzwände. Die Klappen und Papillarmuskeln bleiben ganz.',
  0.58,
  0.44,
);
for (const s of ['r', 'l']) {
  const r = s === 'r',
    sign = r ? -1 : 1;
  const keys = (list: string) =>
    list
      .split(' ')
      .map((k) => k + '-' + s)
      .join(' ');
  windowView(
    'nierenbau-' + s,
    0,
    r ? [-64, 285, -13] : [72, 305, -28],
    [sign * 0.52, 0.32, 0.79],
    keys('kapsel rinde saeulen'),
    keys('kapsel rinde saeulen mark papillen kleine-kelche grosse-kelche becken'),
    'Die Kapsel und das Rindengewebe sind angeschnitten. Die Markpyramiden und Kelche bleiben ganz.',
    sign * 0.5,
    0.31,
  );
  windowView(
    'auge-' + s,
    1,
    [r ? -35.39 : 36.87, 0, 0],
    [1, 0, 0],
    keys('sklera aderhaut netzhaut hornhaut ziliar iris glaskoerper'),
    keys('sklera aderhaut netzhaut hornhaut ziliar iris glaskoerper linse'),
    'Längsschnitt durch den Augapfel. Die Linse bleibt ganz. Transparente Bereiche sind eingefärbt.',
    1.28,
    0.12,
  );
}
