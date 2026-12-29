# Weibliches Becken und Skelett

Die beiden Detailansichten beruhen auf unabhängigen Bearbeitungen des [Visible Human Project](https://www.nlm.nih.gov/research/visible/visible_human.html) der US-amerikanischen National Library of Medicine. Für die verwendeten 3D-Modelle und die hier veröffentlichten Bearbeitungen gilt [Creative Commons Namensnennung 4.0 International (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/). Die Ansichten behalten jeweils die Lage der Strukturen innerhalb ihrer Quelle. Es gibt keine räumliche Registrierung zwischen beiden Ansichten oder mit dem Ganzkörpermodell.

## Becken

Kristen Browne und Heidi Schlehlein veröffentlichten die sieben verwendeten Referenzmodelle 2024 über HuBMAP. Sie gehören zur [HuBMAP CCF 3D Reference Object Library](https://humanatlas.io/3d-reference-library) von Kristen Browne, Heidi Schlehlein, Bruce W. Herr II, Ellen Quardokus, Andreas Bueckle und Katy Börner.

| Referenzmodell | Verwendeter Datenstand | DOI |
| --- | --- | --- |
| Eileiter links | v1.2 | [HBM529.KBQT.896](https://doi.org/10.48539/HBM529.KBQT.896) |
| Eileiter rechts | v1.2 | [HBM952.XJJV.857](https://doi.org/10.48539/HBM952.XJJV.857) |
| Eierstock links | v1.3 | [HBM695.KCXS.294](https://doi.org/10.48539/HBM695.KCXS.294) |
| Eierstock rechts | v1.3 | [HBM277.TVMB.676](https://doi.org/10.48539/HBM277.TVMB.676) |
| Becken | v1.3 | [HBM853.VCFM.778](https://doi.org/10.48539/HBM853.VCFM.778) |
| Harnblase | v1.2 | [HBM595.LMKX.573](https://doi.org/10.48539/HBM595.LMKX.573) |
| Gebärmutter | v1.2 | [HBM627.VTKD.892](https://doi.org/10.48539/HBM627.VTKD.892) |

Die Versionsangaben folgen den Verzeichnissen der heruntergeladenen GLB-Dateien. Der Zitiervorschlag für die Gebärmutter in den Metadaten von v1.2 nennt abweichend v1.1.

Die 41 auswählbaren Oberflächen bilden einen Ausschnitt der Beckenanatomie. Die Geometrien für die vordere und hintere Gebärmutterwand überschneiden sich mit der gewählten Gliederung nach Gebärmutterabschnitten und bleiben ausgeblendet. Die Netze `VH_F_cornua` und `VH_F_abdominal_ostium_of_uterine_tube` enthalten jeweils zwei räumlich getrennte Teile. Sie wurden entlang der vorhandenen Trennung in eine linke und eine rechte Seite aufgeteilt.

Die Bezeichnung des zweiten Netzes ist uneindeutig. Die [Bauchhöhlenöffnung des Eileiters](https://itc-old.semmelweis.hu/moodle/mod/page/view.php?forceview=1&id=8137) liegt am Eileitertrichter. Hier schließt die Fläche direkt an den Gebärmutterkörper und den Gebärmuttergrund an. Die Beschriftung „Übergang zur Gebärmutter“ beschreibt daher die Lage im Modell. Die originalen Netze der Eileiter und der Gebärmutter bleiben getrennt. Ihre Ränder liegen eng beieinander und können in starker Vergrößerung kleine Spalten zeigen.

## Skelett

Seyed Hamidreza Alavi und Malte Asseln veröffentlichten 2026 die [Visible Human Full-Skeleton 3D Bone Models](https://huggingface.co/datasets/BoneHub/visible-human-3d-models) bei BoneHub, [DOI 10.57967/hf/10464](https://doi.org/10.57967/hf/10464). Verwendet wurden 143 STL-Dateien aus `CT/Mesh/02_Female`, [Revision 9cdfccf](https://huggingface.co/datasets/BoneHub/visible-human-3d-models/tree/9cdfccfc74a42ea657c2adf055513e6371239f49/visible_human_3d_models/CT/Mesh/02_Female).

Die zugrunde liegenden ausgerichteten CT-Daten stammen von der University of Denver. T. E. Andreassen, D. R. Hume, L. D. Hamilton et al. beschrieben sie in [Three Dimensional Lower Extremity Musculoskeletal Geometry of the Visible Human Female and Male](https://doi.org/10.1038/s41597-022-01905-2), Scientific Data 10, 34 (2023).

Die Aufnahme zeigt eine einzelne Person mit sechs Lendenwirbeln. Die Ellenbogen sind im CT nur teilweise erfasst. Die Finger- und Zehenglieder sind pro Finger beziehungsweise Zehe gruppiert. Schädel und Oberkiefer bilden eine Einheit, ebenso Kreuz- und Steißbein. Die Zahl der Netze entspricht daher der Zahl auswählbarer Gruppen. Die Aufnahmehaltung bleibt erhalten.

## Verarbeitung

`node scripts/female.ts` prüft die in `scripts/female.json` hinterlegten SHA-256-Prüfsummen. Das Skript rechnet die HRA-Koordinaten von Metern in Millimeter um. Die Skelettdaten erhalten eine gemeinsame Achsentransformation aus dem LPS-Koordinatensystem und eine gemeinsame Verschiebung. In beiden Ansichten zeigen die positiven Achsen zur anatomisch linken Seite, nach oben und nach vorn.

Das Projekt ergänzt deutsche und lateinische Bezeichnungen, Farben und Ansichten, fasst identische Scheitelpunkte zusammen, vereinfacht Oberflächen und speichert die Koordinaten auf einem Raster von 1/32 mm. Dreiecke ohne Fläche nach der Rundung entfallen. Die Rasterweite beschreibt das Speicherformat. Die anatomische Genauigkeit hängt von der jeweiligen Datengrundlage und Bearbeitung ab. Für das Skelett gibt es zusätzlich höher aufgelöste Einzelnetze. Die Modelle dienen der Anschauung und sind nicht klinisch validiert.
