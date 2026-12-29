# Schnittbilder und 3D-Referenzen

Öffne im [Anatomieatlas](https://valihar.github.io/Anatomy/) **Strukturen** oder drücke **/**. Unter **MRT & CT** findest du fünf Bildserien. Im Reiter **Körper** stehen unter **Gliedmaßen und weibliche Anatomie** fünf weitere Modelle. **Aufbau** führt zu den 15 Organmodellen.

Die Suche umfasst den Körper, den Organaufbau und alle zehn Referenzen. Probiere `Hippocampus links`, `Außenmeniskus` oder `Mittelnerv`. Die Angabe unter einem Treffer zeigt, in welchem Modell er sich öffnet. Auch die Infokarten im Körpermodell verlinken passende Regionen. Mit dem Pfeil neben dem Regionsnamen kehrst du zur vorherigen Körperansicht zurück.

## Vom Schnitt zur Oberfläche

1. Öffne den [linken Außenmeniskus](https://valihar.github.io/Anatomy/#atlas/knee/81). In Schicht 47 ist die markierte Fläche am größten. **Ebene** zeigt das Bild an seiner Position im 3D-Modell. **Schnitt** blendet das Gewebe oberhalb der Ebene aus.
2. Blättere mit Mausrad, Regler, den Tasten **−** und **+** am Bild oder durch vertikales Ziehen. Wenn das Bild den Tastaturfokus hat, funktionieren auch die Pfeiltasten. Die Auswahl bleibt bestehen. **Zur Auswahl** führt von einer Schicht ohne den gewählten Meniskus zu Schicht 47 zurück.
3. Schalte **Markierung** aus und tippe im Graustufenbild auf eine andere erfasste Struktur. Das passende 3D-Teil leuchtet auf, die Schicht bleibt erhalten. Bei **2×** und **3×** verschiebst du das Bild durch Ziehen. Mit **MRT** oder **CT** neben dem Ansichtsmenü kannst du das Bildfeld ausblenden.
4. Öffne die [Bauchspeicheldrüse](https://valihar.github.io/Anatomy/#atlas/abdomen/3). Das Programm wählt Schicht 28 der CT. Mit **Einzeln** kannst du die Organoberfläche frei drehen. **Umgebung** holt die Nachbarstrukturen zurück.

| [Außenmeniskus im MRT](../../Lizenzen/Knee.md) | [Bauchspeicheldrüse in der CT](../../Lizenzen/Abdomen.md) |
| --- | --- |
| ![Die Ebene durch den Außenmeniskus im Modell und im MRT](MRT-selection.jpg) | ![Die markierte Bauchspeicheldrüse im 3D-Schnitt und in der CT](CT-selection.jpg) |

## Fünf Bildserien

Jede Serie zeigt axiale Schnitte. Rechts und links gelten aus Sicht der dargestellten Person. Die Schichten folgen von unten nach oben, beim Bauchraum von oben nach unten. Die Grauwerte haben ein festes Anzeigefenster. Nur markierte Bildpunkte sind einem Modellteil zugeordnet. Kanten können durch die Bildauflösung, die Segmentierung und die Glättung der Oberflächen voneinander abweichen.

| Ansicht öffnen | Schichten | Quelle und Besonderheiten |
| --- | ---: | --- |
| [Gehirn · MRT](https://valihar.github.io/Anatomy/#atlas/brain/71) | 181 | [SPL/NAC Brain Atlas](../../Lizenzen/Brain.md) · Die T1-Aufnahme und die Markierungen sind räumlich aufeinander abgestimmt. Die Auswahl umfasst auch 14 Gebiete der Augenhöhlen. |
| [Brustkorb · CT](https://valihar.github.io/Anatomy/#atlas/thorax/26) | 232 | [Mauritanian Anatomy Laboratory](../../Lizenzen/Thorax.md) · Wegen Abweichungen in der zusammengeführten Quellmaske stammen die Markierungen aus den 3D-Oberflächen. Bei Überlagerungen haben feine Gefäße und Bronchien Vorrang. Dünne Äste können einen ganzen Bildpunkt einnehmen. |
| [Prostata · MRT](https://valihar.github.io/Anatomy/#atlas/pelvic/3) | 23 | [PROSTATEx und ProstateZones](../../Lizenzen/Pelvic.md) · Die T2-Aufnahme zeigt die Drüsenzonen. Die Harnröhre ist schematisch markiert. Ihr Durchmesser lässt sich daraus nicht bestimmen. |
| [Linkes Knie · MRT](https://valihar.github.io/Anatomy/#atlas/knee) | 119 | [SPL Knee Atlas](../../Lizenzen/Knee.md) · Die Ebenen der Segmentierung liegen jeweils zwischen zwei MRT-Schichten. Der angezeigte Grauwert ist deren Mittelwert. |
| [Bauchraum · CT](https://valihar.github.io/Anatomy/#atlas/abdomen) | 113 | [SPL Abdominal Atlas](../../Lizenzen/Abdomen.md) · Einige Markierungen umfassen mehrere Organe, etwa Magen und Zwölffingerdarm. |

Unter **Modelldaten** findest du Quelle und Lizenz der geöffneten Ansicht. Für Gehirn, Brustkorb, Knie und Bauchraum gilt [Teil B der 3D Slicer License](../../scripts/scans/SPL-LICENSE.txt). Für das Prostata-MRT gilt CC BY 3.0, für die zugehörigen Markierungen und Oberflächen CC BY 4.0. Alle Darstellungen dienen der Lehre und sind für die Diagnostik ungeeignet.

## Gewebe und Knochen vergleichen

Im Menü neben dem Regionsnamen wechselst du zwischen vorbereiteten Ansichten und Gewebegruppen. **Teile** öffnet die vollständige Liste. Die Gruppenüberschriften blenden Strukturen gemeinsam ein oder aus. Die Kamera bedienst du wie im Körpermodell. Ziehe zum Drehen, halte zum Verschieben die Umschalttaste gedrückt und zoome mit dem Mausrad oder zwei Fingern. Mit dem Würfelsymbol oder den Tasten **1** bis **7** wechselst du die Blickrichtung.

Ziehe den **Explosionsgrad** nach rechts, um die eingeblendeten Teile zu trennen. Die Abstände sind schematisch. Damit das Schnittbild zur Geometrie passt, stehen **Ebene** und **Schnitt** in der gemeinsamen Ausgangslage bei **0 %** zur Verfügung. In der Einzelansicht wählst du dafür zuerst **Umgebung**.

- Öffne die [rechte Hand](https://valihar.github.io/Anatomy/#atlas/hand) und wähle **Karpaltunnel**. Wähle in der Teileliste den Mittelnerv. Über den Pfeil am Etikettensymbol schaltest du **Texturen** für alle Ansichten ein und aus. Die [AnatomyTOOL-Modelle](../../Lizenzen/Joints.md) von Hand und Arm sowie das [rechte Bein](../../Lizenzen/Leg.md) enthalten auf ausgewählten Oberflächen originale Farb- und Normalentexturen. Die übrigen Gewebemuster erzeugt der WebGL-Renderer zur Veranschaulichung.
- Suche nach `Ellenbogen` und wähle **Ellenbogen · Gelenkflächen**. In der Ansicht **Unterarm · Beuger** siehst du die Muskeln und Sehnen bis zum Handgelenk.
- Öffne [Menisken und Kreuzbänder](https://valihar.github.io/Anatomy/#atlas/leg/view/menisken-und-kreuzbaender) oder die [Achillessehne](https://valihar.github.io/Anatomy/#atlas/leg/view/achillessehne). Beide Ansichten stammen vom rechten Bein. Das Knie-MRT zeigt ein linkes Knie einer anderen Person.
- Wähle das [rechte Schulterblatt](https://valihar.github.io/Anatomy/#atlas/shoulder/1). **Im CT-Skelett ansehen** öffnet die entsprechende Knochenoberfläche aus der weiblichen CT-Referenz in HD. **Im Lehrmodell ansehen** führt zur Schulter zurück.
- Im [weiblichen Becken](https://valihar.github.io/Anatomy/#atlas/pelvis) lassen sich die Beckenorgane, der Beckenring und die Spongiosa getrennt betrachten. Die [Quellenhinweise](../../Lizenzen/Female.md) erklären die unsichere Bezeichnung am Übergang vom Eileiter zur Gebärmutter.
- Im [weiblichen CT-Skelett](https://valihar.github.io/Anatomy/#atlas/skeleton) lädt **Einzeln in HD** nur die feinere Oberfläche des gewählten Knochens. Diese Referenz hat sechs Lendenwirbel. Die Ellenbogen sind unvollständig erfasst. Einige Teile umfassen mehrere Knochen.

| [Hand mit Muskel- und Sehnentexturen](../../Lizenzen/Joints.md) | [CT-Rekonstruktion des rechten Schulterblatts](../../Lizenzen/Female.md) |
| --- | --- |
| ![Muskeln der Hohlhand und Blutgefäße](hand.jpg) | ![Einzeln geladenes Schulterblatt in hoher Auflösung](scapula.jpg) |

| [Fuß mit Sehnen und Haltebändern](https://valihar.github.io/Anatomy/#atlas/leg/view/fuss) | [Hippocampus im Gehirn-MRT](https://valihar.github.io/Anatomy/#atlas/brain/71) |
| --- | --- |
| ![Rechter Fuß mit Beschriftungen](foot.jpg) | ![MRT und Schnitt durch den linken Hippocampus](brain.jpg) |

## Direktlinks

Die Adresse enthält Region und Auswahl. Sie kann auch eine ganze Ansicht wie den [Fuß](https://valihar.github.io/Anatomy/#atlas/leg/view/fuss) öffnen. So öffnet [`#atlas/hand/145`](https://valihar.github.io/Anatomy/#atlas/hand/145) den Mittelnerv der rechten Hand. Der Zusatz `/solo` führt zur Einzelansicht, etwa beim [rechten Schulterblatt in HD](https://valihar.github.io/Anatomy/#atlas/skeleton/142/solo). Die [Verknüpfungen zu 39 Knochen](../../src/studies/catalog.ts) vergleichen anatomische Bezeichnung und Körperseite. Jede Referenz bleibt in ihrer eigenen räumlichen Anordnung. Ein Vergleich von Größe oder Form ist nur qualitativ möglich.

## Ladeverhalten und Prüfung

Die Startseite und die komprimierte Grundgeometrie des Körpermodells sind zusammen rund 17 MB groß. Der Atlas benötigt für die 3D-Darstellung der zehn Referenzen WebGL 2 und lädt die Geometrie der jeweiligen Region erst beim Öffnen. Die [Offline-Kopie](../../dist/Anatomie-3D.html) enthält das Körpermodell einschließlich der 15 Organmodelle in Grundauflösung. Die Links zu den Referenzen öffnen die Online-Version.

| Referenz | Teile | Dreiecke | Komprimierte Geometrie | Pro Schnittbild |
| --- | ---: | ---: | ---: | ---: |
| Gehirn | 250 | 1.006.481 | 5,29 MB | 11–45 kB |
| Brustkorb | 34 | 560.064 | 2,97 MB | 50–60 kB |
| Prostata | 5 | 227.128 | 0,86 MB | 159–166 kB |
| Knie | 48 | 465.730 | 2,43 MB | 153–202 kB |
| Bauchraum | 94 | 864.811 | 4,50 MB | 25–39 kB |
| Schulter und Arm | 183 | 421.460 | 2,38 MB | – |
| Bein | 391 | 1.104.783 | 6,21 MB | – |
| Hand | 190 | 509.700 | 2,82 MB | – |
| Weibliches Becken | 41 | 184.364 | 0,89 MB | – |
| Weibliches Skelett | 143 | 653.560 | 3,56 MB | – |

Die gerundeten Dateigrößen in dezimalen MB und kB beziehen sich auf `model.bin` und die einzelnen PNG-Dateien. Texturen und HD-Knochen kommen bei Bedarf hinzu. Jedes Schnittbild enthält den Grauwert und die Kennung der markierten Struktur. Der Atlas hält die aktuelle Schicht und bis zu zwei Nachbarschichten im eigenen Bildspeicher. Der Browser kann Dateien zusätzlich zwischenspeichern.

Beim [Heranzoomen im Körpermodell](../../src/viewer/refine.ts) lädt der Atlas ab 1,6× nach einer kurzen Pause feinere Oberflächen für die Auswahl und für große sichtbare Bereiche nahe der Bildmitte. Der Atlas hält dabei bis zu sechs HD-Modelle mit zusammen höchstens zwei Millionen Dreiecken im Speicher. Auf Geräten mit primärer Touchbedienung gelten vier Modelle und eine Million Dreiecke. Beim Bewegen der Kamera zeigt der Atlas wieder das Grundmodell.

`npm run check` prüft unter anderem die 1.379 Teile, 104 Texturdateien und 143 HD-Modelle des CT-Skeletts. Der [Datentest](../../tests/studies.ts) liest alle 668 PNGs ein, kontrolliert ihre Prüfsummen und vergleicht die räumlichen Grenzen der Masken mit denen der Modelle. Für jede der 431 Strukturen der fünf Bildserien prüft er die zugeordnete Schicht.

`npm run test:studies` prüft die Bedienung im [Browser](../../tests/studies-browser.mjs). Dazu muss der [lokale Server](../../README.md#entwicklung) laufen. Eine ärztliche Prüfung steht aus.
