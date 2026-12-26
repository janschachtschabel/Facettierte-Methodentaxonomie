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
- **Auch als Stichentscheid nicht gesichert:** Nur bei knapper Wahl zwischen zwei Ketten den genannten Ansatz entscheiden zu lassen, ändert 31 bis 38 von 400 Fällen. Über alle
  Fälle sind das −0,2 Punkte mit Haiku (−2,2 bis 1,8) und +0,8 mit Sonnet (−1,0 bis 2,5), jeweils zusammen mit GeistBERT. Selbst mit dem von Opus gelesenen Ansatz sind es nur 1,2
  bis 2,0. Der Stichentscheid ist deshalb nicht eingebaut (`ergebnisse/knappe-ketten.json`).

## Lücken im Register

Die vier Kandidaten sind in 484 von 2.427 Fällen mit Ansatz die erste Wahl, also in jedem fünften: diskursiv 192, übend 155, fragend-entwickelnd 116, flipped 21. Drei von ihnen
gehören zu den sechs häufigsten Ansätzen. In 91 Fällen (3,6 %) passt keiner der 44. Sechs Familien (selbstbildungsorientiert, selbstorganisiert, adaptiv, Montessori, Freinet, schrittweise Verhaltensformung) sind nie die erste Wahl.

## Folgerung nach den Regeln des Messplans

- Ein einzelner Vorschlag reicht nicht (74,6 statt 75 %), zwei Vorschläge schon (86,6 statt 85 %). Auch GeistBERT allein erreicht das mit 86,5 %.
- Der Vorschlag entsteht aus den neun Merkmalen und dem Ansatzfeld und nennt die Merkmale, die ihn tragen. An der Kettenwahl ändert er nichts.
- Nennt ein Sprachmodell den Ansatz zusätzlich selbst, steigt der Wert auf 92 bis 95 %. Die Wege mit Sprachmodell nutzen das seit dem 26.12.2026 (nächster Abschnitt).

## In der App

Die App schlägt seit dem 26.12.2026 bis zu zwei Ansätze mit Gründen vor (Abschnitt „Passende didaktische Ansätze“, Feld `ansatzVorschlaege` in API und MCP). Die Tabelle
`data/ansatzwerte.json` lernt `scripts/kettenmodell/trainiere_ansatzwerte.py` aus allen 2.518 Fällen; die Prozentwerte oben stammen aus Durchläufen, in denen die geprüften Fälle nicht
zum Lernen dienten. Passt am ehesten kein Ansatz, bleibt der Vorschlag weg.

**Mindestens sieben der neun Merkmale müssen bekannt sein.** Je mehr fehlen, desto schlechter passt der Vorschlag: Einer von zweien passt bei neun bekannten Merkmalen in 87,8 %, bei
sieben in 77,3 %, bei fünf in 66,8 %, bei drei in 52,1 % (`fehlende_merkmale.py`, `ergebnisse/fehlende-merkmale.json`; alle 2.518 Fälle einschließlich „keiner“, deshalb leicht andere
Werte als oben). Fehlende Merkmale wie den Durchschnitt zu zählen, hilft erst bei drei oder vier bekannten und reicht auch dort nicht. An der ausgelieferten Kettentabelle geprüft, bringt
das nichts (−0,9 bis 0,0 Punkte, nicht gesichert), sie bleibt unverändert.

**Direkte Nennung durch ein Sprachmodell.** Im Weg mit Sprachmodell liest das Modell neben den neun Merkmalen den Ansatz selbst (Anfragefeld `ansatzfamilie`, höchstens zwei).
Die Nennung zählt neben der Tabelle zur Hälfte, bei zwei Nennungen zu gleichen Teilen; der Vorschlag nennt weiter die Merkmale und sagt dazu, dass das Modell ihn nennt. API und
MCP arbeiten genauso, dort liest das Modell der Nutzenden. Alle Werte mit Erklärung und Leseregeln stehen dafür an einer Stelle, dem Merkmalsblatt (`GET /api/stundenmerkmale`,
`describe_vocabulary` mit `feld: "stundenmerkmale"`), dasselbe Blatt geht an das Sprachmodell der App. Offen: Die Zahlen oben stammen aus getrennten Leseaufträgen, einem für die
Merkmale und einem für den Ansatz. Die App stellt beides in einem Auftrag; ob das gleich gut liest, ist noch nicht gemessen.

## Nachtrag: Helfen mehr Merkmale dem Ansatz? (26.12.2026)

### Messplan, vor dem Rechnen mit gelesenen Werten festgelegt

Anlass ist die Rechnung mit bekannten Werten (`parameterlisten/endgueltig/block-m.json`, 2.518 Fälle, fünffach geprüft): Der erste vorgeschlagene Ansatz passt aus neun Merkmalen in 72,8 %, aus allen 73
in 80,6 %. Bei den Ketten hielt ein solcher Gewinn mit echten Lesungen nicht.

- Fälle, Leser, Sätze und Lernarten wie in `parameterlisten/MEHRERE-LESER.md` (400 Entwicklungsfälle, gelernt an den übrigen), Maßstab ist die Ansatzlesung von Opus (`A.jsonl`).
- Verglichen wird, ob der erste und ob einer der ersten beiden Vorschläge passt, dazu dasselbe mit der direkten Nennung des Sprachmodells zur Hälfte, wie in der App.
- In Frage für die App kommen weitere Merkmale nur, wenn sie mit direkter Nennung bei Haiku und GeistBERT gesichert gewinnen. Sonst bleiben die neun, und der Gewinn bei bekannten Werten zählt
  nur für die Auswahl der Merkmale, die beschriftet werden.

### Ergebnis

Gelernt an lückenhaften Zeilen, in Klammern der Unterschied zu neun Merkmalen mit 95-%-Bereich, fett wenn gesichert (`mehrere_leser.py`, alle Zahlen in `parameterlisten/endgueltig/mehrere-leser-ansatz.json`):

| Leser | erster Vorschlag passt, neun | alle 73 | einer von zweien passt, neun | alle 73 |
|---|---:|---:|---:|---:|
| GeistBERT | 72,0 | **75,8 (+3,8; 0,8 bis 6,7)** | 86,0 | 87,0 (+1,0; −1,2 bis 3,2) |
| Haiku und GeistBERT | 73,5 | **77,8 (+4,2; 0,6 bis 7,9)** | 86,0 | **90,0 (+4,0; 1,3 bis 6,7)** |
| Haiku und GeistBERT, dazu direkt genannt (so in der App) | 81,0 | 81,5 (+0,5; −1,2 bis 2,2) | 93,2 | 93,2 (+0,0; −1,6 bis 1,6) |
| Sonnet und GeistBERT | 77,0 | **81,8 (+4,8; 1,3 bis 8,2)** | 87,2 | **92,0 (+4,8; 1,8 bis 7,7)** |
| Sonnet und GeistBERT, dazu direkt genannt | 86,8 | 86,2 (−0,5; −2,2 bis 1,2) | 94,0 | 95,0 (+1,0; −0,5 bis 2,5) |

- **Aus den Merkmalen allein verbessert der volle Satz den Ansatz auch mit echten Lesungen.** Bei den Ketten war das nicht so. GeistBERT gewinnt schon mit den fünfzehn Merkmalen, die es heute liest.
- **Mit direkter Nennung bleibt davon nichts übrig.** Nach der Regel oben bleibt die App deshalb bei neun Merkmalen. Der Weg ohne Sprachmodell ist der, dem mehr Merkmale nützen würden;
  dort ist aber nur der erste Vorschlag gesichert besser, nicht „einer von zweien“, und die App zeigt zwei.
- **Lückenfest lernen ist hier Pflicht.** Sonst fällt GeistBERT mit allen Merkmalen auf 55,0 % zurück, weil ihm die übrigen fehlen.

### Die 15 Methodenmerkmale (Block M, bekannte Werte)

| Ziel | neun | neun und 15 | alle 73 | alle 73 und 15 |
|---|---:|---:|---:|---:|
| Kette | 88,1 | 88,6 | 91,7 | 91,9 |
| Ansatz | 72,8 | 76,0 | 80,6 | 81,1 |

Zu den neun bringen sie dem Ansatz +3,2; 2,0 bis 4,4 Punkte, der Kette +0,5; −0,3 bis 1,4. Neben allen 73 ist beides nicht mehr gesichert. Einzelwerte: `block-m.json`.
