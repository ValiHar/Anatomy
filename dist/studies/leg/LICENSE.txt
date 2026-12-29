# Rechtes Bein · Hüfte, Knie und Fuß

Das Modell in `dist/studies/leg/` ist eine Bearbeitung des **Open 3D Anatomical Model for Education** von [AnatomyTOOL](https://anatomytool.org/open3dmodel-create). Für das Ausgangsmodell und die hier veröffentlichten Bearbeitungen gilt [Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).

Die Projektleitung lag bei Paul (O. P.) Gobée, Leiden University Medical Center. Emily Lowes arbeitete am ersten Modell der unteren Extremität, Eungyeol Lee an den Körpermodellen und Daniël Jansma an den Webmodellen. An der anatomischen Bearbeitung der unteren Extremität wirkten Jan Kooloos, Evie Vereecke und Koos-Jaap van Zwieten mit. Frederick Michels beriet das Team zur Anatomie von Fuß und Sprunggelenk. Die [vollständige Liste der Beteiligten](https://anatomytool.org/open3dmodel-credit) enthält alle weiteren Mitwirkenden. Das Projekt baut auf Z-Anatomy und BodyParts3D (© The Database Center for Life Science) auf. Einzelheiten zur Modellgeschichte enthält die [Projektbeschreibung](https://anatomytool.org/open3dmodel-about).

## Ausgangsdaten und Bearbeitung

`node scripts/joints.mjs` lädt das [Archiv Lower limb](https://caskanatomy.info/open3dmodelfiles/lower-limb/lower-limb-glb.zip) mit der SHA-256-Prüfsumme `d989a6f076054ada639f597a0d21764e7e7b165a008f73493b5c803af826d7f0`. Das Skript verarbeitet die eingebetteten Netze und JPEG-Texturen aus `lower-limb.glb`. Die Auswahl und die Zuordnung der Strukturen sind in `scripts/leg-parts.mjs` hinterlegt. Im veröffentlichten Verzeichnis dokumentieren `sourceNode` und `sourceName` in `index.json` die Knoten und Bezeichnungen des Ausgangsmodells.

Die Auswahl umfasst 391 von 472 Quellnetzen und 17 vorbereitete Ansichten. 181 Oberflächen verwenden zusammen 53 unveränderte JPEG-Dateien. Alle Netze werden gemeinsam zentriert. Die Positionen sind in Schritten von 1/32 mm gespeichert, Normalen und Texturkoordinaten quantisiert. Die Bearbeitung ergänzt deutsche und lateinische Bezeichnungen, Gewebegruppen und Farben. Die Knie- und Sprunggelenkansichten blenden die langen Knochen aus, damit der Gelenkbereich den Bildausschnitt ausfüllt. Die räumliche Anordnung der übrigen Strukturen bleibt erhalten.

## Grenzen

Die Darstellung zeigt ein rechtes Bein. Teile der Wirbelsäule und des Beckens dienen der Orientierung. Manche Netze enthalten mehrere Strukturen, etwa Quadrizepssehne und Kniescheibenband. Markierungsflächen des Ausgangsmodells wurden ausgelassen. Dazu gehören die schematischen Überlagerungen für das Innenband des Knies und einzelne Hüftbänder. Ebenfalls ausgelassen sind unklare Zuordnungen wie Knoten 7 mit einer widersprüchlichen Gefäßbezeichnung und Knoten 186 mit zwei Bezeichnungen für unterschiedliche Bandanteile.

Das Modell ist räumlich unabhängig vom Ganzkörpermodell, der MRT des linken Knies und den übrigen Referenzen. Die Darstellung dient der Lehre. Eine klinische Validierung steht aus.
