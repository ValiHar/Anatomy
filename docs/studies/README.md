# Detailatlas

Unter [Detailatlas](http://127.0.0.1:4182/studies/?view=knee) öffnest du die sechs Referenzmodelle. Die Links auf dieser Seite verwenden den [lokalen Server](../../README.md#entwicklung). Auf einem anderen Server bleibt der Pfad ab `studies/` gleich.

## Vom Schnitt zur Oberfläche

1. Öffne den [linken Außenmeniskus](http://127.0.0.1:4182/studies/?view=knee&part=81). In Schicht 47 siehst du die grüne Markierung. Mit **Ebene** kannst du das Schnittbild im Modell ein- und ausblenden. **Schnitt** entfernt die Modellteile oberhalb der Ebene aus der Ansicht.
2. Blättere durch die Schichten. Die Auswahl bleibt bestehen. **Zur Auswahl** erscheint, wenn das gewählte Gewebe außerhalb der aktuellen Schicht liegt. Die Schaltfläche springt zum Bild mit der größten markierten Fläche.
3. Schalte **Markierung** aus und tippe auf eine andere Struktur im Graustufenbild. Anhand der hinterlegten Maske wird das passende 3D-Teil ausgewählt. Die Schicht bleibt beim Antippen des Bildes unverändert. Einige Bildbereiche haben keine Zuordnung.
4. Öffne die [Bauchspeicheldrüse](http://127.0.0.1:4182/studies/?view=abdomen&part=3). Das Programm wählt Schicht 28 der CT. Mit **Einzeln** kannst du die Organoberfläche frei drehen. **Umgebung** holt die Nachbarstrukturen zurück.

| [Außenmeniskus im MRT](../../Lizenzen/Knee.md) | [Bauchspeicheldrüse in der CT](../../Lizenzen/Abdomen.md) |
| --- | --- |
| ![Die Ebene durch den Außenmeniskus im Modell und im MRT](MRT-selection.jpg) | ![Die markierte Bauchspeicheldrüse im 3D-Schnitt und in der CT](CT-selection.jpg) |

Rechts und links beziehen sich auf die dargestellte Person. Der Knieatlas zeigt 119 Ebenen von unten nach oben. Die MRT-Grauwerte sind Mittelwerte aus jeweils zwei benachbarten Quellbildern. Die 113 CT-Schichten laufen von oben nach unten. Beide Bildserien verwenden feste Graustufenfenster. Die farbigen Masken stammen aus den Segmentierungen des Surgical Planning Laboratory. Die Oberflächen sind vereinfacht und können an Randbereichen von den Masken abweichen. Die Studien dienen der Lehre und eignen sich nicht für die Diagnostik.

Für die bearbeiteten Daten des Brigham and Women’s Hospital gilt die 3D Slicer License, Teil B. Der vollständige Text liegt dem [Knieatlas](../../dist/studies/knee/LICENSE.txt) und dem [Bauchatlas](../../dist/studies/abdomen/LICENSE.txt) bei.

## Gewebe und Knochen vergleichen

Im Menü über dem Modell kannst du zwischen Gewebegruppen und vorbereiteten Ansichten wechseln. Die Gruppenüberschriften der Liste blenden Strukturen gemeinsam ein oder aus. Auf kleinen Bildschirmen öffnet **Strukturen** die Liste. Die Suche findet auch lateinische Namen, soweit sie hinterlegt sind.

- Öffne die [rechte Hand](http://127.0.0.1:4182/studies/?view=hand) und wähle **Karpaltunnel**. Suche nach `N. medianus` und wähle den Mittelnerv. **Texturen** wechselt zwischen den Bildtexturen und den Lehrfarben.
- Wähle das [rechte Schulterblatt](http://127.0.0.1:4182/studies/?view=shoulder&part=1). **Im CT-Skelett ansehen** öffnet die entsprechende Knochenoberfläche aus der weiblichen CT-Referenz in HD. **Im Lehrmodell ansehen** führt zur Schulter zurück. Die Modelle bleiben jeweils in ihrer eigenen Körperlage.
- Im [weiblichen Becken](http://127.0.0.1:4182/studies/?view=pelvis) lassen sich die Beckenorgane, der Beckenring und die Spongiosa getrennt betrachten. Die [Quellenhinweise](../../Lizenzen/Female.md) erklären die unsichere Bezeichnung am Übergang vom Eileiter zur Gebärmutter.
- Im [weiblichen CT-Skelett](http://127.0.0.1:4182/studies/?view=skeleton) lädt **Einzeln in HD** nur die feinere Oberfläche des gewählten Knochens. Diese Referenz hat sechs Lendenwirbel. Die Ellenbogen sind unvollständig erfasst. Einige Teile umfassen mehrere Knochen.

| [Hand mit Muskel- und Sehnentexturen](../../Lizenzen/Joints.md) | [CT-Rekonstruktion des rechten Schulterblatts](../../Lizenzen/Female.md) |
| --- | --- |
| ![Muskeln der Hohlhand und Blutgefäße](hand.jpg) | ![Einzeln geladenes Schulterblatt in hoher Auflösung](scapula.jpg) |

Die Adresszeile enthält die Referenz und die gewählte Struktur. Der Parameter `solo=1` öffnet die Einzelansicht. Die Koordinaten werden nie von einer Referenz auf eine andere übertragen. Die Verknüpfungen zu 20 Knochen vergleichen ausschließlich die Körperseite und die anatomische Bezeichnung. Ein Vergleich von Größe oder Form ist nur qualitativ möglich.

## Ladeverhalten und Prüfung

Der Körperatlas lädt das HTML-Dokument und die komprimierte Grundgeometrie mit insgesamt rund 17,13 MB. Die separate Offline-Datei enthält dieselbe Geometrie in Base64 und ist rund 22,54 MB groß. Zum Laden der Detailmodelle ist ein Webserver erforderlich. Die 3D-Ansicht im Detailatlas benötigt WebGL 2.

| Referenz | Teile | Dreiecke im Grundmodell | Komprimierte Geometrie | Erster Aufruf mit Viewer |
| --- | ---: | ---: | ---: | ---: |
| Knie | 48 | 465.730 | 2,43 MB | 3,65 MB |
| Bauchraum | 94 | 864.811 | 4,50 MB | 5,27 MB |
| Schulter | 96 | 199.324 | 1,13 MB | 2,46 MB |
| Hand | 190 | 509.700 | 2,82 MB | 4,10 MB |
| Becken | 41 | 184.364 | 0,89 MB | 1,53 MB |
| Skelett | 143 | 653.560 | 3,56 MB | 4,23 MB |

Die Messwerte in dezimalen MB stammen aus Chrome am lokalen HTTP-Server. Erfasst wurden die übertragenen Dateiinhalte einschließlich der geladenen Texturen oder Schichten. Die Messung erfasst weder Arbeitsspeicher noch Bildraten auf Mobilgeräten. Für jedes Schnittbild lädt der Viewer ein einzelnes PNG mit Grauwert und Kennung, beim Knie rund 153 bis 202 kB und beim Bauchraum rund 25 bis 39 kB. Der Viewer hält nur die aktive Schicht und maximal zwei Nachbarn im eigenen Bildspeicher. Die Browser-Zwischenspeicherung ist davon unabhängig.

`npm run check` prüft unter anderem die 612 Teile, 47 Texturdateien und 143 HD-Modelle. Der [Datentest](../../tests/studies.ts) liest alle 232 PNGs ein, kontrolliert ihre Prüfsummen und vergleicht die räumlichen Grenzen der Masken mit denen der Modelle. Für jede der 142 Strukturen der beiden Schnittserien prüft er die zugeordnete Schicht.

`npm run test:studies` prüft im [Browser](../../tests/studies-browser.mjs) unter anderem Klicks in beide Richtungen, das Laden benachbarter Schichten, schnelle Schichtwechsel, die Auswahl im CT-Skelett und Touchbedienung mit emulierten Bildschirmgrößen. Eine ärztliche Prüfung steht aus.
