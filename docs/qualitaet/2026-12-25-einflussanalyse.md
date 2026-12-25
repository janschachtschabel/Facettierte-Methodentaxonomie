# Einfluss der Parameter auf Ketten- und Methodenwahl (2026-12-25)

Der Messplan wurde vor der Rechnung festgelegt (`docs/superpowers/plans/2026-12-25-einflussanalyse.md`, Commit bdd0a09). Alle Tabellen stehen in `evaluation/einfluss/tabellen.md`. Es wurden nur vorhandene Beschriftungen genutzt.

## 1 Ergebnis in Kürze

1. **Kettenwahl:** Fünf Parameter tragen 80 bis 88 % des erklärten Zusammenhangs: Zielart, Hauptarbeitsform, Arbeitsgegenstand, Ausgangspunkt und Lernhandlung. Das gilt in allen drei Datensätzen. Synthetisch steht die Zielart vorn, in den WLO-Praxiseinträgen stehen es Hauptarbeitsform und Arbeitsgegenstand. In den getrennt beurteilten WLO-Plänen hat die Zielart den höchsten Punktwert, die Rangfolge der fünf ist dort aber nicht gesichert.
2. **Die Merkmale überlappen stark.** Allein erklärt die Zielart in den beurteilten WLO-Plänen 17 % der Streuung, zusätzlich zu allen anderen nur noch 2 %. „Ein Merkmal weglassen“ unterschätzt deshalb jeden einzelnen Einfluss.
3. **Methodenwahl:** Die zwölf Parameter erklären nur rund 11 bis 12 % der Methoden. Welche Methode in einer Stunde steht, lässt sich aus diesen Angaben mit einem linearen Modell also überwiegend nicht ableiten. Am meisten sagen Hauptarbeitsform, Arbeitsgegenstand, Sozialform und Lernhandlung.
4. **Die App nutzt für die Methoden andere Hebel:** Bei fester Kette ändern vor allem Zeit, Fachbereich, Bildungsstufe, Ansatz und Interaktion die Methoden. Die sieben Stundenmerkmale wirken fast nur über die Kette (höchstens 2 % der Schritte ändern sich bei fester Kette).
5. **Vom Modell mitgeprägt?** Gibt dasselbe Modell Merkmale und Kette an, erklären die Parameter 34,8 statt 31,9 %. Der Unterschied von 3,0 Punkten (−1,6 bis 8,2) ist nicht gesichert. Eine Prüfung durch Menschen ersetzt das nicht, weil alle Beurteilungen von Claude-Modellen stammen.
6. **Sechs weitere Merkmale bringen kaum etwas dazu** (Lernzielniveau, Weltbezug, Repräsentation, Vorwissen, Ansatz, Anleitungsgrad): synthetisch 1,3 Punkte bei der Kette und 0,7 bei den Methoden, in den echten Plänen kein messbarer Zusatz. Am ehesten zählt der Ansatz.

## 2 Daten

| Satz | Fälle | Merkmale von | Kette von | Methoden |
|---|---:|---|---|---|
| synthetisch | 29.712 (23.818 zum Lernen, 5.894 zum Messen) | Sonnet 5.6 | Sonnet 5.6 | 4,7 je Ablauf |
| WLO-Praxis | 2.028 | Sonnet 5.6 | Sonnet 5.6 | 1.674 Fälle, 1,5 je Fall |
| WLO-Gold | 470 echte Stundenpläne | Haiku, Rahmen Fable | Fable, blind | keine |
| Methoden-Gold | 40 Szenarien | Haiku und Fable | vorgegeben | akzeptable Methoden je Schritt |

Der synthetische Hauptsatz lässt die 4.977 Kita-Abläufe weg, weil Bildungsstufe und Planungsprofil dort leer sind. Mit ihnen bleibt der erklärte Anteil gleich (43,7 statt 43,8 %). In WLO-Praxis fehlen Werte, bei denen zwei Lesungen voneinander abwichen; unklare Fälle sind dort also seltener, und der erklärte Anteil fällt höher aus als an beliebigen Einträgen.

## 3 Maß

Gemessen wird, welchen Anteil der Streuung der Zielgröße ein lineares Modell auf nicht gelernten Fällen erklärt. Der Shapley-Wert verteilt diesen Anteil auf die Parameter: Er mittelt, was ein Parameter in jeder der 4.096 möglichen Kombinationen beiträgt, und teilt Überlappungen gerecht auf. Klammern sind 95-%-Bereiche. Das Kappa sagt, wie einheitlich zwei Lesungen einen Parameter bestimmen. Ein uneinheitlich gelesener Parameter wirkt schwächer, als er ist.

## 4 Kettenwahl

![Anteil je Parameter an der Ketten- und Methodenwahl](2026-12-25-einflussanalyse.svg)

Prozentpunkte erklärter Streuung (Shapley), mit 95-%-Bereich:

| Parameter | synthetisch (29712) | WLO-Praxis (2028) | WLO-Gold (470) | Kappa |
|---|---:|---:|---:|---:|
| Zielart | 10,1 (9,6 bis 10,6) | 9,6 (8,8 bis 10,4) | 6,1 (3,7 bis 9,2) | 0,71 |
| Hauptarbeitsform | 8,2 (7,7 bis 8,7) | 17,7 (16,3 bis 19,0) | 3,5 (1,7 bis 5,8) | 0,72 |
| Arbeitsgegenstand | 6,2 (5,8 bis 6,6) | 15,5 (14,4 bis 16,8) | 3,8 (1,8 bis 6,0) | 0,72 |
| Ausgangspunkt | 5,5 (5,2 bis 5,8) | 7,4 (6,7 bis 8,1) | 3,0 (1,5 bis 4,8) | 0,77 |
| Lernhandlung | 5,0 (4,7 bis 5,3) | 7,1 (6,4 bis 7,8) | 3,2 (1,2 bis 5,3) | 0,60 |
| Stundenprodukt | 2,3 (2,1 bis 2,5) | 2,4 (2,1 bis 2,8) | 2,2 (0,8 bis 3,9) | 0,60 |
| Fachbereich | 2,0 (1,8 bis 2,2) | 2,3 (1,9 bis 2,6) | 0,9 (−0,3 bis 2,1) | 0,97 |
| Sozialform | 1,7 (1,5 bis 1,9) | 2,0 (1,4 bis 2,5) | 0,6 (−0,6 bis 1,7) | 0,59 |
| Bildungsstufe | 1,4 (1,3 bis 1,5) | 0,2 (0,1 bis 0,3) | 0,3 (−0,6 bis 1,0) | 1,00 |
| Planungsprofil | 1,2 (1,0 bis 1,2) | 0,1 (−0,0 bis 0,2) | 0,5 (−0,0 bis 1,0) | 1,00 |
| Stundenfunktion | 0,2 (0,1 bis 0,3) | 0,9 (0,7 bis 1,1) | −0,5 (−1,0 bis 0,1) | 0,72 |
| Vorlauf | −0,0 (−0,0 bis 0,0) | 0,0 (−0,1 bis 0,1) | 0,3 (−0,1 bis 0,8) | 1,00 |
| **zusammen** | 43,8 (42,7 bis 45,0) | 65,1 (63,2 bis 67,1) | 23,9 (17,4 bis 29,7) |  |

**Gestützt** nach der vorab festgelegten Regel (synthetisch und WLO-Gold über null): Zielart, Hauptarbeitsform, Arbeitsgegenstand, Ausgangspunkt, Lernhandlung und Stundenprodukt.

**Passende Kette.** Eine logistische Regression trifft in den WLO-Gold-Plänen mit allen Parametern in 79,1 % eine passende Kette, mit der Zielart allein ebenfalls in 79,1 %, ohne jede Angabe (immer Konzeptaufbau) in 54,5 %. Synthetisch sind es 92,1 %, 83,4 % und 36,7 %.

Für die Methoden lässt sich die Regel nicht anwenden, weil WLO-Gold keine Methoden enthält.

**Rahmen.** Bildungsstufe, Fachbereich und Planungsprofil sagen in den echten Plänen kaum etwas über die Kette. Im früheren Bericht vom 17.12. kostete der Fachbereich beim Weglassen am meisten (4,5 Punkte). Dort fehlten Zielart und die Stundenmerkmale, der Fachbereich stand also teils stellvertretend für sie.

## 5 Methodenwahl

Prozentpunkte erklärter Streuung (Shapley), mit 95-%-Bereich:

| Parameter | synthetisch (29651) | WLO-Praxis (1674) | Kappa |
|---|---:|---:|---:|
| Arbeitsgegenstand | 1,4 (1,3 bis 1,5) | 2,6 (2,2 bis 3,1) | 0,72 |
| Sozialform | 1,4 (1,2 bis 1,5) | 1,8 (1,3 bis 2,2) | 0,59 |
| Hauptarbeitsform | 1,3 (1,2 bis 1,4) | 3,7 (3,3 bis 4,3) | 0,72 |
| Lernhandlung | 1,3 (1,1 bis 1,4) | 1,6 (1,1 bis 2,2) | 0,60 |
| Bildungsstufe | 1,2 (1,1 bis 1,3) | 0,0 (−0,1 bis 0,1) | 1,00 |
| Zielart | 1,0 (0,9 bis 1,1) | 0,8 (0,5 bis 1,0) | 0,71 |
| Ausgangspunkt | 0,8 (0,8 bis 0,9) | 0,4 (0,2 bis 0,6) | 0,77 |
| Fachbereich | 0,8 (0,8 bis 0,9) | 0,7 (0,4 bis 0,9) | 0,97 |
| Stundenprodukt | 0,7 (0,6 bis 0,8) | 0,3 (0,2 bis 0,5) | 0,60 |
| Planungsprofil | 0,6 (0,5 bis 0,6) | −0,1 (−0,2 bis −0,0) | 1,00 |
| Stundenfunktion | 0,1 (0,0 bis 0,1) | −0,1 (−0,2 bis 0,0) | 0,72 |
| Vorlauf | −0,0 (−0,0 bis 0,0) | 0,1 (−0,1 bis 0,2) | 1,00 |
| **zusammen** | 10,6 (10,3 bis 10,9) | 11,8 (10,3 bis 13,0) |  |

**Über die Kette hinaus.** Die Kette allein erklärt synthetisch 6,0 % und in WLO-Praxis 9,7 % der Methoden, Kette und Parameter zusammen 11,0 und 12,2 %. Ist die Kette bekannt, bringen synthetisch Bildungsstufe (1,6), Arbeitsgegenstand (1,5), Sozialform (1,3) und Lernhandlung (1,3 Punkte) am meisten dazu, in WLO-Praxis Hauptarbeitsform (1,6), Sozialform (1,3) und Lernhandlung (1,0). Sozialform und Lernhandlung stehen in beiden Sätzen vorn.

Ein Teil ist Definition: Wer „Partner“ als Sozialform liest, findet auch eher Think-Pair-Share.

## 6 Eingriff in der App

470 WLO-Gold-Pläne mit allen bekannten Feldern und Text. Je Feld wurde einmal der Wert entfernt und einmal durch den eines anderen Falls ersetzt. Kettenmodell und Wertetabelle kannten die geprüften Fälle nicht.

| Feld (fremder Wert eingesetzt) | Pläne | andere Kette (%) | andere Methoden bei fester Kette (%) | passende Kette (Punkte) |
|---|---:|---:|---:|---:|
| vorlauf | 470 | 58,3 (53,8 bis 62,5) | 1,6 (0,8 bis 2,5) | −39,6 (−44,5 bis −35,1) |
| zeitMin | 334 | 2,1 (0,6 bis 3,9) | 45,0 (42,1 bis 47,7) | 0,0 (−1,2 bis 1,2) |
| arbeitsgegenstand | 470 | 26,4 (22,6 bis 30,2) | 0,7 (0,2 bis 1,2) | −3,8 (−7,4 bis −0,2) |
| zielart | 470 | 23,8 (20,0 bis 27,7) | 1,7 (0,9 bis 2,7) | −5,5 (−8,7 bis −2,3) |
| fachbereich | 433 | 7,6 (5,3 bis 10,2) | 19,7 (17,5 bis 22,0) | −4,2 (−6,5 bis −2,1) |
| ausgangspunkt | 470 | 23,2 (19,4 bis 26,8) | 0,4 (0,1 bis 0,7) | −4,5 (−7,9 bis −1,3) |
| ansatz | 219 | 0,0 (0,0 bis 0,0) | 23,0 (19,9 bis 26,1) | 0,0 (0,0 bis 0,0) |
| bildungsstufe | 429 | 0,2 (0,0 bis 0,7) | 22,7 (20,3 bis 25,0) | 0,2 (0,0 bis 0,7) |
| handlung | 470 | 19,6 (16,0 bis 23,2) | 2,3 (1,4 bis 3,4) | −3,8 (−7,0 bis −1,1) |
| hauptarbeitsform | 470 | 20,0 (16,6 bis 23,6) | 0,4 (0,1 bis 0,8) | −4,0 (−7,0 bis −1,3) |
| interaktion | 91 | 0,0 (0,0 bis 0,0) | 19,4 (14,8 bis 24,4) | 0,0 (0,0 bis 0,0) |
| sozialform | 470 | 18,1 (14,5 bis 21,3) | 0,4 (0,1 bis 0,7) | −3,0 (−5,7 bis −0,2) |
| stundenprodukt | 470 | 17,0 (13,8 bis 20,4) | 0,2 (0,0 bis 0,5) | −2,1 (−5,1 bis 0,9) |
| stundenfunktion | 470 | 15,7 (12,6 bis 18,9) | 0,5 (0,1 bis 1,0) | −4,5 (−7,4 bis −1,7) |
| weltbezug | 228 | 0,0 (0,0 bis 0,0) | 14,6 (12,1 bis 17,1) | 0,0 (0,0 bis 0,0) |
| reichweite | 353 | 0,0 (0,0 bis 0,0) | 8,3 (6,5 bis 10,1) | 0,0 (0,0 bis 0,0) |
| maxTechnik | 279 | 0,4 (0,0 bis 1,1) | 5,6 (3,9 bis 7,3) | 0,0 (0,0 bis 0,0) |
| lernzielniveau | 441 | 0,0 (0,0 bis 0,0) | 4,4 (3,4 bis 5,5) | 0,0 (0,0 bis 0,0) |
| lernfunktion | 396 | 0,0 (0,0 bis 0,0) | 0,0 (0,0 bis 0,0) | 0,0 (0,0 bis 0,0) |
| planungsprofil | 454 | 0,0 (0,0 bis 0,0) | 0,0 (0,0 bis 0,0) | 0,0 (0,0 bis 0,0) |

Felder mit weniger als 200 Plänen stehen bis auf Interaktion nur in `tabellen.md`, ebenso das Weglassen und der Lauf ohne Text.

- **Kette:** Der Vorlauf (Selbstlernphase ja oder nein) schaltet als einzelner Wert am stärksten: Ein falscher Vorlauf ändert in 58 % der Fälle die Kette und kostet 40 Punkte passende Ketten. In den Daten sagt er wenig, weil die Selbstlernphase selten ist. Danach folgen Arbeitsgegenstand, Zielart und Ausgangspunkt.
- **Methoden:** Zeit, Fachbereich, Bildungsstufe und Ansatz ändern bei gleicher Kette jeweils rund ein Fünftel bis knapp die Hälfte der Schritte.
- **Ohne Wirkung:** Planungsprofil und Lernfunktion ändern in keinem Fall Kette oder Methoden, obwohl sie als Anfragefelder angenommen werden.
- **Fehlende Felder:** Zeit, Bildungsstufe und Fachbereich liest die App aus dem Text nach. Weglassen schadet deshalb kaum, solange der Text sie nennt.
- **Methoden-Gold:** Falsche Zeit, Stufe oder falscher Fachbereich senken die Quote akzeptabler Methoden um 6 bis 7 Punkte; bei Zeit und Fachbereich schließt der Bereich die Null nur knapp aus. Die Stundenmerkmale ändern dort nichts (40 Szenarien, feste Kette).

**Lücke zwischen Daten und App:** Hauptarbeitsform, Arbeitsgegenstand und Sozialform sagen in den Daten auch bei bekannter Kette etwas über die Methoden, in der App wirken sie auf die Methoden nicht. Für den Arbeitsgegenstand wurde das am 17.12. schon geprüft und brachte in der App keinen Gewinn (Bericht 4.10). Hauptarbeitsform und Sozialform wurden damals nur im statistischen Modell geprüft (61,4 % gegen 56,4 % bei der Hauptarbeitsform, p = 0,05; Sozialform ohne Gewinn, Bericht 4.8), nicht einzeln in der App.

## 7 Verteilungen

Zahlen je Wert in `evaluation/einfluss/verteilung.csv`, Kennwerte in `verteilung.json`.

| | synthetisch | WLO-Einträge | WLO-Gold |
|---|---:|---:|---:|
| Fälle | 34.689 | 3.981 | 470 |
| Teilschritte je Ablauf (Mittel) | 9,9 | 3,3 | 4,5 |
| davon Schritte im Lernweg (ohne Organisation und Varianten) | 8,7 | 3,2 | – |
| aufeinanderfolgende gleiche Funktion zusammengefasst | 6,6 | 2,9 | – |
| verschiedene Lernfunktionen | 5,4 | 2,9 | – |
| Dauer in Minuten, wo jede Phase eine Angabe hat (Median) | 60 (17.482 Fälle) | – | 75 (242 Fälle) |
| Methoden je Fall | 4,4 | 1,3 | – |
| verschiedene Methoden (von 424) | 237 | 300 | – |
| verschiedene Ketten | 37 | 37 | 26 |
| häufigste Kette: Konzeptaufbau | 17,3 % | 16,4 % | 32,8 % |

- **Phasenzahl:** Die drei Sätze zählen Verschiedenes. Bei WLO-Gold sind es die Phasen, die die Lehrkraft im Original nennt (die früher genannten 4,4 stammen aus den ersten 178 dieser Pläne). Die WLO-Einträge enthalten auch einzelne Aktivitäten (2,3 Schritte) und Reihen; Stunden haben dort 3,6 Schritte. Die Anweisung erlaubte höchstens acht.
- **Synthetische Abläufe sind gleichförmig:** 73 % enthalten ein Exit-Ticket, 30 % Think-Pair-Share, und zehn Methoden machen die Hälfte aller Zuordnungen aus. In den WLO-Einträgen liegt die häufigste Methode (geleitetes Experiment) bei 6 %, zehn Methoden machen 24 % aus.
- **Schwerpunkte:** Synthetisch dominiert Üben und Anwenden (38 % der Hauptarbeitsformen), in WLO sind es Gestalten (18 %) und Erarbeiten durch Zuhören (17 %).
- **Kein Befund** ist die gleiche Zahl je Bildungsstufe in den synthetischen Abläufen, sie war vorgegeben. Mehrere Ketten und Methoden wurden aus diesen Daten heraus ergänzt; dass der Katalog sie abdeckt, ist deshalb kein unabhängiger Beleg.
- **Vergleichbarkeit:** Für WLO galten engere Regeln (höchstens sechs Methoden und zwei Ansätze, Gruppenarbeit und Unterrichtsgespräch nicht als Methode). Die Zahlen je Fall sind zwischen den Sätzen nicht direkt vergleichbar.

## 8 Sechs weitere Merkmale

Sonnet 5.6 hat Lernzielniveau, Weltbezug, Repräsentation, Vorwissen, Ansatz und Anleitungsgrad aus den Kurzanfragen aller 34.689 Abläufe gelesen (Auftrag und Protokoll: PR 114). Fragen und Rechenweg standen vor der Rechnung im Messplan. Prozent erklärter Streuung, WLO-Gold ohne Anleitungsgrad:

| Bekannt | Kette, synthetisch | Methoden, synthetisch | Kette, WLO-Gold |
|---|---:|---:|---:|
| zwölf Parameter | 43,8 (42,8 bis 45,0) | 10,6 (10,3 bis 11,0) | 23,9 (17,4 bis 29,7) |
| nur die neuen | 19,3 (18,7 bis 20,1) | 6,2 (6,0 bis 6,5) | 12,7 (8,6 bis 16,6) |
| alle | 45,1 (44,2 bis 46,2) | 11,3 (11,0 bis 11,7) | 23,1 (16,2 bis 29,9) |
| Zusatz der neuen | 1,3 (1,1 bis 1,5) | 0,7 (0,6 bis 0,8) | −0,8 (−3,3 bis 1,8) |
| zwölf und Kette | – | 11,0 (10,8 bis 11,4) | – |
| alle und Kette | – | 11,6 (11,3 bis 12,0) | – |
| Zusatz der neuen, Kette bekannt | – | 0,6 (0,5 bis 0,7) | – |

- **Überwiegend dieselbe Information:** Allein erklären die sechs synthetisch 19,3 % der Kette, zusätzlich zu den zwölf aber nur 1,3 Punkte.
- **Ansatz** ist das stärkste der sechs: im Shapley-Wert über alle 18 Parameter Platz sechs bei der Kette (3,2 Punkte), bei den Methoden gleichauf mit Lernhandlung, Sozialform und Bildungsstufe (1,0). Als Zusatz bleiben 0,8 und 0,3 Punkte.
- **Vorwissen und Anleitungsgrad** sagen fast nichts. Vorwissen steht nur in 42 % der Anfragen, der Anleitungsgrad ist zu rund drei Vierteln „geleitet“.
- **Gestützt ist nach der vorab festgelegten Regel keines:** In WLO-Gold schließt kein Bereich die Null aus, das Lernzielniveau verfehlt es knapp. Dort sind die Angaben aber lückenhaft (Lernzielniveau 94 %, Weltbezug 49 %, Ansatz 47 %, Vorwissen 34 %, Repräsentation 32 %) und nach einer anderen Anweisung gelesen. Ein kleiner Einfluss ist damit nicht ausgeschlossen.
- **Die Rangfolge der ersten fünf Parameter bei der Kette bleibt synthetisch gleich.**
- **In der App** wirkt der Ansatz stärker als in den Daten: Ein fremder Ansatz ändert bei fester Kette 23 % der Methoden (Abschnitt 6).

Der Fehler durch die gezogenen Reihenfolgen liegt je Parameter bei höchstens 0,17 Punkten (Standardfehler). Alle Werte je Merkmal stehen in `evaluation/einfluss/tabellen.md`.

## 9 Grenzen

- Alle Merkmale, Ketten und Methoden stammen von Claude-Modellen. Menschliche Urteile fehlen. Für das Paper wäre eine von Fachpersonen beurteilte Stichprobe der wichtigste nächste Beleg.
- Die Zielart ist Teil der Kettendefinition. Ihr Anteil ist damit teils vorgegeben.
- WLO-Gold hat 470 Fälle auf 26 Ketten; die Bereiche sind breit, und die Rangfolge der vorderen fünf ist dort nicht gesichert.
- Zusammenhang ist keine Ursache. Abschnitt 6 misst Wirkung, aber nur die der App.
- Ein lineares Modell sieht keine Wechselwirkungen zwischen Parametern.
- In den Abläufen standen je Methodenstelle höchstens fünf Kandidaten zur Wahl. Eine fehlende Methode heißt nicht, dass sie nicht vorkommt.
- Sonnet hat Kurzanfrage, Kette und Stundenmerkmale der synthetischen Abläufe im selben Aufruf geschrieben. Zusammenhänge können dort zu stark aussehen, auch bei den sechs weiteren Merkmalen, die später aus der Kurzanfrage gelesen wurden.

**Abweichung vom Messplan:** Die 95-%-Bereiche werden um den Punktwert gelegt, weil reine Bootstrap-Quantile durch die kleinere Lernmenge zu tief lagen. Entdeckt nach dem ersten Lauf, Punktwerte unverändert. Die Verteilungen kamen auf Jans Wunsch dazu.

## 10 Nachrechnen

```
python scripts/einfluss/zusammenhang.py <paket> <eingang> evaluation/einfluss/zusammenhang.json
python scripts/einfluss/eingriff.py <paket> evaluation/einfluss/eingriff.json
python scripts/einfluss/verteilung.py <paket> <eingang> evaluation/einfluss/verteilung.json evaluation/einfluss/verteilung.csv
python scripts/einfluss/weitere.py <paket> <eingang> <sechs-merkmale.jsonl> evaluation/einfluss/weitere-merkmale.json
python scripts/einfluss/bericht.py evaluation/einfluss/zusammenhang.json evaluation/einfluss/eingriff.json docs/qualitaet/2026-12-25-einflussanalyse.svg evaluation/einfluss/weitere-merkmale.json > evaluation/einfluss/tabellen.md
```

`<paket>` ist das Trainingspaket vom 25.12.2026, `<eingang>` der Ordner mit den Zuordnungen je Ablauf. `<sechs-merkmale.jsonl>` ist die Beschriftung der sechs Merkmale. Alle drei enthalten Falldaten und liegen nicht im Repo; ihre SHA-256-Prüfsummen, Softwarestände und Startwerte stehen in den Ergebnisdateien. `zusammenhang-kreuztabelle.csv` enthält die Häufigkeiten Parameterwert × Kette und × Methode (Zellen ab fünf Fällen) zur freien Nachnutzung.
