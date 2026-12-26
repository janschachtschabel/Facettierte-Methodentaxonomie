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
| `portionen.py` | Reihenfolge der Abläufe: gleich viele je Bildungsstufe, seltene Ketten zuerst |
| `lesetest.json` | Zahlen des kleinen Tests je Merkmal |
| `N1` | Nachtest: Merkmale mit mehreren Werten und zwei schärfere Abgrenzungen |
| `faelle-wlo-weitere.txt` | 515 weitere WLO-Einträge für die neuen Merkmale |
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
3. **Weitere echte Texte:** 515 brauchbare WLO-Einträge zu einzelnen Stunden, die nicht im Training sind (228, weil zwei Lesungen bei der Kette oder zentralen Merkmalen abwichen, 287 ohne
   passende Kette). Sie lernen nur die neuen Merkmale, Kette und alte Merkmale bleiben leer. Nicht dabei: 1.228 Unterrichtsreihen und 82 Methodenbeschreibungen (die Merkmale
   beschreiben eine Stunde), 32 mit unpassendem Text, 125 mit Bezug zum Testsatz und 18 mit KI-Vorbehalt.
4. **Abläufe, Trainingsteil:** alle 27.826, soweit das Kontingent reicht (Jan, 26.12., 22:19). Der erste Plan waren 14.000 zufällige. Reihenfolge aus `portionen.py`.
5. **Abläufe, Auswahl- und Testteil:** alle 6.863 mit denselben Aufträgen, getrennt abgelegt, nie im Training.

**Warum nicht zufällig?** Der Bestand hat 206 Verbindungen aus Bildungsstufe und Kette. Bei 14.000 zufällig gezogenen Abläufen fehlten im Mittel 14 davon ganz, und nur 114 hätten
20 oder alle ihre Fälle. In der neuen Reihenfolge enthält schon die erste Portion jede Verbindung, und ab der vierten haben alle 206 wenigstens 20 oder alle ihre Fälle. Jede Portion hat gleich
viele Fälle je Bildungsstufe. Seltene Verbindungen sind dadurch vorn zu häufig. Wird vor dem Ende ausgewertet, stellt `gewichte()` die wahren Anteile wieder her.

**Aufteilung der Abläufe.** Sie ist nach Bildungsstufen schon fast gleichmäßig und bleibt, damit Vergleiche mit dem veröffentlichten Modell gültig sind. Gezählt mit den Daten der
Einflussanalyse; 46 Testfälle sind dort nicht gekennzeichnet und stehen in dieser Tabelle noch beim Training.

| Teil | B1 | B2 | B3 | B4 | B5 | B6 | B7 | zusammen |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Training | 4.021 | 3.942 | 3.981 | 3.961 | 3.976 | 3.988 | 4.003 | 27.872 |
| Auswahl | 472 | 515 | 490 | 488 | 488 | 502 | 467 | 3.422 |
| Test | 484 | 500 | 488 | 502 | 482 | 470 | 469 | 3.395 |

Der Anteil jeder Kette weicht in keinem Teil um mehr als 0,7 Punkte vom Gesamtbestand ab. Im Auswahlteil fehlt die Kette Prüfungsvorbereitung (30 Abläufe im ganzen Bestand).

Erwarteter Verbrauch: rund 2.100 Tokens je Fall. Am 26.12. ließen sich mindestens 3,5 Mio. Sonnet-Tokens je Prozentpunkt des Wochenkontingents messen. Höchstens nötig sind also etwa
2 Punkte für die echten Stunden samt der 515 weiteren, 17 für den Trainingsteil und 4 für Auswahl und Test, zusammen 23.

### Stand: echte Stunden und geschriebene Anfragen (26.12.2026)

2.712 Fälle, G1 bis G3 mit Sonnet, 2 Verstöße, 1.824 Tokens je Fall. Lesungen `GE-G1` bis `GE-G3`. Dazu die 515 weiteren WLO-Stunden (`GW-G1` bis `GW-G3`, 1 Verstoß).

- Am häufigsten genannt: Facharbeitsweise (92 %), Anlass (91 %), Stoffumfang (89 %), Kompetenzbereich (85 %), Material (78 %).
- Selten genannt: Sicherung (4,5 %), Rückmeldeform (5,5 %), Unterstützung (6,8 %), Beurteilung (7,7 %), Vorliebe (8,1 %). Hier entscheiden die Abläufe und die Lesung von Haiku, ob
  GeistBERT sie lernen kann.
- Nie gewählt: „vergleich-dann-einzeln“ (Sicherung), „keine“ (Rückmeldung), „zufall“ und „frei“ (Gruppenbildung), „keiner“ (Aufhänger), „freispiel“ (Spielform).

Alle Lesungen sind Urteile eines Sprachmodells, nicht von Menschen geprüft.

Haiku hat 1.400 dieser Fälle ebenso gelesen (`GH-G1` bis `GH-G3`). Wie verlässlich es liest und was die neuen Merkmale bei Kette und Ansatz bringen, steht in `KETTE-UND-ANSATZ.md`.
