# Messplan: Welche weiteren Parameter verbessern die Kettenwahl? (26.12.2026)

Festgelegt vor jeder Lesung und Rechnung. Anlass: zwei Listen mit je 50 Parametern, von Sprachmodellen geschätzt. Ihre Zahlen sind Annahmen und
gehen nicht in die Rechnung ein.

## Fragen

1. Welche Parameter beider Listen erkennt die FMT schon, welche fehlen? (`evaluation/kettenfix/parameterlisten/katalog.json`)
2. Welche davon sagen etwas über die passende Kette, allein und zusätzlich zu den neun heutigen Merkmalen?
3. Tragen die zehn genannten Wechselwirkungen mehr als die Summe ihrer Teile?
4. Hilft es, jeder Kette typische Merkmalswerte zuzuordnen und als Startgewichte zu nutzen?
5. Wer liest ein Merkmal am besten: GeistBERT, Sprachmodell, Wortmuster oder eine Mischung?

## Daten

- Fälle: 2.028 WLO-Einträge (x) und 490 geschriebene Fälle (q, s) aus dem Training. Kein Testfall.
- Merkmale: Sonnet 5.6 liest die neun heutigen Merkmale (Auftrag `llm/neun-merkmale-grundlage-AUFTRAG.md`) und die 51 neuen (Blöcke P1 bis P3), jeder
  Block in einem eigenen Aufruf. Die sechs und die sieben früher gelesenen Merkmale liegen vor.
- Kette: Opus 5.6 liest sie in einem eigenen Aufruf (Auftrag wie `llm/kette-AUFTRAG.md`, 38 Ketten), mit erster und zweiter Wahl. Damit stammen
  Merkmal und Kette weder aus derselben Antwort noch vom selben Modell. Passend heißt: erste oder zweite Wahl von Opus.
- Stabilität: 200 Fälle werden je Block und bei der Kette zweimal gelesen.
- Kettenprofile: Opus 5.6 nennt je Kette typische und unpassende Werte, zweimal, ohne Fälle zu sehen (`profil-AUFTRAG.md`).

## Auswahl und Bestätigung

- Ein fester Drittelteil der Fälle (`bestaetigung` in `parameterlisten.py`) dient nur der Bestätigung.
- Auswahl auf den übrigen zwei Dritteln: logistische Regression (C = 1) mit den neun Merkmalen gegen neun plus Kandidat, fünffach geprüft, drei
  Mischungen. Maß ist der Gewinn an Log-Wahrscheinlichkeit der Opus-Kette je Fall, gepaart. Benjamini-Hochberg über alle Kandidaten und
  Wechselwirkungen, Falschfundrate 10 %, einseitig.
- Bestätigung: gelernt auf der Auswahl, geprüft auf dem Drittel. Bestätigt ist ein Kandidat, wenn der 95-%-Bereich des Gewinns über null liegt.
- Berichtet wird immer auch der Anteil passender Ketten.
- In die App kommt ein Merkmal nur, wenn die bestätigten Merkmale zusammen den Anteil passender Ketten im Bestätigungsteil heben (Punktwert
  mindestens +1 und Gewinn an Log-Wahrscheinlichkeit gesichert) und die App es lesen kann.
- Startgewichte aus Profilen: Mischgewicht und Glättung nur auf der Auswahl festgelegt, dann bestätigt. Getrennt nach häufigen und seltenen Ketten
  (unter 20 Fälle).

## Leser je Merkmal

- 400 WLO-Fälle, die GeistBERT in der Entwicklungsfassung nicht gelernt hat. Leser: GeistBERT, Sonnet, Haiku, Wortmuster (Zeichen- und Wortfolgen,
  ohne diese Fälle gelernt). Vergleichsmaß: eigene Lesung von Opus 5.6.
- Mischgewichte je Merkmal in Schritten von 0,25, gewählt nach Log-Wahrscheinlichkeit, fünffach geprüft. Vergleich mit der heutigen Regel (je zur
  Hälfte) und mit dem besten Einzelleser, je Merkmal und an der Kette.

## Testsatz

Die 710 Testfälle bleiben unberührt, bis eine Änderung nach diesen Regeln feststeht. Dann wird sie dort genau einmal gemessen.

## Nachtrag 26.12.2026, 17 Uhr: Ergebnis der Auswahl und festgelegte Änderungen

Auswahl und Bestätigung liefen wie oben festgelegt (`auswahl-bestaetigung.json`). Bestätigt: ansatz, facharbeitsweise, lernprozess, verfahren, diskurs, strittigkeit,
wissensart, kompetenzbereich, praxis. Zusammen +3,9 Punkte passende Ketten (2,2 bis 5,6) und +0,25 Bit im Bestätigungsdrittel, die Regel ist erfüllt.

Daraus zwei Änderungen, jede wird **einmal** am Testsatz gemessen. Festgelegt an Falten des Auswahlteils und an Entwicklungsfällen, vor der Messung:

1. **Neue Grundtabelle:** neun Merkmale und der Ansatz (GeistBERT liest ihn schon). An den 2.518 Fällen ersetzen die getrennten Lesungen (Kette Opus 5.6, neun Merkmale
   Sonnet) die alten Etiketten. Gewicht eines Gold-Falls 10 statt 50. Messung mit `zwei_leser.py --gegen=<bisherige Tabellen>`, Tabellen je Gruppe ohne deren Fälle.
2. **Aufsatz mit den acht übrigen Merkmalen:** auf der fertigen Grundtabelle gelernt (`--aufsatz`, Strafe 3), damit sich ohne Sprachmodell nichts ändert. Messung,
   sobald die acht Merkmale an den Testfällen gelesen sind.

### Ergebnis Änderung 1 und neue Fassung von Änderung 2 (17:15 Uhr)

Änderung 1 ist **verworfen**. Am Testsatz mit GeistBERTs Lesung 75,8 statt 77,3 % (−1,5, −3,0 bis 0,0), Haiku und GeistBERT 81,0 statt 82,3 % (−1,3, −3,2 bis 0,7),
Sonnet 79,7 statt 79,4 %. Der Vorteil an den Falten kam wohl daher, dass die Tabelle Opus' Lesart der Ketten lernte, an der dort auch gemessen wurde.

Lehre: Eine Tabelle wird außerhalb des Testsatzes an **zwei** Etiketten geprüft (Opus und die bisherigen: Sonnet getrennt oder Gold). Änderung 2 ist deshalb neu festgelegt, vor
jeder Messung an den Testfällen:

- Grundtabelle wie ausgeliefert (Gewichte und Etiketten unverändert), dazu der Ansatz.
- Aufsatz mit den acht Merkmalen, Strafe 3, gelernt an den bisherigen Etiketten (Gold, sonst Sonnets getrennte Kette `K-sonnet.jsonl`) und den Lesungen N, P1, P3.
- An den Falten +4,4 Punkte (±1,4) gegen Opus und +4,6 (±1,4) gegen die bisherigen Etiketten, im Bestätigungsdrittel +5,4 (±1,9) und +5,2 (±1,9), jeweils
  gegen die heutige Tabelle und mit bekannten Werten.
- Messung einmal mit `zwei_leser.py --gegen --ansatz --sonnet --haiku`, dazu gegen Opus' Kette der Testfälle (`--ketten`). Maßgeblich bleibt das Gold-Etikett.

### Nachtrag 17:50 Uhr, vor der Messung von Änderung 2 (Hinweise der unabhängigen Prüfung)

- Der Aufsatz ist an **2.515 Fällen** gelernt, ein nicht genanntes Merkmal zählt als 0. Die Eingabedatei führte fehlende Merkmale ausdrücklich als leer. Mit den
  Lesungen P1 und P3 direkt wären es nur die 860 Fälle mit allen acht Angaben gewesen, und bei mehreren Dateien wäre der Ansatz verloren gegangen. Beides ist im
  Skript behoben und getestet. Die vier Tabellen sind damit aus Ansatz, P1 und P3 Byte für Byte gleich neu entstanden.
- Erwartung am Testsatz: eher +1,3 bis +3,5 Punkte als die +5,4 aus dem Bestätigungsdrittel, weil die Grundtabelle dort eigene Fälle kannte.
- Der Vergleich gegen Opus' Kette der Testfälle (TK) beschreibt nur. Entschieden wird am Gold-Etikett.
- Nach dieser Messung wird am Testsatz nichts mehr ausgewählt. Weitere Fassungen werden außerhalb verglichen, gemessen wird dort nur eine vorher festgelegte.

### Ergebnis Änderung 2 (18 Uhr, einmal gemessen, `testsatz-aenderung2.txt`)

Passende Kette am Gold-Etikett, 704 Testfälle, neue gegen ausgelieferte Tabelle:

| Leser | neu | ausgeliefert | Unterschied |
|---|---|---|---|
| GeistBERT allein (Ansatz zählt mit) | 77,3 | 77,3 | 0,0 (−0,8 bis 0,9) |
| Haiku und GeistBERT | 79,7 | 82,3 | −2,6 (−4,8 bis −0,4) |
| Sonnet und GeistBERT | 82,7 | 81,6 | +1,0 (−0,9 bis 3,0) |

Änderung 2 ist damit **nicht bestätigt**, die ausgelieferte Tabelle bleibt. Mit Haikus Lesung der acht Merkmale wird die Wahl gesichert schlechter.

Nur beschreibend, gegen Opus' getrennte Lesung der Ketten (TK): Haiku und GeistBERT +1,3 (−0,9 bis 3,5), Sonnet und GeistBERT +4,3 (2,3 bis 6,2). Das Vorzeichen des Befunds
hängt also vom Leser der Merkmale ab und seine Größe vom Etikett. Dazu gehört: Opus' erste Wahl, direkt aus dem Text, passt nur in 83,1 % (80,1 bis 85,8) zum Gold.
Die App mit Sprachmodell und GeistBERT liegt dort bei rund 82 %. An diesem Maßstab ist kaum noch Verbesserung messbar.

Folgen nach den Regeln oben: Die acht Merkmale kommen nicht als Eingabefelder in die App, die Beschriftung aller 30.500 Trainingsfälle startet nicht. Die Merkmale stehen im
Facettenregister als „vorgesehen“, ihre Werte in `Z-AUFTRAG.md`. Am Testsatz wird nichts weiter ausgewählt.
