# Einfluss aller Merkmale auf die Wahl der Elemente (Messplan, 29.12.2026, vor jeder Rechnung)

Auftrag Jan (29.12.2026, 09:01): Fürs Paper soll feststehen, welcher Parameter wie stark auf die Wahl einzelner Elemente wirkt (Kette, didaktischer
Ansatz, Methode usw.), mit allen aktuellen Merkmalen; die Werte werden gespeichert. Vorgänger: `2026-12-25-einflussanalyse.md` (zwölf Parameter, exakter
Shapley-Wert) und `weitere.py` (achtzehn, gezogene Reihenfolgen). Hier dieselben Maße mit allen Merkmalen, dazu die Wirkung in der App.

## Zwei Blickwinkel

1. **Vorhersagekraft** (wie 25.12.): Anteil der Streuung der Zielgröße, den ein lineares Modell (Ridge 5, 0/1-Spalte je Wert) auf nicht gelernten
   Fällen erklärt. Je Merkmal: **Shapley** (gezogene Reihenfolgen, je mit Umkehrung; Standardfehler der Ziehung), **allein** und **zuletzt hinzu**
   (95-%-Bereich über gewichtete Ziehungen der Fälle). Zusätzlich der Gesamtanteil der neun bisherigen Merkmale und aller.
2. **Wirkung in der App**: Mit den ausgelieferten Tabellen (Stand main b564113b) wird je Merkmal seine Angabe weggelassen. Gemessen: wie oft die Wahl
   wechselt und wie sich die Trefferquote ändert (gepaart, 95-%-Bereich). Methoden und Großformen mit Tabelle und Elementteil wie in der App.

## Ziele und Fälle

| Ziel | Satz | Fälle | Maßstab |
|---|---|---|---|
| Kette | synthetisch (Workstation) | Trainingsabläufe zum Lernen, 6.863 zurückgehaltene zum Messen, 85 Merkmale der Beschriftung | Kette des Pakets |
| Kette | WLO | Stunden mit Sonnet-Lesung (neun Merkmale, Ansatz, 59 neue), ohne Testfälle | `K.jsonl` (erste Wahl), App: akzeptable Ketten |
| Ansatz | WLO | Stunden mit Ansatzetikett `A.jsonl` | erster Ansatz; App: einer von zwei |
| Einzelmethoden | WLO | 1.674 Stunden mit Lesung, verwendete Methoden des Beitrags | verwendete Methoden; App: unter den ersten fünf |
| Großformen | WLO | dieselben, nur Fälle mit Großform | verwendete Großform; App: unter den ersten drei |
| Methoden | synthetisch (Workstation) | wie Kette | Methoden des Ablaufs (bewusst unabhängig von der FMT, nur beschreibend) |

Falten: fünf, nach Anbieter (WLO) bzw. nach Paketteil (synthetisch). Testfälle (710) bleiben überall draußen.

## Auswertung und Bericht

- Rangfolge nach Shapley; ein Merkmal gilt als „ohne messbaren Einfluss“, wenn der Bereich von „zuletzt hinzu“ null einschließt und Shapley unter
  0,1 Prozentpunkten liegt.
- Getrennt berichtet: bisherige neun, Ansatz, neue Merkmale, Rahmen (Bildungsstufe, Fach). Kettennahe Merkmale (Verfahren, Facharbeitsweise,
  Lernprozess) gekennzeichnet.
- Ins Repo nur Summenwerte: `evaluation/einfluss/alle-merkmale.json`, Bericht `docs/qualitaet/2026-12-29-einfluss-alle-merkmale.md`.

## Grenzen

Merkmale und Etiketten stammen von Claude-Modellen (Sonnet, Haiku, Opus), nicht von Menschen. Ein lineares Modell unterschätzt Wechselwirkungen.
Die Wirkung in der App hängt an den ausgelieferten Tabellen; bei Methoden sind sie an denselben WLO-Fällen gelernt.
