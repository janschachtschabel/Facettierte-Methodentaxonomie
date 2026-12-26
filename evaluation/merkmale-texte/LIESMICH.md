# Neue Merkmale aus Texten lesen (ab 26.12.2026)

Ziel: Die neuen Merkmale an Stunden und Abläufen bestimmen, damit GeistBERT sie lernen kann. Zuerst nur ein kleiner Test, die vollständige Beschriftung folgt, wenn
feststeht, welche Merkmale bleiben (Auswahl: `evaluation/merkmale-elemente`).

| Datei | Inhalt |
|---|---|
| `bau.py` | macht aus dem Merkmalskatalog die Aufträge; `lies_kurz` übersetzt die Kurzform der Antwort |
| `T1` bis `T5`, `-AUFTRAG.md` | 93 Merkmale der Textseite, die GeistBERT noch nicht liest, Antwort als JSON |
| `T1` bis `T5`, `-kurz-AUFTRAG.md` | dieselben Fragen, Antwort in Kurzform (Nummer, Buchstabe, Grundlage) |
| `T1` bis `T5`, `-erlaubt.json` | Merkmale und Werte in der Reihenfolge der Nummern |
| `G1` bis `G3` | endgültige Aufträge für die große Annotation: 59 Merkmale aus `merkmale-elemente/auswahl.json` („text“ ohne die 16, deren Etiketten es schon gibt) |
| `lesetest.json` | Zahlen des kleinen Tests je Merkmal |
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

## Ergebnis des kleinen Tests (26.12.2026)

- **Kurzform verworfen.** Sie stimmt im Mittel 10 Punkte seltener mit der langen Antwort überein als eine zweite lange Lesung, setzt deutlich mehr Merkmale, und 7,7 % der Angaben
  waren unlesbar. Sie bräuchte nur etwa 45 % der Tokens.
- **Berichtigtes Beispiel wirkt.** Mit einem Merkmal mit mehreren Werten im Beispiel hatte Sonnet keinen Verstoß mehr (vorher bis zu 66 von 200 Fällen wiederholt), Haiku 14.
- **Gleicher Wert, wenn beide etwas angeben,** ist zwischen Sonnet und Haiku meist häufig (80 bis 100 %). Uneins sind sie darüber, ob der Text genug sagt. Haiku setzt mehr.
  Fürs Training zählen nur gesetzte Merkmale, ein fehlender Wert wird nicht gelernt.
- Welche Merkmale bleiben, steht mit Begründung in `evaluation/merkmale-elemente/LESETEST.md`.

## Große Annotation (Plan vom 26.12.2026, 22:15)

Freigegeben von Jan am 26.12.2026 um 21:53 („setze es wie vorgeschlagen um“), Kosten von bis zu 55 % eines Wochenkontingents waren ihm genannt.

1. **Echte Stunden und geschriebene Anfragen:** alle 2.712 Trainingsfälle, G1 bis G3 mit Sonnet 5.6, 15 Texte je Aufruf. Die 710 Testfälle bleiben draußen.
2. **Haiku** liest 1.400 dieser Fälle mit denselben Aufträgen (die 400 Entwicklungsfälle und die 1.000 aus Teil B der Parameterlisten). Das zeigt die Verlässlichkeit
   seltener Merkmale und erlaubt, Gewichte an zwei Lesern zu lernen. Es ersetzt die noch offenen Lesungen mit den alten Fragen.
3. **Abläufe:** 14.000 der 27.826 Kurzanfragen außerhalb der Prüffälle, zufällig gezogen, in Portionen zu 2.000, je Portion alle drei Blöcke. Jeder Halt lässt so eine
   Zufallsauswahl zurück. Die Lernkurve zeigt, dass GeistBERT mit 14.000 und auch mit 7.000 Abläufen nicht schlechter liest als mit allen
   (`evaluation/kettenfix/setfit/AUFTRAG-GPU-LERNKURVE.md`). Danach wird gezählt, welche Werte selten bleiben, und dafür gezielt nachgelesen.

Erwarteter Verbrauch: rund 2.100 Tokens je Fall, also 6 Mio. für die echten Stunden und 29 Mio. für 14.000 Abläufe. Am 26.12. ließen sich mindestens 3,5 Mio. Sonnet-Tokens je
Prozentpunkt des Wochenkontingents messen, das sind zusammen höchstens etwa 10 Punkte.

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.
