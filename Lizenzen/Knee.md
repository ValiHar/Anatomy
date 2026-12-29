# Knie · MRT und 3D-Modell

Die Dateien in `dist/studies/knee/` sind eine **bearbeitete Fassung des [SPL Knee Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-knee.html)** von Jen Richolt, Marianna Jakab und Ron Kikinis. Das Surgical Planning Laboratory gehört zum Department of Radiology des Brigham and Women’s Hospital der Harvard Medical School in Boston. Das Projekt wurde durch die NIH-Förderungen P41 RR013218 (NCRR) und P41 EB015902 (NIBIB) sowie einen Google Faculty Research Award unterstützt.

Für die Daten gilt [Teil B der 3D Slicer License](https://www.openanatomy.org/atlas-pages/slicer-license.html#PART-B). Der vollständige [Lizenztext mit vorgeschriebenem Vorspann](../scripts/scans/SPL-LICENSE.txt) liegt auch der [veröffentlichten Studie](../dist/studies/knee/LICENSE.txt) bei. Die Darstellung dient der Lehre. Sie ist für klinische Anwendungen ungeeignet.

## Ausgangsdaten und Bearbeitung

`node scripts/scans/knee.ts` lädt das [Archiv des Open Anatomy Project](https://www.openanatomy.org/atlases/nac/knee-2016-09.zip) und prüft dessen SHA-256-Wert `2f61002f42843910eada3877adf4229ef845bf87cc1e422b719c930dfadc5f6a`. Die Konvertierung nutzt die Projektabhängigkeiten, `curl` und `unzip`.

- Die 119 axialen Schichten verlaufen von unten nach oben im Abstand von 1 mm. Die Schichtebenen der Segmentierung liegen jeweils mittig zwischen zwei der 120 MRT-Schichten aus `I.nrrd`. Für jede Ebene mittelt das Skript die beiden benachbarten MRT-Bilder und übernimmt die Fensterung der Slicer-Szene. Die Bildpunkte messen 0,27344 × 0,27344 mm.
- Das Skript ordnet die Masken aus `seg.nrrd` anhand von Ursprung, Achsen und Pixelabstand dem MRT-Bild zu. Es übernimmt die Kennung des jeweils nächsten Maskenpunkts. Kennung 3 hat weder einen Eintrag in `knee.ctbl` noch ein 3D-Modell und bleibt unmarkiert. Jede PNG-Datei speichert den Grauwert im Rotkanal und die Kennung im Grünkanal.
- Alle 48 benannten Oberflächen stammen aus den VTK-Dateien des Archivs. Der Konverter verbindet deckungsgleiche Punkte, vereinfacht die Netze mit meshoptimizer und speichert die Positionen in Schritten von 1/32 mm. Die Achsen des Betrachters zeigen nach links, zum Kopf und nach vorn. Die Seitenzuordnung ergibt sich aus der Bildorientierung und der Lage des Wadenbeins.
- Die deutschen und lateinischen Bezeichnungen, Gewebegruppen und Farben wurden für diesen Atlas ergänzt. Das [Verzeichnis der Strukturen](../dist/studies/knee/index.json) enthält für jede Struktur die Quelldatei und den nullbasierten Index der Schicht mit der größten markierten Fläche.

Die Konvertierung prüft für jeden gespeicherten Oberflächenpunkt, ob die zugehörige Kennung in einer Umgebung von 7 × 7 Bildpunkten über drei Schichten vorkommt. An den Rändern des Aufnahmebereichs sind Strukturen angeschnitten. Die Studie bleibt räumlich vom Ganzkörpermodell und den übrigen Referenzen getrennt.
