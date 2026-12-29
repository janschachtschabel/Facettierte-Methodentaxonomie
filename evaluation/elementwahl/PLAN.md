# Elementmerkmale gewichtet in die Wahl von Kette, Ansatz und Methoden (Messplan, 28.12.2026, vor jeder Rechnung)

Auftrag Jan (28.12.2026, 23:33): Die App soll die nach den neuen Merkmalen annotierten Elemente (`data/elementmerkmale.json`) mit passenden
Gewichten nutzen; wo das noch nicht geklärt ist, neu messen und rechnen.

## Was verglichen wird

Für jede Elementart (Kette, Ansatz, Großmethode, Einzelmethode):

- **heute:** die Tabelle der App (`kettenwerte.json`, `ansatzwerte.json`, `methodenwerte.json`) mit den neun Merkmalen.
- **Tabelle neu:** dieselbe Art Tabelle, gelernt mit den neun und allen 59 neuen Merkmalen, lückenfest (jeder Lernfall zusätzlich nur mit den neun, halbes Gewicht).
- **Tabelle und Elemente:** Tabelle neu plus ein Elementteil: je Merkmal zwei gemeinsame Gewichte für „Wert der Stunde passt zum Element“ (Kern 1, möglich 0,5) und
  „widerspricht“. Die Tabelle geht als fester Ausgangswert ein (bedingtes Logit wie in `../merkmale-elemente/nutzen.py`). Das trägt auch Elemente, die selten in Lernfällen vorkommen.

## Fälle

- Lernen: WLO-Stunden mit Sonnet-Lesung, ohne die 400 Prüffälle (`D2.jsonl`) und ohne Testfälle.
- Prüfen: die 400 Prüffälle, Leser „Haiku und GeistBERT“ und „Sonnet und GeistBERT“ wie in `../merkmale-texte/KETTE-UND-ANSATZ.md`. GeistBERT Fassung 4 hat
  diese Fälle im Training gesehen, seine Lesung ist dort zu günstig. Für den Weg ohne Sprachmodell zusätzlich die 6.863 zurückgehaltenen Abläufe (nie im Training),
  Maßstab dort die Sonnet-Etiketten von Kette und Ansatz.
- Maßstab: Kette `K.jsonl` (erste Wahl), Ansatz `A.jsonl` (einer von zweien), Methoden aus den WLO-Beiträgen (unter den ersten fünf, Großmethode unter drei).
- 95-%-Bereiche über Anbieter gezogen, gepaart gegen „heute“.

## Regel (vorab)

Eine Variante ersetzt „heute“ für eine Elementart, wenn sie an den 400 Prüffällen mit Haiku und GeistBERT gesichert besser ist (untere Grenze über null) und an den
zurückgehaltenen Abläufen ohne Sprachmodell nicht gesichert schlechter. Von zwei solchen gewinnt die mit dem höheren Mittel. Sonst bleibt „heute“.
Danach einmal am Testsatz (710) bestätigt, nur mit Jans Ja; dort wird nichts mehr ausgewählt.

## Grenzen

Alle Musterlösungen und Elementangaben stammen von Claude-Modellen. An den 400 Prüffällen wurden schon viele Varianten verglichen.
