# Textmodelle im Vergleich: Arctic, Mozilla, E5 (2026-12-23)

Anlass: Jan möchte `multilingual-e5-small` durch `snowflake-arctic-embed-m-v2.0` ersetzen (2026-12-22) und nannte
`Mozilla/moz-embeddings-de-en` als weiteren Kandidaten (2026-12-23). Das Mozilla-Modell ist ein auf Deutsch und Englisch
gekürztes E5-small, das von Arctic m v2.0 gelernt hat.

## Verfahren

- 770 Gold-Szenarien (`evaluation/kettenfix`): 300er-Satz (q), WLO (w), Prüfsatz (p), Frischsatz (f), mit Sollwerten der
  Anfrageparameter und passenden Ketten. Kein LLM, nur Zählen.
- Vektoren mit dem Encoder des Servers auf Jans PC aufgenommen (`scripts/textmodell/aufnahme.mts`), Auswertung ohne Modell
  (`vergleich.mts`, `schwellen.mts`, `planwirkung.mts`). Aufnahmen: Tag `archiv/claude/textmodell-aufnahme-pc` (vorher Branch gleichen Namens).
- Schwellen gewählt auf q und w, geprüft auf p und f. Die Goldwerte stammen von einem LLM (Fable), nicht von Lehrkräften.
- Planwirkung mit nachgespieltem Stundenleser, wie im Docker-Image. Seine Vorhersagen für q und w kommen aus der
  Kreuzvalidierung. Ohne ihn wären die Zahlen der Kettenwahl geschönt, weil das Kettenmodell auf denselben Fällen trainiert ist.

## Treffsicherheit ohne Schwellen

Felder: Anteil, bei dem der ähnlichste Wert im Gold steht, gemittelt über 20 Felder. Methoden: Anteil der Methoden aus dem
Ablauf der Lehrkraft (139 WLO-Fälle) unter den 10 bzw. 40 ähnlichsten, mit 95-%-Bereich.

| Modell | Felder, ganzer Text | Felder, satzweise | Methoden unter 10 | unter 40 |
|---|---|---|---|---|
| Arctic fp32 | 48,7 % | 52,8 % | 16,4 % (12,0–20,5) | 35,9 % (30,6–41,8) |
| Arctic int8 | 46,2 % | 53,1 % | 16,4 % (12,1–20,9) | 34,4 % (29,3–39,7) |
| Mozilla fp32 | 47,2 % | 53,2 % | 14,5 % (10,1–19,1) | 38,5 % (33,9–44,4) |
| Mozilla int8 | 46,3 % | 51,7 % | 15,6 % (11,8–20,3) | 37,4 % (32,2–43,4) |
| E5 fp32 | 46,4 % | 46,4 % | 14,5 % (9,9–19,2) | 40,8 % (35,3–46,6) |

Arctic und Mozilla lesen Felder satzweise besser als E5 und untereinander gleich gut. Beim Finden passender Methoden liegen
alle Bereiche übereinander: kein nachweisbarer Unterschied.

## Felder füllen

Die bisherigen E5-Schwellen (elf Felder) waren an Planzahlen der 300 Fälle eingestellt, nicht an der Richtigkeit der Werte.
Gegen das Gold gezählt (nur, wo die Wortregeln nichts lesen; ein Wert ohne Gold gilt als falsch):

| Feld | richtig gefüllt | Feld | richtig gefüllt |
|---|---|---|---|
| komplexitaet | 0 von 349 | handlung | 21 von 97 |
| begleitziel | 5 von 169 | raum | 0 von 20 |
| feedback | 1 von 167 | ansatz | 1 von 9 |
| rolle | 1 von 141 | fachbereich | 1 von 8 |
| vorwissen | 23 von 129 | lernzielniveau | 1 von 3 |
| weltbezug | 27 von 119 | | |

Neue Regel für alle Modelle: Ein Feld wird nur gefüllt, wenn die Schwelle auch auf p und f meist stimmt und besser trifft als
der häufigste Wert allein. Das halten zwei Felder, `vorwissen` und `planungsprofil`:

| Modell | vorwissen | davon p, f | planungsprofil | davon p, f |
|---|---|---|---|---|
| Arctic fp32 | 27 von 33 | 17 von 23 | 54 von 59 | 15 von 18 |
| Mozilla fp32 | 24 von 26 | 14 von 15 | 52 von 52 | 33 von 33 |
| E5 fp32 | 27 von 29 | 17 von 18 | 55 von 57 | 35 von 35 |

Mit int8 treffen dieselben Schwellen gleich gut (Arctic 28 von 33 und 48 von 48, Mozilla 25 von 26 und 52 von 53).
`vorwissen` ist dabei fast immer „gering“; der Abstand zum häufigsten Wert ist klein. `lernzielniveau` hielt nur bei Arctic
fp32 (36 von 46) und fiel mit int8 auf 33 von 67, es bleibt leer.

## Wirkung auf die Pläne

| Stand | passende Kette q, w | passende Kette p, f | Fehlbesetzungen im 300er-Satz |
|---|---|---|---|
| ohne Textmodell | 349 von 476 | 211 von 292 | 60 |
| E5, bisherige Schwellen | 347 von 476 | 213 von 292 | 56 (259 Pläne anders) |
| jedes Modell, neue Schwellen | 349 von 476 | 211 von 292 | 60 (15 bis 31 Pläne anders) |

Die Wahl des Textmodells ändert die gemessene Planqualität nicht. Den Ablauf wählen Wortregeln, Stundenleser und Wertetabelle.
Die vier Fehlbesetzungen weniger mit den alten Schwellen fallen auf den Satz, an dem sie eingestellt wurden. Ob einzelne
geänderte Pläne besser sind, wurde nicht blind beurteilt.

## Aufwand (Jans PC, 4 Threads)

| Modell | Datei | Arbeitsspeicher des Messprozesses | je Anfrage |
|---|---|---|---|
| Arctic fp32 | 1.226 MB | 1.628 MB | 385 ms |
| Arctic int8 | 311 MB | 754 MB | 194 ms |
| E5 fp32 | rund 470 MB | 881 MB | 86 ms |
| Mozilla fp32 | 123 MB | 367 MB | 118 bis 147 ms, unter Last |
| Mozilla int8 | 32 MB | 272 MB | 76 bis 89 ms, unter Last |

Bei Mozilla rechnete der PC nebenher anderes. Im selben Zustand brauchte E5 109 bis 122 ms; Mozilla int8 war also schneller
als E5, Mozilla fp32 etwas langsamer. „Je Anfrage“ meint den ganzen Text und alle seine Sätze.

## Lizenzen

Arctic Apache-2.0, Mozilla und E5 MIT. Die Mozilla-Modellkarte weist darauf hin, dass ihr Ausgangsmodell E5 auch mit
MS MARCO trainiert wurde, einem Datensatz, den die Karte als nur für nicht kommerzielle Forschung freigegeben beschreibt.
Das betrifft E5 ebenso.

## Stand

Standard ist Mozilla in int8 (`moz-de-en`, `q8`), Entscheidung Jan (2026-12-23) nach diesen Zahlen: gleiche Güte wie Arctic bei
kleinstem Aufwand. `FMT_EMBEDDING_MODEL` wählt `arctic-embed-m-v2` (Standard int8) oder `e5-small` (fp32), jeweils mit eigenen
Schwellen. Arctic-Commit
`95c2741480856aa9666782eb4afe11959938017f`, Mozilla-Commit `6fcc011271123ba4db6f3897821702145998799c`.
