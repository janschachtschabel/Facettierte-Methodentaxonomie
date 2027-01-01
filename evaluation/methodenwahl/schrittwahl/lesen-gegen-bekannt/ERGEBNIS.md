# Bekannte gegen gelesene Merkmale: Ergebnis (1.1.2027)

Plan: PLAN.md in diesem Ordner. Zahlen: auswertung.json (nur Zählungen und Kennzahlen). Rechnung:
scripts/methodenwahl/schrittwahl/lesen_probe.mts (Pläne) und lesen/auswerten_lesen.py (Auswertung).

## Fälle, Stand und Abweichungen vom Plan

- 325 D2-Fälle (nicht etwa 303 wie geplant): alle D2-Fälle in falten-a2 mit beiden Lesungen (Wortmuster W und GeistBERT-Dev). 75 Anbieter.
- Kerne: 1af99eba (Hauptrechnung), dazu D und C auf c1461cbf (F2: Schrittfaktor 2, Hauptschritt frei; Präfix „neu“), D auf 7bcbf3ea
  (F2 und Standardzeit je Bildungsbereich; Präfix „st“), App-Eingänge W und WB auf 41dae0db (Präfix „alt“). Auf 1af99eba und
  41dae0db brach der Kern ab, wenn der Stundenleser den Kopf „fach“ mitgab (label() ohne Schema). Für die Messung lief dort ein
  lokaler Schutz; in main ist das seit 8714b1fa behoben.
- Die Köpfe des Stundenlesers gehen wie im Server als merkmalsverteilung mit, „fach“ eingeschlossen.
- Ohne vorgegebene Kette geben 23 Fälle keinen Plan zurück (Modus „phase“). Sie zählen in B, B′ und D mit Maß 1 = 0.
- Herkunft der bekannten Merkmale: alle 325 Fälle haben die Etiketten des Trainingspakets (Sonnet-Lesung der ganzen Stunde);
  13 Anfragefelder und 99 Elementmerkmale enthalten alle neun Felder des Stundenlesers. Für „fach“ gibt es keinen bekannten Wert.
- „passt gut“: 2.538 neue Paare (Fall, Methode) aus allen Plänen hat Sonnet 5.5 blind beurteilt (wie die Nachbewertung);
  Deckung mit Urteilen 99,9 %.
- Bereiche: 2.000 Ziehungen über Anbieter, gepaart, Seed 42. Angaben in Prozentpunkten.

## Varianten

| | Maß 1 | passt gut | Kette wie Fall | stummer Impuls (Pläne) | verschiedene Methoden |
|---|---|---|---|---|---|
| A bekannt | 21,2 (17,5; 25,5) | 30,2 | – | 20,3 % | 138 |
| A′ bekannt, Form der Lesung | 16,9 (13,1; 21,9) | 29,8 | – | 14,2 % | 135 |
| B wie A, Kette frei | 17,8 (13,8; 22,2) | 30,4 | 75,1 % | 18,5 % | 137 |
| B′ wie A′, Kette frei | 14,3 (10,6; 18,8) | 29,6 | 75,1 % | 13,5 % | 128 |
| C gelesen (GeistBERT-Dev) | 17,6 (13,4; 23,2) | 29,2 | – | 13,5 % | 137 |
| D gelesen, Kette frei (Betrieb) | 16,1 (11,8; 21,4) | 29,6 | 74,5 % | 11,7 % | 130 |
| W App-Eingänge (Wortmuster) | 13,9 (9,8; 17,9) | 27,3 | – | 21,5 % | 125 |
| WB Betriebsprobe (Wortmuster) | 13,3 (8,8; 17,3) | 27,9 | 57,2 % | 15,4 % | 111 |
| neu:D (c1461cbf, F2) | 16,5 (12,9; 21,3) | 31,1 | 74,5 % | 14,2 % | 130 |
| st:D (7bcbf3ea) | 16,7 (12,9; 21,8) | 31,1 | 74,5 % | 14,5 % | 129 |

Maß 1 nach Kette (B, B′, D): bei gleicher Kette 19,4 / 16,0 / 16,9, bei anderer Kette 12,6 / 9,1 / 13,3.

## Zerlegung (gepaart, erste gegen zweite Variante)

| | Maß 1 | passt gut | gleicher Plan |
|---|---|---|---|
| A − C (Verlust durch das Lesen insgesamt) | +3,6 (0,2; 6,1) | +1,0 (−0,7; 2,6) | 19,7 % |
| A − A′ (Merkmale, die der Leser nicht liefert, und Form) | +4,3 (1,6; 6,2) | +0,4 (−1,1; 1,6) | 26,2 % |
| A′ − C (falsch gelesene Merkmale) | −0,6 (−2,6; 1,0) | +0,6 (−0,8; 2,4) | 52,6 % |
| C − D (selbst gewählte Kette) | +1,5 (−0,3; 3,3) | −0,4 (−1,8; 0,9) | 64,3 % |
| B − D | +1,7 (−1,1; 3,7) | +0,9 (−0,8; 2,6) | 24,0 % |
| B′ − D | −1,7 (−3,7; −0,3) | 0,0 (−1,4; 1,5) | 48,9 % |
| C − W (GeistBERT gegen Wortmuster) | +3,6 (1,8; 7,0) | +1,9 (0,6; 3,1) | 43,7 % |
| D − WB | +2,8 (0,4; 6,7) | +1,6 (−0,1; 3,7) | 35,1 % |

Der Verlust kommt fast ganz von Merkmalen, die der Leser nicht liefert (A − A′). Falsch gelesene Werte kosten an dieser Probe
nichts Messbares (A′ − C). Die selbst gewählte Kette kostet etwa 1,5 Punkte (nicht gesichert). GeistBERT-Dev liest deutlich
besser als der Wortmuster-Leser: Maß 1 +3,6, „passt gut“ +1,9, Kette richtig 74,5 % gegen 57,2 %.

## App-Eingänge und Betriebsprobe (Aufträge 1 und 2)

| | Maß 1 | passt gut |
|---|---|---|
| W (1af99eba) − alt:W (41dae0db) | +2,4 (1,0; 4,7) | +0,6 (0,2; 1,1) |
| W (Hinweisgewicht 4) − W+h0 | +0,2 (0,0; 0,7) | +0,1 (0,0; 0,2) |
| WB − alt:WB | +2,6 (1,1; 5,2) | +0,6 (0,2; 1,2) |

Betriebsprobe mit Wortmuster: Kette wie Fall 57,2 %; Maß 1 bei gleicher Kette 15,4, bei anderer 9,9.

## F2 mit gelesenen Merkmalen (Frage vor dem Merge von PR 209)

| | Maß 1 | passt gut | gleicher Plan |
|---|---|---|---|
| neu:D − D (F2 gegen vorher) | +0,4 (−0,8; 1,7) | +1,5 (−0,2; 2,8) | 71,1 % |
| st:D − D | +0,6 (−0,4; 1,8) | +1,5 (−0,4; 2,9) | 69,2 % |
| st:D − neu:D (Standardzeit je Bereich) | +0,2 (0,0; 0,7) | 0,0 (−0,9; 0,7) | 97,2 % |
| neu:C − C | +0,9 (−0,2; 2,2) | +1,3 (0,1; 2,0) | 71,4 % |

F2 ist auch mit gelesenen Merkmalen nicht gesichert schlechter; mit bekannten Merkmalen (C) ist „passt gut“ gesichert besser.
Der Anteil der Pläne mit stummem Impuls steigt mit F2 von 11,7 auf 14,2 % (D).

## Ersatz je Kopf (von C aus ein gelesener Kopf durch den bekannten ersetzt)

67 Köpfe mit mindestens 30 abweichenden Fällen. Keiner ändert Maß 1 um mehr als 0,6 Punkte; alle Bereiche sind schmaler als ±2.
Vorn: zielart +0,6 (−0,4; 1,7), hauptarbeitsform +0,4 (0,0; 1,1), uebung +0,4 (0,0; 1,1), weltbezug +0,4 (0,0; 0,9). Hinten:
praxis −0,6 (−1,2; 0,0), rolle, ergebnistraeger, erfahrungslernen, abhaengigkeit je −0,4. Die Rangfolge ist nur ein Hinweis:
Einzelne Köpfe tragen an dieser Probe fast nichts, der Verlust A − A′ entsteht aus der Summe. Lesegüte (erster Wert wie bekannt)
je Kopf in auswertung.json („lesung“), niedrig etwa bei rolle (12,9 %), bewegungsmuster (14,2 %), uebung (21,2 %), reflexion
(28,7 %) und abhaengigkeit (29,8 %).

## Zerlegung von A − A′ (Rückfrage 1.1.2027)

Zahlen: zerlegung.json. Gleiche 325 Fälle, gepaart, Kern 1af99eba (A und A′ wie oben nachgerechnet, gleiche Werte). Neue Paare
für „passt gut“ (147) hat Sonnet 5.5 blind beurteilt; Deckung 99,8 bis 100 %.

Varianten: A_ohne = A ohne die Köpfe, die in A belegt sind, aber kein Kopf des Stundenlesers (sonst gleich); A_erster = A_ohne mit
je Merkmal nur dem ersten Wert; C1 = C, gelesene Elementmerkmale zusätzlich als Liste in merkmale (alle Werte mit p ≥ 0,3);
C2 = C, erster Wert bei p ≥ 0,5 als Liste in merkmale; C3 = C plus die bekannten, nicht gelieferten Köpfe in der Form von A;
C4 = C mit Schwelle 0,35 für die neun Felder.

Nicht geliefert werden 17 Elementmerkmale, alle mit nur einem bekannten Wert: phasenfolge 97,2 % der Fälle, arbeitsteilung 61,5,
granularitaet 49,8, beteiligung 49,5, sozialformwechsel 48,0, lernort 44,0, oeffentlichkeit 33,5; die übrigen zehn unter 8 %.
phasenfolge ist fast konstant (83 % „teilweise“).

| | Maß 1 | passt gut | gleicher Plan |
|---|---|---|---|
| A − A_ohne (nicht gelieferte Köpfe) | +2,4 (0,5; 4,5) | +0,5 (−0,4; 1,7) | 56,3 % |
| A_ohne − A_erster (mehrere Werte) | 0,0 (−1,2; 1,1) | −0,3 (−1,0; 0,4) | 80,9 % |
| A_erster − A′ (Form der Übergabe) | +1,9 (−0,6; 3,4) | +0,1 (−1,6; 1,5) | 31,1 % |
| C1 − C (Mehrfachwerte p ≥ 0,3 als Liste) | −0,2 (−0,8; 0,0) | −0,3 (−1,1; 0,5) | 77,5 % |
| C2 − C (erster Wert als Liste) | −0,9 (−2,1; 0,0) | −0,6 (−1,6; 0,4) | 74,8 % |
| C3 − C (plus nicht gelieferte Köpfe, bekannt) | +0,4 (−2,5; 2,3) | −0,5 (−1,7; 0,6) | 51,7 % |
| C4 − C (Schwelle 0,35) | 0,0 (0,0; 0,0) | 0,0 (−0,2; 0,3) | 97,8 % |

Einzeln weggelassen (A gegen A ohne den Kopf, Maß 1): phasenfolge +1,5 (0,3; 3,1), sozialformwechsel +0,9 (−0,7; 1,8),
granularitaet +0,4 (0,0; 1,1); arbeitsteilung, beteiligung, konzentration, lernort je +0,2; nachbereitung und oeffentlichkeit 0,0.
phasenfolge trägt zugleich den stummen Impuls: ohne sie sinkt sein Anteil an den Plänen von 20,3 auf 15,4 %.

Im Kurztext selbst gelesen (20 Fälle je Kopf, ja / indirekt / nein): sozialformwechsel 16 / 4 / 0, phasenfolge 14 / 4 / 2
(aber fast konstant), granularitaet 12 / 2 / 6 (deckt sich meist mit der Zeitangabe), beteiligung 4 / 15 / 1 (folgt fast immer
aus der Sozialform), arbeitsteilung 3 / 4 / 13 (meist nicht genannt, „gleich“ ist dann eine Annahme).

Lesart: Der Abstand A − A′ ist kein Lesefehler. Gut die Hälfte kommt von nicht gelieferten Köpfen, davon das meiste von
phasenfolge, einem fast konstanten Etikett der Stundenlesung; Mehrfachwerte zählen nicht; der Rest ist die Form der Übergabe und
nicht gesichert. Auf gelesenen Merkmalen hilft keine der Varianten: Die Obergrenze eines Nachtrainings mit den fehlenden Köpfen
(C3) liegt bei +0,4 Punkten, nicht gesichert, „passt gut“ −0,5. Listen statt Verteilung (C1, C2) und eine niedrigere Schwelle
(C4) bringen nichts. An D2 wurde nichts gewählt. Saubere Lesungen des Stundenlesers auf Trainingsdaten (außerhalb seines
Trainings) liegen nicht vor; eine Wahl von Schwelle oder Form aus Trainingsdaten bräuchte sie.

Vorbehalt zu phasenfolge: Das bekannte Etikett stammt aus der Lesung der ganzen Stunde samt ihren Methoden und kann deshalb etwas
über die verwendeten Methoden verraten. Geprüft an den 325 Fällen: Der Anteil der verwendeten Methoden, deren Kernwert von
phasenfolge zum Wert der Stunde passt, liegt kaum über dem aller Methoden („teilweise“ 60,4 gegen 58,3 %, „vollständig“ 44,1 gegen
35,1 % bei 34 Methoden, „keine“ 0 gegen 6,6 %). Ein direktes Verraten zeigt sich nicht; ein Rest an Zirkelschluss lässt sich nicht
ausschließen, denn der Beitrag von phasenfolge (+1,5) gilt nur mit bekannten Werten und verschwindet auf gelesenen Merkmalen (C3).
