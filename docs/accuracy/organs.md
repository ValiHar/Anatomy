# Organaufbau · Prüfbericht vom 28. Dezember 2026

**15 eigenständige 3D-Modelle mit 205 wählbaren Teilen und 59 Ansichten.** Die Übersicht enthält weiterhin die 1.053 Teile des bisherigen Körpermodells. Die 1.258 Auswahlen im Atlas umfassen auch Darstellungen derselben Struktur in zwei verschiedenen Referenzkörpern. Eine fachärztliche Freigabe steht aus.

Öffne **Organe → Alle 15** und wähle das gewünschte Modell. Mit **Teile** erreichst du jede Struktur, auch wenn sie in der aktuellen Ansicht verdeckt oder ausgeblendet ist. Nach der Einzelansicht führt **Zurück** zur vorherigen Schicht. Die Adresse enthält die gewählte Ansicht.

| Modell | Teile | Ansichten | Was sich getrennt auswählen lässt |
| --- | ---: | ---: | --- |
| Herz | 10 | 6 | Vorhöfe, Kammern, Kammerscheidewand, vier Klappen und Papillarmuskeln als Gruppe |
| Nieren | 2 × 9 | 2 × 5 | Kapsel, Rinde, Säulen, Markpyramiden, Papillen, Pforte, kleine und große Kelche, Becken |
| Augen | 2 × 23 | 2 × 6 | Unter anderem Hornhaut, Iris, Linse, Ziliarkörper, Netzhaut, gelber Fleck und Schlemm-Kanal |
| Lungenflügel | 26 rechts, 24 links | 2 × 4 | Lungensegmente, Bronchialäste und Knorpelgruppen |
| Kehlkopf und Luftröhre | 14 | 3 | Knorpel, Luftröhre und Aufteilung in die Hauptbronchien |
| Leber | 20 | 4 | Regionen, Lappen, Pforte, Kapsel, Bänder und Kontaktflächen |
| Bauchspeicheldrüse | 5 | 2 | Kopf, Hakenfortsatz, Hals, Körper und Schwanz |
| Milz | 5 | 2 | Zwerchfellfläche, Kontaktflächen und Milzpforte |
| Harnblase | 6 | 3 | Wandbereiche, Hals, Dreieck und beide Harnleitermündungen |
| Zwölffingerdarm | 7 | 2 | Darmabschnitte und Strukturen an den Mündungen |
| Dickdarm | 10 | 3 | Blinddarm, Wurmfortsatz, Klappe, Abschnitte des Grimmdarms, beide Biegungen und Mastdarm |
| Mundhöhle | 14 | 4 | Zunge, Papillen, Gaumen und Speicheldrüsen |

## Bildnachweise

Jeweils die angegebene Adresse mit 0 % Trennung und unveränderter Kamera öffnen. Die Desktopbilder zeigen die nachgeladene HD-Version. Die zweite Spalte mit Bildern zeigt die heruntergeladene HTML-Datei bei abgeschaltetem Netzwerk in einer mobilen Chrome-Emulation.

| Route | Desktop · 1370 × 860 | Mobil · 390 × 844 |
| --- | --- | --- |
| `#organe/herzaufbau/schnitt` | [Herzwände und Klappen](after/desktop-herzaufbau-schnitt.jpg) | [Herz](after/mobile-herzaufbau-schnitt.jpg) |
| `#organe/nierenbau-r/schnitt` | [Rinde und Mark](after/desktop-nierenbau-r-schnitt.jpg) | [Niere](after/mobile-nierenbau-r-schnitt.jpg) |
| `#organe/auge-r/schnitt` | [Augapfel und Linse](after/desktop-auge-r-schnitt.jpg) | [Auge](after/mobile-auge-r-schnitt.jpg) |
| `#organe/auge-r/netzhaut` | [Netzhaut](after/desktop-auge-r-netzhaut.jpg) | [Netzhaut](after/mobile-auge-r-netzhaut.jpg) |
| `#organe/lungensegmente-r/bronchien` | [Bronchialbaum](after/desktop-lungensegmente-r-bronchien.jpg) | [Bronchien](after/mobile-lungensegmente-r-bronchien.jpg) |
| `#organe/pankreasaufbau/gesamt` | [Bauchspeicheldrüse](after/desktop-pankreasaufbau-gesamt.jpg) | [Bauchspeicheldrüse](after/mobile-pankreasaufbau-gesamt.jpg) |

## Was die Daten belegen

Die [3D Reference Object Library von HuBMAP](https://humanatlas.io/3d-reference-library) stellt die Referenzmodelle bereit. [Versionen und Prüfsummen](../../src/model/hraSources.ts), [Urheberschaft und Lizenz](../../Lizenzen/HumanReferenceAtlas.md), [Zuordnung der Oberflächen](../../src/model/organs.ts) und [Quelldaten](sources.json) ermöglichen den Abgleich. Der [Linktest](organ-links.txt) enthält den HTTP-Status und die Zieladresse nach Weiterleitungen für 18 Datensätze, zwölf Kapitel bei NCBI und die Bibliothek. Für die DOI-Abfrage wurde `Accept: text/html` verwendet.

- **Quellen und Auflösung.** Der [Importer](../../scripts/hra.ts) prüft 18 GLB-Dateien anhand ihrer SHA-256-Werte und ordnet 267 benannte Oberflächen jeweils genau einem Teilmodell zu. Die Einheiten werden von Metern in Millimeter umgerechnet. Die Körperansicht und die Organansichten haben separate Koordinatensysteme. Ein direktes Übereinanderlegen könnte eine nicht geprüfte Passung suggerieren.
- **Schnitte.** Eine Ebene schneidet ausgewählte Hüllen der beiden Augen, der beiden Nieren und des Herzens. Der [Schnittalgorithmus](../../src/viewer/section.ts) verschließt die Schnittflächen anhand der Randkonturen. Innenliegende Teile wie Klappen und Linse bleiben ganz. Die Ergebnisse dienen der räumlichen Orientierung. Sie entsprechen keiner tomografischen Schichtaufnahme.
- **Doppelt erfasste Flächen.** In den Quelldaten wiederholen sich 718 Dreiecke der Leberpforte auf der bauchfellfreien Fläche sowie 2.332 der rechten und 2.000 der linken Dickdarmbiegung auf benachbarten Darmabschnitten. Vor der Vereinfachung erhält jeweils die spezifische Region diese Dreiecke. Für die linke Biegung unterscheiden sich die Eckpunkte beider Quellen entlang der X-Achse um bis zu 1,207 mm. Der Import prüft die drei Ecken jedes Dreiecks, die Eindeutigkeit und die erwartete Anzahl je Abschnitt. Für die anderen Überlappungen gilt exakte Koordinatengleichheit. Die vereinfachte Datei erhält die gemeinsamen Randpunkte an den vier Übergängen zu den Dickdarmbiegungen.
- **Automatische Prüfungen.** Die [Modelltests](../../tests/organs.ts) kontrollieren alle 205 Karten und zugehörigen Quellen, die Suche über deutsche und lateinische Namen sowie IDs, Seiten, ausgewählte Lagebeziehungen, die 25 geschnittenen Teilflächen in beiden Auflösungen und die Trennung von Darm- und Leberflächen. Der [Browsertest](../../tests/browser.mjs) erfasst alle 59 Schichtansichten und je eine auseinandergezogene Ansicht auf Desktop und Mobilgerät. Er vergleicht sichtbare Markierungen mit der über einen 3D-Strahl getroffenen Fläche. [Alle Ergebnisse](after/browser.json) · [Gesamtbericht](README.md)

In den 59 Voreinstellungen bekamen auf dem Desktop 194 der 205 Teile mindestens einmal einen eigenen Beschriftungspunkt. Auf dem schmalen Bildschirm waren es 168. Bei sehr dünnen, verdeckten oder dicht benachbarten Flächen kann eine zuverlässige Markierung fehlen. Der Browsertest öffnet die übrigen Teile über **Teile → Einzeln ansehen**, vergleicht den Titel und die Modell-ID und kehrt zur jeweiligen Gruppe zurück. [11 Auswahlen am Desktop](after/organ-list-desktop.json) · [37 Auswahlen in der mobilen Offline-Kopie](after/organ-list-mobile.json)

## Offene anatomische Fragen

- **Lunge.** Die [HRA-Tabelle](https://github.com/hubmapconsortium/hra-kg/blob/7950003fff8a837f252551eb777055cfd8186e6d/digital-objects/ref-organ/lung-male/v1.4/raw/crosswalk.csv) verwendet FMA 7508 für eine Fläche im linken Unterlappen und für den zugehörigen Bronchus. Auch rechts teilen sich B1 und B6 sowie B8 und B2 je eine Kennung. Der Atlas unterscheidet die GLB-Knoten nach Modellname, Hierarchie und Lage. Die betroffenen Karten tragen einen Quellenhinweis. Die Kennungen werden diesen Flächen nicht als bestätigte Entsprechungen zugewiesen. Das Modell trennt zehn Segmente je Seite. Links liegt kein separater B2 vor.
- **Harnblase.** Die Referenz verwendet UBERON 0006082 sowohl für das Dach als auch für die Basis. Die Schaltflächen bezeichnen die beiden modellierten Wandabschnitte. Ihre genaue anatomische Abgrenzung bleibt offen.
- **Herz.** Die vier Klappen im Herzaufbau sind eigenständige Flächen aus [HRA Heart v1.3](https://doi.org/10.48539/HBM564.WKNG.249). Das in Körperlage dargestellte BodyParts3D-Herz zeigt weiterhin drei Klappen. Eine Registrierung der Aortenklappe in diesen Körper wurde nicht vorgenommen. Einzelne Sehnenfäden und Segel bleiben ungetrennt.
- **Umfang.** Die Farbtöne, Umrisse und Explosionsabstände sind schematisch. Manche Teile bilden eine Gruppe, etwa mehrere Markpyramiden. Der Magen bleibt ein Einzelmodell. Kleinste Gefäßverzweigungen, Alveolen, Nephrone und Zellschichten sind nicht einzeln modelliert. Die Prüfung deckt keine beliebigen Kamerawinkel, anatomischen Varianten oder klinischen Fragestellungen ab.
