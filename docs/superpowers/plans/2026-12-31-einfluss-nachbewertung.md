# Einfluss der Merkmale nach der Nachbewertung je Phase (Messplan, 31.12.2026, vor jeder Rechnung)

Auftrag Jan (31.12.2026, 08:39): Fürs Paper wieder Tabellen, welche Parameter was beeinflussen. Vorgänger: `2026-12-29-einfluss-alle-merkmale.md`
(Bericht `docs/qualitaet/2026-12-29-einfluss-alle-merkmale.md`). Neu ist die Nachbewertung je Phase (`evaluation/methodenwahl/nachbewertung/`):
Urteile 0/1/2 zu Methoden je Phase und je Phase Lernfunktion, Sozialform, Arbeitsform und Materialart, an 27.815 künstlichen Trainingsabläufen und
3.124 WLO-Beiträgen.

## Maße

Unverändert (`scripts/einfluss/alle_merkmale.py`):

- **Vorhersagekraft:** Anteil der Streuung, den ein lineares Modell auf nicht gelernten Fällen erklärt (Ridge, die beste der Stärken 5, 20 und 100). Je Merkmal:
  - Shapley aus gezogenen Reihenfolgen, je mit Umkehrung,
  - allein,
  - zuletzt hinzu,
  - 95-%-Bereiche über gewichtete Ziehungen.
- **Wirkung in der App:** die Angabe eines Merkmals bzw. einer Gruppe weglassen. Gemessen werden Wechsel und Treffer. Gesichert heißt: Test nach McNemar, nach Holm korrigiert, und der Bereich (2.000 Ziehungen nach Anbieter) schließt null aus.

## Ziele und Fälle

| Ziel | Satz | Fälle | Merkmale | Falten |
|---|---|---|---|---|
| Einzelmethoden „passt gut“ (Urteil 2) | WLO, Lernfälle der Messung | 1.675 | alle Köpfe wie in der Messung, also Lesungen, Kernfelder, Fach und die Köpfe des Trainingspakets | nach Anbieter |
| Einzelmethoden „verwendet“ (Vergleich) | dieselben | dieselben | dieselben | dieselben |
| Großformen „passt gut“ | dieselben, nur Fälle mit einer so beurteilten Großform | – | dieselben | nach Anbieter |
| Einzelmethoden „passt gut“ | künstliche Trainingsabläufe | 27.815 | 85 Köpfe des Pakets samt Kette und Fach | je Ablauf |
| Lernfunktion, Sozialform, Arbeitsform, Materialart der Phase | künstliche Trainingsabläufe, je Phase | 274.623 Phasen | 85 Köpfe; dazu als eigene Gruppe „Phase“ die Funktion der Phase laut Ablauf und ihre Stelle (erste, mittlere, letzte) | je Ablauf (alle Phasen eines Ablaufs in einer Falte) |
| dieselben vier Phasenfelder | WLO, je Beitrag eine Phase | 1.675 | wie oben, ohne Gruppe „Phase“ (WLO kennt keine Phasenfunktion) | nach Anbieter |

**Ziele je Satz:**
- „passt gut“ bei Methoden ist die Menge der mit 2 beurteilten Methoden. Bei Abläufen ist das das höchste Urteil über die Phasen.
- Die Urteile kennen nur die beurteilten Kandidaten. Methoden ohne Urteil zählen als nicht passend.
- Die Phasenfelder sind je ein Wert, bei Materialart eine Liste.

**Gruppe „Phase“ (Lernfunktion und Phasenfunktion):**
- Die Lernfunktion hängt nahe an der Funktion der Phase: Übereinstimmung 76,9 %.
- Deshalb gibt es den Gesamtanteil auch ohne die Gruppe „Phase“, also nur aus den Merkmalen der Stunde.

Zurückgehaltene Abläufe (6.863) bleiben hier draußen; sie dienen nur der Messung der Tabellen. Die 710 Testfälle sind in keinem Satz.

**Glättung:** Ziehungen 100 bzw. bei den Phasen 50 und Reihenfolgen 200 bzw. bei den Phasen 100 (Rechenzeit), Seed 20261229.

## Wirkung in der App

Gerechnet wird erst, wenn die neue Methodentabelle (abl+wlo) im Branch eingebaut ist, und genau auf diesem Commit.

| Ziel | Fälle | Tabelle | Maßstab | Treffer |
|---|---|---|---|---|
| Einzelmethoden | WLO, 1.675 | je Falte ohne die gemessenen Fälle gelernt, abl+wlo samt Elementteil wie in `messen_nb.py` | „passt gut“ und „verwendet“ | unter den ersten fünf |
| Großformen | WLO | dieselbe | dieselben | unter den ersten drei |

## Bericht

Der Bericht fürs Paper zeigt alle Elemente zusammen:
- Kette und Ansatz übernimmt er ungekürzt vom 29.12.
- Für Methoden und Großformen kommen die neuen Tabellen dazu.
- Neu sind die Tabellen zu den Phasenfeldern.

Was im Bericht nicht steht: der Entwicklungsweg und eigene Zahlen zu den neun Kernmerkmalen als Menge (Jans Vorgaben vom 29.12.2026). Je Merkmal stehen sie wie alle anderen in den Tabellen.

Die Rangfolge richtet sich nach Shapley. „Ohne messbaren Einfluss“ heißt:
- der Bereich von „zuletzt hinzu“ schließt null ein,
- und Shapley liegt unter 0,1 Prozentpunkten.

**Ablage:**
- Ins Repo nur Summenwerte: `evaluation/einfluss/nachbewertung/*.json` und der Bericht `docs/qualitaet/2026-12-31-einfluss-paper.md`.
- Fälle mit Etiketten und Urteilen bleiben im privaten Datenordner.

## Grenzen

- Merkmale, Urteile und Phasenfelder stammen von Claude-Modellen (Sonnet 5.5; Gegenlesung Opus 5.5: gewichtetes Kappa der Urteile 0,85 bis 0,87, Phasenfelder 0,56 bis 0,87), nicht von Menschen.
- Die Kandidaten der Urteile kamen zum Teil aus der App. Die Zielmenge „passt gut“ ist deshalb nicht unabhängig von der heutigen Wahl.
- Künstliche Abläufe: Ihre Merkmale sind die Vorgaben der Erzeugung, nicht gelesen.
- Ein lineares Modell unterschätzt Wechselwirkungen.
