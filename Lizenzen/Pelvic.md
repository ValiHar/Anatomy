# Prostata · T2-MRT und Zonen

Die [Studie](../dist/studies/pelvic/index.json) zeigt 23 axiale T2-gewichtete MRT-Schichten eines einzelnen deidentifizierten Falles. Die fünf 3D-Oberflächen sind aus den zugehörigen Markierungen rekonstruiert. Die Studie bleibt vom Ganzkörpermodell und den anderen Referenzen räumlich getrennt.

## Quellen und Lizenz

**MRT.** Litjens, G., Debats, O., Barentsz, J., Karssemeijer, N., & Huisman, H. (2017). [SPIE-AAPM PROSTATEx Challenge Data (Version 2)](https://doi.org/10.7937/K9TCIA.2017.MURS5CL) [dataset]. The Cancer Imaging Archive. Die [Aufnahmen](https://www.cancerimagingarchive.net/collection/prostatex/) stehen unter [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). Die Konvertierung des Bildvolumens von DICOM zu NIfTI stammt von [MedOtter](https://huggingface.co/datasets/MedOtter/PROSTATEx-Seg-Zones/tree/c3b3d7852c53c293e56ab0d99126328ad7b30c07). Für diese Studie wurde ausschließlich das T2-Bild aus dieser Fassung verwendet. Die dort angebotene vierteilige Segmentierung gehört zu einer anderen Annotation.

**Segmentierung.** Holmlund, W., Simkó, A., Söderkvist, K., Palásti, P., Tótin, S., Kalmár, K., Domoki, Z., Fejes, Z., Kincses, Z. T., Brynolfsson, P., & Nyholm, T. (2024). [ProstateZones – Segmentations of the prostatic zones and urethra for the PROSTATEx dataset](https://doi.org/10.5281/zenodo.10718469). Zenodo, Version 1. Für die Masken und die daraus abgeleiteten 3D-Modelle gilt [CC BY 4.0 International](https://creativecommons.org/licenses/by/4.0/). Die [Publikation](https://doi.org/10.1038/s41597-024-03945-2) beschreibt die Abgrenzung der Zonen und die Unterschiede zwischen unabhängigen Beurteilungen.

Die [Lizenz- und Quellenangaben](../dist/studies/pelvic/LICENSE.txt) liegen der Studie bei. Bitte die [Bedingungen von TCIA zum Schutz der Teilnehmenden](https://www.cancerimagingarchive.net/data-usage-policies-and-restrictions/) beachten. Angaben zum Archiv finden sich bei [Clark et al. (2013)](https://doi.org/10.1007/s10278-013-9622-7).

## Markierungen

| Kennung | Struktur | Schicht mit größter Markierung |
| ---: | --- | ---: |
| 1 | Periphere Zone | 7 |
| 2 | Zentralzone | 17 |
| 3 | Übergangszone | 16 |
| 4 | Vorderes fibromuskuläres Stroma | 12 |
| 5 | Harnröhre innerhalb der Prostata | 4 bis 22, jeweils gleich groß |

Die numerische Zuordnung wurde mit der in Tabelle 3 der Publikation beschriebenen Überlappung der beiden Beurteilungen von 40 Fällen abgeglichen. Die Bezeichnungen der Zonen orientieren sich an der [anatomischen Terminologie der IFAA](https://ifaa.unifr.ch/Public/TNAEntryPage/auto/part/LAEN/TAH3143%20P1F%20EN.htm).

**Die Harnröhre ist eine schematische Markierung des Verlaufs.** Für jede erfasste Schicht zeichneten die Autoren einen Kreis mit 6 mm Durchmesser ein. Der Durchmesser lässt sich daher aus dieser Markierung nicht bestimmen. Insbesondere die Grenzen der Zentralzone und des vorderen Stromas können je nach Beurteilung abweichen. Das Modell dient der Lehre und ist für Diagnostik und Volumenmessungen ungeeignet.

## Reproduktion und Prüfung

`node scripts/scans/pelvic.ts` benötigt die Projektabhängigkeiten, `curl` und `unzip`. Das [Skript](../scripts/scans/pelvic.ts) lädt die beiden versionierten Dateien nach `.cache/pelvic/` und prüft vor jeder Verarbeitung ihre SHA-256-Werte. Im veröffentlichten Verzeichnis stehen ausschließlich die Anzeige- und Modellinformationen, Bildpunkte, Masken, Oberflächen und Lizenzhinweise.

- Das Skript vergleicht Ursprung und Achsen der NIfTI-Aufnahme und der unabhängigen NRRD-Maske im selben Koordinatensystem. Die Aufnahmeebene ist um 6,3° geneigt. Die Darstellung richtet den gemeinsamen Bildstapel an der lokalen Waagerechten aus. Die Schichten folgen von unten nach oben. Der Punktabstand beträgt 0,5 mm in der Bildebene und 3 mm zwischen den Schichten.
- Alle 384 × 384 Bildpunkte jeder Schicht bleiben erhalten. Die Graustufen werden von 0 bis 710 auf 0 bis 255 abgebildet, höhere Werte auf 255 begrenzt. Der Rotkanal enthält den Grauwert, der Grünkanal die originale Kennung von 0 bis 5. Der Blaukanal bleibt leer.
- Nur für das 3D-Modell interpoliert das Skript die Abstände zu den markierten Konturen zwischen benachbarten Schichten. Es bildet Oberflächen mit dem Surface-Nets-Verfahren, glättet die Koordinaten mit begrenzter Verschiebung und speichert sie in Schritten von 1/32 mm. An den Übergängen schmaler Strukturen sind Abweichungen zwischen Netz und Einzelbild möglich.
- Die fünf Oberflächen enthalten 113.551 Punkte und 227.128 Dreiecke. Für jeden gespeicherten Punkt prüft das Skript, dass die zugehörige Kennung in einer Umgebung von höchstens einem Bildpunkt je Achse und einer Schicht in beide Richtungen vorkommt. Die eingeschlossenen Volumina betragen je nach Struktur rund 92 bis 100 % des markierten Voxelvolumens.
