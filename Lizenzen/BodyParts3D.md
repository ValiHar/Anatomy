# BodyParts3D

BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.

- [Daten und Lizenzhinweise des Anbieters](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/README_e.html#Sec3)
- [BodyParts3D 3.0, OBJ-Archiv mit 99 % Polygonreduktion](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_99.zip)
- [BodyParts3D 3.0, OBJ-Archiv mit 95 % Polygonreduktion](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/BodyParts3D_3.0_obj_95.zip)
- [Teileliste und Modell-IDs](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/parts_list_e.txt)
- [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/)

Die Modellgeometrie in `assets/geometry.gz`, die in `dist/index.html` eingebettete Kopie, die Detailgeometrie in `dist/detail/` und die Darstellungen in `docs/` beruhen auf diesem Datensatz. Die bearbeitete Geometrie ist ebenfalls unter CC BY 4.0 verfügbar.

Der [Katalog](../src/model/catalog.ts) führt die Quelldateien pro Struktur auf. Die [Einzelteile](../src/model/components.ts) sind den Quelldateien zugeordnet. Numerische IDs erhalten das Präfix FMA. Die Bezeichnungen mit BP und die Dateiendungen „nsn“ folgen dem Archiv.

Für diesen Atlas wurden 690 Teilmodelle ausgewählt, in ein gemeinsames Koordinatensystem mit vertikaler Y-Achse gedreht, vereinfacht und in zwei Auflösungen für 150 Strukturen und Gruppen aufbereitet. Die 81 Gruppen aus mehreren Quelldateien lassen sich in die ursprünglichen Teilmodelle zerlegen. Bei den rechten Rippenknorpeln wurden einzelne abgetrennte Dreiecke auf der Gegenseite entfernt. Farben, Verschattung, Beschriftungen, Explosionsansichten und Atembewegung wurden für den Viewer ergänzt.
