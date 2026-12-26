# Neue Merkmale aus Texten lesen (ab 26.12.2026)

Ziel: Die neuen Merkmale an Stunden und Abläufen bestimmen, damit GeistBERT sie lernen kann. Zuerst nur ein kleiner Test, die vollständige Beschriftung folgt, wenn
feststeht, welche Merkmale bleiben (Auswahl: `evaluation/merkmale-elemente`).

| Datei | Inhalt |
|---|---|
| `bau.py` | macht aus dem Merkmalskatalog die Aufträge; `lies_kurz` übersetzt die Kurzform der Antwort |
| `T1` bis `T5`, `-AUFTRAG.md` | 93 Merkmale der Textseite, die GeistBERT noch nicht liest, Antwort als JSON |
| `T1` bis `T5`, `-kurz-AUFTRAG.md` | dieselben Fragen, Antwort in Kurzform (Nummer, Buchstabe, Grundlage) |
| `T1` bis `T5`, `-erlaubt.json` | Merkmale und Werte in der Reihenfolge der Nummern |
| `N1` | Nachtest: Merkmale mit mehreren Werten und zwei schärfere Abgrenzungen |
| `faelle-probe.txt` | 200 Fälle: 100 Kurzanfragen aus Abläufen (alle sieben Bildungsbereiche, ohne die Prüffälle des Nachbildungstests), 100 WLO-Stunden |
| `lesungen/` | Antworten ohne Texte |

## Messplan für den kleinen Test (festgelegt vor den Lesungen)

- **Lesungen je Block:** Sonnet lang (S1), Sonnet lang noch einmal (S2), Sonnet in Kurzform (SK, doppelt so viele Texte je Aufruf), Haiku lang (H1).
- **Je Merkmal:** Anteil der Texte mit Angabe, getrennt nach Abläufen und WLO; Übereinstimmung und Kappa für S1/S2 und S1/H1, dazu die Übereinstimmung nur dort, wo beide
  etwas angeben, und dasselbe nur mit Grundlage 2.
- **Kurzform:** Sie wird für die vollständige Beschriftung verwendet, wenn die mittlere Übereinstimmung von SK mit S1 höchstens 2 Prozentpunkte unter der von S2 mit S1 liegt, der
  Anteil gesetzter Merkmale höchstens 2 Prozentpunkte abweicht und höchstens 1 % der Angaben unlesbar ist.
- **Verbrauch:** Tokens je Fall und Merkmal in beiden Formen, daraus die Kosten für alle Fälle.
- **Nachtest (22:05, vor den Lesungen festgelegt):** Im Beispiel am Ende der langen Aufträge standen nur Merkmale mit einem Wert. Haiku ließ deshalb Merkmale mit mehreren Werten fast
  immer weg oder antwortete in falscher Form, auch Sonnet brauchte in Block T1 viele Wiederholungen. Das Beispiel ist berichtigt, und zwei Abgrenzungen (Übertragung, Aktivitätsmodus) sind
  schärfer. Block N enthält nur diese Merkmale und wird an denselben 200 Fällen einmal von Sonnet (S1) und einmal von Haiku (H1) gelesen.
- Kommt ein Merkmal an weniger als 5 % der Texte vor, sagen 200 Fälle über die Verlässlichkeit nichts aus. Solche Merkmale brauchen gezielt geschriebene Texte.

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.
