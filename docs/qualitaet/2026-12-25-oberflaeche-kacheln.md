# Kacheln und Bedienung: Messung vorher und nachher

Stand vorher: main f1bf005. Nachher: Überarbeitung mit dem Skill `unslop` (Entscheidungen im Design
`docs/superpowers/specs/2026-12-25-kacheln-usability-unslop-design.md`). Gemessen im Browser (Chromium) an allen
1.763 Kacheln der zehn Katalogansichten, bei vier Fensterbreiten. Methoden, Großformen und Hilfen überschneiden sich
in der Zählung, weil Großformen und Hilfen auch in der Methodenansicht stehen.

## Kacheln

| Messgröße | Breite | vorher | nachher |
| --- | --- | ---: | ---: |
| Angaben im Fuß abgeschnitten, Methoden (424) | 1440 px | 84 | 0 |
| | 1285 px | 419 | 0 |
| | 1100 px | 399 | 0 |
| Angaben im Fuß abgeschnitten, Großformen (51) | 1440 px | 21 | 0 |
| | 1285 px | 51 | 0 |
| | 1100 px | 32 | 0 |
| Kopfzeile bricht um, alle Ansichten | 1440 px | 26 | 0 |
| | 1285 px | 180 | 0 |
| | 1100 px | 49 | 0 |
| | 390 px | 6 | 0 |
| Kacheln ohne Nebenzeile (Ansätze, Regeln, Teilgruppen-Regeln, Quellen) | alle | 738 | 0 |
| Seite breiter als der Bildschirm | 1285 px, Methoden | 20 px | 0 |
| | 390 px, Regeln | 14 px | 0 |

Abgeschnitten war im Fuß meist der Evidenzgrad.

## Baukasten, Schritt „Szenario“

Beispiel: Mathematik Klasse 6, Brüche addieren, 90 Minuten, 26 Lernende, 4 mit Deutsch als Zweitsprache.

| Messgröße | Breite | vorher | nachher |
| --- | --- | ---: | ---: |
| Abstand vom Seitenanfang bis zum Plan | 1440 px | 509 px | 379 px |
| | 390 px | 887 px | 630 px |
| Seitenhöhe | 1440 px | 2.011 px | 1.819 px |
| | 390 px | 4.521 px | 4.028 px |

Verschiedene Schriftgrößen im Katalog: vorher 16, nachher 10 (bei 1440 px).

## Grenzen

- Bei „Quellen & Belege“ kürzt der Fuß weiterhin lange Quellenangaben auf eine Zeile (396 von 438 bei 1440 px, wie vorher).
  Die volle Angabe steht in den Details.
- Einzeilige Titel haben keine Leerzeile mehr. Dadurch sind Kacheln innerhalb einer Reihe gleich hoch, verschiedene Reihen
  können sich aber unterscheiden (Methoden bei 1440 px: 3 Höhen, wie vorher; Quellen: 4 statt 1).
- Gemessen ist die Darstellung. Ob Lehrkräfte schneller zum Ziel kommen, ist nicht geprüft; dafür bräuchte es einen
  Test mit echten Nutzenden.
