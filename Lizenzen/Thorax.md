# Brustkorb · CT und 3D-Modell

Die Dateien in `dist/studies/thorax/` sind eine **bearbeitete Fassung des [Mauritanian Anatomy Laboratory Thoracic Atlas](https://www.openanatomy.org/atlas-pages/atlas-mauritania-thorax.html)** von Haythem Guermazi, Ahmedou Moulaye IDRISS und Tfeil Yahya, veröffentlicht im Januar 2021. Beteiligt waren das Anatomielabor der medizinischen Fakultät der Universität Nouakchott Al Aasriya und das National Cardiovascular Centre in Nouakchott, Mauretanien. Weitere Mitwirkende waren Khaled Boye und das Projekt MACBiolDi der Universität Las Palmas de Gran Canaria. Die Projektseite nennt die NIH-Förderungen P41 RR013218 (NCRR), P41 EB015902 (NIBIB) und einen Google Faculty Research Award.

Für die Daten gilt [Teil B der 3D Slicer License](https://www.openanatomy.org/atlas-pages/slicer-license.html#PART-B). Der vollständige [Lizenztext mit vorgeschriebenem Vorspann](../scripts/scans/SPL-LICENSE.txt) liegt auch der [veröffentlichten Studie](../dist/studies/thorax/LICENSE.txt) bei. Die Darstellung dient der Lehre. Sie ist für klinische Anwendungen ungeeignet.

## Daten und Bearbeitung

`node scripts/scans/thorax.ts` lädt mit `curl` die Dateien des [Open Anatomy Browsers](https://www.openanatomy.org/atlases/macbioidi/mauritania/thorax-2020-11-15/viewer/). Das [Quellverzeichnis](https://www.openanatomy.org/atlases/macbioidi/mauritania/thorax-2020-11-15/atlasStructure.json) ordnet jeder Kennung eine VTK-Datei zu. Das Skript und das [Studienverzeichnis](../dist/studies/thorax/index.json) enthalten die SHA-256-Prüfsummen für das Quellverzeichnis, das CT-Volumen, die Segmentierung und die 34 Oberflächen. Für die gemeinsame Prüfsumme der Oberflächen gehen in der Reihenfolge der Kennungen jeweils Dateipfad, Nullbyte, dezimale Dateigröße, Nullbyte und Dateiinhalt ein.

- Die CT eines erwachsenen Mannes ist eine eigenständige Referenz. Die 232 axialen Schichten aus `Data/CT-256.nrrd` verlaufen vom Bauch zum Hals im Abstand von 1,6 mm. Jeder der 256 × 256 Bildpunkte misst 1,288 × 1,288 mm. Die rechte Körperseite erscheint links im Bild, die Vorderseite oben. Ein festes Anzeigefenster bildet die Quellwerte −1024 bis 576 auf 256 Graustufen im Rotkanal der PNG-Dateien ab.
- Die 3D-Oberflächen stammen aus derselben Studie. Das Skript überführt die Koordinaten in die Achsen links, kopfwärts und vorn. Es rundet sie auf 1/32 mm, verbindet deckungsgleiche Punkte und entfernt Dreiecke ohne Fläche. Weitere Vereinfachungen der Geometrie erfolgen nicht.
- Bezeichnungen auf Deutsch und Latein, Farben, Gruppen und Ansichten wurden für diesen Atlas ergänzt. Herz, Wirbel und Rippen sind jeweils als eine Struktur auswählbar. An den Rändern der Aufnahme sind einzelne Strukturen angeschnitten.

## Wie die Markierungen entstehen

Die zusammengeführte Segmentierung `Data/Segmentation-flattened.seg.nrrd` enthält einzelne Zuordnungen weit außerhalb der jeweiligen Oberfläche. So liegen einige als Wirbel markierte Punkte rund 97 mm vor der Wirbelsäule. Teile der Lungengefäße fehlen in der zusammengeführten Maske. Deshalb leitet das Skript die farbigen Markierungen im Grünkanal aus den 34 räumlich zugehörigen Oberflächen ab.

Für jeden Voxelmittelpunkt prüft das Skript entlang dreier Achsen, ob der Punkt innerhalb der Oberfläche liegt. Mindestens zwei Richtungen müssen übereinstimmen. Bei offenen Kanten verwirft es Strahlen mit ungerader Zahl von Schnittpunkten. Wo sich Oberflächen überlagern, kann jeder Bildpunkt nur eine Kennung tragen. Feine Gefäße und Bronchien haben Vorrang vor den umgebenden Lungenlappen.

Einzelne Äste sind dünner als ein Bildpunkt. Fehlt im Bereich von 3 × 3 × 3 Voxeln eine Markierung des jeweiligen Astes, berücksichtigt das Skript auch tatsächlich im Voxel liegende Oberflächenpunkte der Lungenarterien, Lungenvenen und Segmentbronchien. Das betrifft 605 Bildpunkte. Dadurch können sehr feine Äste breiter erscheinen oder im Verlauf unterbrochen sein.

Vor der Auflösung von Überlagerungen vergleicht das Skript für jede Struktur das markierte Volumen mit dem Volumen des Netzes. Es prüft außerdem die räumliche Übereinstimmung mit der separat eingelesenen Quellsegmentierung. Der Abgleich dient der technischen Kontrolle von Zuordnung und Orientierung. Er gibt keine klinische Genauigkeit an.
