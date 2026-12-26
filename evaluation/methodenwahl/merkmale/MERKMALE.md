# Welche Merkmale braucht die Wahl von Einzelmethoden und Großmethoden? (26.12.2026)

Grundlage für die gemeinsame Merkmalsliste vor der großen Beschriftung und dem nächsten GeistBERT-Training. Getrennt ausgewiesen sind der Nutzen bei bekannten Werten und die Lesbarkeit.

## Ergebnis

1. **Einzelmethoden brauchen mehr Merkmale als die Kette.** Mit allen 64 weiteren Merkmalen steht die verwendete Methode in 56,5 statt 49,4 % unter den ersten fünf (+7,1; 5,8 bis 9,2). Die zwölf gesetzten Merkmale bringen davon 5,6 Punkte.
2. **Der Gewinn bleibt mit gelesenen Werten, ist aber kleiner.** Liest Haiku alle 73, sind es 53,3 statt 49,3 % (+4,0; 0,4 bis 7,6). GeistBERT kommt mit den 18 Merkmalen, die er heute schon liest, auf 52,1 statt 49,4 % (nicht gesichert).
3. **Die 15 neuen Merkmale aus Jans Methodenlisten bringen einzeln etwas, zu allen anderen wenig.** Neben den heutigen Merkmalen heben sie den Anteil um 4,2 Punkte, neben allen 73 nur noch um 1,2 (0,3 bis 1,9). Vieles davon steckt schon in Material, Ansatz, Verfahren, Produktart und Repräsentation.
4. **Großmethoden: keine gesicherte Aussage zu einzelnen Merkmalen.** Nur 208 Fälle enthalten eine. Heute sind 69,2 % der verwendeten unter den ersten drei, kein zusätzlicher Satz hebt das gesichert.
5. **Ob ein Verfahren genannt wird, macht viel aus.** Wird eines genannt, trifft die App besser (54,7 gegen 43,8 %). Der Gewinn durch alle 88 ist in beiden Fällen gesichert (+9,7 und +6,8).

## Verfahren

- 1.674 WLO-Stunden, zu denen verwendete Methoden und getrennte Lesungen der Kurzanfrage vorliegen. Einzelmethoden (Reichweite r1, r2): 1.571 Fälle, 5 aus 330 Methoden. Großmethoden (r3, r4): 208 Fälle, 3 aus 89.
- Modell wie in der App (Stundenmerkmal × Methodenmerkmal). Fünf Falten nach Anbieter. In Klammern 95-%-Bereiche aus gezogenen Anbietern, Unterschiede gepaart.
- Ausgangspunkt sind die neun Merkmale der Kettenwahl mit Stufe, Fachbereich und Profil. Volle Sätze haben die doppelte Strafe, damit schwache Merkmale wenig zählen statt wegzufallen.
- Gelesene Werte: Gewichte an Sonnets Lesungen gelernt, Prüfung an den 400 Entwicklungsfällen, davon 301 mit Einzelmethode und 44 mit Großmethode. Kein Testfall verwendet.

| Bekannt sind | Einzelmethode unter 5 | unter 10 | Großmethode unter 3 |
|---|---:|---:|---:|
| nichts, immer die häufigsten | 12,7 | 26,4 | 37,5 |
| nur die Kette | 43,0 | 53,3 | 61,3 |
| neun Merkmale mit Stufe, Fachbereich, Profil | 49,4 | 59,9 | 69,2 |
| dazu die zwölf gesetzten | 55,0 | 64,5 | 68,8 |
| dazu die 15 neuen | 53,5 | 63,0 | 70,9 |
| dazu alle 64 | 56,5 | 65,6 | 68,0 |
| dazu alle 64 und die 15 neuen | 57,7 | 66,4 | 70,2 |

| Gelesen von, 301 Fälle | neun mit Rahmen | alle, die er liest | Gewinn |
|---|---:|---:|---:|
| Haiku, 73 Merkmale | 49,3 | 53,3 | +4,0 (0,4 bis 7,6) |
| Haiku, mit den 15 neuen | 49,3 | 54,4 | +5,1 (1,4 bis 8,7) |
| GeistBERT, 18 Merkmale | 49,4 | 52,1 | +2,7 (−0,4 bis 5,9) |
| feste Wortmuster, neun Merkmale | 44,0 | – | – |

Die lückenfeste Fassung aus `evaluation/kettenfix/parameterlisten/MEHRERE-LESER.md` ergibt hier kein einheitliches Bild: Haiku mit 73 Merkmalen +5,8 statt +4,0, mit 88 +4,4 statt +5,1, GeistBERT +1,3 statt +2,7.

## Was stimmt an den Vorschlagslisten?

- **„Die Sozialform ist für die Großmethode fast wertlos, für die Einzelmethode stark“:** So nicht. Allein bekannt hebt sie Großmethoden von 37,5 auf 47,8 %, Einzelmethoden von 12,7 auf 27,4 %.
- **„Interaktion und Sozialformwechsel sind die stärksten Merkmale“:** Hier nicht. Hauptarbeitsform, fachliche Arbeitsweise und Arbeitsgegenstand sagen allein mehr (je rund 40 %) als Interaktion (27,5) und Sozialformwechsel (20,3).
- **„Informationsverteilung wird unterschätzt“:** Allein mittelstark (28,1), zusätzlich nicht gesichert (+0,5). In Anfragen ist sie meist nur erschlossen, Haiku liest sie anders als Sonnet (Kappa 0,33).
- **„Material zählt wenig für den Ansatz, viel für die Methode“:** Für die Methode stimmt es, +2,1 gesichert.
- **Grenze der Prüfung:** Die Listen beschreiben auch das Erkennen einer genau beschriebenen Methode. Gemessen ist, welche Methode aus rund 330 zu einer Kurzanfrage passt.

## Vorschlag für die gemeinsame Liste

- **Auf jeden Fall für Methoden:** die zwölf gesetzten, dazu Repräsentation, Produktart, Reihenfolge und aus den neuen Interaktion, Ausdruck, Darstellungsform und Bewegungsmuster. Sie bringen einzeln gesichert etwas.
- **Übrige neue Merkmale:** ebenfalls beschriften, wenn der Aufwand passt, weil auch schwache Merkmale zusammen helfen. Zwei Sonnet-Lesungen stimmen bei allen 15 gut überein (Kappa 0,67 bis 0,89), als Etiketten taugen sie also.
- **Fragen schärfen für andere Sprachmodelle:** Bei zwölf der 15 liegt Haiku unter 0,6, vor allem weil er Merkmale weglässt. Das betrifft auch das Bewegungsmuster (0,25).
- **Aufwand:** Block M kostete 1,38 Mio. Tokens für 2.518 Fälle. Für 30.500 Fälle wären das hochgerechnet rund 17 Mio.
- **Nicht als Merkmal der Anfrage:** Funktion des Schritts (kommt aus der Kette), Zeitbudget und Methodenname (feste Muster und Namensabgleich), Mitbestimmung (`entscheidungsrecht`), Simulation und Fall (`praxis`, `perspektiven`, `arbeitsgegenstand`).

Fragen, Werte und Erklärungen: `katalog-M.json` (15 neue) und `evaluation/kettenfix/parameterlisten/katalog.json`.

## Grenzen

- Merkmale und Methoden stammen von Claude-Modellen, wenn auch aus getrennten Lesungen. Eine Prüfung durch Menschen fehlt.
- Bei 79 einzeln geprüften Merkmalen sind einige Zufallstreffer zu erwarten. Fett heißt, der Bereich liegt über null, ohne Korrektur dafür.
- Dass eine Methode im Beitrag steht, sagt nichts über ihre Wirkung. An der App ist nichts geändert.

## Alle Merkmale

„Allein“: nur dieses Merkmal bekannt, Einzelmethode unter fünf, Großmethode unter drei. „Dazu“: Änderung in Punkten zu neun Merkmalen mit Rahmen, Strich bei Merkmalen, die dort schon enthalten sind. Rechts Kappa zwischen den Lesern, ein fehlender Wert zählt als eigener Wert.

| Merkmal | Stand | mit Angabe | Einzelmethode: allein | dazu | Großmethode: allein | dazu | zwei Sonnet-Lesungen | Sonnet und Haiku | Sonnet und GeistBERT |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| hauptarbeitsform | Kette | 100 % | 40,6 | – | 60,8 | – | – | 0,81 | 0,75 |
| facharbeitsweise | gesetzt | 92 % | 40,4 | **+1,1** | 60,3 | +1,4 | 0,88 | 0,73 | – |
| arbeitsgegenstand | Kette | 100 % | 40,3 | – | 58,7 | – | – | 0,81 | 0,77 |
| ansatz | gesetzt | 77 % | 37,1 | **+3,1** | 53,8 | +0,5 | – | 0,56 | 0,68 |
| handlung | Kette | 100 % | 36,9 | – | 54,3 | – | – | 0,70 | 0,61 |
| verfahren | gesetzt | 99 % | 34,5 | **+2,4** | 58,4 | 0,0 | 0,84 | 0,44 | – |
| material | gesetzt | 86 % | 34,4 | **+2,1** | 48,1 | +0,5 | 0,89 | 0,72 | – |
| ausdruck | neu | 73 % | 31,0 | **+1,2** | 51,4 | +0,5 | 0,85 | 0,66 | – |
| lernprozess | gesetzt | 100 % | 29,4 | +0,6 | 45,7 | +1,2 | 0,86 | 0,69 | – |
| fachbereich | Rahmen | 100 % | 28,4 | – | 45,0 | – | – | – | – |
| informationsverteilung | neu | 94 % | 28,1 | +0,5 | 46,6 | −0,2 | 0,76 | 0,33 | – |
| lernzielniveau | Katalog | 98 % | 27,5 | −0,5 | 51,2 | +0,7 | – | 0,74 | 0,72 |
| interaktion | neu | 82 % | 27,5 | **+1,3** | 40,9 | −0,7 | 0,86 | 0,73 | – |
| sozialform | Kette | 100 % | 27,4 | – | 47,8 | – | – | 0,83 | 0,77 |
| strittigkeit | gesetzt | 76 % | 27,0 | +0,2 | 48,3 | +0,5 | 0,75 | 0,30 | – |
| zielart | Kette | 100 % | 26,3 | – | 55,5 | – | – | 0,77 | 0,73 |
| kompetenzbereich | gesetzt | 95 % | 26,3 | +0,7 | 49,8 | +0,2 | 0,87 | 0,72 | – |
| produktart | Katalog | 76 % | 26,1 | **+1,7** | 50,2 | 0,0 | 0,85 | 0,67 | – |
| erfahrungslernen | Katalog | 70 % | 25,5 | +0,3 | 48,6 | +0,2 | 0,71 | 0,49 | – |
| ausgangspunkt | Kette | 100 % | 25,2 | – | 52,6 | – | – | 0,75 | 0,76 |
| praxis | gesetzt | 94 % | 25,2 | **+1,3** | 51,7 | +0,7 | 0,81 | 0,46 | – |
| sprachanforderung | Katalog | 65 % | 25,1 | +0,6 | 45,9 | +0,5 | 0,70 | 0,42 | – |
| repraesentation | Katalog | 99 % | 25,1 | **+1,3** | 50,0 | +0,7 | – | 0,85 | 0,78 |
| zusammenarbeit | Katalog | 83 % | 25,0 | +0,1 | 42,5 | −0,2 | – | 0,67 | – |
| problemstruktur | gesetzt | 99 % | 24,5 | +0,1 | 45,9 | +1,2 | – | 0,53 | – |
| lernendenrolle | neu | 63 % | 24,4 | 0,0 | 46,6 | +0,5 | 0,70 | 0,20 | – |
| aufhaenger | Katalog | 80 % | 23,9 | +0,5 | 38,2 | −0,2 | 0,79 | 0,44 | – |
| weltbezug | Katalog | 100 % | 23,2 | +0,4 | 52,9 | +1,2 | – | 0,59 | 0,58 |
| anlass | Katalog | 100 % | 23,0 | +0,4 | 48,3 | 0,0 | – | 0,58 | – |
| stundenprodukt | Kette | 100 % | 22,7 | – | 52,6 | – | – | 0,71 | 0,67 |
| wissensart | gesetzt | 98 % | 22,7 | +0,1 | 45,2 | +0,7 | 0,93 | 0,77 | – |
| abhaengigkeit | neu | 71 % | 22,5 | 0,0 | 49,3 | −0,7 | 0,80 | 0,30 | – |
| komplexitaet | Katalog | 90 % | 22,3 | **+1,1** | 48,3 | +1,0 | 0,75 | 0,26 | – |
| perspektiven | Katalog | 47 % | 22,3 | +0,8 | 47,8 | +0,2 | 0,75 | 0,56 | – |
| reihenfolge | Katalog | 87 % | 22,3 | **+1,3** | 45,2 | +1,2 | – | 0,42 | – |
| diskurs | gesetzt | 64 % | 22,2 | +0,8 | 47,8 | +0,2 | 0,90 | 0,57 | – |
| aktivitaet | gesetzt | 95 % | 21,3 | +0,4 | 45,9 | +0,2 | 0,74 | 0,54 | – |
| gruppenbildung | neu | 31 % | 21,0 | +0,5 | 40,6 | −1,0 | 0,76 | 0,13 | – |
| lernwegorganisation | neu | 72 % | 20,9 | +0,1 | 45,2 | +0,5 | 0,74 | 0,26 | – |
| ergebnistraeger | neu | 58 % | 20,7 | +0,3 | 44,2 | +1,2 | 0,89 | 0,48 | – |
| entdeckbarkeit | Katalog | 57 % | 20,6 | +0,1 | 44,5 | +0,5 | 0,58 | 0,29 | – |
| anforderungsbereich | Katalog | 95 % | 20,5 | +0,2 | 47,4 | +1,2 | 0,84 | 0,65 | – |
| kreativitaet | Katalog | 62 % | 20,4 | +0,5 | 45,7 | +0,5 | 0,69 | 0,31 | – |
| sozialformwechsel | neu | 48 % | 20,3 | +0,9 | 41,8 | −0,2 | 0,80 | 0,34 | – |
| lernort | Katalog | 46 % | 20,1 | +0,5 | 48,6 | +0,2 | 0,58 | 0,25 | – |
| arbeitsteilung | Katalog | 63 % | 19,9 | −0,3 | 44,7 | +1,0 | 0,70 | 0,31 | – |
| bewegungsmuster | neu | 44 % | 19,8 | **+1,4** | 45,9 | +0,2 | 0,76 | 0,25 | – |
| zusammenfuehrung | neu | 29 % | 19,8 | +0,5 | 43,8 | +0,7 | 0,83 | 0,51 | – |
| input | Katalog | 54 % | 19,7 | −0,2 | 40,6 | +0,2 | 0,74 | 0,16 | – |
| zerlegbarkeit | Katalog | 53 % | 19,6 | **+1,0** | 39,4 | +0,7 | 0,64 | 0,25 | – |
| oeffentlichkeit | Katalog | 34 % | 19,6 | +0,3 | 42,1 | +0,2 | 0,77 | 0,34 | – |
| uebung | Katalog | 50 % | 19,5 | −0,2 | 36,3 | +0,2 | 0,63 | 0,24 | – |
| anwendungsfeld | Katalog | 90 % | 19,5 | **+0,9** | 47,1 | +0,5 | 0,83 | 0,62 | – |
| darstellungsform | neu | 41 % | 19,3 | **+1,3** | 45,0 | +0,7 | 0,83 | 0,61 | – |
| rueckmeldeform | neu | 16 % | 18,9 | **+0,9** | 43,8 | +0,2 | 0,71 | 0,40 | – |
| regelung | neu | 61 % | 18,6 | **+0,8** | 42,3 | +2,2 | 0,75 | 0,24 | – |
| rolle | Katalog | 79 % | 18,5 | +0,1 | 41,1 | 0,0 | 0,84 | 0,14 | – |
| differenzierung | Katalog | 40 % | 18,3 | +0,3 | 45,7 | −1,0 | 0,53 | 0,29 | – |
| stoffumfang | Katalog | 99 % | 17,9 | +0,2 | 35,3 | 0,0 | 0,84 | 0,52 | – |
| vorliebe | Katalog | 13 % | 17,7 | **+0,9** | 41,3 | 0,0 | 0,80 | 0,41 | – |
| affektives-ziel | Katalog | 31 % | 17,4 | +0,2 | 38,2 | −0,7 | 0,68 | 0,52 | – |
| stundenfunktion | Kette | 100 % | 17,3 | – | 40,4 | – | – | 0,73 | 0,53 |
| transfer | Katalog | 37 % | 17,3 | +0,1 | 43,3 | +0,7 | 0,67 | 0,23 | – |
| phasenfolge | Katalog | 96 % | 17,0 | +0,2 | 37,0 | 0,0 | 0,75 | 0,17 | – |
| sicherung | Katalog | 19 % | 16,9 | **+0,9** | 42,3 | 0,0 | – | 0,43 | – |
| anleitung | Katalog | 100 % | 16,6 | +0,7 | 42,8 | 0,0 | – | 0,42 | 0,58 |
| entscheidungsrecht | Katalog | 96 % | 16,5 | −0,2 | 41,1 | −0,5 | – | 0,35 | – |
| beurteilung | Katalog | 5 % | 16,4 | **+0,8** | 40,4 | +0,2 | – | 0,48 | – |
| vorwissen | Katalog | 25 % | 16,4 | +0,4 | 38,7 | +0,2 | – | 0,73 | 0,66 |
| unterstuetzung | Katalog | 22 % | 15,9 | +0,3 | 36,8 | 0,0 | 0,74 | 0,26 | – |
| aktivierung | Katalog | 38 % | 15,5 | +0,5 | 40,6 | +0,2 | 0,84 | 0,55 | – |
| rueckmeldung | Katalog | 15 % | 15,5 | **+1,1** | 40,9 | 0,0 | 0,69 | 0,18 | – |
| reflexion | Katalog | 22 % | 15,4 | +0,8 | 41,8 | 0,0 | 0,75 | 0,27 | – |
| beteiligung | neu | 54 % | 15,2 | +0,3 | 39,2 | +0,7 | 0,67 | 0,05 | – |
| konzentration | Katalog | 8 % | 15,1 | 0,0 | 42,1 | +0,7 | 0,45 | 0,08 | – |
| granularitaet | Katalog | 49 % | 15,0 | +0,6 | 40,9 | −0,7 | 0,83 | 0,40 | – |
| bildungsstufe | Rahmen | 85 % | 14,7 | – | 34,4 | – | – | – | – |
| planungsprofil | Rahmen | 96 % | 14,7 | – | 38,2 | – | – | – | – |
| selbststaendigkeit | Katalog | 3 % | 14,7 | +0,5 | 41,8 | +0,2 | 0,25 | 0,06 | – |
| motivation | Katalog | 0 % | 14,4 | **+0,5** | 41,6 | 0,0 | 0,66 | 0,09 | – |
| nachbereitung | Katalog | 6 % | 14,4 | +0,3 | 35,8 | +0,2 | 0,71 | 0,42 | – |
| vorlauf | Kette | 100 % | 14,3 | – | 41,3 | – | – | 0,00 | – |
| personal | Katalog | 1 % | 14,3 | +0,1 | 40,4 | +0,2 | 1,00 | 0,46 | – |
| aufwand | Katalog | 0 % | 14,3 | +0,2 | 43,0 | 0,0 | 0,66 | 0,22 | – |
| heterogenitaet | Katalog | 4 % | 14,2 | +0,2 | 40,9 | +0,2 | 0,95 | 0,24 | – |
| gruppengroesse | Katalog | 46 % | 14,2 | +0,2 | 39,7 | 0,0 | 0,46 | 0,04 | – |
| vorgaben | Katalog | 1 % | 14,2 | +0,3 | 43,0 | 0,0 | 1,00 | 0,28 | – |
| fehlvorstellungen | Katalog | 3 % | 13,8 | +0,1 | 43,0 | 0,0 | 0,80 | 0,50 | – |
| gruppensituation | Katalog | 3 % | 13,8 | +0,3 | 43,0 | 0,0 | 0,35 | 0,12 | – |
| foerderbedarf | Katalog | 3 % | 13,7 | +0,3 | 40,9 | 0,0 | 1,00 | 0,66 | – |
| sicherheit | Katalog | 5 % | 13,7 | **+0,5** | 41,1 | 0,0 | 0,70 | 0,66 | – |

## Nachrechnen

```bash
npx tsx scripts/methodenwahl/merkmale.mts /tmp/merkmale.json
export OPENBLAS_NUM_THREADS=1
python3 scripts/methodenwahl/weitere_merkmale.py <eingang> /tmp/merkmale.json <kandidaten> <sechs> bekannte-werte.json <lesungen>/M.jsonl
python3 scripts/methodenwahl/weitere_merkmale.py lesen <eingang> /tmp/merkmale.json <kandidaten> <sechs> gelesene-werte.json <lesungen>/M.jsonl haiku_73=<Dateien> geistbert_18=<Datei>
python3 scripts/methodenwahl/merkmalsliste.py <kandidaten> <sechs> <lesungen>
```
