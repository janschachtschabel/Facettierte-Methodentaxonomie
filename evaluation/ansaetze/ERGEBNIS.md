# Didaktischer Ansatz: Vorhersagekraft und Erkennung (26.12.2026)

Messplan: `docs/superpowers/plans/2026-12-26-didaktische-ansaetze.md`, vor den Lesungen festgelegt. Zahlen: `ergebnisse/*.json`, Lesungen ohne Texte: `lesungen/`.

Maßstab ist eine eigene Lesung von Opus 5.6: je Fall der erste und der zweite passende Ansatz aus 44 (40 Ansatzfamilien des Registers, vier Kandidaten). „Passend“ heißt:
eine dieser beiden Wahlen. Liest Opus 200 Fälle ein zweites Mal, nennt es in 85 % denselben ersten Ansatz, in 95 % einen passenden. Menschliche Urteile fehlen.

## Vorhersagekraft bei bekannten Werten (gelernt an 1.648, geprüft an 870 Fällen)

| Bekannt sind | erster Vorschlag passt | einer von zwei | einer von drei |
|---|---:|---:|---:|
| nichts, immer die häufigsten Ansätze | 26,4 | 33,2 | 44,9 |
| nur die Sozialform | 32,9 | 47,7 | 55,2 |
| was am Anfang steht, wer entscheidet, wie offen das Problem ist (drei Achsen) | 49,9 | 64,8 | 74,5 |
| nur das Ansatzfeld (12 Werte) | 57,4 | 71,8 | 80,1 |
| nur die Kette | 64,4 | 79,5 | 86,1 |
| die neun Merkmale der Kettenwahl | 71,5 | 84,3 | 90,5 |
| **neun Merkmale und Ansatzfeld** | **74,6** | **86,6** | **92,0** |
| dazu die Kette | 76,0 | 89,2 | 93,0 |
| dazu die Kette und die fünf übrigen Merkmale, die GeistBERT liest | 76,9 | 89,4 | 93,8 |
| neun, Ansatzfeld und acht ausgewählte weitere Merkmale | 79,0 | 90,3 | 94,6 |
| neun und alle 30 bestätigten weiteren Merkmale | 79,8 | 92,1 | 96,0 |

Einzeln am stärksten sind Hauptarbeitsform (56 %), Ansatzfeld (54 %), Lernhandlung (51 %), Zielart (50 %) und Ausgangspunkt (49 %), am Auswahlteil gemessen. Zusätzlich zu
neun und Ansatzfeld helfen der Reihe nach: Reihenfolge von Erklären und Anwenden, Lernen durch Erfahrung, Rolle der Lernenden, Praxisnähe, Art der Zusammenarbeit,
Strittigkeit, fachliche Arbeitsweise, Aufhänger. Die Zahlen mit Kette, GeistBERT-Merkmalen und acht ausgewählten stammen aus der Folgerechnung und sind etwas zu günstig,
weil das Bestätigungsdrittel dabei ein zweites Mal diente.

## Was stimmt an den Behauptungen der Vorschlagslisten?

- **„Drei Achsen reichen für die Grobzuordnung“:** hier nicht. Sie treffen 49,9 %, die neun Merkmale 71,5 %. Kombinationen der Achsen bringen fast nichts (+0,6).
- **„Was am Anfang steht, ist das trennschärfste Einzelmerkmal“:** stark, aber die Hauptarbeitsform trennt besser (56 gegen 49 %).
- **„Die Sozialform allein sagt den Ansatz kaum vorher“:** stimmt weitgehend, 32,9 gegen 26,4 % ohne jede Angabe.
- **„Die Reihenfolge von Vermittlung und Anwendung zählt“:** ja, sie ist die beste Ergänzung zu den heutigen Merkmalen. Der Gewinn an Treffern ist klein (+1,3, nicht gesichert).

## Technische Erkennung (400 WLO-Stunden)

| Weg | erster Vorschlag passt | einer von zwei | einer von drei |
|---|---:|---:|---:|
| Merkmale bekannt (Opus liest sie) | 76,5 | 88,8 | 93,0 |
| **GeistBERT liest die Merkmale, ohne Sprachmodell** | **74,0** | **86,5** | **89,8** |
| Haiku und GeistBERT lesen die Merkmale | 75,8 | 88,5 | 93,5 |
| Sonnet und GeistBERT lesen die Merkmale | 78,5 | 88,5 | 91,0 |
| Haiku nennt den Ansatz direkt | 80,2 | | |
| Sonnet nennt den Ansatz direkt | 86,0 | | |
| Haiku und GeistBERT, Merkmale und direkte Nennung je zur Hälfte | 80,8 | 92,5 | 96,0 |
| Sonnet und GeistBERT, Merkmale und direkte Nennung je zur Hälfte | 86,5 | 94,5 | 97,5 |

Der Bereich um jede Zahl beträgt rund ±4 Punkte beim ersten und ±3 beim zweiten Vorschlag. Beim Lesen der Merkmale geht wenig verloren: GeistBERT liegt 2,5 Punkte unter den
bekannten Werten. Die Lücke ist die Tabelle selbst, sie kennt nur zehn Merkmale. Die fünf übrigen GeistBERT-Merkmale und die Kette bringen gelesen nichts (74,0 und 86,8 %).

Das zwölfwertige Ansatzfeld liest GeistBERT in 54,5 % genau wie Opus, Sonnet in 62,0, Haiku in 52,8 %. Mindestens einen Wert gemeinsam haben sie in 74 bis 80 %.

## Hilft der Ansatz der Kettenwahl?

- **Bei bekannten Werten ja:** neun Merkmale 87,2 %, mit Ansatzfeld 88,5 %, mit Ansatzfeld und Familie 90,1 % (+2,9; 1,2 bis 4,5). Opus hat allerdings Kette und Familie gelesen,
  wenn auch in getrennten Aufrufen. Das kann den Zusammenhang verstärken.
- **Mit wirklich gelesenem Ansatz nein:** Nennt Haiku die Familie, sinkt der Anteil passender Ketten um 3,0 Punkte (−5,6 bis −0,4), bei Sonnet um 1,2 (−3,7 bis 1,2, nicht gesichert).
  Der Ansatz geht deshalb nicht in die Kettenwahl ein.

## Lücken im Register

Die vier Kandidaten sind in 484 von 2.427 Fällen mit Ansatz die erste Wahl, also in jedem fünften: diskursiv 192, übend 155, fragend-entwickelnd 116, flipped 21. Drei von ihnen
gehören zu den sechs häufigsten Ansätzen. In 91 Fällen (3,6 %) passt keiner der 44. Sechs Familien (selbstbildungsorientiert, selbstorganisiert, adaptiv, Montessori, Freinet, schrittweise Verhaltensformung) sind nie die erste Wahl.

## Folgerung nach den Regeln des Messplans

- Ein einzelner Vorschlag reicht nicht (74,6 statt 75 %), zwei Vorschläge schon (86,6 statt 85 %). Auch GeistBERT allein erreicht das mit 86,5 %.
- Der Vorschlag entsteht aus den neun Merkmalen und dem Ansatzfeld und nennt die Merkmale, die ihn tragen. An der Kettenwahl ändert er nichts.
- Nennt ein Sprachmodell den Ansatz zusätzlich selbst, steigt der Wert auf 92 bis 95 %. Das ist die nächste Stufe für die Wege mit Sprachmodell.

## In der App

Die App schlägt seit dem 26.12.2026 bis zu zwei Ansätze mit Gründen vor (Abschnitt „Passende didaktische Ansätze“, Feld `ansatzVorschlaege` in API und MCP). Die Tabelle
`data/ansatzwerte.json` lernt `scripts/kettenmodell/trainiere_ansatzwerte.py` aus allen 2.518 Fällen; die Prozentwerte oben stammen aus Durchläufen, in denen die geprüften Fälle nicht
zum Lernen dienten. Passt am ehesten kein Ansatz, bleibt der Vorschlag weg.

**Mindestens sieben der neun Merkmale müssen bekannt sein.** Je mehr fehlen, desto schlechter passt der Vorschlag: Einer von zweien passt bei neun bekannten Merkmalen in 87,8 %, bei
sieben in 77,3 %, bei fünf in 66,8 %, bei drei in 52,1 % (`fehlende_merkmale.py`, `ergebnisse/fehlende-merkmale.json`; alle 2.518 Fälle einschließlich „keiner“, deshalb leicht andere
Werte als oben). Fehlende Merkmale wie den Durchschnitt zu zählen, hilft erst bei drei oder vier bekannten und reicht auch dort nicht. An der ausgelieferten Kettentabelle geprüft, bringt
das nichts (−0,9 bis 0,0 Punkte, nicht gesichert), sie bleibt unverändert.
