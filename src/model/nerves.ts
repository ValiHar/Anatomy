import type { Part, Group } from './catalog.ts';

// N- identifies the atlas's own schematic paths. Each spinal level has its
// own mesh and can be selected in the same way as a source-model component.
export const nerveParts: Part[] = [];
export const nerveTerms: [string, string, string, Part['side']][] = [];
type Region = Extract<Group, 'hirnnerven' | 'spinal' | 'rumpfnerven' | 'armnerven' | 'beinnerven'>;
function nerve(
  group: Region,
  key: string,
  title: string,
  latin: string,
  text: string,
  finish: Part['finish'] = 'nerve',
) {
  for (const side of [-1, 1] as const) {
    const id = key + (side < 0 ? '-r' : '-l');
    nerveParts.push({ group, id, title, latin, text, finish, side, sources: ['N-' + id], travel: [0, 0, 0] });
  }
}

nerveParts.push({
  group: 'spinal',
  id: 'rueckenmark',
  title: 'Rückenmark',
  latin: 'Medulla spinalis',
  finish: 'spinal',
  side: 0,
  sources: ['N-rueckenmark'],
  travel: [0, 0, 0],
  text: 'Das Rückenmark liegt im Wirbelkanal. Es verbindet das Gehirn mit den Spinalnerven und verarbeitet unter anderem Reflexe. Unterhalb seines Endes ziehen Nervenwurzeln als Cauda equina weiter.',
});
export const levels = [
  [
    'C',
    8,
    'Halsnerven',
    'Halsnerv',
    'cervicalis',
    'cervicales',
    'Acht Paare verlassen die Halswirbelsäule. Ihre vorderen Äste bilden große Teile des Hals- und Armgeflechts.',
  ],
  [
    'Th',
    12,
    'Brustnerven',
    'Brustnerv',
    'thoracicus',
    'thoracici',
    'Die meisten vorderen Äste ziehen als Zwischenrippennerven um den Brustkorb. Der zwölfte verläuft unter der letzten Rippe.',
  ],
  [
    'L',
    5,
    'Lendennerven',
    'Lendennerv',
    'lumbalis',
    'lumbales',
    'Die Wurzeln ziehen im Wirbelkanal nach unten. Aus ihren Ästen entstehen unter anderem Nerven für die Vorderseite des Oberschenkels.',
  ],
  [
    'S',
    5,
    'Kreuzbeinnerven',
    'Kreuzbeinnerv',
    'sacralis',
    'sacrales',
    'Fünf Paare treten am Kreuzbein aus. Ihre Äste versorgen unter anderem Becken und Bein.',
  ],
  [
    'Co',
    1,
    'Steißbeinnerv',
    'Steißbeinnerv',
    'coccygeus',
    'coccygeus',
    'Das unterste Spinalnervenpaar ist am Steißbeingeflecht beteiligt.',
  ],
] as const;
for (const [prefix, count, title, singular, lat, plural, text] of levels) {
  for (const side of [-1, 1] as const) {
    const suffix = side < 0 ? '-r' : '-l';
    const sources = Array.from({ length: count }, (_, i) => {
      const level = prefix + (i + 1),
        source = 'N-' + level + suffix;
      if (count > 1)
        nerveTerms.push([source, singular + ' ' + level, 'Nervus spinalis ' + lat + ' ' + level, side]);
      return source;
    });
    nerveParts.push({
      group: 'spinal',
      id: 'spinal-' + prefix.toLowerCase() + suffix,
      side,
      finish: 'nerve',
      sources,
      travel: [0, 0, 0],
      title: title + ' ' + prefix + '1' + (count === 1 ? '' : '–' + prefix + count),
      latin: count === 1 ? 'Nervus coccygeus' : 'Nervi spinales ' + plural,
      text,
    });
  }
}

nerve(
  'hirnnerven',
  'olfactorius',
  'Riechnerv · I',
  'N. olfactorius',
  'Riechfasern leiten Informationen aus der Nasenschleimhaut zum Riechkolben.',
);
nerve(
  'hirnnerven',
  'oculomotorius',
  'Augenbewegungsnerv · III',
  'N. oculomotorius',
  'Er steuert mehrere Augenmuskeln, hebt das Oberlid und ist an der Verengung der Pupille beteiligt.',
);
nerve(
  'hirnnerven',
  'trochlearis',
  'Rollnerv · IV',
  'N. trochlearis',
  'Er zieht zum oberen schrägen Augenmuskel.',
);
nerve(
  'hirnnerven',
  'trigeminus',
  'Drillingsnerv · V',
  'N. trigeminus',
  'V vermittelt vor allem die Sensibilität des Gesichts. V1 zieht durch die obere Augenhöhlenspalte, V2 durch das Foramen rotundum und V3 durch das Foramen ovale. V3 steuert auch Kaumuskeln. Die drei Verläufe sind gemeinsam skizziert. Die Austrittsstellen sind hier nicht als Messpunkte bestimmt.',
);
nerve(
  'hirnnerven',
  'abducens',
  'Augenabziehnerv · VI',
  'N. abducens',
  'Er steuert den äußeren geraden Augenmuskel. Dieser bewegt den Blick nach außen.',
);
nerve(
  'hirnnerven',
  'facialis',
  'Gesichtsnerv · VII',
  'N. facialis',
  'VII steuert die mimischen Muskeln und leitet unter anderem Geschmack aus den vorderen zwei Zungendritteln. Die Berührungsempfindung des Gesichts vermittelt vorwiegend V.',
);
nerve(
  'hirnnerven',
  'vestibularis',
  'Hör- und Gleichgewichtsnerv · VIII',
  'N. vestibulocochlearis',
  'Dieser Nerv überträgt Signale aus dem Innenohr zum Hirnstamm.',
);
nerve(
  'hirnnerven',
  'glossopharyngeus',
  'Zungen-Rachen-Nerv · IX',
  'N. glossopharyngeus',
  'Er führt unter anderem Geschmacksfasern aus dem hinteren Drittel der Zunge.',
);
nerve(
  'hirnnerven',
  'vagus',
  'Vagusnerv · X',
  'N. vagus',
  'Der Vagus zieht vom Hirnstamm durch Hals und Brust in den Bauch. Er passiert die Lungenwurzel von hinten. Seine parasympathischen Fasern beeinflussen Herz, Lunge und Verdauung.',
  'autonomic',
);
nerve(
  'hirnnerven',
  'accessorius',
  'Beinerv · XI',
  'N. accessorius',
  'Er steuert Kopfwender und Trapezmuskel und unterstützt damit Kopf- und Schulterbewegungen.',
);
nerve(
  'hirnnerven',
  'hypoglossus',
  'Unterzungennerv · XII',
  'N. hypoglossus',
  'Er steuert den Großteil der Zungenmuskulatur.',
);

nerve(
  'rumpfnerven',
  'halsplexus',
  'Halsgeflecht',
  'Plexus cervicalis',
  'Vordere Äste der oberen Halsnerven verbinden sich zu einem Geflecht für Hals und Hinterkopf.',
);
nerve(
  'rumpfnerven',
  'phrenicus',
  'Zwerchfellnerv',
  'N. phrenicus',
  'Fasern aus C3 bis C5 ziehen vor der Lungenwurzel zum Zwerchfell. Sie steuern dessen Kontraktion beim Einatmen.',
);
nerve(
  'rumpfnerven',
  'grenzstrang',
  'Sympathischer Grenzstrang',
  'Truncus sympathicus',
  'Die beiden Ketten aus Nervenknoten begleiten die Wirbelsäule. Hier werden viele Signale des sympathischen Nervensystems umgeschaltet.',
  'autonomic',
);
nerve(
  'rumpfnerven',
  'splanchnicus',
  'Großer Eingeweidenerv',
  'N. splanchnicus major',
  'Er zieht vom Brustabschnitt des Grenzstrangs durch das Zwerchfell zu Nervengeflechten im Oberbauch.',
  'autonomic',
);

nerve(
  'armnerven',
  'armplexus',
  'Armgeflecht',
  'Plexus brachialis',
  'Vordere Äste von C5 bis Th1 bilden Stämme, Teilungen und Stränge, aus denen die Armnerven hervorgehen. Die Zeichnung vereinfacht diesen Übergang zu einem gemeinsamen Knoten.',
);
nerve(
  'armnerven',
  'axillaris',
  'Achselnerv',
  'N. axillaris',
  'Er windet sich um den Oberarmknochen und versorgt unter anderem den Deltamuskel.',
);
nerve(
  'armnerven',
  'musculocutaneus',
  'Muskel-Haut-Nerv',
  'N. musculocutaneus',
  'Er versorgt die Beuger des Oberarms und leitet Hautempfindungen von der Außenseite des Unterarms.',
);
nerve(
  'armnerven',
  'radialis',
  'Speichennerv',
  'N. radialis',
  'Der Speichennerv zieht hinter dem Oberarmknochen entlang und versorgt die Streckmuskeln von Arm und Hand.',
);
nerve(
  'armnerven',
  'medianus',
  'Mittelarmnerv',
  'N. medianus',
  'Der Medianus zieht durch den Karpaltunnel. Er versorgt Teile der Handfläche und Finger sowie zahlreiche Beugemuskeln.',
);
nerve(
  'armnerven',
  'ulnaris',
  'Ellennerv',
  'N. ulnaris',
  'Hinter dem inneren Knochenvorsprung des Ellenbogens liegt der Nerv dicht unter der Haut. Er zieht weiter zur Kleinfingerseite der Hand.',
);
nerve(
  'armnerven',
  'thoracicus',
  'Langer Brustnerv',
  'N. thoracicus longus',
  'Er verläuft an der seitlichen Brustwand und steuert den vorderen Sägemuskel.',
);

nerve(
  'beinnerven',
  'lumbalplexus',
  'Lendengeflecht',
  'Plexus lumbalis',
  'Im Bereich des großen Lendenmuskels verbinden sich Fasern der oberen Lendennerven zu diesem Geflecht.',
);
nerve(
  'beinnerven',
  'sakralplexus',
  'Kreuzbeingeflecht',
  'Plexus sacralis',
  'Das Geflecht liegt vor dem Kreuzbein. Aus ihm gehen unter anderem der Ischiasnerv und die Gesäßnerven hervor.',
);
nerve(
  'beinnerven',
  'ischias',
  'Ischiasnerv',
  'N. ischiadicus',
  'Der Ischiasnerv verläuft vom Becken über die Rückseite des Oberschenkels. Seine beiden Hauptäste sind Schienbein- und gemeinsamer Wadenbeinnerv. Die Höhe der Teilung variiert.',
);
nerve(
  'beinnerven',
  'femoralis',
  'Oberschenkelnerv',
  'N. femoralis',
  'Er zieht unter dem Leistenband hindurch zum vorderen Oberschenkel und steuert unter anderem den Quadrizeps.',
);
nerve(
  'beinnerven',
  'obturatorius',
  'Hüftlochnerv',
  'N. obturatorius',
  'Er verlässt das Becken durch den Obturatorkanal und versorgt einen Großteil der Adduktoren.',
);
nerve(
  'beinnerven',
  'saphenus',
  'Hautnerv der Beininnenseite',
  'N. saphenus',
  'Dieser sensible Ast des Oberschenkelnervs begleitet am Unterschenkel die große Rosenvene.',
);
nerve(
  'beinnerven',
  'tibialis',
  'Schienbeinnerv',
  'N. tibialis',
  'Der Schienbeinnerv zieht durch die Wade hinter den Innenknöchel und teilt sich in die Nerven der Fußsohle.',
);
nerve(
  'beinnerven',
  'fibularisnerv',
  'Gemeinsamer Wadenbeinnerv',
  'N. fibularis communis',
  'Der Nerv zieht um den Wadenbeinhals und teilt sich dort in einen oberflächlichen und einen tiefen Ast.',
);
nerve(
  'beinnerven',
  'fibularistief',
  'Tiefer Wadenbeinnerv',
  'N. fibularis profundus',
  'Der tiefe Ast verläuft im vorderen Unterschenkel zu den Fuß- und Zehenhebern.',
);
nerve(
  'beinnerven',
  'fibularishaut',
  'Oberflächlicher Wadenbeinnerv',
  'N. fibularis superficialis',
  'Er versorgt die seitlichen Wadenbeinmuskeln und große Teile der Haut auf dem Fußrücken.',
);
nerve(
  'beinnerven',
  'suralis',
  'Wadennerv',
  'N. suralis',
  'Der sensible Nerv zieht über die Rückseite der Wade zum äußeren Fußrand.',
);
