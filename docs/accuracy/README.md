# Anatomie-Atlas · Prüfbericht vom 28. Dezember 2026

**Stand vom 28. Dezember 2026 auf Basis von `8ff3e29`. Es liegt keine fachärztliche oder neuroanatomische Freigabe vor.** Die Prüfungen betreffen die gespeicherten Oberflächen, die Bedienung und die Zuordnung der Beschriftungen. Für die medizinische Beurteilung einer Person ist der Atlas ungeeignet.

[Organaufbau mit Schnittbildern](organs.md) · [23 Beispiele interaktiv vergleichen](compare.html) · [Prüfpunkte nach Priorität](#prüfpunkte-nach-priorität) · [Nerven- und Gefäßverbindungen](connections.md) · [Bilder vergleichen](#bildvergleich) · [Inventar](inventory.json) · [Quellendaten](sources.json) · [Suchergebnisse](search.json) · [Browserprotokoll](after/browser.json)

## Umfang und Befunde

| Merkmal | Ausgangsstand | Geprüfte Fassung |
| --- | ---: | ---: |
| Einzeln wählbare Teilmodelle | 1.047 | 1.258 |
| Übergeordnete Modellobjekte | 329 | 350 |
| Zerlegbare Gruppen | 127 | 142 |
| Haupt- und Regionalansichten | 28 | 31 |
| Dreiecke im eingebetteten Modell | 1.824.382 | 2.269.289 |
| Dreiecke in allen Detaildateien | 17.465.500 | 19.370.702 |

692 Teilmodelle stammen aus BodyParts3D 3.0 und 224 aus 288 OBJ-Dateien des 4.0-IS-A-Baums. 129 N- und acht V-Objekte sind Zeichnungen des Atlas. Die Verweise auf beide Sehnerven im Hirnnervenverzeichnis erhöhen die Zahl der Modelle nicht. Diese 1.053 Teilmodelle gehören zur Körperansicht. Die 15 unabhängigen Nahansichten des [Human Reference Atlas](https://humanatlas.io/3d-reference-library) stellen 205 weitere Teile bereit. Die 1.400 Einträge in `inventory.json` umfassen zusätzlich die 142 zerlegbaren Gruppen. Lernansichten greifen auf dieselben Objekte zu.

Die [3.0-Teileliste](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/parts_list_e.txt), [Teilbeziehungen](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/conventional_part_of.txt), [Komposite](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/composite_parts.txt) und [4.0-Dokumentation](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html) geben die Quellstruktur vor. Der [Quellennachweis](sources.json) enthält die Original-URLs, SHA-256-Werte der Archive, Tabellen, benutzten OBJ-Dateien, der Modellaufbereitung und der Pfade. `references` stellt beide 4.0-Bäume gegenüber. Jede `sources`-Kennung im Inventar verweist auf einen gleichnamigen Eintrag im Quellennachweis. Fehlende BP- oder FJ-Kennungen werden nicht ergänzt, wenn das verwendete 3.0-Archiv nur eine FMA-Datei angibt. Suffixe wie `nsn` bleiben erhalten. [Lizenz und Bearbeitung](../../Lizenzen/BodyParts3D.md).

Im Inventar trennen `displayMemberOf`, `isA`, `partOf`, `branchOf`, `drainsInto`, `continuesAs` und `contributesFibersTo` Darstellung, Klassifikation und ausgewählte anatomische Beziehungen. Die letzte Gruppe von Kanten ist eine kuratierte Auswahl. Die Messpaare in den Geometrieprotokollen dienen nur der Untersuchung. Ein geringer Abstand erzeugt keine anatomische Kante. Die Felder `initial` und `context` beschreiben die beim Öffnen geladenen Objekte, unabhängig von Verdeckung. `segments` nennt die Bereiche im Vertex- und Indexpuffer. Die effektiven Beschriftungspunkte werden aus sichtbaren Dreiecken pro Ansicht neu berechnet.

## Prüfpunkte nach Priorität

Die Vertrauensangabe beschreibt die jeweilige Beobachtung. Eine hohe Sicherheit bei einem Dateivergleich sagt nichts über die Güte einer anatomischen Interpretation aus.

| Priorität | Beobachtung und Nachweis | Änderung | Vertrauen und offene Prüfung |
| --- | --- | --- | --- |
| P0 · Verwechslungen in der Suche | Die [alte Suche](before/search-online.json) reproduzierte alle 27 angegebenen Trefferzahlen. „A. femoralis“ und „V. femoralis“ gaben je 14 Einträge aus. „Hirnnerv II“ lieferte acht falsche Treffer. | Typ, Seite, römische Ziffer, Niveau und Modell-ID werden vor der Wortsuche ausgewertet. Eigene Treffer und Kontext sind getrennt. 20 Abfragen führen zu Teilmodellen, sieben zu erklärten Lern- oder Lückenhinweisen. | Hoch für [diese Fälle](../../tests/accuracy.json). Weitere Schreibweisen und Übersetzungen sind nicht vollständig erfasst. [Terminologie](https://ifaa.net/committees/anatomical-terminology-fipat/). |
| P0 · Falsche Körperseite | Die [IS-A-Zuordnung](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt) führt FJ2190 unter FMA44885. Der OBJ-Kopf bestätigt die Kennung, die Rohdaten liegen aber vollständig bei x = +63,87 bis +90,92 mm und z = 539,66 bis 717,53 mm im linken Oberschenkel. | FJ2190 aus der rechten Wadenbeinvene ausgeschlossen. FJ2194 und FJ2200 verbleiben rechts. Die gegenüberliegende Vene nutzt FJ2184 und FJ2187. Beide Auflösungen geprüft. | Hoch für die Seite. Die Identität von FJ2190 bleibt offen. FJ2186 und FJ2199 bleiben als bereits dokumentierte Ausnahme ohne zugewiesene FMA-Handbezeichnung erhalten. |
| P0 · Beschriftung der Hohlvenen | In der Vorderansicht von Organe traf der Gruppenpunkt den linken Zufluss FMA4761. [Bild](after/vena-cava.jpg) und [Browserprüfung](after/browser.json) zeigen die betroffene Oberfläche. | Aorta, Hohlvenen und weitere Gefäßgruppen mit gleichnamigem Stamm werden bis zum jeweiligen Segment aufgelöst. Die Arm-Kopf-Venen behalten ihre eigene Bezeichnung. Schmale Durchblicke auf das Hinterhauptbein werden vorn unterdrückt. | Hoch für die getesteten Kamera- und Sichtbarkeitszustände. Randpixel und frei gewählte Zwischenstellungen bleiben stichprobenartig geprüft. [Arm-Kopf-Venen](https://www.ncbi.nlm.nih.gov/sites/books/NBK544339/). |
| P0 · Seitliche Hirnoberfläche | Die 3.0-Zuordnung führt FMA72701 und FMA72702 unter Insel und Neokortex. Ihre äußeren x-Grenzen liegen im HD-Export bei −59,05 und +57,77 mm, die separate Insel bei −43,12 und +41,81 mm. Die OBJ-Grenzen und die getroffenen Exportbereiche stimmen überein. | Beide Flächen heißen nun „Seitliche Hirnoberfläche · Zuordnung offen“. Die IDs bleiben erhalten. Die Innenansicht legt FMA72977 und FMA72978 frei. Der Umriss ist optional. | Hoch für die Dateikette. Die [Lage der Insel](https://pmc.ncbi.nlm.nih.gov/articles/PMC7974606/) und die [Stirnhirngrenzen](https://resource.loni.usc.edu/resources/downloads/research-protocols/masking-regions/inferior-frontal-cortex/) erfordern fachliche Beurteilung. Die Querschnitte bei vier Höhen klären weder eine Verschmelzung noch fehlende Deckel. Kein präziser Ersatzname. |
| P1 · Klappen und Kammern | Die [4.0-PART-OF-Tabelle](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_parts_list_e.txt) enthält FMA7236/BP9447. FJ2426, FJ2431 und FJ2435 liegen im registrierten HD-Modell 0,52, 0,30 und 0,46 mm von der aufsteigenden Aorta entfernt. FJ2435 kommt der Pulmonalklappe bis 0,14 mm nahe. | Der Hinweis auf drei von vier Klappen gilt für das Herz im Körper. Die Suche nach „Aortenklappe“ führt zur separaten HRA-Oberfläche. Die Herzwand ist zuschaltbar. Die Punkte der Segelklappen bevorzugen breite sichtbare Flächen oberhalb y = 1231 mm. Die Aufsicht wurde kontrolliert. FMA9352nsn bleibt unspezifisch. | Hoch für den Bestand, offen für die Passung zum linken Ausflusstrakt. Das Herz in Körperlage bleibt unverändert. Die [Komposite](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_element_parts.txt) für Vorhöfe und Kammern teilen sich Elemente. FMA7133 und FMA7134 haben im geprüften 3.0-OBJ-Archiv keine eigenen Oberflächen. Sehnenfäden und Segel sind nicht getrennt auswählbar. [Herzanatomie](https://openstax.org/books/anatomy-and-physiology-2e/pages/19-1-heart-anatomy). |
| P1 · Spinalnerven und Gefäßübergänge | Acht Austrittsniveaus und vier Mittellinienproben des Rückenmarks lagen zuvor in Knochen. Die gezeichneten Wirbelarterien waren an den oberen Übergängen jeweils rund 2,45 mm versetzt. | Gezeichnete Bahnen lokal angepasst. C8 und Wirbelhöhen, die zwei Kreislaufansichten und der Vergleich an der Lungenwurzel sind zugänglich. | Hoch für die Stichproben. Wurzelverläufe, seitliche Abgänge, vollständige Foramenpassage und Gefäßkontinuität bleiben offen. [Messwerte und Quellen je Route](connections.md). |
| P1 · Bauchwand | Vorher fehlte auf 350 von 350 frontal geprüften Strahlen bei x = 0, y = 820…1169 mm eine vordere Fläche der geraden Bauchmuskeln oder der Linea alba. | FMA11336 aus demselben 3.0-Körper ergänzt. Der 4.0-Kandidat FJ1448 ist separat dokumentiert. Die beiden Muskelbäuche bleiben getrennt. Der oberflächliche Modus blendet das Skelett aus, die tiefe Ansicht bleibt verfügbar. | Hoch für die Mittellinie in beiden Auflösungen mit nun 350 Treffern. Rechts überlappen Stichproben von Rippen oder Knorpeln und äußerem schrägem Bauchmuskel. Keine Verformung der Rippen. Die Sehnenplatten bleiben unvollständig. [Bauchwand](https://openstax.org/books/anatomy-and-physiology-2e/pages/11-4-axial-muscles-of-the-abdominal-wall-and-thorax). |
| P2 · Karten und Benennung | Die vier beanstandeten Karten zeigten die Einleitung der Gruppe. Die Auswahl der Hirnschenkel stand auf derselben Ebene wie die drei Hirnstammabschnitte. | Eigenständige Texte unter anderem für C8, FMA78454, FMA14752, FMA4761 und FMA62394. Die Hirnschenkel sind im Inhaltsverzeichnis dem Mittelhirn zugeordnet. Gruppeninhalt ist als „Zur Gruppe“ gekennzeichnet. Die beiden deutschen Gruppenbegriffe sind Aliase. | Hoch für die Trennung im Viewer. 376 Teile haben weiterhin keine eigene geprüfte Beschreibung. Das ist auf der jeweiligen Karte ausgewiesen. [Ventrikel](https://www.ncbi.nlm.nih.gov/books/NBK11083/), [Mittelhirn](https://pmc.ncbi.nlm.nih.gov/articles/PMC3366251/), [Nierengefäße](https://www.ncbi.nlm.nih.gov/books/NBK572135/). |
| P2 · Modellumfang | Das Modell enthält 21 Schädelknochen und separat den Unterkiefer, je 14 Zähne pro Kiefer und jetzt FMA52749. | Zählung, [männliche Referenz](https://dbarchive.biosciencedbc.jp/en/bodyparts3d/desc.html), Präparation, selektive Freilegung und schematische Abstände sind erklärt. | Hoch für die Zählung. „Steißbein“, „Os coccygis“ und „Coccyx“ öffnen eine Lückenerklärung. Die geprüften Listen ergaben keine eigenständige Zuordnung. Das ist keine Aussage über alle Datensätze. [Schädel](https://openstax.org/books/anatomy-and-physiology-2e/pages/7-2-the-skull), [Zähne](https://www.hey.nhs.uk/patient-leaflet/removal-wisdom-teeth/). |
| P2 · Atmung | Die ursprüngliche Richtung war korrekt. Der Verlauf von 0 bis 100 % kehrt exakt zur Ausgangslage zurück. | „Zyklusfortschritt“ und der Hinweis auf die ausgeblendete Brustwand sind sichtbar. Die Erklärung beschreibt Rippenhebung, passive Lungenausdehnung und überwiegend passive Ausatmung in Ruhe. | Hoch für die Transformationen. Der seitliche Zwerchfellrand bewegt sich mit. Verifizierte Ansatzpunkte, Rippenbewegung, Volumina und Zeitmessung fehlen. [Atemmechanik](https://openstax.org/books/anatomy-and-physiology-2e/pages/22-3-the-process-of-breathing). |

## Reproduktion

Der Ausgangsstand wurde vor dem Umbau lokal gesichert. Für einen unabhängigen Vergleich dient Commit `8ff3e29` mit dessen eigenem `dist/`. Die Basisbilder und Rohdaten sind unter [before](before/) eingefroren. Für den neuen Stand sind Node.js 26, die gesperrten npm-Pakete und für den Browsertest Chrome erforderlich.

```sh
npm ci
npm run build
npm run check
python3 -m http.server 4182 --bind 127.0.0.1 --directory dist
```

In einem zweiten Terminal startet `npm run test:browser` den Vergleich. Für die komplette Neuberechnung zuerst `npm run build:model`, `npm run build:detail` und `npm run audit:anatomy` ausführen. Die OBJ-Archive und Tabellen landen in `.cache/`. Der Audit prüft Archivprüfsummen vor dem Ersetzen des Protokolls. Die fertigen Tests verwenden das Inventar und die gebauten Oberflächen und benötigen keinen Download der externen Quelldaten.

- [Suchadapter](../../tests/search.ts) und [Fälle](../../tests/accuracy.json) prüfen abgekürzte und volle Namen, Typ, Seite, Segmente, Ebenen, fehlende Teile und Karten. Die Trefferzahlen des alten Stands dienen nur zur Reproduktion. Primärtreffer werden unabhängig über festgelegte lokale IDs geprüft. Die [Online-Ergebnisse](after/search-online.json) und [Offline-Ergebnisse](after/search-offline.json) sind getrennt aufgezeichnet.
- [Browserlauf](../../tests/browser.mjs) öffnet mit **/** die Suche, leert das Feld vor jeder Abfrage und prüft die [38 Karten online](after/cards-online.json) und [38 Karten offline](after/cards-offline.json). Die Offline-Datei entsteht mit dem Downloadknopf und wird bei abgeschaltetem Netzwerk in Chrome mit Touch-Eingabe geöffnet. Im Desktoplauf wird die HD-Anfrage des Herzens angehalten, die Basis geprüft, dann die Anfrage freigegeben und die Prüfung wiederholt.
- [Markertest](after/browser.json) umfasst 174 Zustände mit 1.258 sichtbaren Punkten. Alle Vergleiche stimmten überein. Ein synthetisches Mausereignis trifft die exakten SVG-Koordinaten. Der 3D-Strahltest bestimmt die vorderste sichtbare Fläche unabhängig vom Raster für die Beschriftung. Die Zuordnung zu einem erlaubten Gruppenpunkt gilt nur innerhalb der getroffenen Gruppe. Der Test vergleicht ID, Hover-Text, hervorgehobenes Etikett, Überlappungen und Bildschirmgrenzen. Die isolierten Zwischenrippenvenen und die offene Ventrikelkarte haben absichtlich keine Führungslinien. Klick und Touch werden zusätzlich an ausgewählten Beispielen geprüft.
- Die Stichprobe umfasst sieben Kameras, drei Beschriftungsmodi, Latein an und aus, Anpassung sowie ein und zwei Zoomschritte, zusätzlich drei Schritte am Bauch, Trennung bei 0, 32 und 100 %, Änderungen der Sichtbarkeit und fünf Atemphasen. Die Kombinationen verteilen sich auf Desktop mit 1370 × 860 und mobile Emulation mit 390 × 844. Die Prüfung deckt keine beliebigen Kombinationen, Geräte oder Zwischenwinkel ab.
- Die [Modelltests](../../tests/landmarks.ts) prüfen beide Auflösungen, die Seiten relativ zum Körper, auf- und absteigende Nummern, Finger und Zehen nach Namen sowie Organlage und Filter. Bei rechter und linker Herzkammer bezieht sich die Seitenangabe auf die Kammer bzw. das Ursprungsgefäß. Deren Flächen können jenseits der Körpermitte liegen.
- Im Inventar stehen 557 Gruppen gleichlautender Bezeichnungen, darunter 23 Gruppen mit gleicher Seite. Dazu zählen Sammelmodell und Stamm, gleich benannte Muskelköpfe und Entsprechungen zwischen Körper und separaten Organmodellen. 316 Gruppen wiederholen Text, häufig bei spiegelbildlichen Teilen. Kein Kind wiederholt wörtlich seinen Elterntext. Keine Quelloberfläche wird einer zweiten Blatt-ID zugewiesen. Sechs lateinische Felder bleiben bewusst leer. Alle Einträge tragen `expertReview: false`. Die [Linkprobe](links.txt) dokumentiert HTTP-Status und Ziel der 30 ursprünglichen Links in Karten und Modellhinweisen. Die [Linkprobe zum Organaufbau](organ-links.txt) ergänzt 31 Links. Die Offline-Kopie enthält die Quellenangaben, externe Volltexte erfordern eine Verbindung.

## Bildvergleich

Vor jedem Bild **Übersicht zurücksetzen**, die angegebene Route öffnen und die Kameraziffer drücken. Bei isolierten Teilen auf HD warten. Standard sind 0 % Trennung, automatische Beschriftung und Latein auf dem Desktop. Der Test stellt die Zuordnung der Bildpaare in [before/views.json](before/views.json) und [after/views.json](after/views.json) bereit. Neu eingeführte Lernansichten werden mit der zuvor verfügbaren Region verglichen.

| Ansicht und Schritte | Vorher | Nachher |
| --- | --- | --- |
| Sehnerv II · `#hirnnerven` · 1 | [Alt](before/cn2.jpg) | [Neu](after/cn2.jpg) |
| Halsnerv C8 · `#spinal` · 1 · Einzelteile und jetzt Wirbelhöhen | [Alt](before/c8.jpg) | [Neu](after/c8.jpg) |
| Conus und Wurzeln · `#spinal` · 3 · Einzelteile und jetzt Wirbelhöhen | [Alt](before/conus.jpg) | [Neu](after/conus.jpg) |
| Halsvene rechts · `#kopfgefaesse` · 4 | [Alt](before/jugular.jpg) | [Neu](after/jugular.jpg) |
| Wirbelarterie links · `#kopfgefaesse` · 5 | [Alt](before/vertebral.jpg) | [Neu](after/vertebral.jpg) |
| Zwischenrippenvenen · `#rumpfgefaesse/rippenvenen` · 4 | [Alt](before/intercostal.jpg) | [Neu](after/intercostal.jpg) |
| Pfortader · `#rumpfgefaesse → #portal` · 1 | [Alt](before/portal.jpg) | [Neu](after/portal.jpg) |
| Armnerven · `#armnerven` · 1 | [Alt](before/arm.jpg) | [Neu](after/arm.jpg) |
| Beinnerven · `#beinnerven` · 3 | [Alt](before/leg.jpg) | [Neu](after/leg.jpg) |
| Armgefäße · `#armgefaesse` · 1 | [Alt](before/arm-vessels.jpg) | [Neu](after/arm-vessels.jpg) |
| Beingefäße · `#beingefaesse` · 1 | [Alt](before/leg-vessels.jpg) | [Neu](after/leg-vessels.jpg) |
| Hirnoberfläche links · `#gehirn/grosshirn` · 5 | [Alt](before/left-cortex.jpg) | [Neu](after/left-cortex.jpg) |
| Hirnoberfläche rechts · `#gehirn/grosshirn` · 4 | [Alt](before/right-cortex.jpg) | [Neu](after/right-cortex.jpg) |
| Bauchwand von vorn · `#muskeln` · 1 · dreimal + | [Alt](before/abdomen.jpg) | [Neu](after/abdomen.jpg) |
| Bauchwand rechts · `#muskeln` · 4 · dreimal + | [Alt](before/right-wall.jpg) | [Neu](after/right-wall.jpg) |
| Arm-Kopf-Vene · `#organe` · 1 | [Alt](before/vena-cava.jpg) | [Neu](after/vena-cava.jpg) |
| Herzklappen · `#kreislauf/herz` · 6 · Innenansicht | [Alt](before/valves.jpg) | [Neu](after/valves.jpg) |
| Dritter Ventrikel · `#zwischenhirn` · 1 · Suche „Dritter Ventrikel“, FMA78454 öffnen | [Alt](before/ventricle.jpg) | [Neu](after/ventricle.jpg) |
| Schädel · `#kopf/schaedel` · 1 | [Alt](before/skull.jpg) | [Neu](after/skull.jpg) |
| Atemzyklus Anfang · `#atmung` · 1 · 0 % | [Alt](before/exhale.jpg) | [Neu](after/exhale.jpg) |
| Einatmung · `#atmung` · 1 · 50 % | [Alt](before/inhale.jpg) | [Neu](after/inhale.jpg) |
| Ausatmung · `#atmung` · 1 · 100 % | [Alt](before/return.jpg) | [Neu](after/return.jpg) |
| Willis-Kreis · `#kopfgefaesse → #willis` · 7 | [Alt](before/willis.jpg) | [Neu](after/willis.jpg) |


Weitere Kontrollen zeigen die [Insel in der Tiefe](after/insula.jpg), die [Lungenwurzel](after/thorax.jpg), den [Leberkreislauf aus dem neuen Startwinkel](after/portal-oblique.jpg), die [tiefe Ansicht der Bauchwand](after/deep.jpg), [Arterien](after/arteries.jpg), [Venen](after/veins.jpg) und die [mobile Schnittansicht](after/mobile-uebersicht.jpg). Bei der Projektion können verschiedene Tiefen übereinanderliegen. Maßgeblich für die Abstände sind die [räumlichen Messungen](connections.md).
