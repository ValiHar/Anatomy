# Anatomie · Interaktiver 3D-Atlas

[Modell öffnen](https://valihar.github.io/Anatomy/) · [Skelett](https://valihar.github.io/Anatomy/#skelett) · [Muskeln](https://valihar.github.io/Anatomy/#muskeln) · [Organe](https://valihar.github.io/Anatomy/#organe) · [Atmung](https://valihar.github.io/Anatomy/#atmung)

Der Atlas zeigt den menschlichen Körper in einer interaktiven Explosionsansicht. Die rechte Körperhälfte zeigt ausgewählte Muskeln, die linke macht Knochen sichtbar. Durch den teilweise geöffneten Brustkorb siehst du Herz und Lunge. Rechts und links bezeichnen immer die Seiten des dargestellten Menschen.

[![Übersicht des menschlichen Körpers mit deutschen und lateinischen Beschriftungen](docs/anatomie.jpg)](https://valihar.github.io/Anatomy/)

## Drei Wege ins Modell

- Ziehe in der [Übersicht](https://valihar.github.io/Anatomy/) den **Explosionsgrad** nach rechts. Muskeln und Organe rücken zu beiden Seiten des Skeletts auseinander. Unter **Muskeln** bleibt das Skelett im Zentrum, während sich die einzelnen Muskelgruppen lösen.
- Öffne [Organe](https://valihar.github.io/Anatomy/#organe) und trenne die Strukturen vollständig. Zwischen den Lungenflügeln erkennst du Bronchien und Lungengefäße. Wähle das [Herz](https://valihar.github.io/Anatomy/#herz) einzeln aus, um die Herzkranzgefäße von allen Seiten zu betrachten.
- In der Ansicht [Atmung](https://valihar.github.io/Anatomy/#atmung) steuert der Regler einen Atemzug. Bei 50 % ist die Einatmung abgeschlossen. Bei 100 % ist die Ausgangslage wieder erreicht. Mit **Abspielen** wiederholst du den Zyklus.

[![Organe in der vollständig geöffneten Explosionsansicht](docs/organe.jpg)](https://valihar.github.io/Anatomy/#organe)

## Bedienung

| Aktion | Bedienung |
| --- | --- |
| Drehen und verschieben | Ziehen oder Pfeiltasten zum Drehen, Umschalttaste und Ziehen zum Verschieben |
| Zoomen | Mausrad, zwei Finger oder Plus und Minus |
| Blickwinkel | Würfelsymbol oder Tasten 1 bis 7 für vorn, schräg, hinten, rechts, links, oben und unten |
| Struktur auswählen | Auf das Modell oder eine Beschriftung klicken. Auch eine verdeckte Auswahl erscheint im Vordergrund. |
| Suchen | **/** oder **Strukturen** öffnen. Beispielsweise `Femur links`, `Zwerchfell` oder `FMA 7274` eingeben und die Eingabetaste drücken. |
| Anatomische Region | Unter **Strukturen** neben einer Gruppe auf **Ansehen** klicken, etwa für [Arm und Hand](https://valihar.github.io/Anatomy/#arm) oder [Nieren und Harnwege](https://valihar.github.io/Anatomy/#harnwege). |
| Teile vergleichen | **Ausblenden** entfernt eine Struktur aus der aktuellen Ansicht. Über **Einblenden** erscheinen die ausgeblendeten Teile wieder. |
| Navigation | **Esc** schließt eine Ebene. **R** setzt alle Ansichten zurück. Kamera, Beschriftungen, ausgeblendete Teile und Reglerstand bleiben beim Ansichtswechsel erhalten. |
| Offline nutzen | Über das Downloadsymbol die einzelne HTML-Datei speichern. Nur externe Quellen benötigen Internet. |

## Modell und Grenzen

Die 17 Ansichten umfassen 138 auswählbare Strukturen oder Gruppen aus 552 Teilmodellen eines Erwachsenen. Der Atlas zeigt eine Auswahl. Beispielsweise sind die Fingerknochen einer Hand jeweils zusammengefasst. Die Gefäße zeigen ausgewählte Abschnitte. Oberflächen sind vereinfacht. Zwischenräume, Farben und Bewegungen dienen der Veranschaulichung. Die Atembewegung skaliert und verschiebt die Lunge, die Atemwege und das Zwerchfell schematisch. Der Atlas eignet sich nicht für medizinische Entscheidungen.

**BodyParts3D, © The Database Center for Life Science licensed under CC Attribution 4.0 International.** Die Geometrie stammt aus [BodyParts3D 3.0](https://dbarchive.biosciencedbc.jp/data/bodyparts3d/20110915/). Die [Lizenzhinweise und Änderungen](Lizenzen/BodyParts3D.md) erläutern die Bearbeitung unter [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Die einzelnen Modell-IDs stehen in den Detailfenstern. Fachlicher Überblick und weiterführende Literatur in [OpenStax, Anatomy and Physiology 2e](https://openstax.org/details/books/anatomy-and-physiology-2e).

Die Bedienung, die Kamera, die Geometriekompression, die vorberechnete Verschattung, der Software-Renderer und der HTML-Build basieren auf dem Projekt [BMW B48](https://github.com/ValiHar/BMW-B48). Die Hinweise zu Three.js, Montserrat, esbuild und meshoptimizer stehen in [Lizenzen](Lizenzen/).

## Entwicklung

[dist/index.html](dist/index.html) lässt sich direkt im Browser öffnen. Für Änderungen am Viewer genügen Node.js und npm. Getestet mit Node.js 26.

```sh
npm ci
npm run check
npm run build
```

- `npm run build` bündelt Viewer, Schriften und die gespeicherte Geometrie zu einer eigenständigen HTML-Datei.
- `npm run build:model` lädt beim ersten Mal das OBJ-Archiv in `.cache/`, vereinfacht die Geometrie, berechnet die Verschattung und baut die Seite neu. Dafür werden curl, unzip und ein C++17-Compiler benötigt. Unter Linux lässt sich OpenMP mit `OPENMP=0` abschalten.
- `npm run build:preview` erzeugt eine Vorschau in `.cache/preview/` ohne vorberechnete Verschattung.
- `npm run check` prüft Typen, Lint-Regeln, Formatierung, den Geometriedecoder, die Körperseiten, getrennte Teile in der Vorderansicht, den Atemzyklus, Suchbegriffe und Direktlinks.

Der [Katalog](src/model/catalog.ts) definiert Zuordnungen, Namen, Texte und Abstände in Millimetern. Die [Geometrieaufbereitung](scripts/geometry.ts) erhält die gemeinsame Ausgangslage der Organe. Die Y-Achse zeigt nach oben, positives X zur linken Körperseite und positives Z nach vorn. [Bewegungen](src/viewer/motion.ts), [Ansichten](src/viewer/navigation.ts) und [Beschriftungen](src/viewer/labels.ts) lassen sich getrennt anpassen.

## GitHub Pages

Der Quellcode liegt auf `main`. GitHub Pages veröffentlicht die Wurzel von `gh-pages`. Nach einem geprüften Build und einem Commit auf `main` wird nur `dist/` veröffentlicht.

```sh
git push origin main
git subtree push --prefix dist origin gh-pages
```
