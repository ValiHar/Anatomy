import type { Part } from './catalog.ts';
import { opticNote } from './identity.ts';
const cortex =
  'Die Quelldatei zeigt eine weit außen sichtbare Fläche. Die Zuordnung zu einer einzelnen Windung ist ungeklärt. Die Insel ist als eigenes, tiefer gelegenes Modell auswählbar.';
const optic =
  'Der zweite Hirnnerv gehört zum zentralen Nervensystem. Er führt Fasern der Netzhaut zur Sehnervenkreuzung.';
const notes: Record<string, string> = {
  FMA3818:
    'Der rechte Randast verläuft am rechten Herzrand in Richtung Herzspitze und versorgt die Wand der rechten Kammer.',
  FMA76994:
    'Der hintere Seitenast zieht über die Rückseite des Herzens und versorgt Teile der Kammerwand. Die Verteilung der Herzkranzäste variiert.',
  FMA50737:
    'Der Truncus coeliacus entspringt knapp unter dem Zwerchfell aus der Bauchaorta. Seine Äste versorgen unter anderem Magen, Leber und Milz.',
  FMA14768:
    'Die linke Magenarterie zieht zur kleinen Kurvatur des Magens. Sie versorgt auch das untere Ende der Speiseröhre.',
  FMA14773:
    'Die Milzarterie zieht am oberen Rand der Bauchspeicheldrüse zur Milz. Sie gibt auch Äste zum Magen und zum Pankreas ab.',
  FMA3932nsn:
    'Der Truncus brachiocephalicus entspringt aus dem Aortenbogen. Er teilt sich normalerweise in die rechte gemeinsame Halsschlagader und die rechte Schlüsselbeinarterie.',
  FMA3802:
    'Die rechte Herzkranzarterie zweigt am Anfang der Aorta ab und zieht zwischen rechtem Vorhof und rechter Kammer zur Rückseite des Herzens.',
  FMA4685:
    'Die linke Herzkranzarterie entspringt an der Aortenwurzel. Sie teilt sich meist in den vorderen Kammerast und den umlaufenden Ast.',
  FMA3895:
    'Der Ramus circumflexus zieht links in der Herzkranzfurche nach hinten und versorgt Teile der linken Herzkammer.',
  FMA3862nsn:
    'Der vordere Kammerast verläuft in der vorderen Furche zwischen den Herzkammern zur Herzspitze. Seine Äste versorgen auch Teile der Kammerscheidewand.',
  FMA3840nsn:
    'Der hintere Kammerast zieht in der hinteren Furche zwischen den Kammern zur Herzspitze. Sein Ursprung variiert.',
  FMA71669:
    'Diese kleinen Äste aus dem Stromgebiet der rechten Herzkranzarterie ziehen zur Kammerscheidewand. Die Seitenangabe bezieht sich auf das Ursprungsgefäß.',
  FMA71670:
    'Diese Äste der linken Herzkranzarterie versorgen die Kammerscheidewand. Die Seitenangabe bezieht sich auf das Ursprungsgefäß.',
  FMA4707:
    'Die große Herzvene begleitet zunächst den vorderen Kammerast. Über den Koronarsinus fließt ihr Blut zum rechten Vorhof.',
  FMA4713:
    'Die mittlere Herzvene verläuft in der hinteren Furche zwischen den Kammern und mündet in den Koronarsinus.',
  FMA71567: 'Die vorderen Herzvenen sammeln Blut der rechten Kammer und münden direkt in den rechten Vorhof.',
  FMA76751: 'Diese Venen leiten Blut von der Rückwand der linken Kammer zum Koronarsinus.',
  FMA7260:
    'Der vordere Papillarmuskel der rechten Kammer spannt über Sehnenfäden Segel der Trikuspidalklappe.',
  FMA7261:
    'Der hintere Papillarmuskel der rechten Kammer stabilisiert über Sehnenfäden die Trikuspidalklappe bei der Kammerkontraktion.',
  FMA7262:
    'Der septale Papillarmuskel liegt an der Kammerscheidewand in der rechten Kammer. Seine Sehnenfäden stabilisieren die Trikuspidalklappe.',
  FMA7266:
    'Der hintere Papillarmuskel der linken Kammer trägt über Sehnenfäden zum Schluss der Mitralklappe bei.',
  FMA72701: cortex,
  FMA72702: cortex,
  FMA72977:
    'Die rechte Insel liegt tief in der seitlichen Hirnfurche. Die angrenzenden Deckel der Hirnlappen verdecken sie bei der Betrachtung von außen.',
  FMA72978:
    'Die linke Insel liegt tief in der seitlichen Hirnfurche. Die angrenzenden Deckel der Hirnlappen verdecken sie bei der Betrachtung von außen.',
  FMA78454:
    'Der dritte Ventrikel ist ein schmaler, mit Liquor gefüllter Hohlraum im Zwischenhirn zwischen den beiden Thalami. Er ist mit den Seitenventrikeln und über den Hirnaquädukt mit dem vierten Ventrikel verbunden.',
  FMA62394:
    'Die Hirnschenkel gehören zum Mittelhirn. Durch sie ziehen unter anderem motorische Bahnen von der Großhirnrinde in Richtung Hirnstamm und Rückenmark.',
  FMA61993nsn:
    'Das Mittelhirn liegt zwischen Brücke und Zwischenhirn. Zu ihm gehören die separat dargestellten Hirnschenkel. Es ist an der Steuerung der Augenbewegungen beteiligt.',
  FMA62004:
    'Das verlängerte Mark geht unten ins Rückenmark über. Es enthält unter anderem Zentren der Atemregulation.',
  FMA67943:
    'Die Brücke liegt zwischen Mittelhirn und verlängertem Mark. Über sie verlaufen Verbindungen zum Kleinhirn.',
  FMA12513:
    'In den Augäpfeln wandelt die Netzhaut Lichtreize in elektrische Signale um. Ihre einzelnen Schichten sind hier nicht getrennt.',
  FMA50875: optic,
  FMA50878: optic,
  FMA62045: opticNote,
  FMA62382:
    'Der rechte Sehstrang führt hinter der Kreuzung Signale beider Augen aus dem linken Gesichtsfeld weiter.',
  FMA67936:
    'Der linke Sehstrang führt hinter der Kreuzung Signale beider Augen aus dem rechten Gesichtsfeld weiter.',
  FMA14752:
    'Die rechte Nierenarterie entspringt in der Regel aus der Bauchaorta. Sie zieht hinter der unteren Hohlvene zur rechten Niere und versorgt sie mit Blut.',
  FMA14753:
    'Die linke Nierenarterie verläuft von der Bauchaorta zur linken Niere und versorgt deren Gewebe mit Blut.',
  FMA14335:
    'Die rechte Nierenvene führt Blut von der rechten Niere über einen kurzen Verlauf zur unteren Hohlvene.',
  FMA14336: 'Die linke Nierenvene zieht gewöhnlich vor der Bauchaorta zur unteren Hohlvene.',
  FMA4751:
    'Die rechte Arm-Kopf-Vene entsteht aus der rechten inneren Halsvene und der rechten Schlüsselbeinvene. Sie vereinigt sich mit der linken Arm-Kopf-Vene zur oberen Hohlvene.',
  FMA4761:
    'Die linke Arm-Kopf-Vene entsteht aus der linken inneren Halsvene und der linken Schlüsselbeinvene. Sie vereinigt sich mit der rechten Arm-Kopf-Vene zur oberen Hohlvene.',
  FMA4720:
    'Die obere Hohlvene entsteht aus den beiden Arm-Kopf-Venen und führt Blut aus der oberen Körperhälfte zum rechten Vorhof.',
  FMA10951:
    'Die untere Hohlvene nimmt Blut aus der unteren Körperhälfte und aus den Lebervenen auf. Sie durchtritt das Zwerchfell zum rechten Vorhof.',
  FMA3736:
    'Die aufsteigende Aorta beginnt am Ausfluss der linken Herzkammer. Aus der Aortenwurzel gehen die Herzkranzarterien hervor.',
  FMA3768:
    'Der Aortenbogen verbindet die aufsteigende mit der absteigenden Aorta. Seine Äste führen Blut zu Kopf, Hals und Armen.',
  FMA3784:
    'Die absteigende Aorta verläuft im Brustkorb vor der Wirbelsäule. Sie zieht durch das Zwerchfell in den Bauch.',
  FMA9352nsn:
    'Die Quellbezeichnung benennt einen Papillarmuskel der linken Kammer ohne nähere Zuordnung. Er spannt über Sehnenfäden die Segel der Mitralklappe.',
  FMA14749:
    'Die obere Gekrösearterie führt Blut aus der Bauchaorta zu großen Teilen des Dünndarms und zum Anfang des Dickdarms.',
  FMA14750:
    'Die untere Gekrösearterie versorgt Teile des linken Dickdarms und den oberen Mastdarm aus der Bauchaorta.',
  FMA14771:
    'Die gemeinsame Leberarterie entspringt meist dem Bauchhöhlenstamm. Über ihre Äste gelangt sauerstoffreiches Blut zur Leber.',
};
// Symmetric components share a description only if the anatomical relationship is the same.
const bilateral: Record<string, string> = {
  'Gemeinsame Halsschlagader · unterer Abschnitt':
    'Der untere Abschnitt der A. carotis communis zieht im Hals aufwärts. Die Aufteilung in die innere und äußere Halsschlagader liegt weiter oben.',
  Schlüsselbeinarterie:
    'Die A. subclavia zieht über die erste Rippe. An deren Außenrand wird sie zur Achselarterie. Die Wirbelarterie entspringt in der Regel aus ihrem ersten Abschnitt.',
  'Gemeinsame Beckenarterie':
    'Die A. iliaca communis beginnt an der Teilung der Bauchaorta. Aus ihr entspringen die innere und die äußere Beckenarterie.',
  'Äußere Beckenarterie':
    'Sie zieht am Beckenrand zum Leistenband. Unterhalb des Leistenbandes setzt sie sich als Oberschenkelarterie fort.',
  'Innere Beckenarterie': 'Ihre Äste versorgen vor allem Beckenwand, Beckenorgane und Gesäßregion.',
  'Innere Halsvene · unterer Abschnitt':
    'Der untere Abschnitt der V. jugularis interna vereinigt sich hinter dem inneren Schlüsselbeinende mit der V. subclavia zur Arm-Kopf-Vene.',
  Schlüsselbeinvene:
    'Die V. subclavia setzt die Achselvene fort. Mit der inneren Halsvene bildet sie die Arm-Kopf-Vene.',
  'Äußere Beckenvene':
    'Die V. iliaca externa nimmt das Blut der Oberschenkelvene auf und vereinigt sich mit der inneren Beckenvene.',
  'Innere Beckenvene':
    'Die V. iliaca interna sammelt Blut aus dem Becken und mündet in die gemeinsame Beckenvene.',
  'Gemeinsame Beckenvene':
    'Die beiden gemeinsamen Beckenvenen vereinigen sich vor der Lendenwirbelsäule zur unteren Hohlvene.',
  Oberarmarterie:
    'Die A. brachialis setzt die Achselarterie fort. In der Ellenbeuge teilt sie sich gewöhnlich in Speichen- und Ellenarterie.',
  'Tiefe Oberarmarterie':
    'Dieser Ast der Oberarmarterie zieht mit dem Speichennerv an die Rückseite des Oberarms und versorgt unter anderem den Trizeps.',
  'Oberflächlicher Hohlhandbogen':
    'Dieser Bogen in der Handfläche erhält meist den größten Teil seines Blutes aus der Ellenarterie. Aus ihm entspringen Fingerarterien.',
  'Tiefer Hohlhandbogen':
    'Der tiefe Gefäßbogen liegt nahe der Basis der Mittelhandknochen. Die Speichenarterie liefert meist den größten Anteil.',
  Speichenvene:
    'Die tiefe Vene begleitet die Speichenarterie am Unterarm. Ihr Blut fließt zu den Oberarmvenen.',
  Ellenvene: 'Diese Vene begleitet die Ellenarterie. Sie leitet Blut aus dem Unterarm zu den Oberarmvenen.',
  'Innere Oberarmvene':
    'Diese tiefe Vene zieht an der Oberarmarterie entlang und leitet Blut zur Achselvene.',
  Oberschenkelvene:
    'Die V. femoralis setzt die Kniekehlenvene fort. Sie nimmt die große Rosenvene auf und geht am Leistenband in die äußere Beckenvene über.',
  'Tiefe Oberschenkelvene':
    'Sie sammelt Blut aus der tiefen Oberschenkelmuskulatur und führt es zur Oberschenkelvene.',
  Wadenbeinvenen:
    'Die tiefen Venen an der Wadenbeinseite des Unterschenkels münden gewöhnlich in die hinteren Schienbeinvenen.',
  'Vordere Schienbeinvenen':
    'Sie begleiten die vordere Schienbeinarterie und leiten Blut in Richtung Kniekehle.',
  'Hintere Schienbeinvenen':
    'Diese tiefen Venen ziehen hinter dem Innenknöchel zum Unterschenkel. Sie leiten Blut aus der Fußsohle zur Kniekehle weiter.',
  Fußrückenarterie:
    'Die A. dorsalis pedis setzt die vordere Schienbeinarterie auf dem Fußrücken fort. Ihre Äste versorgen den Fuß.',
  'Innere Fußsohlenarterie':
    'Die A. plantaris medialis ist ein Endast der hinteren Schienbeinarterie und zieht an der Großzehenseite der Sohle entlang.',
  'Äußere Fußsohlenarterie':
    'Die A. plantaris lateralis ist ein Endast der hinteren Schienbeinarterie und trägt zum Fußsohlenbogen bei.',
  Fußsohlenbogen:
    'Der Bogen verbindet die äußere Fußsohlenarterie mit dem tiefen Fußsohlenast der Fußrückenarterie. Er gibt Äste zum Mittelfuß ab.',
  'Innere Brustwandarterie':
    'Die A. thoracica interna zieht seitlich des Brustbeins nach unten. Ihre Äste versorgen die vordere Brustwand.',
  'Vordere Hirnarterie · Stamm':
    'Das gezeigte proximale Stück zieht von der inneren Halsschlagader zur vorderen Verbindungsarterie. Die weiterführenden Äste versorgen vor allem mediale Großhirnflächen.',
  'Hintere Verbindungsarterie':
    'Sie verbindet normalerweise die innere Halsschlagader mit der hinteren Hirnarterie. Ausprägung und Durchmesser variieren.',
  'Hintere Hirnarterie · P1':
    'P1 liegt zwischen der Teilung der Basilararterie und der Einmündung der hinteren Verbindungsarterie. Dieser Abschnitt gehört zum Willis-Kreis.',
  'Hintere Hirnarterie · P2':
    'P2 liegt hinter der Einmündung der hinteren Verbindungsarterie und zieht um das Mittelhirn.',
  'Keilbeinabschnitt · M1':
    'M1 ist der erste Abschnitt der mittleren Hirnarterie. Er führt vom Ende der inneren Halsschlagader seitwärts aus dem Bereich des Willis-Kreises.',
  'Inselabschnitt · M2':
    'Die Äste des M2-Abschnitts der mittleren Hirnarterie liegen in der seitlichen Hirnfurche auf der Inselrinde.',
  Thalamus:
    'Der Thalamus liegt seitlich des dritten Ventrikels. Er verarbeitet unter anderem Sinnesinformationen auf ihrem Weg zur Großhirnrinde.',
  Hypothalamus:
    'Unterhalb des Thalamus reguliert der Hypothalamus unter anderem Körpertemperatur und Wasserhaushalt. Er steuert die Hypophyse.',
  'Innerer schräger Bauchmuskel':
    'Zwischen äußerem schrägem und querem Bauchmuskel spannt er die Bauchwand an. Einseitig dreht er den Rumpf zur gleichen Seite.',
  'Querer Bauchmuskel':
    'Der tiefste der drei flachen seitlichen Bauchmuskeln verläuft überwiegend quer und erhöht die Bauchpresse.',
  Unterschulterblattmuskel:
    'An der Vorderfläche des Schulterblatts entspringt dieser Innenrotator. Seine Sehne stabilisiert den Oberarmkopf von vorn.',
  Obergrätenmuskel:
    'Er entspringt oberhalb der Schulterblattgräte, unterstützt das seitliche Anheben des Arms und stabilisiert das Schultergelenk.',
  Untergrätenmuskel:
    'Er liegt unterhalb der Schulterblattgräte und dreht den Oberarm nach außen. Seine Sehne stabilisiert das Schultergelenk.',
  'Kleiner Rundmuskel':
    'Er zieht vom seitlichen Schulterblattrand zum Oberarm. Er dreht den Arm nach außen und stabilisiert den Oberarmkopf.',
  Halbsehnenmuskel:
    'Er zieht vom Sitzbeinhöcker zum inneren Schienbein, streckt die Hüfte und beugt das Knie.',
  Halbmembranmuskel:
    'Er liegt hinten am Oberschenkel tief zum Halbsehnenmuskel. Er unterstützt Hüftstreckung und Kniebeugung.',
  'Beinbizeps · langer Kopf':
    'Der lange Kopf des M. biceps femoris beginnt am Sitzbeinhöcker. Er streckt die Hüfte und beugt das Knie.',
  'Beinbizeps · kurzer Kopf':
    'Der kurze Kopf des M. biceps femoris entspringt am Oberschenkelknochen und beugt das Knie. Er überquert nur das Kniegelenk.',
};
function located(p: Part, parent: string) {
  const where = p.side === -1 ? 'rechten' : 'linken';
  if (parent === 'finger' || parent === 'zehen') {
    const [digit, segment] = p.title.split(' · ');
    const location = parent === 'finger' ? 'der ' + where + ' Hand' : 'des ' + where + ' Fußes';
    const position =
      segment === 'Grundglied'
        ? 'Es grenzt an den zugehörigen ' + (parent === 'finger' ? 'Mittelhand' : 'Mittelfuß') + 'knochen.'
        : segment === 'Endglied'
          ? 'Es bildet das knöcherne Ende und trägt den Nagel.'
          : 'Es liegt zwischen Grundglied und Endglied.';
    return 'Das ' + segment + ' (' + digit + ') gehört zu den Knochen ' + location + '. ' + position;
  }
  if (parent === 'mittelhand' || parent === 'mittelfuss') {
    const digit = p.title.split(' ').at(-1);
    return (
      'Der ' +
      p.title +
      ' verbindet die ' +
      (parent === 'mittelhand'
        ? 'Handwurzel mit dem Grundglied von Finger '
        : 'Fußwurzel mit dem Grundglied von Zehe ') +
      digit +
      '. Gezählt wird vom ' +
      (parent === 'mittelhand' ? 'Daumen' : 'Großzeh') +
      ' aus.'
    );
  }
  if (parent === 'quadrizeps')
    return (
      'Der ' +
      p.title +
      ' ist ein Anteil des ' +
      where +
      ' Quadrizeps. Er überträgt Kraft über die Kniescheibe zur Streckung des Knies.' +
      (p.latin.includes('rectus femoris') ? ' Er beugt außerdem die Hüfte.' : '')
    );
  if (parent === 'handarterien' && p.title.startsWith('Gemeinsame Fingerarterie'))
    return (
      'Die ' +
      p.title +
      ' verläuft in der ' +
      where +
      ' Handfläche zu den Fingern. Die Nummer unterscheidet die dargestellten Gefäßäste.'
    );
  if (parent === 'knienetz')
    return (
      'Die Arterie „' +
      p.title +
      '“ trägt am ' +
      where +
      ' Knie zum Gefäßnetz bei, das das Gelenk und die umgebenden Gewebe versorgt.'
    );
  return '';
}

function spinal(id: string) {
  const m = id.match(/^N-(C|Th|L|S|Co)(\d+)-/);
  if (!m) return '';
  const n = Number(m[2]),
    prefix = m[1];
  if (prefix === 'C') {
    if (n === 8)
      return 'Der achte Halsnerv tritt zwischen dem siebten Halswirbel und dem ersten Brustwirbel aus. Sein vorderer Ast trägt zum Armgeflecht bei.';
    if (n === 1)
      return 'C1 tritt zwischen dem Hinterhauptbein und dem Atlas aus. Er versorgt unter anderem kurze Nackenmuskeln.';
    return (
      'C' +
      n +
      ' tritt zwischen C' +
      (n - 1) +
      ' und C' +
      n +
      ' aus, oberhalb des gleichnamigen Wirbels. ' +
      (n >= 5
        ? 'Sein vorderer Ast trägt zum Armgeflecht bei. '
        : 'Sein vorderer Ast beteiligt sich am Halsgeflecht. ') +
      (n >= 3 && n <= 5 ? 'Er liefert Fasern für den Zwerchfellnerv.' : '')
    );
  }
  if (prefix === 'Th')
    return (
      'Th' +
      n +
      ' verlässt den Wirbelkanal unterhalb des Brustwirbels Th' +
      n +
      '. ' +
      (n === 1
        ? 'Ein großer Anteil des vorderen Astes zieht zum Armgeflecht. Ein kleinerer Teil bildet den ersten Zwischenrippennerv.'
        : n === 12
          ? 'Der vordere Ast verläuft unter der zwölften Rippe als N. subcostalis.'
          : 'Der lange Bogen zeigt den vorderen Ast als ' + n + '. Zwischenrippennerv.')
    );
  if (prefix === 'L')
    return (
      'Die Wurzeln von L' +
      n +
      ' steigen im Wirbelkanal ab. Der Nerv tritt zwischen L' +
      n +
      ' und ' +
      (n === 5 ? 'S1' : 'L' + (n + 1)) +
      ' aus.'
    );
  if (prefix === 'S')
    return (
      'Die Wurzeln von S' +
      n +
      ' ziehen in der Cauda equina zum Kreuzbein. ' +
      (n === 5
        ? 'Der unterste Sakralnerv tritt am unteren Ende des Kreuzbeinkanals aus.'
        : 'Die Äste verteilen sich durch vordere und hintere Kreuzbeinöffnungen. Die Grafik zeigt ihre Lage nur näherungsweise.')
    );
  return 'Die Wurzeln des Steißbeinnervs ziehen in der Cauda equina nach unten zum Steißbeingeflecht.';
}
export function description(p: Part) {
  if (notes[p.id]) return notes[p.id];
  const nerve = spinal(String(p.sources[0]));
  if (nerve) return nerve;
  if (p.text) return p.text;
  const parent = p.parentId?.replace(/-[rl]$/, '');
  if (bilateral[p.title]) return bilateral[p.title];
  const info = located(p, parent ?? '');
  if (info) return info;
  if (['hals', 'brustwirbel', 'lenden'].includes(parent ?? ''))
    return (
      p.title +
      ' bildet einen Teil der ' +
      (parent === 'hals' ? 'Hals' : parent === 'brustwirbel' ? 'Brust' : 'Lenden') +
      'wirbelsäule. Der Wirbelbogen begrenzt den Wirbelkanal.'
    );
  if (parent === 'scheiben')
    return (
      'Die ' +
      p.title +
      ' liegt zwischen den beiden genannten Wirbelkörpern. Ihr Faserring umschließt den Gallertkern und verteilt Druckbelastungen.'
    );
  if (parent === 'rippen' || parent === 'knorpel')
    return p.title + ' gehört zur Brustwand. Diese bewegt sich bei der Atmung und schützt die Brustorgane.';
  if (parent === 'lunge')
    return (
      'Der ' +
      p.title +
      ' gehört zur ' +
      (p.side === -1 ? 'rechten Lunge mit drei' : 'linken Lunge mit zwei') +
      ' Lappen. In seinen Lungenbläschen findet der Gasaustausch statt.'
    );
  return '';
}
export const spinalNote =
  'Die hintere Wurzel führt sensible Fasern und trägt das Spinalganglion, die vordere führt motorische Fasern. Nach einem kurzen gemischten Abschnitt teilen sich die Äste. Das Modell fasst diese Anteile zusammen und löst die Ganglien nicht einzeln auf.';
