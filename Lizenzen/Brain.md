# Gehirn und Augenhöhlen im MRT

Die Ansicht ist eine Bearbeitung des [SPL/NAC Brain Atlas](https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html). Es gelten die [Bedingungen der 3D Slicer License, Teil B](../scripts/scans/SPL-LICENSE.txt). Eine unveränderte Kopie der Bedingungen liegt den Daten als [LICENSE.txt](../dist/studies/brain/LICENSE.txt) bei.

Michael Halle, Florin Talos, Marianna Jakab, Nikos Makris, Dominic Meier, Laurence Wald, Bruce Fischl und Ron Kikinis entwickelten den Atlas am Brigham and Women’s Hospital und am Massachusetts General Hospital. Die Projektseite und die Begleitdatei zum Archiv nennen unter anderem das Surgical Planning Laboratory, das Psychiatry Neuroimaging Laboratory, das Center for Morphometric Analysis und das Athinoula A. Martinos Center for Biomedical Imaging. Das Projekt erhielt unter anderem Unterstützung der National Institutes of Health über P41 RR013218, P41 EB015902 und R01 MH050740.

## Umfang und Grenzen

Die Grundlage ist die Kopfaufnahme eines einzelnen erwachsenen Probanden an einem 3-Tesla-Gerät. Die Urheber nutzten FreeSurfer und bearbeiteten zahlreiche Gebiete manuell. Die Ansicht zeigt 181 axiale Schichten der T1-gewichteten Aufnahme und 250 einzeln auswählbare Gebiete. Davon gehören 14 zu den Augenhöhlen. Die Quelle unterteilt manche anatomischen Strukturen in mehrere Gebiete. Die Kleinhirnläppchen tragen zusätzlich die Kürzel der Ausgangstabelle, damit die Zuordnung auch bei feinen Unterteilungen nachvollziehbar bleibt.

Die Lernansicht umfasst eine Auswahl der segmentierten Kopfstrukturen. Ein fehlender Farbüberzug bedeutet lediglich, dass an dieser Stelle keine der ausgewählten Markierungen vorliegt. Die Schichten zeigen auch umliegendes Gewebe. Die Farben unterscheiden Regionen. Auflösung, Segmentierung und Oberflächenglättung begrenzen die Genauigkeit, besonders bei sehr kleinen Kernen und dünnen Bahnen. Die Darstellung dient der Lehre und ist für klinische Entscheidungen ungeeignet.

## Daten und Verarbeitung

`node scripts/scans/brain.ts` lädt das [Quellarchiv brain-2017-01.zip](https://www.openanatomy.org/atlases/nac/brain-2017-01.zip) und prüft die SHA-256-Summe `0db330e943c048ffb36aab5c914f699267886af62bac7eb4485267b96c56d234`. Die benötigten Dateien liegen unter `brain-2017-01/`.

| Datei | Verwendung |
| --- | --- |
| `volumes/imaging/A1_grayT1-1mm_resample.nrrd` | MRT-Intensitäten in der vom Atlas bereitgestellten 1-mm-Auflösung |
| `volumes/labels/hncma-atlas.nrrd` | Räumliche Zuordnung der Gebiete für Schnittbilder und 3D-Oberflächen |
| `colortables/hncma-atlas-lut.ctbl` | Numerische Kennungen und englische Bezeichnungen |

Beide Volumen haben einen isotropen Voxelabstand von 1 mm. Die Mittelpunkte der MRT-Voxel liegen auf allen drei Quellachsen einen halben Millimeter versetzt zu den Mittelpunkten der Segmentierung. Das Skript interpoliert die MRT-Intensität trilinear an den Zentren der Segmentierung und bildet den Bereich von 0 bis 720 auf 256 Graustufen ab. Die numerischen Gebietskennungen bleiben diskret. Die PNG-Dateien speichern im roten Kanal die Intensität und im grünen die lokale Gebietskennung. `label` und `sourceName` in `index.json` dokumentieren die Zuordnung zur Quelle.

Abgetrennte Gruppen mit weniger als vier gleich markierten Voxeln entfallen in beiden Darstellungen. Dabei werden auch Nachbarn über Kanten und Ecken berücksichtigt. Das betrifft 77 von 1.317.665 ausgewählten Voxeln, darunter einzelne Markierungen des Sehstrangs auf der Gegenseite. Die übrigen 1.317.588 markierten Voxel liegen vollständig im gezeigten Bereich.

Das Skript erzeugt die Oberflächen mit Marching Cubes unmittelbar aus diesen Markierungen. Es glättet und vereinfacht sie, rundet auf ein Raster von 1/32 mm und verwirft kollabierte Dreiecke. Es kontrolliert die Seitenzuordnung, die räumlichen Grenzen, das Volumen und für jeden gespeicherten Eckpunkt die Zugehörigkeit zur passenden Maske in einer Umgebung von 3 × 3 × 3 Voxeln. Die positiven Modellachsen zeigen zur anatomisch linken Seite, nach oben und nach vorn. Der erste Bildpunkt liegt bei (−128, −95, 128) mm. Die Schichten laufen in Schritten von 1 mm nach oben. Der Atlas zeigt die Region unabhängig vom Ganzkörpermodell.
