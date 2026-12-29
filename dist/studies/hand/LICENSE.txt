# Detailmodelle von Schulter, Arm und Hand der rechten Seite

Die Modelle, Beschriftungen, Ansichten und Texturen in `dist/studies/shoulder/` und `dist/studies/hand/` sind Bearbeitungen des **Open 3D Anatomical Model for Education** von AnatomyTOOL. Für die Ausgangsmodelle und die hier veröffentlichten Bearbeitungen gilt [Creative Commons Namensnennung – Weitergabe unter gleichen Bedingungen 4.0 International (CC BY-SA 4.0)](https://creativecommons.org/licenses/by-sa/4.0/).

Die Projektleitung lag bei Paul (O. P.) Gobée, Leiden University Medical Center. Eungyeol Lee erstellte die Körpermodelle und Daniël Jansma die Webmodelle. An der anatomischen Bearbeitung der oberen Extremität wirkten Denise Arnold, Jan Kooloos und Marco DeRuiter mit. Die [vollständige Liste der Beteiligten](https://anatomytool.org/open3dmodel-credit) enthält alle weiteren Mitwirkenden. Das Projekt baut auf Z-Anatomy und BodyParts3D (© The Database Center for Life Science) auf. Einzelheiten zur Modellgeschichte enthält die [Projektbeschreibung](https://anatomytool.org/open3dmodel-about).

## Ausgangsdaten

Die [Downloadseite von AnatomyTOOL](https://anatomytool.org/open3dmodel-create) bietet beide Modelle an. Wir verwenden die eingebetteten 3D-Daten und JPEG-Texturen aus den folgenden GLB-Dateien. Die Prüfsummen beziehen sich auf die ZIP-Archive.

- [Upper limb](https://caskanatomy.info/open3dmodelfiles/upper-limb/upper-limb-glb.zip), SHA-256 `6e42dce574f044fc7f2c4a608be213f6349d538d31d190db343f314ec7ca5368`
- [Hand](https://caskanatomy.info/open3dmodelfiles/hand/hand-glb.zip), SHA-256 `eec4529c90f440a8f0ce00459601a75348f5e819e39df292934822623ff7e6ca`

## Bearbeitung für den Anatomieatlas

`node scripts/joints.mjs` wählt die in `scripts/joints-parts.mjs` aufgeführten Oberflächen aus. Die Netze werden gemeinsam je Region zentriert und in Millimetern mit einer Schrittweite von 1/32 mm gespeichert. Texturkoordinaten und Normalen werden quantisiert. Die JPEG-Dateien bleiben unverändert. Das Atlasprojekt ergänzt deutsche und lateinische Bezeichnungen, Gewebegruppen, Farben und Ansichten. `sourceNode` und `sourceName` in `index.json` verweisen auf die Knoten und Namen der jeweiligen GLB-Datei. Einzelne Netze enthalten mehrere Strukturen. Die Auswahl lässt schematische Überlagerungen und unklare Zuordnungen wie Handknoten 222 mit einer Fußbezeichnung aus.

Schulter, Ellenbogen und Unterarm stammen aus derselben Datei „Upper limb“. Die Erweiterung um Ellenbogen und Unterarm behält das Koordinatensystem der Schulter bei. Die langen Unterarmmuskeln enthalten teilweise Sehnen bis zu den Fingern. Die Hand selbst ist ein eigenes Detailmodell. Der Arm enthält keine zusätzlichen Handknochen. Die Knoten 6 und 7 des Armmodells enthalten dieselbe Arterie mit identischen Netzdaten. Nur Knoten 7 ist enthalten. Die schematischen Markierungen der Ring- und Seitenbänder am Ellenbogen (Knoten 148–150) bleiben ausgeblendet.

Beide Regionen sind eigenständige Lehrmodelle. Es wurde keine räumliche Registrierung mit dem Ganzkörpermodell vorgenommen. Am Rand der Hand sind Unterarmstrukturen angeschnitten. Die Beschriftungen und die bearbeiteten Darstellungen wurden nicht klinisch validiert.
