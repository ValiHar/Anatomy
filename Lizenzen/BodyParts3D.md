# BodyParts3D

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- [Daten und Lizenzhinweise des Anbieters](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html#Sec3)
- [BodyParts3D 3.0, OBJ-Archiv mit 99 % Polygonreduktion](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_99.zip)
- [BodyParts3D 3.0, OBJ-Archiv mit 95 % Polygonreduktion](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_95.zip)
- [Teileliste und Modell-IDs](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/parts_list_e.txt)
- [BodyParts3D 4.0, Daten und Lizenzhinweise](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/README_e.html#Sec3)
- [BodyParts3D 4.0, OBJ-Archiv mit 99 % Polygonreduktion](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip)
- [Zuordnung der Modell-IDs zu den OBJ-Dateien in Version 4.0](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_element_parts.txt)
- [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

Die Modellgeometrie in `assets/geometry.gz`, die in `dist/index.html` eingebettete Kopie, die Detailgeometrie in `dist/detail/` und die Darstellungen in `docs/` beruhen auf diesen Datensätzen und den unten beschriebenen Ergänzungen. Die bearbeitete Geometrie ist ebenfalls unter CC BY 4.0 verfügbar.

Der [Katalog](../src/model/catalog.ts) führt die Quelldateien pro Struktur auf. Die [Einzelteile](../src/model/components.ts) sind den Quelldateien zugeordnet. Numerische IDs erhalten das Präfix FMA. Die Bezeichnungen mit BP und die Dateiendungen „nsn“ folgen dem Archiv.

## Bearbeitung

- 692 Teilmodelle aus Version 3.0 bilden das Grundmodell. Die Daten wurden in ein gemeinsames Koordinatensystem mit vertikaler Y-Achse gedreht. Bei den rechten Rippenknorpeln wurden einzelne abgetrennte Dreiecke auf der Gegenseite entfernt.
- 224 weitere Teilmodelle aus 288 OBJ-Dateien der Version 4.0 ergänzen die [Blutgefäße](../src/model/vessels.ts). Die [Dateiliste](../scripts/vessel-files.ts) enthält die genaue Zuordnung. Die Geometrie wurde anhand von Skelettmarken an die Körperproportionen von Version 3.0 angepasst. Die Dateien FJ2186 und FJ2199 liegen zwischen Zehen und Venenbogen des Fußrückens. Wegen einer abweichenden Zuordnung zum Handbereich im Archiv stehen bei diesen beiden Teilmodellen die Dateikennungen anstelle einer FMA-Nummer.
- Die 129 Teilmodelle mit N-Kennung und acht mit V-Kennung sind eigene [schematische Verläufe](../scripts/paths.ts) für das [Nervensystem](../src/model/nerves.ts) und ergänzende Kopf- und Halsgefäße. Sie orientieren sich an den anatomischen Bezugspunkten des Grundmodells.
- Die Geometrie wurde für 335 Strukturen und Gruppen in zwei Auflösungen aufbereitet. 127 Gruppen lassen sich in Einzelteile zerlegen. Farben, Verschattung, Beschriftungen, Explosionsansichten und Atembewegung wurden für den Viewer ergänzt.

Die [Zuordnungen und Prüfsummen](../docs/accuracy/sources.json) dokumentieren die verwendeten Archivstände. Die Linea alba und das Zungenbein stammen aus Version 3.0. Die drei Lebervenen und die untere Gekrösevene stammen aus dem IS-A-Baum der Version 4.0. Aus der rechten Wadenbeinvene wurde FJ2190 ausgeschlossen, da seine Koordinaten im linken Oberschenkel liegen. Diese Geometrie wurde keiner neuen Struktur zugewiesen. Das [PART-OF-Verzeichnis](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/partof_element_parts.txt) diente der Gegenprüfung. Es wurden keine zusätzlichen PART-OF-Komposite in das Modell aufgenommen. Die Benennungen von FMA72701 und FMA72702 sind bis zur fachlichen Klärung verallgemeinert. Die ursprünglichen IDs bleiben erhalten.
