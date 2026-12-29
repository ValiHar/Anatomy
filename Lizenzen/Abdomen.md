# Bauchraum · CT und 3D-Modell

Die Dateien in `dist/studies/abdomen/` sind eine **bearbeitete Fassung des [SPL Abdominal Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-abdomen.html)** von Florin Talos, Marianna Jakab und Ron Kikinis. Die Autoren gehören zum Surgical Planning Laboratory, Department of Radiology, Brigham and Women’s Hospital, Harvard Medical School, Boston. Das Projekt wurde durch die NIH-Förderungen P41 RR013218 (NCRR) und P41 EB015902 (NIBIB) sowie einen Google Faculty Research Award unterstützt.

Für die Daten gilt [Teil B der 3D Slicer License](https://www.openanatomy.org/atlas-pages/slicer-license.html#PART-B). Der vollständige [Lizenztext mit vorgeschriebenem Vorspann](../scripts/scans/SPL-LICENSE.txt) liegt auch der [veröffentlichten Studie](../dist/studies/abdomen/LICENSE.txt) bei. Die Darstellung dient der Lehre. Sie ist für klinische Anwendungen ungeeignet.

## Ausgangsdaten und Bearbeitung

`node scripts/scans/abdomen.ts` lädt das [Archiv des Open Anatomy Project](https://www.openanatomy.org/atlases/nac/abdomen-2016-09.zip) und prüft dessen SHA-256-Wert `1cf85dbc820767b7c3095790ff38ae150a085af713061a2f0e950e355e4dc7c8`. Die Konvertierung nutzt die Projektabhängigkeiten, `curl` und `unzip`.

- Die 113 axialen CT-Schichten verlaufen von oben nach unten im Abstand von 1,5 mm. Jeder Bildpunkt misst 0,9375 × 0,9375 mm. Die rechte Körperseite erscheint links im Bild, die Bauchseite oben.
- CT und Segmentierung in `I.nrrd` und `seg.nrrd` haben dasselbe räumliche Raster. Das Skript kehrt die Zeilenfolge beider Volumen um. Jede PNG-Datei speichert den Grauwert im Rotkanal und die Kennung der Struktur im Grünkanal. Das feste Anzeigefenster bildet die Quellwerte 816 bis 1296 auf 256 Graustufen ab. Aus den Anzeigewerten lassen sich keine verlässlichen Hounsfield-Einheiten ablesen.
- Das Skript übernimmt alle 94 benannten Oberflächen der VTK-Dateien. Es verbindet deckungsgleiche Punkte, vereinfacht die Netze mit meshoptimizer und speichert Positionen in Schritten von 1/32 mm. Die Rundung lässt einzelne winzige Fragmente zu Punkten oder Linien zusammenfallen. Das Skript entfernt diese flächenlosen Dreiecke. Die Achsen des Betrachters zeigen nach links, zum Kopf und nach vorn.
- Die deutschen und lateinischen Bezeichnungen, Gruppen, Farben und sieben Ansichten wurden für diesen Atlas ergänzt. Das [Verzeichnis der Strukturen](../dist/studies/abdomen/index.json) ordnet jeder Kennung (`id`) die Originalnummer (`label`), die VTK-Datei (`source`) und den nullbasierten Index der Schicht mit der größten markierten Fläche (`slice`) zu.

Die Segmentierung fasst Magen und Zwölffingerdarm, Grimmdarm und Krummdarm sowie Pfortader und obere Gekrösevene jeweils zusammen. 29 Volumenpunkte mit der Nummer 699 bleiben ohne Markierung, da im Archiv der zugehörige Name und die Oberfläche fehlen. An den Rändern des Aufnahmebereichs sind Strukturen angeschnitten.

Für jede Oberfläche prüft das Skript die Ausrichtung der Dreiecke anhand des vorzeichenbehafteten Volumens und vergleicht das Volumen mit dem der Segmentierung. Über 99,5 % der gespeicherten Oberflächenpunkte jeder Struktur müssen innerhalb einer Umgebung von 3 × 3 Bildpunkten über drei Schichten auf ihre Kennung treffen. Die Studie bleibt räumlich vom Ganzkörpermodell und den übrigen Referenzen getrennt.
